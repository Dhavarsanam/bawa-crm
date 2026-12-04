import { useState, useCallback } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useStore } from '../store.jsx'
import { PageHead, Card, Chips, DataTable, FormModal, Badge } from '../ui.jsx'
import { STAFF, CATEGORIES, ALT_STAGES, day } from '../data.js'
import { inr, fmtDate, gstIn, sum } from '../utils.js'
import InvoiceModal from '../Invoice.jsx'

export function Billing() {
  const { db, user, add, createInvoice, toast } = useStore()
  const [newCust, setNewCust] = useState(false)
  const [params] = useSearchParams()
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')
  const [cart, setCart] = useState([])
  const [customerId, setCustomer] = useState(params.get('customer') || '')
  const [staffId, setStaff] = useState(user.id)
  const [discount, setDiscount] = useState(0)
  const [mode, setMode] = useState('UPI')
  const [usePoints, setUsePoints] = useState(false)
  const [bill, setBill] = useState(null)

  const list = db.products.filter((p) => (cat === 'All' || p.category === cat) && `${p.name} ${p.sku}`.toLowerCase().includes(q.toLowerCase()))
  const inCart = (pid, size) => cart.find((l) => l.productId === pid && l.size === size)?.qty || 0
  const stockFor = (l) => db.products.find((p) => p.id === l.productId)?.sizes[l.size] || 0
  const same = (a, b) => a.productId === b.productId && a.size === b.size

  const addItem = (p, size) => setCart((c) => {
    const line = { productId: p.id, name: p.name, category: p.category, size, qty: 1, price: p.price }
    const found = c.find((l) => same(l, line))
    if ((found?.qty || 0) >= p.sizes[size]) return c
    return found ? c.map((l) => (same(l, line) ? { ...l, qty: l.qty + 1 } : l)) : [...c, line]
  })
  const setQty = (line, qty) => setCart((c) => (qty <= 0 ? c.filter((l) => !same(l, line)) : c.map((l) => (same(l, line) ? { ...l, qty: Math.min(qty, stockFor(l)) } : l))))

  const subtotal = sum(cart, (l) => l.price * l.qty)
  const off = Math.round((subtotal * discount) / 100)
  const total = subtotal - off
  const points = db.customers.find((c) => c.id === customerId)?.points || 0
  const redeemed = usePoints ? Math.min(points, total) : 0
  const payable = total - redeemed

  const checkout = () => {
    const inv = createInvoice({ customerId, staffId, items: cart, discount, total, mode, redeemed })
    setUsePoints(false)
    setBill(inv); setCart([]); setDiscount(0); setCustomer(''); setMode('UPI')
    toast(`Bill ${inv.id} saved`)
  }
  const close = useCallback(() => setBill(null), [])

  return (
    <>
      <PageHead eyebrow="Sales" title="New Bill" sub="Tap a size to add it to the bill." />
      <div className="row g-3">
        <div className="col-xl-8">
          <div className="d-flex flex-wrap gap-2 mb-3 align-items-center">
            <div className="search-box"><i className="bi bi-search" /><input aria-label="Search products" placeholder="Search style or SKU…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <Chips options={['All', ...CATEGORIES]} value={cat} onChange={setCat} />
          </div>
          <div className="row g-3">
            {list.map((p) => (
              <div className="col-sm-6 col-xxl-4" key={p.id}>
                <div className="panel product h-100">
                  <div className="d-flex justify-content-between"><small>{p.brand}</small><small>{p.sku}</small></div>
                  <h3>{p.name}</h3>
                  <div className="price">{inr(p.price)}</div>
                  <div className="sizes">
                    {Object.entries(p.sizes).map(([s, n]) => (
                      <button key={s} disabled={n - inCart(p.id, s) <= 0} title={`${n} in stock`} aria-label={`Add ${p.name} size ${s}`} onClick={() => addItem(p, s)}>{s}<span>{n - inCart(p.id, s)}</span></button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
            {!list.length && <div className="empty">No products match</div>}
          </div>
        </div>
        <div className="col-xl-4">
          <div id="current-bill">
          <Card title="Current Bill" sub={`${sum(cart, (l) => l.qty)} pieces`} className="sticky-bill">
            <label className="form-label" htmlFor="cust">Customer</label>
            <select id="cust" className="form-select mb-2" value={customerId} onChange={(e) => { setCustomer(e.target.value); setUsePoints(false) }}>
              <option value="">Select customer…</option>
              {db.customers.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.phone}</option>)}
            </select>
            <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setNewCust(true)}>+ Add new customer</button>
            <label className="form-label mt-3 d-block" htmlFor="staff">Salesperson</label>
            <select id="staff" className="form-select" value={staffId} onChange={(e) => setStaff(e.target.value)}>{STAFF.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
            <div className="cart">
              {cart.map((l) => (
                <div className="cart-line" key={l.productId + l.size}>
                  <span><b>{l.name}</b><small>Size {l.size} · {inr(l.price)}</small></span>
                  <div className="stepper">
                    <button aria-label="Decrease quantity" onClick={() => setQty(l, l.qty - 1)}>−</button><span>{l.qty}</span>
                    <button aria-label="Increase quantity" disabled={l.qty >= stockFor(l)} onClick={() => setQty(l, l.qty + 1)}>+</button>
                  </div>
                </div>
              ))}
              {!cart.length && <div className="empty"><i className="bi bi-bag" />Bill is empty</div>}
            </div>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span>Discount %</span>
              <input aria-label="Discount percent" type="number" min="0" max="50" className="form-control form-control-sm text-end" style={{ width: 80 }} value={discount} onChange={(e) => setDiscount(Math.max(0, Math.min(50, Number(e.target.value))))} />
            </div>
            <div className="totals">
              <div><span>Subtotal</span><span>{inr(subtotal)}</span></div>
              <div><span>Discount</span><span>− {inr(off)}</span></div>
              <div><span>GST (included)</span><span>{inr(gstIn(cart, discount))}</span></div>
              {redeemed > 0 && <div><span>Points redeemed</span><span>− {inr(redeemed)}</span></div>}
              <div className="grand"><span>Total</span><span>{inr(payable)}</span></div>
            </div>
            {points > 0 && (
              <div className="form-check mb-3">
                <input className="form-check-input" type="checkbox" id="redeem" checked={usePoints} onChange={(e) => setUsePoints(e.target.checked)} />
                <label className="form-check-label" htmlFor="redeem">Redeem loyalty points ({points} available, 1 point = ₹1)</label>
              </div>
            )}
            <Chips options={['UPI', 'Cash', 'Card', 'Credit']} value={mode} onChange={setMode} />
            <button className="btn btn-gold w-100 mt-3 py-2" disabled={!cart.length || !customerId} onClick={checkout}>Complete Bill · {inr(payable)}</button>
            {cart.length > 0 && !customerId && <small className="text-secondary d-block mt-2 text-center">Select a customer to continue</small>}
          </Card>
          </div>
        </div>
      </div>
      {cart.length > 0 && (
        <button className="btn btn-gold bill-bar d-xl-none" onClick={() => document.getElementById('current-bill').scrollIntoView({ behavior: 'smooth' })}>
          <span><i className="bi bi-bag me-2" />Qty {sum(cart, (l) => l.qty)} · {inr(payable)}</span><span>View bill <i className="bi bi-arrow-down" /></span>
        </button>
      )}
      {newCust && <FormModal title="New Customer" onClose={() => setNewCust(false)}
        fields={[
          { name: 'name', label: 'Full name', required: true },
          { name: 'phone', label: 'Mobile', type: 'tel', required: true },
          { name: 'area', label: 'Area', col: 12 },
        ]}
        onSave={(v) => {
          const id = `C${101 + db.customers.length}`
          add('customers', { id, since: day(), birthday: '', points: 0, due: 0, measures: {}, fit: 'Regular', size: 'M', notes: '', ...v })
          setCustomer(id)
          toast(`${v.name} added`)
        }} />}
      {bill && <InvoiceModal invoice={bill} onClose={close} />}
    </>
  )
}

export function Invoices() {
  const { db } = useStore()
  const [params, setParams] = useSearchParams()
  const rows = [...db.invoices, ...(db.cancelled || [])].sort((a, b) => Number(b.id.slice(3)) - Number(a.id.slice(3)))
  const open = rows.find((i) => i.id === params.get('id'))
  const name = (id) => db.customers.find((c) => c.id === id)?.name || ''
  const pieces = (r) => sum(r.items, (l) => l.qty)
  return (
    <>
      <PageHead eyebrow="Sales" title="Invoices" sub="Every bill raised at the counter. Select a row to view or print."><Link to="/billing" className="btn btn-gold">New Bill</Link></PageHead>
      <DataTable exportName="invoices" rows={rows} onRow={(r) => setParams({ id: r.id })}
        search={(r) => `${r.id} ${name(r.customerId)}`} filters={{ options: ['Paid', 'Unpaid', 'Returned', 'Cancelled'], test: (r, f) => r.status === f }}
        columns={[
          { key: 'id', label: 'Invoice', render: (r) => <b>{r.id}</b> },
          { key: 'customer', label: 'Customer', render: (r) => name(r.customerId), csv: (r) => name(r.customerId) },
          { key: 'date', label: 'Date', render: (r) => fmtDate(r.date) },
          { key: 'pieces', label: 'Pieces', num: true, render: pieces, csv: pieces },
          { key: 'mode', label: 'Payment' },
          { key: 'total', label: 'Amount', num: true, render: (r) => inr(r.total) },
          { key: 'status', label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
        ]} />
      {open && <InvoiceModal invoice={open} onClose={() => setParams({})} />}
    </>
  )
}

export function Alterations() {
  const { db, add, patch, toast } = useStore()
  const [form, setForm] = useState(false)
  const name = (id) => db.customers.find((c) => c.id === id)?.name || ''
  return (
    <>
      <PageHead eyebrow="Tailoring" title="Alterations" sub="Track every garment from receipt to delivery."><button className="btn btn-gold" onClick={() => setForm(true)}>+ New Job</button></PageHead>
      <div className="board board-4">
        {ALT_STAGES.map((stage, i) => {
          const jobs = db.alterations.filter((a) => a.stage === stage)
          return (
            <div className="lane" key={stage}>
              <header>{stage}<span>{jobs.length}</span></header>
              {jobs.map((a) => (
                <article key={a.id} className="ticket">
                  <div className="d-flex justify-content-between"><small>{a.id}</small>{stage !== 'Delivered' && a.due < day() && <Badge>Overdue</Badge>}</div>
                  <b>{name(a.customerId)}</b>
                  <p>{a.work}</p>
                  <div className="d-flex justify-content-between"><small><i className="bi bi-calendar3 me-1" />{fmtDate(a.due)}</small><strong>{inr(a.charge)}</strong></div>
                  {i < ALT_STAGES.length - 1 && <button className="btn btn-ghost btn-sm w-100 mt-2" onClick={() => { patch('alterations', a.id, { stage: ALT_STAGES[i + 1] }); toast(`${a.id} moved to ${ALT_STAGES[i + 1]}`) }}>Move to {ALT_STAGES[i + 1]} →</button>}
                </article>
              ))}
              {!jobs.length && <div className="empty">Nothing here</div>}
            </div>
          )
        })}
      </div>
      {form && <FormModal title="New Alteration Job" onClose={() => setForm(false)}
        fields={[
          { name: 'customerId', label: 'Customer', col: 12, options: db.customers.map((c) => ({ value: c.id, label: c.name })) },
          { name: 'work', label: 'Work required', col: 12, required: true },
          { name: 'due', label: 'Delivery date', type: 'date', value: day(2), required: true },
          { name: 'charge', label: 'Charge (₹)', type: 'number', value: 150 },
        ]}
        onSave={(v) => { add('alterations', { id: `A${201 + db.alterations.length}`, stage: 'Received', ...v }); toast('Job created') }} />}
    </>
  )
}
