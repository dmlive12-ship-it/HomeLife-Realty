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
const APPLICATION_FEE_CENTS = 1900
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

const propertyImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 12 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp']
    cb(allowed.includes(file.mimetype) ? null : new Error('Property photos must be JPG, PNG, or WEBP.'), allowed.includes(file.mimetype))
  }
})

function requireAdmin(req, res, next) {
  const password = process.env.ADMIN_PASSWORD
  if (!password || password === 'change-this-to-a-long-random-password' || req.headers['x-admin-password'] !== password) {
    return res.status(401).json({ error: 'Admin password is missing or incorrect.' })
  }
  next()
}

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
      if (session.payment_status === 'paid' && session.currency === 'usd' && session.amount_total === APPLICATION_FEE_CENTS && session.metadata?.feeCurrency === 'usd') {
        const { error } = await supabase.from('rental_applications').update({
          status: 'Paid - pending review', amount_paid_cents: session.amount_total ?? APPLICATION_FEE_CENTS,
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

app.use(cors({
  origin: process.env.CLIENT_ORIGIN
    ? process.env.CLIENT_ORIGIN.split(',').map(origin => origin.trim()).filter(Boolean)
    : true
}))
app.use(express.json({ limit: '1mb' }))
app.get('/api/health', (_req, res) => res.json({
  ok: true,
  stripeConfigured: Boolean(stripe),
  supabaseConfigured: supabaseReady,
  demoMode: process.env.DEMO_MODE === 'true'
}))

function getAppBaseUrl(req) {
const configuredUrl = clean(process.env.APP_URL, 500).replace(/\/+$/, '')
  if (configuredUrl) return configuredUrl

  // Vercel terminates TLS before forwarding the request to the function.
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim()
  const protocol = forwardedProto || req.protocol || 'https'
  const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim()
  const host = forwardedHost || req.get('host')
  if (!host) throw new Error('Could not determine the public application URL. Set APP_URL in Vercel Environment Variables.')
  return protocol + '://' + host
}

function propertyPayload(body, photos) {
  return {
    title: clean(body.title, 140),
    address: clean(body.address, 240),
    description: clean(body.description, 2000),
    rent: Math.max(0, Number(body.rent) || 0),
    beds: clean(body.beds, 20),
    baths: clean(body.baths, 20),
    area: clean(body.area, 40),
    status: ['Available', 'Rented', 'Pending'].includes(body.status) ? body.status : 'Available',
    photos
  }
}

async function uploadPropertyPhotos(files = []) {
  const photos = []
  for (const file of files) {
    const ext = file.mimetype === 'image/png' ? '.png' : file.mimetype === 'image/webp' ? '.webp' : '.jpg'
    const storagePath = `properties/${crypto.randomUUID()}${ext}`
    const { error } = await supabase.storage.from('property-images').upload(storagePath, file.buffer, {
      contentType: file.mimetype, upsert: false
    })
    if (error) throw error
    const { data } = supabase.storage.from('property-images').getPublicUrl(storagePath)
    photos.push({ url: data.publicUrl, path: storagePath })
  }
  return photos
}

app.get('/api/properties', async (_req, res) => {
  if (!supabase) {
    return res.status(503).json({ error: 'Property listings require Supabase configuration.' })
  }

  try {
    // Do not require created_at to exist in the table just to load listings.
    // Sorting is done in memory when that field is available.
    const { data, error } = await supabase.from('properties').select('*')

    if (error) {
      console.error('Properties load error:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint
      })
      return res.status(500).json({
        error: 'Could not load property listings.',
        code: error.code || 'SUPABASE_QUERY_ERROR'
      })
    }

    const properties = Array.isArray(data) ? data : []
    properties.sort((a, b) => {
      const dateA = Date.parse(a?.created_at || '')
      const dateB = Date.parse(b?.created_at || '')
      if (!Number.isFinite(dateA) || !Number.isFinite(dateB)) return 0
      return dateB - dateA
    })

    return res.json(properties)
  } catch (error) {
    console.error('Properties API unexpected error:', error)
    return res.status(500).json({ error: 'Could not load property listings.' })
  }
})

app.post('/api/admin/verify', requireAdmin, (_req, res) => res.json({ ok: true }))

app.post('/api/admin/properties', requireAdmin, propertyImageUpload.array('photos', 12), async (req, res) => {
  if (!supabase) return res.status(503).json({ error: 'Supabase is not configured.' })
  if (!req.body.title || !req.body.address) return res.status(400).json({ error: 'Property title and address are required.' })
  try {
    const photos = await uploadPropertyPhotos(req.files || [])
    const payload = propertyPayload(req.body, photos)
    if (!payload.photos.length) return res.status(400).json({ error: 'Please upload at least one property photo.' })
    const { data, error } = await supabase.from('properties').insert(payload).select('*').single()
    if (error) throw error
    res.status(201).json(data)
  } catch (error) {
    console.error('Property create error:', error.message)
    res.status(500).json({ error: 'Could not save this property. Check the property-images storage bucket and properties table.' })
  }
})

app.put('/api/admin/properties/:id', requireAdmin, propertyImageUpload.array('photos', 12), async (req, res) => {
  if (!supabase) return res.status(503).json({ error: 'Supabase is not configured.' })
  try {
    let existingPhotos = []
    try { existingPhotos = JSON.parse(req.body.existingPhotos || '[]') } catch {}
    const newPhotos = await uploadPropertyPhotos(req.files || [])
    const payload = propertyPayload(req.body, [...existingPhotos, ...newPhotos])
    const { data, error } = await supabase.from('properties').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', req.params.id).select('*').single()
    if (error) throw error
    res.json(data)
  } catch (error) {
    console.error('Property update error:', error.message)
    res.status(500).json({ error: 'Could not update this property.' })
  }
})

app.delete('/api/admin/properties/:id', requireAdmin, async (req, res) => {
  if (!supabase) return res.status(503).json({ error: 'Supabase is not configured.' })
  const { data: property, error: readError } = await supabase.from('properties').select('photos').eq('id', req.params.id).single()
  if (readError) return res.status(404).json({ error: 'Property not found.' })
  const paths = (property.photos || []).map(photo => photo.path).filter(Boolean)
  if (paths.length) {
    const { error: storageError } = await supabase.storage.from('property-images').remove(paths)
    if (storageError) console.error('Property image cleanup warning:', storageError.message)
  }
  const { error } = await supabase.from('properties').delete().eq('id', req.params.id)
  if (error) return res.status(500).json({ error: 'Could not delete this property.' })
  res.json({ ok: true })
})



// AI website assistant. Keep the API key on the server; never expose it to the browser.
app.post('/api/chat', async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) return res.status(503).json({ error: 'The AI assistant is not configured yet. Please contact the HomeLife Realty team.' })
  const incoming = Array.isArray(req.body?.messages) ? req.body.messages.slice(-10) : []
  const messages = incoming
    .filter(item => item && ['user', 'assistant'].includes(item.role) && typeof item.content === 'string')
    .map(item => ({ role: item.role, content: item.content.slice(0, 1000) }))
  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'Please enter a message.' })
  }
  const systemPrompt = `You are the HomeLife Realty website assistant. Be warm, professional, concise, and helpful. Help visitors understand the application process and property-tour next steps. If someone wants to apply, direct them to the application form on this website (#apply) and encourage them to enter accurate, truthful information. Important: the form currently visible on this website is a RESIDENTIAL RENTAL APPLICATION; do not call it a buyer application or claim that a separate buyer application form exists. If a visitor specifically wants to buy a property or asks for a buyer application, explain politely that the team can help with the next steps and ask them to leave accurate contact information through the site's contact/application route or contact the team. If someone asks for a property tour or showing, say: “Please complete the application with accurate information. Our team will contact you to discuss your property tour and the next steps.” Never promise a tour, approval, property availability, a response time, or that a team member has already contacted them. Do not invent listings, fees, policies, or contact details. The website currently displays a $19 USD rental application fee; refer to it only when relevant and advise visitors to review the terms. Never request Social Security numbers, passwords, full card details, or other highly sensitive information. For questions outside the information available, say the HomeLife Realty team can clarify.`
  try {
    const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4o-mini', temperature: 0.4, max_tokens: 350,
        messages: [{ role: 'system', content: systemPrompt }, ...messages] })
    })
    const data = await upstream.json()
    if (!upstream.ok) {
      console.error('OpenAI chat error:', data.error?.message || upstream.status)
      return res.status(502).json({ error: 'The assistant could not respond right now. Please try again shortly.' })
    }
    const reply = data.choices?.[0]?.message?.content?.trim()
    if (!reply) return res.status(502).json({ error: 'The assistant returned an empty response. Please try again.' })
    res.json({ reply })
  } catch (error) {
    console.error('AI assistant request failed:', error.message)
    res.status(502).json({ error: 'The assistant is temporarily unavailable. Please try again.' })
  }
})

app.post('/api/create-checkout-session', upload.array('documents', 4), async (req, res) => {
  const body = req.body || {}
  if (![body.fullName, body.email, body.phone, body.propertyAddress].every(value => typeof value === 'string' && value.trim())) {
    return res.status(400).json({ error: 'Please complete all required fields.' })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(body.email).trim())) {
    return res.status(400).json({ error: 'Please enter a valid email address.' })
  }
  if (!supabase) {
    return res.status(503).json({ error: 'Supabase is not configured. Check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the deployment environment.' })
  }
  if (process.env.DEMO_MODE !== 'true' && !stripe) {
    return res.status(503).json({ error: 'Stripe is not configured. Add STRIPE_SECRET_KEY to the deployment environment.' })
  }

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
    const appBaseUrl = getAppBaseUrl(req)
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: application.email,
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: { name: 'HomeLife Realty Rental Application Fee' },
          unit_amount: APPLICATION_FEE_CENTS
        },
        quantity: 1
      }],
      success_url: `${appBaseUrl}/?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appBaseUrl}/?payment=cancelled`,
      metadata: {
        applicationId: application.id,
        feeCurrency: 'usd',
        feeAmountCents: String(APPLICATION_FEE_CENTS)
      }
    })
    const { error } = await supabase.from('rental_applications').update({ stripe_checkout_session_id: session.id, updated_at: new Date().toISOString() }).eq('application_id', application.id)
    if (error) throw error
    res.json({ url: session.url })
  } catch (error) {
    console.error('Application/checkout error:', {
      message: error?.message || String(error),
      code: error?.code,
      details: error?.details,
      hint: error?.hint,
      type: error?.type,
      rawType: error?.rawType
    })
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

app.use((err, _req, res, next) => {
  if (res.headersSent) return next(err)
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Each document must be 5 MB or smaller.'
      : err.code === 'LIMIT_FILE_COUNT'
        ? 'You can upload up to 4 documents.'
        : 'The uploaded documents could not be processed.'
    return res.status(400).json({ error: message })
  }
  if (err) {
    console.error('Request error:', err.message)
    return res.status(400).json({ error: err.message || 'The request could not be processed.' })
  }
  next()
})

app.use(express.static(path.join(root, 'dist')))
app.get('*', (_req, res) => {
  const index = path.join(root, 'dist', 'index.html')
  if (requireDist(index)) res.sendFile(index)
  else res.status(200).send('HomeLife Realty API is running. Start the Vite dev server with npm run dev.')
})
function requireDist(file) { return fs.existsSync(file) }

// Start the Express API during local development. Vercel imports this file
// as a serverless handler, so it must not open a separate listening port there.
const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isDirectRun && process.env.VERCEL !== '1') {
  app.listen(PORT, () => {
    console.log(`HomeLife API listening at http://localhost:${PORT}`)
  })
}

export default app
