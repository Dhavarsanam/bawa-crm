import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams, Navigate } from 'react-router-dom'
import { useStore } from '../store.jsx'
import { PageHead, Card, Stat, DataTable, FormModal, Avatar, Badge } from '../ui.jsx'
import { MEASURES, day } from '../data.js'
import { inr, fmtDate, customerStats } from '../utils.js'

const customerFields = (c = {}) => [
  { name: 'name', label: 'Full name', required: true, value: c.name },
  { name: 'phone', label: 'Mobile', type: 'tel', required: true, value: c.phone },
  { name: 'area', label: 'Area', value: c.area },
  { name: 'birthday', label: 'Birthday', type: 'date', value: c.birthday },
  { name: 'fit', label: 'Preferred fit', options: ['Slim', 'Regular', 'Tailored'], value: c.fit },
  { name: 'size', label: 'Shirt size', options: ['S', 'M', 'L', 'XL', 'XXL'], value: c.size || 'M' },
  { name: 'notes', label: 'Style notes', type: 'textarea', col: 12, value: c.notes },
]

export function Customers() {
  const { db, add, toast } = useStore()
  const go = useNavigate()
  const [params, setParams] = useSearchParams()
  const [form, setForm] = useState(params.get('new') === '1')
  const rows = db.customers.map((c) => ({ ...c, ...customerStats(c, db.invoices) }))
  return (
    <>
      <PageHead eyebrow="Relationships" title="Customers" sub="Profiles, measurements, purchase history and loyalty."><button className="btn btn-gold" onClick={() => setForm(true)}><i className="bi bi-person-plus me-1" />New Customer</button></PageHead>
      <DataTable exportName="customers" rows={rows} onRow={(r) => go(`/customers/${r.id}`)} search={(r) => `${r.name} ${r.phone} ${r.area}`}
        filters={{ options: ['VIP', 'Loyal', 'Regular', 'Inactive'], test: (r, f) => r.segment === f }}
        columns={[
          { key: 'name', label: 'Customer', render: (r) => <div className="d-flex align-items-center gap-2"><Avatar name={r.name} /><span className="cell-two"><b>{r.name}</b><small>{r.area}</small></span></div> },
          { key: 'phone', label: 'Mobile' },
          { key: 'orders', label: 'Bills', num: true },
          { key: 'spent', label: 'Lifetime Value', num: true, render: (r) => inr(r.spent) },
          { key: 'points', label: 'Points', num: true },
          { key: 'due', label: 'Due', num: true, render: (r) => (r.due ? <span className="text-bad">{inr(r.due)}</span> : '—') },
          { key: 'last', label: 'Last Visit', render: (r) => (r.last ? fmtDate(r.last) : '—') },
          { key: 'segment', label: 'Segment', render: (r) => <Badge>{r.segment}</Badge> },
        ]} />
      {form && <FormModal title="New Customer" fields={customerFields()} onClose={() => { setForm(false); setParams({}) }}
        onSave={(v) => { add('customers', { id: `C${101 + db.customers.length}`, since: day(), points: 0, due: 0, measures: {}, ...v }); toast(`${v.name} added`) }} />}
    </>
  )
}

export function CustomerProfile() {
  const { id } = useParams()
  const { db, patch, toast } = useStore()
  const [form, setForm] = useState(null)
  const c = db.customers.find((x) => x.id === id)
  if (!c) return <Navigate to="/customers" replace />
  const s = customerStats(c, db.invoices)
  const jobs = db.alterations.filter((a) => a.customerId === c.id)
  const tier = c.points >= 800 ? 'Platinum' : c.points >= 400 ? 'Gold' : 'Silver'
  return (
    <>
      <PageHead eyebrow={<Link to="/customers">← All customers</Link>} title={c.name} sub={`${c.phone} · ${c.area || 'Area not set'} · Customer since ${fmtDate(c.since)}`}>
        <button className="btn btn-ghost" onClick={() => setForm('profile')}><i className="bi bi-pencil me-1" />Edit</button>
        {c.due > 0 && <button className="btn btn-ghost" onClick={() => setForm('pay')}>Collect Due</button>}
        <Link className="btn btn-gold" to={`/billing?customer=${c.id}`}>New Bill</Link>
      </PageHead>
      <div className="row g-3 mb-3">
        <div className="col-sm-6 col-xl-3"><Stat label="Lifetime Value" icon="gem" value={inr(s.spent)} note={`${s.segment} customer`} /></div>
        <div className="col-sm-6 col-xl-3"><Stat label="Total Bills" icon="receipt" value={s.orders} note={s.last ? `Last on ${fmtDate(s.last)}` : 'No purchases yet'} /></div>
        <div className="col-sm-6 col-xl-3"><Stat label="Loyalty Points" icon="award" value={c.points} note={`${tier} member`} /></div>
        <div className="col-sm-6 col-xl-3"><Stat label="Outstanding" icon="wallet2" value={inr(c.due)} note={c.due ? 'Payment pending' : 'All clear'} tone={c.due ? 'down' : 'up'} /></div>
      </div>
      <div className="row g-3">
        <div className="col-lg-5">
          <Card title="Measurements" sub={`Inches · ${c.fit} fit · Size ${c.size}`} action={<button className="btn btn-ghost btn-sm" onClick={() => setForm('measure')}>Update</button>}>
            <div className="measures">{MEASURES.map((m) => <div key={m}><span>{m}</span><b>{c.measures[m] || '—'}</b></div>)}</div>
            {c.notes && <div className="note"><i className="bi bi-journal-text me-2" />{c.notes}</div>}
          </Card>
          <Card title="Alterations" className="mt-3">
            {jobs.map((a) => <div key={a.id} className="list-row"><span><b>{a.work}</b><small>Due {fmtDate(a.due)}</small></span><Badge>{a.stage}</Badge></div>)}
            {!jobs.length && <div className="empty">No alteration jobs</div>}
          </Card>
        </div>
        <div className="col-lg-7">
          <Card title="Purchase History" sub="Recent bills" className="h-100">
            {s.mine.slice(0, 10).map((i) => <Link key={i.id} to={`/invoices?id=${i.id}`} className="list-row"><span className="stat-icon"><i className="bi bi-bag" /></span><span><b>{i.items.map((l) => l.name).join(', ')}</b><small>{i.id} · {fmtDate(i.date)} · {i.mode}</small></span><strong>{inr(i.total)}</strong></Link>)}
            {!s.mine.length && <div className="empty">No purchases yet</div>}
          </Card>
        </div>
      </div>
      {form === 'profile' && <FormModal title="Edit Customer" fields={customerFields(c)} onClose={() => setForm(null)} onSave={(v) => { patch('customers', c.id, v); toast('Profile updated') }} />}
      {form === 'measure' && <FormModal title="Update Measurements (inches)" fields={MEASURES.map((m) => ({ name: m, label: m, type: 'number', col: 4, value: c.measures[m] }))} onClose={() => setForm(null)} onSave={(v) => { patch('customers', c.id, { measures: v }); toast('Measurements saved') }} />}
      {form === 'pay' && <FormModal title="Collect Due" submit="Record Payment" fields={[{ name: 'amount', label: `Amount received (due ${inr(c.due)})`, type: 'number', col: 12, value: c.due, required: true }]} onClose={() => setForm(null)}
        onSave={({ amount }) => {
          const paid = Math.min(Math.max(amount, 0), c.due)
          patch('customers', c.id, { due: c.due - paid })
          if (paid === c.due) s.mine.filter((i) => i.status === 'Unpaid').forEach((i) => patch('invoices', i.id, { status: 'Paid' }))
          toast(`${inr(paid)} recorded`)
        }} />}
    </>
  )
}
