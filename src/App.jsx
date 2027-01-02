import { useEffect, useMemo, useState } from 'react'
import PropertyShowcase from './PropertyShowcase'
import AdminPanel from './AdminPanel'
import {
  ArrowRight, Check, ChevronDown, ClipboardList, FileText, Home, KeyRound,
  Mail, MapPin, Menu, Phone, ShieldCheck, UploadCloud, X, BedDouble, Bath,
  Building2, CalendarDays, CircleDollarSign, Clock3, CreditCard, UserRound,
  Bot, Send, MessageCircle, ExternalLink, LockKeyhole, Pencil, Trash2, ChevronLeft, ChevronRight, Image as ImageIcon
} from 'lucide-react'

const initial = {
  fullName: '', email: '', phone: '', currentAddress: '', propertyAddress: '',
  bedrooms: '1', bathrooms: '1', creditScore: 'Not sure', monthlyIncome: '',
  employment: 'Employed', moveDate: '', notes: ''
}

// Read API responses safely, including empty or non-JSON error responses.
async function readApiResponse(response) {
  const raw = await response.text()
  let data = {}
  if (raw) {
    try {
      data = JSON.parse(raw)
    } catch {
      throw new Error(`Server returned an unreadable response (HTTP ${response.status}). Check the API server terminal.`)
    }
  }
  if (!response.ok) {
    throw new Error(data.error || `Request failed (HTTP ${response.status}).`)
  }
  return data
}

function App() {
  const [form, setForm] = useState(initial)
  const [files, setFiles] = useState([])
  const [menuOpen, setMenuOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [applicationId, setApplicationId] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [newYearOpen, setNewYearOpen] = useState(true)
  const [chatOpen, setChatOpen] = useState(false)
  const [chatInput, setChatInput] = useState('')
  const [chatBusy, setChatBusy] = useState(false)
  const [showPropertyMap, setShowPropertyMap] = useState(false)
  const [properties, setProperties] = useState([])
  const [galleryProperty, setGalleryProperty] = useState(null)
  const [galleryIndex, setGalleryIndex] = useState(0)
  const [adminPassword, setAdminPassword] = useState('')
  const [adminVerified, setAdminVerified] = useState(false)
  const [adminError, setAdminError] = useState('')
  const [adminBusy, setAdminBusy] = useState(false)
  const [editingProperty, setEditingProperty] = useState(null)
  const [adminPhotos, setAdminPhotos] = useState([])
  const [adminForm, setAdminForm] = useState({ title: '', address: '', description: '', rent: '', beds: '2', baths: '1', area: '', status: 'Available' })

  const [chatMessages, setChatMessages] = useState([{ role: 'assistant', content: 'Hello! Welcome to HomeLife Realty. I can help you with applications and property-tour questions. What can I help you with today?' }])

  // Automatically dismiss the New Year greeting after 3 seconds.
  useEffect(() => {
    if (!newYearOpen) return
    const timer = window.setTimeout(() => setNewYearOpen(false), 3000)
    return () => window.clearTimeout(timer)
  }, [newYearOpen])

  const update = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    if (e.target.name === 'propertyAddress') setShowPropertyMap(false)
  }
  const propertyMapQuery = encodeURIComponent(form.propertyAddress.trim())
  const propertyMapEmbedUrl = `https://www.google.com/maps?q=${propertyMapQuery}&output=embed`
  const propertyMapSearchUrl = `https://www.google.com/maps/search/?api=1&query=${propertyMapQuery}`
  const selectedFiles = useMemo(() => Array.from(files), [files])

  async function submitApplication(e) {
    e.preventDefault()
    setNotice('')
    if (!agreed) {
      setNotice('Please confirm that the information is accurate and review the application terms.')
      return
    }
    setBusy(true)
    try {
      const body = new FormData()
      Object.entries(form).forEach(([key, value]) => body.append(key, value))
      selectedFiles.forEach(file => body.append('documents', file))
      const response = await fetch('/api/create-checkout-session', { method: 'POST', body })
      const data = await readApiResponse(response)
      if (data.url) window.location.href = data.url
      else if (data.demo) {
        setApplicationId(data.applicationId)
        setNotice('Demo application completed. No payment was taken. Configure Stripe test keys for checkout testing.')
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    } catch (err) {
      setNotice(err.message || 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function sendChatMessage(e) {
    e.preventDefault()
    const message = chatInput.trim()
    if (!message || chatBusy) return
    const nextMessages = [...chatMessages, { role: 'user', content: message }]
    setChatMessages(nextMessages)
    setChatInput('')
    setChatBusy(true)
    try {
      const response = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages.slice(-10) })
      })
      const data = await readApiResponse(response)
      setChatMessages(items => [...items, { role: 'assistant', content: data.reply || 'Sorry, I could not prepare a response.' }])
    } catch (error) {
      setChatMessages(items => [...items, { role: 'assistant', content: `${error.message} Please use the application form or contact our team directly.` }])
    } finally { setChatBusy(false) }
  }

  const params = new URLSearchParams(window.location.search)
  const paid = params.get('payment') === 'success'
  const cancelled = params.get('payment') === 'cancelled'
  const applicationSubmitted = Boolean(applicationId || paid)

  if (window.location.pathname.replace(/\/$/, '') === '/admin') return <AdminPanel />

  return (
    <div className="site-shell">
      {newYearOpen && <div className="newyear-overlay" role="dialog" aria-modal="true" aria-labelledby="newyear-title">
        <div className="newyear-card">
          <button className="newyear-close" type="button" onClick={() => setNewYearOpen(false)} aria-label="Close New Year greeting"><X size={20}/></button>
          <div className="fireworks" aria-hidden="true"><span className="firework fw-one"/><span className="firework fw-two"/><span className="firework fw-three"/></div>
          <div className="newyear-kicker">A SPECIAL GREETING FROM HOMELIFE REALTY</div>
          <div className="newyear-year">2027</div>
          <h2 id="newyear-title">Happy New Year!</h2>
          <p className="newyear-tagline">A new year. A new beginning. A place to call home.</p>
          <p className="newyear-message">May the year ahead bring you joy, fresh opportunities, beautiful memories, and a place where you feel truly at home.</p>
          <div className="newyear-signoff">With warm wishes, <strong>HomeLife Realty</strong></div>
          <button className="button button-gold newyear-cta" type="button" onClick={() => setNewYearOpen(false)}>Explore HomeLife Realty <ArrowRight size={16}/></button>
          <div className="newyear-footnote">Wishing you a bright and wonderful 2027</div>
        </div>
      </div>}
      <div className="topline"><div className="container topline-inner"><span>Thoughtful rentals. A better way home.</span><span className="top-contact"><Phone size={13}/> (206) 555-0147 <i/> <Mail size={13}/> info.homeliferealty@gmail.com</span></div></div>
      <header className="header">
        <div className="container nav">
          <a className="brand" href="#home" aria-label="HomeLife Realty home">
            <span className="brand-mark"><Home size={22}/></span>
            <span><strong>HomeLife</strong><small>REALTY</small></span>
          </a>
          <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? <X/> : <Menu/>}</button>
          <nav className={menuOpen ? 'nav-links open' : 'nav-links'}>
            <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
            <a href="#process" onClick={() => setMenuOpen(false)}>How it works</a>
            <a href="#faq" onClick={() => setMenuOpen(false)}>FAQs</a>
            <a href="/admin" onClick={() => setMenuOpen(false)}>Admin</a>
            <a className="nav-cta" href="#apply" onClick={() => setMenuOpen(false)}>Apply now <ArrowRight size={15}/></a>
          </nav>
        </div>
      </header>
      <div className="newyear-banner" aria-label="Happy New Year 2027"><span>✦</span> HAPPY NEW YEAR <strong>2027</strong><span>✦</span><small>Wishing you a beautiful place to call home</small></div>

      <main>
        <section className="hero" id="home">
          <div className="hero-photo"/>
          <div className="hero-shade"/>
          <div className="container hero-content">
            <div className="eyebrow light"><span/> SEATTLE AREA RENTAL APPLICATIONS</div>
            <h1>A place to call<br/><em>your own.</em></h1>
            <p>A clear, straightforward rental application experience, designed to help you take the next step toward home.</p>
            <a href="#apply" className="button button-gold">Start your application <ArrowRight size={17}/></a>
            <div className="hero-note"><ShieldCheck size={16}/> Secure checkout · No account required</div>
          </div>
          <div className="hero-stamp"><span>H</span><small>HOME<br/>STARTS<br/>HERE</small></div>
        </section>

        <PropertyShowcase />

        <section className="trust-strip">
          <div className="container trust-grid">
            <div><ShieldCheck/><span><b>Simple process</b><small>Clear steps from start to finish</small></span></div>
            <div><Clock3/><span><b>Apply on your time</b><small>Complete online, no login needed</small></span></div>
            <div><CreditCard/><span><b>Secure payment</b><small>$13 application fee via checkout</small></span></div>
          </div>
        </section>

        <section className="intro section" id="about">
          <div className="container intro-grid">
            <div><div className="eyebrow">WELCOME TO HOMELIFE REALTY</div><h2>Moving forward<br/>should feel <em>simple.</em></h2></div>
            <div className="intro-copy"><p>Finding a home is a meaningful step. Our application is designed to make the first part feel more manageable: share a few details, tell us what you're looking for, and complete the application fee securely.</p><a className="text-link" href="#apply">Begin your application <ArrowRight size={16}/></a></div>
          </div>
        </section>

        <section className="process section" id="process">
          <div className="container">
            <div className="section-heading centered"><div className="eyebrow">A CLEAR PATH FORWARD</div><h2>Three steps to get <em>started.</em></h2><p>No account creation required. Complete the form when you're ready.</p></div>
            <div className="steps">
              <article><span className="step-number">01</span><ClipboardList/><h3>Share your details</h3><p>Tell us how to reach you and which home you're interested in.</p></article>
              <article><span className="step-number">02</span><CreditCard/><h3>Complete checkout</h3><p>Pay the $13 application fee through secure Stripe Checkout.</p></article>
              <article><span className="step-number">03</span><KeyRound/><h3>Next steps</h3><p>Keep your confirmation and bring any requested documents to your tour or appointment.</p></article>
            </div>
          </div>
        </section>

        <section className="journey-section" id="journey">
          <div className="container">
            <div className="journey-heading">
              <div className="journey-ornament"><span/><Home size={34}/><span/></div>
              <h2>Your 4-Step Rental Journey</h2>
              <p>Start with the application. The remaining steps stay locked until you are ready to move forward.</p>
            </div>
            <div className="journey-grid">
              <article className="journey-card">
                <div className="journey-photo"><img src="/images/journey-application.webp" alt="Rental application paperwork on a desk"/><span className="journey-number">01</span>{applicationSubmitted && <span className="journey-complete" aria-label="Application submitted"><Check size={18}/></span>}</div>
                <div className="journey-card-body"><div className="journey-card-title"><ClipboardList/><h3>1. Submit Application</h3></div><p>Start here. Complete and submit the rental application form first.</p><a className="journey-start" href="#apply">Fill out application <ArrowRight size={15}/></a></div>
              </article>
              <article className="journey-card">
                <div className="journey-photo"><img src="/images/journey-property-tour.webp" alt="Real estate agent showing a home to prospective renters"/><span className="journey-number">02</span><span className={`journey-state ${applicationSubmitted ? 'pending' : 'locked'}`}>{applicationSubmitted ? 'PENDING' : 'LOCKED · PENDING'}</span></div>
                <div className="journey-card-body"><div className="journey-card-title"><LockKeyhole/><h3>2. Property Tour</h3></div><p>Pending. This step comes after you submit your application.</p><i/></div>
              </article>
              <article className="journey-card">
                <div className="journey-photo"><img src="/images/journey-screening.webp" alt="Property professional reviewing application documents"/><span className="journey-number">03</span><span className="journey-state locked">LOCKED</span></div>
                <div className="journey-card-body"><div className="journey-card-title"><LockKeyhole/><h3>3. Background Screening</h3></div><p>Pending. This step follows the property tour.</p><i/></div>
              </article>
              <article className="journey-card">
                <div className="journey-photo"><img src="/images/journey-property-booking.webp" alt="Home keys being handed over in front of a house"/><span className="journey-number">04</span><span className="journey-state locked">LOCKED</span></div>
                <div className="journey-card-body"><div className="journey-card-title"><LockKeyhole/><h3>4. Property Booking</h3></div><p>Pending. Booking is the final step after screening.</p><i/></div>
              </article>
            </div>
            <div className="journey-footer">
              <h2>First, complete your application.</h2>
              <p>The other three steps are shown as locked so you know exactly where to begin.</p>
            </div>
          </div>
        </section>

        <section className="application-section section" id="apply">
          <div className="container application-layout">
            <aside className="apply-aside">
              <div className="eyebrow light">YOUR NEXT CHAPTER</div>
              <h2>Let's find the<br/><em>right fit.</em></h2>
              <p>Complete the application below. You can submit it without creating an account.</p>
              <div className="aside-rule"/>
              <div className="aside-detail"><ShieldCheck/><span><b>Your information matters</b><small>Only provide information requested in this application. Do not enter your Social Security number.</small></span></div>
              <div className="aside-detail"><FileText/><span><b>Documents are optional now</b><small>You may bring hard copies or digital copies to your property tour or appointment.</small></span></div>
              <div className="aside-welcome-card">
                <div className="welcome-icon"><Home size={22}/></div>
                <div className="welcome-kicker">A FRESH START</div>
                <h3>Your next chapter<br/><em>starts here.</em></h3>
                <p>Every move begins with a plan. We’re here to make your application feel clear, simple, and supported.</p>
                <div className="welcome-points">
                  <div><ClipboardList size={16}/><span>Share a few details</span></div>
                  <div><ShieldCheck size={16}/><span>Apply with confidence</span></div>
                  <div><CalendarDays size={16}/><span>Get ready for your next step</span></div>
                </div>
              </div>
            </aside>

            <div className="form-panel">
              <div className="form-title"><div><div className="eyebrow">RESIDENTIAL RENTAL APPLICATION</div><h2>Applicant details</h2></div><span className="required-note">* Required fields</span></div>
              <section className="application-journey" aria-label="Application process">
                <div className="journey-heading">
                  <div>
                    <span className="eyebrow">YOUR APPLICATION JOURNEY</span>
                    <h3>Complete each step to move forward</h3>
                    <p>Your application is the first step. The remaining steps are pending.</p>
                  </div>
                </div>
                <ol className="journey-steps">
                  <li className="journey-step journey-step-current">
                    <span className="journey-step-icon"><FileText size={19}/></span>
                    <div className="journey-step-copy">
                      <span className="journey-step-number">STEP 01</span>
                      <strong>Complete Your Application</strong>
                      <small>Fill out and submit the application below.</small>
                    </div>
                    <span className="journey-status journey-status-required">Required</span>
                  </li>
                  <li className="journey-step journey-step-locked">
                    <span className="journey-step-icon"><LockKeyhole size={18}/></span>
                    <div className="journey-step-copy">
                      <span className="journey-step-number">STEP 02</span>
                      <strong>Property Tour &amp; Meeting</strong>
                      <small>Available after your application is submitted.</small>
                    </div>
                    <span className="journey-status"><LockKeyhole size={12}/> Pending</span>
                  </li>
                  <li className="journey-step journey-step-locked">
                    <span className="journey-step-icon"><LockKeyhole size={18}/></span>
                    <div className="journey-step-copy">
                      <span className="journey-step-number">STEP 03</span>
                      <strong>Application Screening</strong>
                      <small>Pending completion of the previous step.</small>
                    </div>
                    <span className="journey-status"><LockKeyhole size={12}/> Pending</span>
                  </li>
                  <li className="journey-step journey-step-locked">
                    <span className="journey-step-icon"><LockKeyhole size={18}/></span>
                    <div className="journey-step-copy">
                      <span className="journey-step-number">STEP 04</span>
                      <strong>Property Booking</strong>
                      <small>Final step after screening is complete.</small>
                    </div>
                    <span className="journey-status"><LockKeyhole size={12}/> Pending</span>
                  </li>
                </ol>
              </section>
              {paid && <div className="notice success"><Check/> Payment successful. Your application is being confirmed. If you need help, contact our team.</div>}
              {cancelled && <div className="notice">Checkout was cancelled. Your application has not been submitted; you can try again below.</div>}
              {applicationId && <div className="notice success"><Check/> Demo application reference: {applicationId}. No payment was taken.</div>}
              {notice && <div className="notice">{notice}</div>}
              <form onSubmit={submitApplication}>
                <div className="form-section-label"><UserRound/> <span>01 / Personal information</span></div>
                <div className="field-grid">
                  <label className="field full"><span>Full legal name <b>*</b></span><input name="fullName" value={form.fullName} onChange={update} placeholder="First and last name" required maxLength="120"/></label>
                  <label className="field"><span>Email address <b>*</b></span><input type="email" name="email" value={form.email} onChange={update} placeholder="you@example.com" required maxLength="180"/></label>
                  <label className="field"><span>Phone number <b>*</b></span><input type="tel" name="phone" value={form.phone} onChange={update} placeholder="(206) 555-0000" required maxLength="30"/></label>
                  <label className="field full"><span>Current address</span><input name="currentAddress" value={form.currentAddress} onChange={update} placeholder="Street, city, state, ZIP" maxLength="240"/></label>
                </div>

                <div className="form-section-label"><Building2/> <span>02 / Property preferences</span></div>
                <div className="field-grid">
                  <div className="field full">
                    <span>Property address or listing <b>*</b></span>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'stretch', flexWrap: 'wrap' }}>
                      <input
                        id="propertyAddress"
                        name="propertyAddress"
                        value={form.propertyAddress}
                        onChange={update}
                        placeholder="Enter the property address you are applying for"
                        required
                        maxLength="240"
                        style={{ flex: '1 1 280px', minWidth: 0 }}
                      />
                      <button
                        className="button button-navy"
                        type="button"
                        onClick={() => setShowPropertyMap(true)}
                        disabled={!form.propertyAddress.trim()}
                        aria-expanded={showPropertyMap}
                        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '9px', whiteSpace: 'nowrap', padding: '0 20px', minHeight: '52px' }}
                      >
                        <MapPin size={18} /> Show on Maps <ExternalLink size={15} />
                      </button>
                    </div>
                    {showPropertyMap && form.propertyAddress.trim() && (
                      <div style={{ marginTop: '16px', border: '1px solid #dce3ea', borderRadius: '14px', overflow: 'hidden', background: '#fff', boxShadow: '0 10px 28px rgba(16, 36, 56, 0.09)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', padding: '14px 16px', background: '#f5f8fb' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '9px', color: '#142d43', minWidth: 0 }}>
                            <MapPin size={19} color="#c49a50" />
                            <div style={{ minWidth: 0 }}>
                              <strong style={{ display: 'block', fontSize: '14px' }}>Property location</strong>
                              <span style={{ display: 'block', fontSize: '13px', color: '#657487', overflowWrap: 'anywhere' }}>{form.propertyAddress}</span>
                            </div>
                          </div>
                          <a href={propertyMapSearchUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#174b7a', fontWeight: 600, fontSize: '13px', textDecoration: 'none' }}>
                            Open Google Maps <ExternalLink size={14} />
                          </a>
                        </div>
                        <iframe
                          title={`Map showing ${form.propertyAddress}`}
                          src={propertyMapEmbedUrl}
                          width="100%"
                          height="320"
                          style={{ display: 'block', border: 0, width: '100%' }}
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                          allowFullScreen
                        />
                        <div style={{ padding: '11px 16px', color: '#526477', background: '#f8fafc', fontSize: '12px' }}>
                          Please check that the map pin matches the property address you entered.
                        </div>
                      </div>
                    )}
                  </div>
                  <label className="field"><span>Bedrooms</span><select name="bedrooms" value={form.bedrooms} onChange={update}><option value="Studio">Studio</option>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n} {n===1?'Bedroom':'Bedrooms'}</option>)}</select></label>
                  <label className="field"><span>Bathrooms</span><select name="bathrooms" value={form.bathrooms} onChange={update}>{['1','1.5','2','2.5','3','3.5','4+'].map(n=><option key={n} value={n}>{n} {n==='1'?'Bathroom':'Bathrooms'}</option>)}</select></label>
                  <label className="field"><span>Preferred move-in date</span><input type="date" name="moveDate" value={form.moveDate} onChange={update}/></label>
                  <label className="field"><span>Additional notes</span><input name="notes" value={form.notes} onChange={update} placeholder="Optional" maxLength="500"/></label>
                </div>

                <div className="form-section-label"><CircleDollarSign/> <span>03 / Financial overview</span></div>
                <div className="field-grid">
                  <label className="field"><span>Approx. monthly income (USD)</span><input name="monthlyIncome" value={form.monthlyIncome} onChange={update} placeholder="e.g. 4500" inputMode="decimal" maxLength="20"/></label>
                  <label className="field"><span>Employment status</span><select name="employment" value={form.employment} onChange={update}><option>Employed</option><option>Self-employed</option><option>Student</option><option>Retired</option><option>Between jobs</option><option>Other</option><option>Prefer not to say</option></select></label>
                  <label className="field full"><span>Approximate credit score (optional)</span><select name="creditScore" value={form.creditScore} onChange={update}><option>Not sure</option><option>Below 580</option><option>580–619</option><option>620–659</option><option>660–699</option><option>700–739</option><option>740+</option><option>Prefer not to say</option></select><small className="field-help">Self-reported estimate only. This is not a credit report or credit check.</small></label>
                </div>

                <div className="form-section-label"><UploadCloud/> <span>04 / Supporting documents <i>OPTIONAL</i></span></div>
                <div className="upload-box">
                  <input id="documents" type="file" multiple accept=".pdf,.jpg,.jpeg,.png" onChange={e=>setFiles(e.target.files)} />
                  <label htmlFor="documents" className="upload-label"><UploadCloud/><b>Add documents (optional)</b><span>PDF, JPG or PNG · Up to 5 MB per file</span></label>
                  {selectedFiles.length > 0 && <div className="file-list">{selectedFiles.map(f=><span key={f.name}><FileText size={14}/>{f.name}</span>)}</div>}
                </div>
                <div className="document-note"><ShieldCheck/><p><b>You do not need to upload documents now.</b> You may bring a hard copy or a digital/soft copy of your government-issued ID and proof of income to your property tour or appointment if requested. Never email sensitive documents unless we provide a verified secure method.</p></div>

                <label className="consent"><input type="checkbox" checked={agreed} onChange={e=>setAgreed(e.target.checked)}/><span>I confirm the information provided is accurate to the best of my knowledge. I understand the $13 application fee and will review the applicable terms before payment. <b>*</b></span></label>
                <div className="submit-row"><div><strong>$13.00</strong><small>Secure payment on next step</small></div><button className="button button-navy" type="submit" disabled={busy}>{busy?'Please wait…':'Continue to payment'} <ArrowRight size={17}/></button></div>
                <p className="secure-caption"><ShieldCheck size={14}/> Card details are entered on Stripe-hosted checkout, not on this website.</p>
              </form>
            </div>
          </div>
        </section>

        <section className="faq section" id="faq"><div className="container faq-layout"><div><div className="eyebrow">GOOD TO KNOW</div><h2>A few helpful<br/><em>answers.</em></h2></div><div className="faq-items">
          <details><summary>Do I need to create an account? <ChevronDown/></summary><p>No. You can complete the rental application without creating an account or logging in.</p></details>
          <details><summary>Do I have to upload my ID and income proof now? <ChevronDown/></summary><p>No. Uploading documents is optional at this stage. You may bring hard copies or digital copies to your property tour or appointment if requested.</p></details>
          <details><summary>How is the $13 fee paid? <ChevronDown/></summary><p>When Stripe is configured, you will be redirected to Stripe-hosted checkout to pay the $9 application fee. Card details are not collected by this website.</p></details>
          <details><summary>Does submitting an application guarantee a home? <ChevronDown/></summary><p>No. An application is a request for consideration and does not guarantee approval, a showing, or a lease.</p></details>
        </div></div></section>
      </main>

      <footer className="footer" id="contact"><div className="container footer-main"><div className="brand footer-brand"><span className="brand-mark"><Home size={22}/></span><span><strong>HomeLife</strong><small>REALTY</small></span></div><p>A thoughtful start to finding your next place.</p><div className="footer-contact"><span><MapPin/> <span>Corporate Headquarters<br/>Seattle, Washington 98121<br/>United States of America</span></span><span><Phone/> (206) 555-0147</span><span><Mail/> info.homeliferealty@gmail.com</span></div></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} HomeLife Realty. All rights reserved.</span><span>Rental application · Privacy · Terms</span></div></footer>
      <div className="mobile-secure-cta"><span><ShieldCheck size={21}/><span><b>Secure &amp; Simple Application</b><small>Your information is safe with us.</small></span></span><a href="#apply">Apply Now <ArrowRight size={15}/></a></div>
      <nav className="mobile-bottom-nav" aria-label="Main navigation">
        <a href="#home"><Home size={22}/><span>Home</span></a>
        <a href="#listings"><Building2 size={22}/><span>Listings</span></a>
        <a href="#apply"><FileText size={22}/><span>Apply</span></a>
        <a href="#contact"><Phone size={22}/><span>Contact</span></a>
      </nav>
      <div className="chat-widget">
        {chatOpen && <section className="chat-panel" aria-label="HomeLife AI chat">
          <div className="chat-heading"><span className="chat-avatar"><Bot size={20}/></span><div><b>HomeLife AI Assistant</b><small>Application & property-tour help</small></div><button type="button" onClick={() => setChatOpen(false)} aria-label="Close chat"><X size={18}/></button></div>
          <div className="chat-messages" aria-live="polite">{chatMessages.map((item, index) => <div key={index} className={`chat-message ${item.role}`}>{item.content}</div>)}{chatBusy && <div className="chat-message assistant">Thinking…</div>}</div>
          <form className="chat-compose" onSubmit={sendChatMessage}><input value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Ask about applications or tours…" aria-label="Your message" maxLength={1000}/><button type="submit" disabled={chatBusy || !chatInput.trim()} aria-label="Send message"><Send size={17}/></button></form>
          <div className="chat-disclaimer">Please don't share payment details, passwords, or Social Security numbers.</div>
        </section>}
        <button className="chat-launcher" type="button" onClick={() => setChatOpen(!chatOpen)} aria-label={chatOpen ? 'Close AI assistant' : 'Chat with AI assistant'}>{chatOpen ? <X/> : <><MessageCircle/><span>Ask HomeLife AI</span></>}</button>
      </div>
    </div>
  )
}

export default App
