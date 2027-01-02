import { useEffect, useState } from 'react'
import { ArrowLeft, Plus, Pencil, Trash2, LogOut, Home, LockKeyhole } from 'lucide-react'

const blank = { title: '', address: '', beds: '2', baths: '1', sqft: '', rent: '', image: '', status: 'available', description: '' }
async function api(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`)
  return data
}

export default function AdminPanel() {
  const [authenticated, setAuthenticated] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [items, setItems] = useState([])
  const [draft, setDraft] = useState(blank)
  const [editing, setEditing] = useState(null)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  async function refresh() { const data = await api('/api/admin/properties'); setItems(data.properties || []) }
  useEffect(() => { if (authenticated) refresh().catch(e => setNotice(e.message)) }, [authenticated])
  async function login(e) { e.preventDefault(); setBusy(true); setNotice(''); try { await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ email, password }) }); setAuthenticated(true); setPassword('') } catch (e) { setNotice(e.message) } finally { setBusy(false) } }
  async function save(e) { e.preventDefault(); setBusy(true); setNotice(''); try { if (editing) await api(`/api/admin/properties/${editing}`, { method: 'PUT', body: JSON.stringify(draft) }); else await api('/api/admin/properties', { method: 'POST', body: JSON.stringify(draft) }); setDraft(blank); setEditing(null); await refresh(); setNotice('Property saved successfully.') } catch (e) { setNotice(e.message) } finally { setBusy(false) } }
  async function remove(id) { if (!window.confirm('Delete this property listing?')) return; try { await api(`/api/admin/properties/${id}`, { method: 'DELETE' }); await refresh(); setNotice('Property deleted.') } catch (e) { setNotice(e.message) } }
  async function logout() { try { await api('/api/admin/logout', { method: 'POST' }) } catch {} setAuthenticated(false); setItems([]) }
  return <main className="admin-page"><header className="admin-top"><a href="/"><Home/> HomeLife Realty</a><a href="/" className="admin-back"><ArrowLeft size={16}/> View website</a></header><div className="admin-wrap">
    {!authenticated ? <form className="admin-login" onSubmit={login}><div className="admin-lock"><LockKeyhole/></div><span className="listing-kicker">HOMELIFE REALTY</span><h1>Admin sign in</h1><p>Sign in to manage rental property listings.</p>{notice && <div className="admin-notice">{notice}</div>}<label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="username"/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required autoComplete="current-password"/></label><button className="admin-primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button><small>Access is verified by the server; credentials are not stored in this page.</small></form> : <><div className="admin-heading"><div><span className="listing-kicker">PROPERTY MANAGEMENT</span><h1>Admin dashboard</h1><p>Add, edit, publish or remove rental listings.</p></div><button className="admin-logout" onClick={logout}><LogOut size={16}/> Sign out</button></div>{notice && <div className="admin-notice">{notice}</div>}<div className="admin-columns"><form className="admin-editor" onSubmit={save}><h2>{editing ? 'Edit property' : 'Add a property'}</h2>{[['title','Property title'],['address','Property address'],['rent','Monthly rent (USD)'],['beds','Bedrooms'],['baths','Bathrooms'],['sqft','Square feet'],['image','Image URL']].map(([key,label])=><label key={key}>{label}<input value={draft[key]} onChange={e=>setDraft({...draft,[key]:e.target.value})} required={['title','address','rent'].includes(key)} /></label>)}<label>Status<select value={draft.status} onChange={e=>setDraft({...draft,status:e.target.value})}><option value="available">Available</option><option value="pending">Pending</option><option value="rented">Rented</option></select></label><label>Description<textarea value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label><button className="admin-primary" disabled={busy}><Plus size={16}/>{editing ? 'Update listing' : 'Publish listing'}</button>{editing && <button type="button" className="admin-cancel" onClick={()=>{setEditing(null);setDraft(blank)}}>Cancel edit</button>}</form><section className="admin-list"><h2>Property listings ({items.length})</h2>{items.length ? items.map(p=><article className="admin-item" key={p.id}><div><b>{p.title}</b><span>{p.address}</span><small>${Number(p.rent || 0).toLocaleString()} / month · {p.status || 'available'}</small></div><button onClick={()=>{setEditing(p.id);setDraft({...blank,...p})}} aria-label="Edit listing"><Pencil size={17}/></button><button onClick={()=>remove(p.id)} aria-label="Delete listing"><Trash2 size={17}/></button></article>) : <p>No listings yet. Add your first property.</p>}</section></div></>}</div></main>
}
