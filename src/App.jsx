import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight, Check, ChevronDown, ClipboardList, FileText, Home, KeyRound,
  Mail, MapPin, Menu, Phone, ShieldCheck, UploadCloud, X, BedDouble, Bath,
  Building2, CalendarDays, CircleDollarSign, Clock3, CreditCard, UserRound,
  Bot, Send, MessageCircle, ExternalLink, Search, LockKeyhole, Pencil, Trash2, ChevronLeft, ChevronRight, Image as ImageIcon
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
  const normalizeProperty = (p) => ({
    ...p, beds: p.beds ?? '—', baths: p.baths ?? '—', rent: Number(p.rent || 0),
    image: p.photos?.[0]?.url || p.photos?.[0] || '',
    photos: (p.photos || []).map(photo => typeof photo === 'string' ? { url: photo } : photo)
  })
  const filteredProperties = properties.map(normalizeProperty).filter(p => `${p.title} ${p.address}`.toLowerCase().includes(searchTerm.toLowerCase()))
  useEffect(() => {
    fetch('/api/properties').then(readApiResponse).then(data => setProperties(Array.isArray(data) ? data : [])).catch(() => setProperties([]))
  }, [])
  const openGallery = (property) => { setGalleryProperty(property); setGalleryIndex(0) }
  const applyForProperty = (property) => { setForm(current => ({ ...current, propertyAddress: property.address, bedrooms: String(property.beds), bathrooms: String(property.baths) })); setSelectedProperty(property); goTo('apply') }
  async function verifyAdmin(e) {
    e.preventDefault(); setAdminError(''); setAdminBusy(true)
    try {
      await readApiResponse(await fetch('/api/admin/verify', { method: 'POST', headers: { 'x-admin-password': adminPassword } }))
      setAdminVerified(true)
    } catch (error) { setAdminError(error.message) }
    finally { setAdminBusy(false) }
  }
  function startEditProperty(property) {
    setEditingProperty(property)
    setAdminForm({ title: property.title || '', address: property.address || '', description: property.description || '', rent: String(property.rent || ''), beds: String(property.beds || '2'), baths: String(property.baths || '1'), area: property.area || '', status: property.status || 'Available' })
    setAdminPhotos([])
  }
  function resetPropertyForm() {
    setEditingProperty(null)
    setAdminForm({ title: '', address: '', description: '', rent: '', beds: '2', baths: '1', area: '', status: 'Available' })
    setAdminPhotos([])
  }
  async function saveProperty(e) {
    e.preventDefault(); setAdminBusy(true); setAdminError('')
    try {
      const body = new FormData()
      Object.entries(adminForm).forEach(([key, value]) => body.append(key, value))
      adminPhotos.forEach(file => body.append('photos', file))
      if (editingProperty) body.append('existingPhotos', JSON.stringify(editingProperty.photos || []))
      const url = editingProperty ? `/api/admin/properties/${editingProperty.id}` : '/api/admin/properties'
      const response = await fetch(url, { method: editingProperty ? 'PUT' : 'POST', headers: { 'x-admin-password': adminPassword }, body })
      const saved = await readApiResponse(response)
      setProperties(current => editingProperty ? current.map(item => item.id === saved.id ? saved : item) : [saved, ...current])
      resetPropertyForm()
    } catch (error) { setAdminError(error.message) }
    finally { setAdminBusy(false) }
  }
  async function deleteProperty(property) {
    if (!window.confirm(`Delete "${property.title}"? This cannot be undone.`)) return
    setAdminBusy(true); setAdminError('')
    try {
      await readApiResponse(await fetch(`/api/admin/properties/${property.id}`, { method: 'DELETE', headers: { 'x-admin-password': adminPassword } }))
      setProperties(current => current.filter(item => item.id !== property.id))
    } catch (error) { setAdminError(error.message) }
    finally { setAdminBusy(false) }
  }

  return (
    <div className="site-shell">
      <header className="mobile-header">
        <button className="brand-logo" onClick={() => goTo('home')} aria-label="HomeLife Realty home">
          <span className="logo-roof"><Home size={30}/></span><span className="logo-type"><strong>Home<span>Life</span></strong><small>R E A L T Y</small></span>
        </button>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? <X/> : <Menu/>}</button>
        {menuOpen && <nav className="mobile-menu"><button onClick={() => goTo('home')}>Home</button><button onClick={() => goTo('listings')}>Listings</button><button onClick={() => goTo('apply')}>Apply</button><button onClick={() => goTo('contact')}>Contact</button><button onClick={() => goTo('admin')}>Admin</button></nav>}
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
            <div className="property-grid home-property-grid">{filteredProperties.slice(0, 3).map(property => <PropertyCard key={property.id} property={property} onApply={applyForProperty} onPhotoClick={openGallery}/>)}</div>{filteredProperties.length === 0 && <p className="empty-results">No properties listed yet. New homes will appear here soon.</p>}
          </section>

          <section className="location-promo"><div className="pin-large"><MapPin size={34}/></div><div><h3>Prime Location</h3><p>Easy access to schools, workplaces<br/>and public transport.</p></div><div className="mini-map"><span className="map-pin-dot">●</span><button onClick={() => goTo('listings')}>View on Map <ArrowRight size={15}/></button></div></section>
          <section className="secure-apply"><div className="secure-lock"><ShieldCheck size={38}/></div><div><h3>Secure &amp; Simple Application</h3><p>Your information is safe with us.</p></div><button onClick={() => goTo('apply')}>Apply Now <ArrowRight size={17}/></button></section>
        </>}

        {activePage === 'listings' && <section className="listing-page section-wrap">
          <div className="page-heading"><span className="gold-dash"/><h1>Available Rental Properties</h1><p>Explore homes and apartments available for rent.</p></div>
          <div className="listing-search"><Search size={20}/><input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search by property or location..."/></div>
          <div className="property-grid">{filteredProperties.map(property => <PropertyCard key={property.id} property={property} onApply={applyForProperty} onPhotoClick={openGallery}/>)}</div>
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

                <label className="consent"><input type="checkbox" checked={agreed} onChange={e=>setAgreed(e.target.checked)}/><span>I confirm the information provided is accurate to the best of my knowledge. I understand the $19 USD application fee and will review the applicable terms before payment. <b>*</b></span></label>
                <div className="submit-row"><div><strong>$19 USD</strong><small>Secure payment on next step</small></div><button className="button button-navy" type="submit" disabled={busy}>{busy?'Please wait…':'Continue to payment'} <ArrowRight size={17}/></button></div>
                <p className="secure-caption"><ShieldCheck size={14}/> Complete the $19 USD payment on the secure Stripe checkout page. Never share your card details outside Stripe Checkout.</p>
              </form>
            </div>
          </div>
        </section>
        </>}


        {activePage === 'admin' && <section className="admin-page section-wrap">
          <div className="page-heading"><span className="gold-dash"/><h1>Property Admin</h1><p>Only the site owner can add, edit, or remove property listings.</p></div>
          {!adminVerified ? <form className="admin-login" onSubmit={verifyAdmin}>
            <LockKeyhole size={30}/><h2>Admin sign in</h2><label className="field"><span>Admin password</span><input type="password" value={adminPassword} onChange={e => setAdminPassword(e.target.value)} required autoComplete="current-password" placeholder="Enter your admin password"/></label>
            {adminError && <p className="admin-error">{adminError}</p>}
            <button className="button button-navy" disabled={adminBusy}>{adminBusy ? 'Checking…' : 'Unlock Admin'}</button>
          </form> : <div className="admin-layout">
            <form className="admin-form" onSubmit={saveProperty}>
              <div className="admin-form-heading"><h2>{editingProperty ? 'Edit Property' : 'Add a Property'}</h2>{editingProperty && <button type="button" className="text-link" onClick={resetPropertyForm}>Cancel edit</button>}</div>
              <div className="field-grid">
                <label className="field full"><span>Property title *</span><input value={adminForm.title} onChange={e => setAdminForm({...adminForm,title:e.target.value})} required maxLength="140" placeholder="e.g. Modern Family Home"/></label>
                <label className="field full"><span>Full address *</span><input value={adminForm.address} onChange={e => setAdminForm({...adminForm,address:e.target.value})} required maxLength="240" placeholder="Street, city, state, ZIP"/></label>
                <label className="field"><span>Monthly rent (USD)</span><input type="number" min="0" value={adminForm.rent} onChange={e => setAdminForm({...adminForm,rent:e.target.value})}/></label>
                <label className="field"><span>Bedrooms</span><input value={adminForm.beds} onChange={e => setAdminForm({...adminForm,beds:e.target.value})}/></label>
                <label className="field"><span>Bathrooms</span><input value={adminForm.baths} onChange={e => setAdminForm({...adminForm,baths:e.target.value})}/></label>
                <label className="field"><span>Area</span><input value={adminForm.area} onChange={e => setAdminForm({...adminForm,area:e.target.value})} placeholder="e.g. 1,800 sqft"/></label>
                <label className="field"><span>Status</span><select value={adminForm.status} onChange={e => setAdminForm({...adminForm,status:e.target.value})}><option>Available</option><option>Pending</option><option>Rented</option></select></label>
                <label className="field full"><span>Description</span><textarea rows="4" value={adminForm.description} onChange={e => setAdminForm({...adminForm,description:e.target.value})} placeholder="Describe the property, features and nearby amenities."/></label>
                <label className="field full"><span>Property photos (JPG, PNG, WEBP; up to 12 photos, 8 MB each) {editingProperty ? '— add more photos' : '*'}</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e => setAdminPhotos(Array.from(e.target.files || []))}/><small>{adminPhotos.length} new photo(s) selected. {editingProperty ? `${editingProperty.photos?.length || 0} existing photo(s) will be kept.` : 'At least one photo is required.'}</small></label>
              </div>
              {adminError && <p className="admin-error">{adminError}</p>}
              <button className="button button-navy" disabled={adminBusy}>{adminBusy ? 'Saving…' : editingProperty ? 'Save Changes' : 'Publish Property'} <ArrowRight size={16}/></button>
            </form>
            <div className="admin-properties"><h2>Your Listings ({properties.length})</h2>
              {properties.map(raw => { const p = normalizeProperty(raw); return <div className="admin-property-row" key={p.id}><img src={p.image} alt=""/><div><b>{p.title}</b><small>{p.address}</small></div><button title="Edit" onClick={() => startEditProperty(p)}><Pencil size={17}/></button><button title="Delete" className="delete-button" onClick={() => deleteProperty(p)}><Trash2 size={17}/></button></div> })}
              {properties.length === 0 && <p>No properties yet. Add your first listing.</p>}
              <button className="admin-logout" onClick={() => {setAdminVerified(false);setAdminPassword('');resetPropertyForm()}}>Lock Admin</button>
            </div>
          </div>}
        </section>}

        {activePage === 'contact' && <section className="contact-page section-wrap"><span className="gold-dash"/><h1>Contact HomeLife Realty</h1><p>We're here to help with your rental application and property questions.</p><div className="contact-card"><p><Phone/> (206) 555-0147</p><p><Mail/> info.homeliferealty@gmail.com</p><p><MapPin/> Seattle, Washington, United States</p><button onClick={() => goTo('apply')}>Start an Application <ArrowRight size={17}/></button></div></section>}
      </main>


      {galleryProperty && <div className="gallery-overlay" role="dialog" aria-modal="true" aria-label={`${galleryProperty.title} photo gallery`} onClick={() => setGalleryProperty(null)}>
        <div className="gallery-dialog" onClick={e => e.stopPropagation()}>
          <button className="gallery-close" onClick={() => setGalleryProperty(null)} aria-label="Close gallery"><X/></button>
          <div className="gallery-image-wrap">
            <img src={galleryProperty.photos?.[galleryIndex]?.url || galleryProperty.image} alt={`${galleryProperty.title} photo ${galleryIndex + 1}`}/>
            {galleryProperty.photos?.length > 1 && <>
              <button className="gallery-arrow gallery-prev" onClick={() => setGalleryIndex(i => (i - 1 + galleryProperty.photos.length) % galleryProperty.photos.length)} aria-label="Previous photo"><ChevronLeft/></button>
              <button className="gallery-arrow gallery-next" onClick={() => setGalleryIndex(i => (i + 1) % galleryProperty.photos.length)} aria-label="Next photo"><ChevronRight/></button>
            </>}
            <span className="gallery-count">{galleryIndex + 1} / {galleryProperty.photos?.length || 1}</span>
          </div>
          <div className="gallery-details"><div><h2>{galleryProperty.title}</h2><p>{galleryProperty.address}</p></div><button className="button button-navy" onClick={() => { const p = galleryProperty; setGalleryProperty(null); applyForProperty(p) }}>Apply Now <ArrowRight size={16}/></button></div>
          {galleryProperty.photos?.length > 1 && <div className="gallery-thumbs">{galleryProperty.photos.map((photo,index) => <button className={index===galleryIndex?'selected':''} key={photo.path || photo.url || index} onClick={() => setGalleryIndex(index)}><img src={photo.url} alt={`Thumbnail ${index+1}`}/></button>)}</div>}
        </div>
      </div>}

      <nav className="bottom-nav" aria-label="Main navigation">
        <button className={activePage === 'home' ? 'active' : ''} onClick={() => goTo('home')}><Home/><span>Home</span></button>
        <button className={activePage === 'listings' ? 'active' : ''} onClick={() => goTo('listings')}><Building2/><span>Listings</span></button>
        <button className={activePage === 'apply' ? 'active' : ''} onClick={() => goTo('apply')}><FileText/><span>Apply</span></button>
        <button className={activePage === 'contact' ? 'active' : ''} onClick={() => goTo('contact')}><Phone/><span>Contact</span></button><button className={activePage === 'admin' ? 'active' : ''} onClick={() => goTo('admin')}><LockKeyhole/><span>Admin</span></button>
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

function PropertyCard({ property, onApply, onPhotoClick }) {
  return <article className="property-card">
    <div className="property-photo">
      <button className="property-photo-open" type="button" onClick={() => onPhotoClick?.(property)} aria-label={`View photos of ${property.title}`}>
        <img src={property.image} alt={property.title}/><span className="photo-gallery-hint"><ImageIcon size={15}/> View photos</span>
      </button>
      <span className="rent-tag">{property.status || 'Available'}</span>
    </div>
    <div className="property-info"><h3>{property.title}</h3><p className="property-address"><MapPin size={17}/>{property.address}</p>
      {property.description && <p className="property-description">{property.description}</p>}
      <div className="property-features"><span><BedDouble size={18}/>{property.beds} Beds</span><span><Bath size={18}/>{property.baths} Baths</span>{property.area && <span><Home size={18}/>{property.area}</span>}</div>
      <div className="property-price-row"><p><strong>${property.rent.toLocaleString('en-US')}</strong> / month</p><button onClick={() => onApply(property)}>Apply Now <ArrowRight size={16}/></button></div>
    </div>
  </article>
}

export default App
