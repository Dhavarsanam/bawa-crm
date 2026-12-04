import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useStore } from '../store.jsx'
import { PageHead, Card, Stat, DataTable, FormModal, Avatar, Badge, Chips } from '../ui.jsx'
import { BarList, AreaChart } from '../charts.jsx'
import { dailySales, byCategory } from './Dashboard.jsx'
import { STAFF, CATEGORIES, day } from '../data.js'
import { inr, shortInr, fmtDate, sum, stockOf, LOW, gstIn, downloadCsv } from '../utils.js'

const status = (p) => (stockOf(p) === 0 ? 'Out' : stockOf(p) <= LOW ? 'Low' : 'In Stock')

export function Inventory() {
  const { db, add, patch, toast } = useStore()
  const [params, setParams] = useSearchParams()
  const [form, setForm] = useState(false)
  const edit = db.products.find((p) => p.id === params.get('p'))
  return (
    <>
      <PageHead eyebrow="Business" title="Inventory" sub="Size-wise stock. Select a style to adjust quantities."><button className="btn btn-gold" onClick={() => setForm(true)}>+ New Style</button></PageHead>
      <div className="row g-3 mb-3">
        <div className="col-sm-4"><Stat label="Pieces in Stock" icon="box-seam" value={sum(db.products, stockOf).toLocaleString('en-IN')} note={`${db.products.length} styles`} /></div>
        <div className="col-sm-4"><Stat label="Stock Value (cost)" icon="safe" value={shortInr(sum(db.products, (p) => p.cost * stockOf(p)))} note={`MRP ${shortInr(sum(db.products, (p) => p.price * stockOf(p)))}`} /></div>
        <div className="col-sm-4"><Stat label="Low / Out" icon="exclamation-triangle" value={db.products.filter((p) => status(p) !== 'In Stock').length} note="Reorder needed" tone="down" /></div>
      </div>
      <DataTable exportName="inventory" rows={db.products} onRow={(r) => setParams({ p: r.id })} search={(r) => `${r.name} ${r.sku} ${r.category}`}
        filters={{ options: ['In Stock', 'Low', 'Out'], test: (r, f) => status(r) === f }}
        columns={[
          { key: 'name', label: 'Style', render: (r) => <span className="cell-two"><b>{r.name}</b><small>{r.sku} · {r.brand}</small></span> },
          { key: 'category', label: 'Category' },
          { key: 'sizes', label: 'Sizes', render: (r) => <div className="size-tags">{Object.entries(r.sizes).map(([s, n]) => <span key={s} className={n === 0 ? 'zero' : ''}>{s}<b>{n}</b></span>)}</div>, csv: (r) => Object.entries(r.sizes).map((e) => e.join(':')).join(' ') },
          { key: 'price', label: 'MRP', num: true, render: (r) => inr(r.price) },
          { key: 'qty', label: 'Qty', num: true, render: stockOf, csv: stockOf },
          { key: 'status', label: 'Status', render: (r) => <Badge>{status(r)}</Badge>, csv: status },
        ]} />
      {edit && <FormModal key={edit.id} title={`Stock · ${edit.name}`} onClose={() => setParams({})}
        fields={[
          ...Object.entries(edit.sizes).map(([s, n]) => ({ name: `s_${s}`, label: `Size ${s}`, type: 'number', col: 4, value: n })),
          { name: 'price', label: 'MRP (₹)', type: 'number', col: 4, value: edit.price },
        ]}
        onSave={(v) => { patch('products', edit.id, { price: v.price, sizes: Object.fromEntries(Object.keys(edit.sizes).map((s) => [s, Math.floor(Math.max(0, v[`s_${s}`]))])) }); toast('Stock updated') }} />}
      {form && <FormModal title="New Style" onClose={() => setForm(false)}
        fields={[
          { name: 'name', label: 'Style name', col: 12, required: true },
          { name: 'category', label: 'Category', options: CATEGORIES },
          { name: 'brand', label: 'Brand', value: 'Bawa Signature' },
          { name: 'price', label: 'MRP (₹)', type: 'number', required: true },
          { name: 'cost', label: 'Cost (₹)', type: 'number', required: true },
          { name: 'qty', label: 'Opening qty per size', type: 'number', value: 5 },
          { name: 'range', label: 'Size range', options: ['S–XXL', 'Waist 30–38', 'Free size'] },
        ]}
        onSave={({ qty, range, ...v }) => {
          const id = String(8001 + db.products.length)
          const keys = range === 'S–XXL' ? ['S', 'M', 'L', 'XL', 'XXL'] : range === 'Free size' ? ['Free'] : ['30', '32', '34', '36', '38']
          add('products', { ...v, id, sku: `BM-${id}`, sizes: Object.fromEntries(keys.map((k) => [k, Math.floor(Math.max(0, qty))])) })
          toast('Style added')
        }} />}
    </>
  )
}

export function Suppliers() {
  const { db, add, patch, toast } = useStore()
  const [form, setForm] = useState(false)
  const [pay, setPay] = useState(null)
  return (
    <>
      <PageHead eyebrow="Business" title="Suppliers" sub={`Total payable ${inr(sum(db.suppliers, (s) => s.payable))}`}><button className="btn btn-gold" onClick={() => setForm(true)}>+ New Supplier</button></PageHead>
      <DataTable exportName="suppliers" rows={db.suppliers} search={(r) => `${r.name} ${r.category}`}
        columns={[
          { key: 'name', label: 'Supplier', render: (r) => <div className="d-flex align-items-center gap-2"><Avatar name={r.name} /><b>{r.name}</b></div> },
          { key: 'category', label: 'Supplies' },
          { key: 'phone', label: 'Mobile' },
          { key: 'due', label: 'Due Date', render: (r) => (r.payable ? <>{fmtDate(r.due)} {r.due < day() && <Badge>Overdue</Badge>}</> : '—') },
          { key: 'payable', label: 'Payable', num: true, render: (r) => inr(r.payable) },
          { key: 'act', label: '', render: (r) => r.payable > 0 && <button className="btn btn-ghost btn-sm" onClick={() => setPay(r)}>Record payment</button> },
        ]} />
      {pay && <FormModal title={`Payment · ${pay.name}`} submit="Record" onClose={() => setPay(null)}
        fields={[{ name: 'amount', label: `Amount paid (payable ${inr(pay.payable)})`, type: 'number', col: 12, value: pay.payable, required: true }]}
        onSave={({ amount }) => { patch('suppliers', pay.id, { payable: Math.max(0, pay.payable - Math.max(0, amount)) }); toast('Payment noted') }} />}
      {form && <FormModal title="New Supplier" onClose={() => setForm(false)}
        fields={[
          { name: 'name', label: 'Name', required: true }, { name: 'phone', label: 'Mobile', type: 'tel', required: true },
          { name: 'category', label: 'Supplies', options: CATEGORIES }, { name: 'payable', label: 'Opening payable (₹)', type: 'number', value: 0 },
          { name: 'due', label: 'Due date', type: 'date', value: day(15), required: true },
        ]}
        onSave={(v) => { add('suppliers', { id: `V${db.suppliers.length + 1}`, ...v }); toast('Supplier added') }} />}
    </>
  )
}

export function Team() {
  const { db } = useStore()
  const month = db.invoices.filter((i) => i.date > day(-30))
  return (
    <>
      <PageHead eyebrow="Business" title="Team Performance" sub="Last 30 days against monthly target." />
      <div className="row g-3">
        {STAFF.map((s) => {
          const mine = month.filter((i) => i.staffId === s.id)
          const total = sum(mine, (i) => i.total)
          const pct = Math.round((total / s.target) * 100)
          return (
            <div className="col-md-6" key={s.id}>
              <div className="panel panel-body">
                <div className="d-flex align-items-center gap-3 mb-3"><Avatar name={s.name} lg /><div><h3 className="h5 mb-0">{s.name}</h3><small className="text-secondary">{s.role}</small></div><div className="ms-auto pct">{pct}%</div></div>
                <div className="track mb-3" role="progressbar" aria-valuenow={pct} aria-label="Target achieved"><div style={{ width: `${Math.min(pct, 100)}%` }} /></div>
                <div className="mini-stats">
                  <div><span>Sales</span><b>{shortInr(total)}</b></div>
                  <div><span>Target</span><b>{shortInr(s.target)}</b></div>
                  <div><span>Bills</span><b>{mine.length}</b></div>
                  <div><span>Open leads</span><b>{db.leads.filter((l) => l.staffId === s.id && l.stage !== 'Won').length}</b></div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}

export function Reports() {
  const { db } = useStore()
  const [range, setRange] = useState('30 Days')
  const n = parseInt(range)
  const list = db.invoices.filter((i) => i.date > day(-n))
  const total = sum(list, (i) => i.total)
  const gst = sum(list, (i) => gstIn(i.items, i.discount))
  const cost = sum(list, (i) => sum(i.items, (l) => (db.products.find((p) => p.id === l.productId)?.cost || 0) * l.qty))
  const profit = total - gst - cost
  const styles = {}
  list.forEach((i) => i.items.forEach((l) => { styles[l.name] = (styles[l.name] || 0) + l.qty }))
  const exportRows = () => downloadCsv(`sales-${n}-days`, list.map((i) => ({ Invoice: i.id, Date: i.date, Amount: i.total, GST: gstIn(i.items, i.discount).toFixed(2), Payment: i.mode })))
  return (
    <>
      <PageHead eyebrow="Business" title="Reports" sub="Sales, margin, tax and product movement.">
        <Chips options={['7 Days', '30 Days', '60 Days']} value={range} onChange={setRange} />
        <button className="btn btn-ghost" onClick={exportRows}><i className="bi bi-download me-1" />Export</button>
      </PageHead>
      <div className="row g-3 mb-3">
        <div className="col-sm-6 col-xl-3"><Stat label="Net Sales" icon="cash-stack" value={shortInr(total)} note={`${list.length} bills`} /></div>
        <div className="col-sm-6 col-xl-3"><Stat label="Gross Profit" icon="graph-up" value={shortInr(profit)} note={`${total ? ((profit / (total - gst)) * 100).toFixed(1) : 0}% margin`} tone="up" /></div>
        <div className="col-sm-6 col-xl-3"><Stat label="GST Collected" icon="percent" value={shortInr(gst)} note="CGST + SGST" /></div>
        <div className="col-sm-6 col-xl-3"><Stat label="Pieces Sold" icon="bag-check" value={sum(list, (i) => sum(i.items, (l) => l.qty))} /></div>
      </div>
      <Card title="Daily Sales" className="mb-3"><AreaChart data={dailySales(db.invoices, n)} label="Daily sales" /></Card>
      <div className="row g-3">
        <div className="col-lg-4"><Card title="By Category" className="h-100"><BarList data={byCategory(list)} /></Card></div>
        <div className="col-lg-4"><Card title="Best Sellers" sub="Pieces" className="h-100"><BarList format={(v) => `${v} pcs`} data={Object.entries(styles).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 7)} /></Card></div>
        <div className="col-lg-4"><Card title="Payment Modes" className="h-100"><BarList data={['UPI', 'Cash', 'Card', 'Credit'].map((m) => ({ label: m, value: sum(list.filter((i) => i.mode === m), (i) => i.total) }))} /></Card></div>
      </div>
    </>
  )
}

export function Settings() {
  const { db, setShop, toast, theme, setTheme, reset } = useStore()
  const [edit, setEdit] = useState(false)
  const shop = db.shop || {}
  const [confirm, setConfirm] = useState(false)
  return (
    <>
      <PageHead eyebrow="Business" title="Settings" sub="Workspace preferences." />
      <div className="row g-3">
        <div className="col-lg-6"><Card title="Appearance" className="h-100"><Chips options={['light', 'dark']} value={theme} onChange={setTheme} /></Card></div>
        <div className="col-lg-6"><Card title="Billing Rules" className="h-100"><p className="mb-1">MRP is tax inclusive.</p><p className="mb-1">GST 5% up to ₹2,500 per piece, 18% above.</p><p className="mb-0">1 loyalty point for every ₹100 spent.</p></Card></div>
        <div className="col-12"><Card title="Shop Details" sub="Printed on every invoice" action={<button className="btn btn-ghost btn-sm" onClick={() => setEdit(true)}>Edit</button>}>
          <p className="mb-1">Address: {shop.address || 'Not set'}</p><p className="mb-1">Phone: {shop.phone || 'Not set'}</p><p className="mb-0">GSTIN: {shop.gstin || 'Not set'}</p>
        </Card></div>
        <div className="col-12"><Card title="Demo Data" sub="Everything is stored in this browser only">
          {confirm
            ? <><span className="me-3">This discards all your changes. Continue?</span><button className="btn btn-danger btn-sm me-2" onClick={() => { reset(); setConfirm(false) }}>Yes, reset</button><button className="btn btn-ghost btn-sm" onClick={() => setConfirm(false)}>Cancel</button></>
            : <button className="btn btn-ghost" onClick={() => setConfirm(true)}><i className="bi bi-arrow-counterclockwise me-1" />Reset sample data</button>}
        </Card></div>
      </div>
      {edit && <FormModal title="Shop Details" onClose={() => setEdit(false)}
        fields={[
          { name: 'address', label: 'Address', type: 'textarea', col: 12, value: shop.address },
          { name: 'phone', label: 'Phone', type: 'tel', value: shop.phone },
          { name: 'gstin', label: 'GSTIN', value: shop.gstin },
        ]}
        onSave={(v) => { setShop(v); toast('Shop details saved') }} />}
    </>
  )
}
