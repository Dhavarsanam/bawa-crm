import { useState } from 'react'
import { useStore } from '../store.jsx'
import { STAFF } from '../data.js'
import { Brand } from '../Layout.jsx'
import { Avatar } from '../ui.jsx'

export default function Login() {
  const { db, setUser } = useStore()
  const [pick, setPick] = useState(STAFF[0].id)
  const enter = (e) => { e.preventDefault(); setUser(STAFF.find((s) => s.id === pick)) }
  return (
    <div className="login">
      <div className="login-hero">
        <Brand />
        <div>
          <div className="eyebrow">Gentlemen's wardrobe, managed</div>
          <h1>Know every customer.<br />Fit every one <em>perfectly.</em></h1>
          <p>Billing, measurements, alterations, follow-ups and loyalty for your menswear store, in one place.</p>
        </div>
        <div className="hero-stats">
          <div><b>{db.customers.length}</b><span>Customers</span></div>
          <div><b>{db.products.length}</b><span>Styles</span></div>
          <div><b>{db.invoices.length}</b><span>Bills</span></div>
        </div>
      </div>
      <div className="login-form">
        <form onSubmit={enter}>
          <h2>Welcome back</h2>
          <p className="text-secondary">Choose your profile to open the demo workspace.</p>
          {STAFF.map((s) => (
            <label key={s.id} className={`profile ${pick === s.id ? 'active' : ''}`}>
              <input type="radio" name="staff" value={s.id} checked={pick === s.id} onChange={() => setPick(s.id)} />
              <Avatar name={s.name} />
              <span><b>{s.name}</b><small>{s.role}</small></span>
              <i className="bi bi-check-circle-fill" />
            </label>
          ))}
          <button className="btn btn-gold w-100 mt-3 py-2">Enter Dashboard <i className="bi bi-arrow-right ms-1" /></button>
          <small className="d-block text-center text-secondary mt-3">Sample data only. Changes are saved in this browser.</small>
        </form>
      </div>
    </div>
  )
}
