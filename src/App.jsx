import { useMemo, useState } from 'react'
import {
  ArrowRight, Check, ChevronDown, ClipboardList, FileText, Home, KeyRound,
  Mail, MapPin, Menu, Phone, ShieldCheck, UploadCloud, X, BedDouble, Bath,
  Building2, CalendarDays, CircleDollarSign, Clock3, CreditCard, UserRound
} from 'lucide-react'

const properties = [
  { address: 'Enter the property address below', beds: 'Select', baths: 'Select' },
]

const initial = {
  fullName: '', email: '', phone: '', currentAddress: '', propertyAddress: '',
  bedrooms: '1', bathrooms: '1', creditScore: 'Not sure', monthlyIncome: '',
  employment: 'Employed', moveDate: '', notes: ''
}

function App() {
  const [form, setForm] = useState(initial)
  const [files, setFiles] = useState([])
  const [menuOpen, setMenuOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [applicationId, setApplicationId] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [questionForm, setQuestionForm] = useState({ fullName: '', phone: '', email: '', propertyAddress: '', question: '' })
  const [questionBusy, setQuestionBusy] = useState(false)
  const [questionNotice, setQuestionNotice] = useState('')

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })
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
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Unable to start checkout.')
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

  async function submitQuestion(e) {
    e.preventDefault()
    setQuestionBusy(true)
    setQuestionNotice('')
    try {
      const response = await fetch('/api/ask-question', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(questionForm)
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not submit your question.')
      setQuestionNotice('Thank you. Your question has been saved successfully.')
      setQuestionForm({ fullName: '', phone: '', email: '', propertyAddress: '', question: '' })
    } catch (err) {
      setQuestionNotice(err.message || 'Something went wrong. Please try again.')
    } finally {
      setQuestionBusy(false)
    }
  }

  const params = new URLSearchParams(window.location.search)
  const paid = params.get('payment') === 'success'
  const cancelled = params.get('payment') === 'cancelled'

  return (
    <div className="site-shell">
      <div className="topline"><div className="container topline-inner"><span>Thoughtful rentals. A better way home.</span><span className="top-contact"><Phone size={13}/> (206) 555-0147 <i/> <Mail size={13}/> propertymanagement.us78@gmail.com</span></div></div>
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
            <a className="nav-cta" href="#apply" onClick={() => setMenuOpen(false)}>Apply now <ArrowRight size={15}/></a>
          </nav>
        </div>
      </header>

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

        <section className="trust-strip">
          <div className="container trust-grid">
            <div><ShieldCheck/><span><b>Simple process</b><small>Clear steps from start to finish</small></span></div>
            <div><Clock3/><span><b>Apply on your time</b><small>Complete online, no login needed</small></span></div>
            <div><CreditCard/><span><b>Secure payment</b><small>$9 application fee via checkout</small></span></div>
          </div>
        </section>

        <section className="intro section" id="about">
          <div className="container intro-grid">
            <div><div className="eyebrow">WELCOME TO HOMELIFE REALTY</div><h2>Moving forward<br/>should feel <em>simple.</em></h2></div>
            <div className="intro-copy"><p>Finding a home is a meaningful step. Our application is designed to make the first part feel more manageable: share a few details, tell us what you're looking for, and complete the application fee securely.</p><a className="text-link" href="#apply">Begin your application <ArrowRight size={16}/></a></div>
          </div>
        </section>

        {/* Updated How It Works section */}
        <section className="process section" id="process">
          <div className="container">
            <div className="process-heading">
              <div className="process-ornament" aria-hidden="true">
                <span/>
                <Home size={42}/>
                <span/>
              </div>
              <h2>How It Works – Your Journey to a New Home</h2>
              <p>Our simple, transparent rental process makes finding and securing your next home easy.</p>
            </div>

            <div className="steps">
              <article className="process-card">
                <div className="process-image-wrap">
                  <img src="https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=900&q=85" alt="Rental application documents on a desk"/>
                  <span className="step-number">01</span>
                </div>
                <div className="process-card-content">
                  <ClipboardList className="process-card-icon"/>
                  <h3>Submit Your Application</h3>
                  <p>Complete your rental application with your personal and housing details.</p>
                  <span className="card-gold-rule"/>
                </div>
              </article>

              <article className="process-card">
                <div className="process-image-wrap">
                  <img src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85" alt="Bright modern home interior during a property tour"/>
                  <span className="step-number">02</span>
                </div>
                <div className="process-card-content">
                  <Home className="process-card-icon"/>
                  <h3>Schedule a Property Tour</h3>
                  <p>Explore your preferred property and experience your potential new home.</p>
                  <span className="card-gold-rule"/>
                </div>
              </article>

              <article className="process-card">
                <div className="process-image-wrap">
                  <img src="https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=900&q=85" alt="Documents being reviewed at a desk"/>
                  <span className="step-number">03</span>
                </div>
                <div className="process-card-content">
                  <ShieldCheck className="process-card-icon"/>
                  <h3>Screening &amp; Credit Check</h3>
                  <p>Our team reviews your application and conducts the required screening with your authorization.</p>
                  <span className="card-gold-rule"/>
                </div>
              </article>

              <article className="process-card">
                <div className="process-image-wrap">
                  <img src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=900&q=85" alt="Modern home representing the next step toward move-in"/>
                  <span className="step-number">04</span>
                </div>
                <div className="process-card-content">
                  <KeyRound className="process-card-icon"/>
                  <h3>Property Booking</h3>
                  <p>Once approved, complete the booking process and take the next step toward your new home.</p>
                  <span className="card-gold-rule"/>
                </div>
              </article>
            </div>

            <div className="process-bottom">
              <h2>Your New Home Is Just Four Steps Away.</h2>
              <p>We make renting simple, transparent, and convenient from application to move-in.</p>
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
              <div className="fee-card"><small>APPLICATION FEE</small><strong>$9<span>.00</span></strong><small>One-time fee per application</small></div>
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
                  <label className="field full"><span>Property address or listing <b>*</b></span><input name="propertyAddress" value={form.propertyAddress} onChange={update} placeholder="Enter the property address you are applying for" required maxLength="240"/></label>
                  {form.propertyAddress.trim() && <div className="property-map field full"><span>Property location preview</span><iframe title="Property location map" src={`https://maps.google.com/maps?q=${encodeURIComponent(form.propertyAddress)}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen/><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(form.propertyAddress)}`} target="_blank" rel="noreferrer">Open this location in Google Maps <ArrowRight size={14}/></a></div>}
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

                <label className="consent"><input type="checkbox" checked={agreed} onChange={e=>setAgreed(e.target.checked)}/><span>I confirm the information provided is accurate to the best of my knowledge. I understand the $9 application fee and will review the applicable terms before payment. <b>*</b></span></label>
                <div className="submit-row"><div><strong>$9.00</strong><small>Secure payment on next step</small></div><button className="button button-navy" type="submit" disabled={busy}>{busy?'Please wait…':'Continue to payment'} <ArrowRight size={17}/></button></div>
                <p className="secure-caption"><ShieldCheck size={14}/> Card details are entered on Stripe-hosted checkout, not on this website.</p>
              </form>
            </div>
          </div>
        </section>

        <section className="ask-section section" id="ask-question">
          <div className="container ask-layout">
            <div className="ask-intro"><div className="eyebrow">WE ARE HERE TO HELP</div><h2>Ask a question<br/><em>about a property.</em></h2><p>Need more information before applying? Send us your question and our team can follow up using the contact details you provide.</p></div>
            <div className="ask-panel">
              <h3>Property inquiry</h3>
              {questionNotice && <div className={questionNotice.startsWith('Thank you') ? 'notice success' : 'notice'}>{questionNotice}</div>}
              <form onSubmit={submitQuestion}>
                <div className="field-grid">
                  <label className="field full"><span>Full name <b>*</b></span><input value={questionForm.fullName} onChange={e=>setQuestionForm({...questionForm,fullName:e.target.value})} required maxLength="120" placeholder="Your name"/></label>
                  <label className="field"><span>Phone number <b>*</b></span><input type="tel" value={questionForm.phone} onChange={e=>setQuestionForm({...questionForm,phone:e.target.value})} required maxLength="30" placeholder="Your phone number"/></label>
                  <label className="field"><span>Email address <b>*</b></span><input type="email" value={questionForm.email} onChange={e=>setQuestionForm({...questionForm,email:e.target.value})} required maxLength="180" placeholder="you@example.com"/></label>
                  <label className="field full"><span>Property address <b>*</b></span><input value={questionForm.propertyAddress} onChange={e=>setQuestionForm({...questionForm,propertyAddress:e.target.value})} required maxLength="240" placeholder="Which property is your question about?"/></label>
                  <label className="field full"><span>Your question <b>*</b></span><textarea value={questionForm.question} onChange={e=>setQuestionForm({...questionForm,question:e.target.value})} required maxLength="2000" rows="5" placeholder="Type your question here..."/></label>
                </div>
                <div className="ask-submit"><button className="button button-navy" type="submit" disabled={questionBusy}>{questionBusy ? 'Submitting…' : 'Submit question'} <ArrowRight size={17}/></button><small>Your question will be securely saved for our team. No email notification is sent.</small></div>
              </form>
            </div>
          </div>
        </section>

        <section className="faq section" id="faq"><div className="container faq-layout"><div><div className="eyebrow">GOOD TO KNOW</div><h2>A few helpful<br/><em>answers.</em></h2></div><div className="faq-items">
          <details><summary>Do I need to create an account? <ChevronDown/></summary><p>No. You can complete the rental application without creating an account or logging in.</p></details>
          <details><summary>Do I have to upload my ID and income proof now? <ChevronDown/></summary><p>No. Uploading documents is optional at this stage. You may bring hard copies or digital copies to your property tour or appointment if requested.</p></details>
          <details><summary>How is the $9 fee paid? <ChevronDown/></summary><p>When Stripe is configured, you will be redirected to Stripe-hosted checkout to pay the $9 application fee. Card details are not collected by this website.</p></details>
          <details><summary>Does submitting an application guarantee a home? <ChevronDown/></summary><p>No. An application is a request for consideration and does not guarantee approval, a showing, or a lease.</p></details>
        </div></div></section>
      </main>

      <footer className="footer"><div className="container footer-main"><div className="brand footer-brand"><span className="brand-mark"><Home size={22}/></span><span><strong>HomeLife</strong><small>REALTY</small></span></div><p>A thoughtful start to finding your next place.</p><div className="footer-contact"><span><MapPin/> Seattle, Washington, USA</span><span><Phone/> (206) 555-0147</span><span><Mail/> propertymanagement.us78@gmail.com</span></div></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} HomeLife Realty. All rights reserved.</span><span>Rental application · Privacy · Terms</span></div></footer>
    </div>
  )
}

export default App
