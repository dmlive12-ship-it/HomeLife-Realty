import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import Stripe from 'stripe'
import multer from 'multer'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

dotenv.config()
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const app = express()
const PORT = process.env.PORT || 4242
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null
const supabaseReady = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
const supabase = supabaseReady
  ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  : null
const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'rental-application-documents'
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 4 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png']
    cb(allowed.includes(file.mimetype) ? null : new Error('Only PDF, JPG and PNG documents are accepted.'), allowed.includes(file.mimetype))
  }
})

function clean(value, max = 240) { return String(value || '').trim().slice(0, max) }
function makeApplication(body) {
  return {
    id: `HLR-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
    fullName: clean(body.fullName, 120), email: clean(body.email, 180), phone: clean(body.phone, 30),
    currentAddress: clean(body.currentAddress), propertyAddress: clean(body.propertyAddress),
    bedrooms: clean(body.bedrooms, 20), bathrooms: clean(body.bathrooms, 20),
    creditScore: clean(body.creditScore, 40), monthlyIncome: clean(body.monthlyIncome, 20),
    employment: clean(body.employment, 40), moveDate: clean(body.moveDate, 30), notes: clean(body.notes, 500)
  }
}

async function saveApplication(application, documents = []) {
  const row = {
    application_id: application.id,
    applicant_name: application.fullName,
    applicant_email: application.email,
    applicant_phone: application.phone,
    property_address: application.propertyAddress,
    status: 'Awaiting payment',
    amount_paid_cents: 0,
    application_data: application,
    documents
  }
  const { error } = await supabase.from('rental_applications').insert(row)
  if (error) throw error
}

async function uploadDocuments(applicationId, files) {
  const stored = []
  for (const file of files) {
    const ext = path.extname(file.originalname).toLowerCase() || (file.mimetype === 'application/pdf' ? '.pdf' : file.mimetype === 'image/png' ? '.png' : '.jpg')
    const storagePath = `${applicationId}/${crypto.randomUUID()}${ext}`
    const { error } = await supabase.storage.from(bucket).upload(storagePath, file.buffer, {
      contentType: file.mimetype, upsert: false
    })
    if (error) throw error
    stored.push({ path: storagePath, originalName: clean(file.originalname, 180), mimeType: file.mimetype, size: file.size })
  }
  return stored
}

// Stripe webhook must be registered before express.json() so signature verification sees raw bytes.
app.post('/api/stripe-webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET || !supabase) return res.status(503).send('Stripe webhook or Supabase is not configured.')
  let event
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET)
  } catch (err) {
    return res.status(400).send(`Webhook signature error: ${err.message}`)
  }
  try {
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object
      if (session.payment_status === 'paid') {
        const { error } = await supabase.from('rental_applications').update({
          status: 'Paid - pending review', amount_paid_cents: session.amount_total || 900,
          stripe_checkout_session_id: session.id, stripe_payment_intent_id: session.payment_intent || null,
          paid_at: new Date().toISOString(), updated_at: new Date().toISOString()
        }).eq('application_id', session.metadata?.applicationId)
        if (error) throw error
      }
    }
    res.json({ received: true })
  } catch (error) {
    console.error('Webhook processing error:', error.message)
    res.status(500).send('Webhook processing failed.')
  }
})

app.use(express.json({ limit: '32kb' }))
app.use(cors({ origin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',') : true }))
app.get('/api/health', (_req, res) => res.json({ ok: true, stripeConfigured: Boolean(stripe), supabaseConfigured: supabaseReady, demoMode: process.env.DEMO_MODE === 'true' }))

// Save property questions to Supabase only. This endpoint does not send email.
app.post('/api/ask-question', async (req, res) => {
  const body = req.body || {}
  const fullName = clean(body.fullName, 120)
  const phone = clean(body.phone, 30)
  const email = clean(body.email, 180).toLowerCase()
  const propertyAddress = clean(body.propertyAddress, 240)
  const question = clean(body.question, 2000)
  if (!fullName || !phone || !email || !propertyAddress || !question) {
    return res.status(400).json({ error: 'Please complete all required fields.' })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' })
  }
  if (!supabase) return res.status(503).json({ error: 'Supabase is not configured. Please try again later.' })
  try {
    const { error } = await supabase.from('rental_questions').insert({
      full_name: fullName, phone, email, property_address: propertyAddress, question
    })
    if (error) throw error
    return res.status(201).json({ ok: true })
  } catch (error) {
    console.error('Question save error:', error.message)
    return res.status(500).json({ error: 'Could not save your question. Please try again.' })
  }
})

app.post('/api/create-checkout-session', upload.array('documents', 4), async (req, res) => {
  const body = req.body || {}
  if (!body.fullName || !body.email || !body.phone || !body.propertyAddress) {
    return res.status(400).json({ error: 'Please complete all required fields.' })
  }
  if (!supabase) return res.status(503).json({ error: 'Supabase is not configured yet. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to your local .env file.' })

  const application = makeApplication(body)
  try {
    await saveApplication(application)
    const documents = await uploadDocuments(application.id, req.files || [])
    if (documents.length) {
      const { error } = await supabase.from('rental_applications').update({ documents, updated_at: new Date().toISOString() }).eq('application_id', application.id)
      if (error) throw error
    }

    if (process.env.DEMO_MODE === 'true') {
      await supabase.from('rental_applications').update({ status: 'Demo - no payment taken', updated_at: new Date().toISOString() }).eq('application_id', application.id)
      return res.json({ demo: true, applicationId: application.id })
    }
    if (!stripe) return res.status(503).json({ error: 'Stripe is not configured. Add your Stripe test secret key to .env.' })

    const session = await stripe.checkout.sessions.create({
      mode: 'payment', customer_email: application.email,
      line_items: [{ price_data: { currency: 'usd', product_data: { name: 'HomeLife Realty Rental Application Fee' }, unit_amount: 900 }, quantity: 1 }],
      success_url: `${process.env.APP_URL || 'http://localhost:5173'}/?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.APP_URL || 'http://localhost:5173'}/?payment=cancelled`,
      metadata: { applicationId: application.id }
    })
    const { error } = await supabase.from('rental_applications').update({ stripe_checkout_session_id: session.id, updated_at: new Date().toISOString() }).eq('application_id', application.id)
    if (error) throw error
    res.json({ url: session.url })
  } catch (error) {
    console.error('Application/checkout error:', error)
    res.status(500).json({ error: 'Could not save the application or start checkout. Please try again.' })
  }
})

app.get('/api/admin/applications', async (req, res) => {
  const password = process.env.ADMIN_PASSWORD
  if (!password || password === 'change-this-to-a-long-random-password' || req.headers['x-admin-password'] !== password) {
    return res.status(401).json({ error: 'Admin access is not configured or password is incorrect.' })
  }
  if (!supabase) return res.status(503).json({ error: 'Supabase is not configured.' })
  const { data, error } = await supabase.from('rental_applications').select('application_id, applicant_name, applicant_email, applicant_phone, property_address, status, amount_paid_cents, created_at, documents').order('created_at', { ascending: false }).limit(200)
  if (error) return res.status(500).json({ error: 'Could not load applications.' })
  res.json(data)
})

app.use(express.static(path.join(root, 'dist')))
app.get('*', (_req, res) => {
  const index = path.join(root, 'dist', 'index.html')
  if (requireDist(index)) res.sendFile(index)
  else res.status(200).send('HomeLife Realty API is running. Start the Vite dev server with npm run dev.')
})
function requireDist(file) { return fs.existsSync(file) }

export default app
