import { useEffect, useState } from 'react'
import { BedDouble, Bath, MapPin, ArrowRight, Heart, Home } from 'lucide-react'

const demoListings = [
  { id: 'demo-1', title: 'Modern 3BR Rental Home', address: 'Seattle, Washington', beds: 3, baths: 2, sqft: 1800, rent: 2500, image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=85', status: 'available' },
]

export default function PropertyShowcase() {
  const [listings, setListings] = useState(demoListings)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    let active = true
    fetch('/api/properties').then(r => { if (!r.ok) throw new Error('Listings API unavailable'); return r.json() })
      .then(data => { if (active && Array.isArray(data.properties)) setListings(data.properties) })
      .catch(() => {}).finally(() => { if (active) setLoaded(true) })
    return () => { active = false }
  }, [])
  const visible = listings.filter(item => (item.status || 'available') === 'available')
  return <section className="listing-section" id="listings">
    <div className="listing-wrap">
      <div className="listing-heading"><div><span className="listing-kicker">FIND YOUR NEXT CHAPTER</span><h2>Available Rental Properties</h2></div><a href="#apply">View All <ArrowRight size={17}/></a></div>
      {!visible.length ? <p className="listing-empty">New homes are coming soon. Please check back shortly.</p> : <div className="listing-grid">{visible.map(p => <article className="property-card" key={p.id}>
        <div className="property-image"><img src={p.image || demoListings[0].image} alt={p.title || 'Rental property'}/><span>For Rent</span><button aria-label="Save property" type="button"><Heart/></button></div>
        <div className="property-body"><h3>{p.title}</h3><p className="property-address"><MapPin size={17}/>{p.address}</p><div className="property-facts"><span><BedDouble/>{p.beds} Beds</span><span><Bath/>{p.baths} Baths</span>{p.sqft && <span><Home/>{Number(p.sqft).toLocaleString()} sqft</span>}</div><div className="property-price"><strong>${Number(p.rent || 0).toLocaleString()}</strong><span>/ month</span><a href={`#apply?property=${encodeURIComponent(p.address || p.title || '')}`}>Apply Now <ArrowRight size={16}/></a></div></div>
      </article>)}</div>}
      <div className="listing-assurance"><span className="assurance-pin"><MapPin/></span><div><b>Prime Location</b><p>Find a rental that fits your lifestyle and daily commute.</p></div><a href="#listings">View on Map <ArrowRight size={15}/></a></div>
      {!loaded && <span className="listing-loading">Loading latest listings…</span>}
    </div>
  </section>
}
