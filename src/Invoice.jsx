import { useState } from 'react'
import { useStore } from './store.jsx'
import { Modal, Badge, Chips } from './ui.jsx'
import { inr, fmtDate, gstIn, sum, billTotal } from './utils.js'

const whatsappLink = (inv, c) => {
  const digits = (c.phone || '').replace(/\D/g, '')
  const phone = digits.length === 10 ? `91${digits}` : digits
  const lines = inv.items.map((l) => `• ${l.name} (${l.size}) x${l.qty} - ${inr(l.price * l.qty)}`)
  const text = [`*BAWA MENSWEAR*`, `Bill ${inv.id} · ${fmtDate(inv.date)}`, '', ...lines, '', `*Total: ${inr(inv.total)}*`, inv.redeemed ? `Points redeemed: ${inr(inv.redeemed)}` : null, `Thank you, ${c.name}. Visit again!`]
    .filter((x) => x !== null).join('\n')
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
}

export default function InvoiceModal({ invoice, onClose }) {
  const { db } = useStore()
  const [view, setView] = useState('bill')
  // Read the live copy so returns and exchanges show immediately.
  const cancelled = (db.cancelled || []).find((i) => i.id === invoice.id)
  const inv = cancelled || db.invoices.find((i) => i.id === invoice.id) || invoice
  const c = db.customers.find((x) => x.id === inv.customerId)
  const shop = db.shop || {}
  const gst = gstIn(inv.items, inv.discount)
  const gross = sum(inv.items, (l) => l.price * l.qty)
  const editable = !cancelled && inv.items.length > 0

  return (
    <Modal title={`Invoice ${inv.id}`} onClose={onClose} wide>
      {view === 'change' && <ChangeForm invoice={inv} onDone={() => setView('bill')} />}
      {view === 'cancel' && <CancelForm invoice={inv} onDone={() => setView('bill')} />}
      {view === 'bill' && (
        <>
          <div className="invoice printable">
            <div className="d-flex justify-content-between flex-wrap gap-3 mb-3">
              <div>
                <h3>BAWA MENSWEAR</h3>
                {shop.address && <small className="d-block">{shop.address}</small>}
                {shop.phone && <small className="d-block">Phone: {shop.phone}</small>}
                {shop.gstin && <small className="d-block">GSTIN: {shop.gstin}</small>}
                <small>{cancelled ? 'Cancelled Bill' : 'Tax Invoice'} {inv.id} · {fmtDate(inv.date)}</small>
              </div>
              <div className="text-sm-end"><b>{c?.name}</b><br /><small>{c?.phone}{c?.area ? ` · ${c.area}` : ''}</small></div>
            </div>
            <div className="table-responsive">
              <table className="table data-table invoice-table">
                <thead><tr><th>Item</th><th>Size</th><th className="text-end">Qty</th><th className="text-end">Rate</th><th className="text-end">Amount</th></tr></thead>
                <tbody>
                  {inv.items.map((l, i) => <tr key={i}><td>{l.name}</td><td>{l.size}</td><td className="text-end">{l.qty}</td><td className="text-end num">{inr(l.price)}</td><td className="text-end num">{inr(l.price * l.qty)}</td></tr>)}
                  {!inv.items.length && <tr><td colSpan="5" className="empty">All items returned</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="totals ms-auto" style={{ maxWidth: 300 }}>
              <div><span>Subtotal</span><span>{inr(gross)}</span></div>
              {inv.discount > 0 && <div><span>Discount {inv.discount}%</span><span>− {inr(gross - billTotal(inv.items, inv.discount))}</span></div>}
              <div><span>CGST (incl.)</span><span>{inr(gst / 2)}</span></div>
              <div><span>SGST (incl.)</span><span>{inr(gst / 2)}</span></div>
              <div className="grand"><span>Total</span><span>{inr(inv.total)}</span></div>
              {inv.redeemed > 0 && <><div><span>Points redeemed</span><span>− {inr(inv.redeemed)}</span></div><div><span>Net payable</span><span>{inr(inv.total - inv.redeemed)}</span></div></>}
            </div>
            {inv.history?.length > 0 && <div className="note mb-2">{inv.history.map((h, i) => <small key={i} className="d-block">{fmtDate(h.date)} · {h.text}</small>)}</div>}
            <div className="d-flex justify-content-between align-items-center mt-3 flex-wrap gap-2"><span>{inv.mode} <Badge>{cancelled ? 'Cancelled' : inv.status}</Badge></span><small>Thank you. Visit again!</small></div>
          </div>
          <div className="d-flex justify-content-end flex-wrap gap-2 mt-3 no-print">
            {editable && <button className="btn btn-ghost me-auto text-bad" onClick={() => setView('cancel')}>Cancel Bill</button>}
            {editable && <button className="btn btn-ghost" onClick={() => setView('change')}><i className="bi bi-arrow-left-right me-1" />Return / Exchange</button>}
            {!cancelled && c && <a className="btn btn-ghost" href={whatsappLink(inv, c)} target="_blank" rel="noreferrer"><i className="bi bi-whatsapp me-1" />WhatsApp</a>}
            <button className="btn btn-gold" onClick={() => window.print()}><i className="bi bi-printer me-1" />Print</button>
          </div>
        </>
      )}
    </Modal>
  )
}

function ChangeForm({ invoice, onDone }) {
  const { db, returnItem, exchangeItem, toast } = useStore()
  const [type, setType] = useState('Exchange')
  const [index, setIndex] = useState(0)
  const [qty, setQty] = useState(1)
  const [size, setSize] = useState('')
  const line = invoice.items[index]
  const sizes = db.products.find((p) => p.id === line.productId)?.sizes || {}
  const count = Math.min(qty, line.qty)
  const options = Object.entries(sizes).filter(([s, n]) => s !== String(line.size) && n >= count)
  const newSize = options.some(([s]) => s === size) ? size : options[0]?.[0]

  const save = () => {
    if (type === 'Return') {
      const { refund, dueCut, pointsBack } = returnItem(invoice.id, index, count)
      toast([refund && `Refund ${inr(refund)}`, dueCut && `Due reduced ${inr(dueCut)}`, pointsBack && `${pointsBack} points restored`].filter(Boolean).join(' · ') || 'Return saved')
    } else {
      exchangeItem(invoice.id, index, count, newSize)
      toast(`Exchanged to size ${newSize}`)
    }
    onDone()
  }

  return (
    <div className="row g-3">
      <div className="col-12"><Chips options={['Exchange', 'Return']} value={type} onChange={setType} /></div>
      <div className="col-12">
        <label className="form-label" htmlFor="chg-item">Item</label>
        <select id="chg-item" className="form-select" value={index} onChange={(e) => { setIndex(Number(e.target.value)); setQty(1); setSize('') }}>
          {invoice.items.map((l, i) => <option key={i} value={i}>{l.name} · size {l.size} · qty {l.qty}</option>)}
        </select>
      </div>
      <div className="col-6">
        <label className="form-label" htmlFor="chg-qty">Quantity</label>
        <select id="chg-qty" className="form-select" value={count} onChange={(e) => setQty(Number(e.target.value))}>
          {Array.from({ length: line.qty }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
        </select>
      </div>
      {type === 'Exchange' && (
        <div className="col-6">
          <label className="form-label" htmlFor="chg-size">New size</label>
          <select id="chg-size" className="form-select" value={newSize || ''} disabled={!newSize} onChange={(e) => setSize(e.target.value)}>
            {options.map(([s, n]) => <option key={s} value={s}>{s} ({n} in stock)</option>)}
            {!newSize && <option value="">No other size in stock</option>}
          </select>
        </div>
      )}
      <div className="col-12 d-flex justify-content-end gap-2">
        <button className="btn btn-ghost" onClick={onDone}>Back</button>
        <button className="btn btn-gold" disabled={type === 'Exchange' && !newSize} onClick={save}>Confirm {type}</button>
      </div>
    </div>
  )
}

function CancelForm({ invoice, onDone }) {
  const { cancelInvoice, toast } = useStore()
  const confirm = () => {
    const { refund } = cancelInvoice(invoice.id)
    toast(refund ? `Bill cancelled · Refund ${inr(refund)}` : 'Bill cancelled')
    onDone()
  }
  return (
    <>
      <p>Cancel bill <b>{invoice.id}</b> for {inr(invoice.total)}? Stock goes back, points are adjusted and the bill is removed from sales. This cannot be undone.</p>
      <div className="d-flex justify-content-end gap-2">
        <button className="btn btn-ghost" onClick={onDone}>Keep Bill</button>
        <button className="btn btn-danger" onClick={confirm}>Yes, cancel bill</button>
      </div>
    </>
  )
}
