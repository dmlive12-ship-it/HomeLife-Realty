import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight, Check, ChevronDown, ClipboardList, FileText, Home, KeyRound,
  Mail, MapPin, Menu, Phone, ShieldCheck, UploadCloud, X, BedDouble, Bath,
  Building2, CalendarDays, CircleDollarSign, Clock3, CreditCard, UserRound,
  Bot, Send, MessageCircle, ExternalLink, Search
} from 'lucide-react'

const properties = [
  { address: 'Enter the property address below', beds: 'Select', baths: 'Select' },
]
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
  const [activePage, setActivePage] = useState('home')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedProperty, setSelectedProperty] = useState(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [applicationId, setApplicationId] = useState('')
  const [applicationSubmitted, setApplicationSubmitted] = useState(() => {
    try { return window.sessionStorage.getItem('hlr-application-submitted') === 'yes' } catch { return false }
  })
  const [agreed, setAgreed] = useState(false)
  const [newYearOpen, setNewYearOpen] = useState(true)
  const [chatOpen, setChatOpen] = useState(false)
  const [chatInput, setChatInput] = useState('')
  const [chatBusy, setChatBusy] = useState(false)
  const [showPropertyMap, setShowPropertyMap] = useState(false)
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
      if (data.url) {
        setApplicationSubmitted(true)
        try { window.sessionStorage.setItem('hlr-application-submitted', 'yes') } catch {}
        window.location.href = data.url
      }
      else if (data.demo) {
        setApplicationId(data.applicationId)
        setApplicationSubmitted(true)
        try { window.sessionStorage.setItem('hlr-application-submitted', 'yes') } catch {}
        setNotice('Demo application completed. No payment was taken. Configure Stripe test keys on the server to test the $19 USD checkout.')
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
  const goTo = (page) => { setActivePage(page); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const demoProperties = [
    { id: 1, title: 'Modern 3BHK Apartment', address: '123 Dream Street, New York, NY', beds: 3, baths: 2, area: '1,800 sqft', rent: 2500, image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85' },
    { id: 2, title: 'Contemporary Family Home', address: '48 Lakeview Avenue, Seattle, WA', beds: 4, baths: 3, area: '2,250 sqft', rent: 3200, image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85' },
    { id: 3, title: 'Luxury Garden Residence', address: '76 Garden Lane, Bellevue, WA', beds: 2, baths: 2, area: '1,420 sqft', rent: 2200, image: 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=85' }
  ]
  const filteredProperties = demoProperties.filter(p => `${p.title} ${p.address}`.toLowerCase().includes(searchTerm.toLowerCase()))
  const applyForProperty = (property) => { setForm(current => ({ ...current, propertyAddress: property.address, bedrooms: String(property.beds), bathrooms: String(property.baths) })); setSelectedProperty(property); goTo('apply') }

  return (
    <div className="site-shell">
      <header className="mobile-header">
        <button className="brand-logo" onClick={() => goTo('home')} aria-label="HomeLife Realty home">
          <span className="logo-roof"><Home size={30}/></span><span className="logo-type"><strong>Home<span>Life</span></strong><small>R E A L T Y</small></span>
        </button>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? <X/> : <Menu/>}</button>
        {menuOpen && <nav className="mobile-menu"><button onClick={() => goTo('home')}>Home</button><button onClick={() => goTo('listings')}>Listings</button><button onClick={() => goTo('apply')}>Apply</button><button onClick={() => goTo('contact')}>Contact</button></nav>}
      </header>

      <main>
        {activePage === 'home' && <>
          <section className="hero-home">
            <div className="hero-overlay"/>
            <div className="hero-copy">
              <h1>Premium<br/>Rental Homes<br/><em>in Your City</em></h1>
              <p>Apply easily. Move happily.</p>
              <form className="hero-search" onSubmit={e => { e.preventDefault(); goTo('listings') }}>
                <Search size={23}/><input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search for rentals..." aria-label="Search rentals"/><button type="submit">Search</button>
              </form>
            </div>
          </section>

          <section className="home-listings section-wrap">
            <div className="section-title-row"><div><span className="gold-dash"/><h2>Available Rental Properties</h2></div><button className="view-all" onClick={() => goTo('listings')}>View All <ArrowRight size={19}/></button></div>
            <PropertyCard property={{ id: 1, title: 'Modern 3BHK Apartment', address: '123 Dream Street, New York, NY', beds: 3, baths: 2, area: '1,800 sqft', rent: 2500, image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85' }} onApply={applyForProperty}/>
          </section>

          <section className="location-promo"><div className="pin-large"><MapPin size={34}/></div><div><h3>Prime Location</h3><p>Easy access to schools, workplaces<br/>and public transport.</p></div><div className="mini-map"><span className="map-pin-dot">●</span><button onClick={() => goTo('listings')}>View on Map <ArrowRight size={15}/></button></div></section>
          <section className="secure-apply"><div className="secure-lock"><ShieldCheck size={38}/></div><div><h3>Secure &amp; Simple Application</h3><p>Your information is safe with us.</p></div><button onClick={() => goTo('apply')}>Apply Now <ArrowRight size={17}/></button></section>
        </>}

        {activePage === 'listings' && <section className="listing-page section-wrap">
          <div className="page-heading"><span className="gold-dash"/><h1>Available Rental Properties</h1><p>Explore homes and apartments available for rent.</p></div>
          <div className="listing-search"><Search size={20}/><input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search by property or location..."/></div>
          <div className="property-grid">{filteredProperties.map(property => <PropertyCard key={property.id} property={property} onApply={applyForProperty}/>)}</div>
          {filteredProperties.length === 0 && <p className="empty-results">No properties match your search. Try another location.</p>}
        </section>}

        {activePage === 'apply' && <>
          <section className="apply-page-heading"><span className="gold-dash"/><h1>Rental Application</h1><p>Complete your application to take the next step toward your new home.</p>{selectedProperty && <div className="selected-property-note">Applying for: <strong>{selectedProperty.title}</strong> — {selectedProperty.address}</div>}</section>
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

                <label className="consent"><input type="checkbox" checked={agreed} onChange={e=>setAgreed(e.target.checked)}/><span>I confirm the information provided is accurate to the best of my knowledge. I understand the $19 USD application fee and will review the applicable terms before payment. <b>*</b></span></label>
                <div className="submit-row"><div><strong>$19 USD</strong><small>Secure payment on next step</small></div><button className="button button-navy" type="submit" disabled={busy}>{busy?'Please wait…':'Continue to payment'} <ArrowRight size={17}/></button></div>
                <p className="secure-caption"><ShieldCheck size={14}/> Complete the $19 USD payment on the secure Stripe checkout page. Never share your card details outside Stripe Checkout.</p>
              </form>
            </div>
          </div>
        </section>
        </>}

        {activePage === 'contact' && <section className="contact-page section-wrap"><span className="gold-dash"/><h1>Contact HomeLife Realty</h1><p>We're here to help with your rental application and property questions.</p><div className="contact-card"><p><Phone/> (206) 555-0147</p><p><Mail/> info.homeliferealty@gmail.com</p><p><MapPin/> Seattle, Washington, United States</p><button onClick={() => goTo('apply')}>Start an Application <ArrowRight size={17}/></button></div></section>}
      </main>

      <nav className="bottom-nav" aria-label="Main navigation">
        <button className={activePage === 'home' ? 'active' : ''} onClick={() => goTo('home')}><Home/><span>Home</span></button>
        <button className={activePage === 'listings' ? 'active' : ''} onClick={() => goTo('listings')}><Building2/><span>Listings</span></button>
        <button className={activePage === 'apply' ? 'active' : ''} onClick={() => goTo('apply')}><FileText/><span>Apply</span></button>
        <button className={activePage === 'contact' ? 'active' : ''} onClick={() => goTo('contact')}><Phone/><span>Contact</span></button>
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

function PropertyCard({ property, onApply }) {
  return <article className="property-card">
    <div className="property-photo"><img src={property.image} alt={property.title}/><span className="rent-tag">For Rent</span><button className="favorite-button" aria-label="Save property"><span>♡</span></button></div>
    <div className="property-info"><h3>{property.title}</h3><p className="property-address"><MapPin size={17}/>{property.address}</p><div className="property-features"><span><BedDouble size={18}/>{property.beds} Beds</span><span><Bath size={18}/>{property.baths} Baths</span><span><Home size={18}/>{property.area}</span></div><div className="property-price-row"><p><strong>${property.rent.toLocaleString('en-US')}</strong> / month</p><button onClick={() => onApply(property)}>Apply Now <ArrowRight size={16}/></button></div></div>
  </article>
}

export default App
