import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { initials, downloadCsv } from './utils.js'

export const PageHead = ({ eyebrow, title, sub, children }) => (
  <div className="page-head">
    <div>
      <div className="eyebrow">{eyebrow}</div>
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </div>
    <div className="d-flex gap-2 flex-wrap no-print">{children}</div>
  </div>
)

export const Card = ({ title, sub, action, children, className = '' }) => (
  <section className={`panel ${className}`}>
    {title && (
      <header className="panel-head">
        <div><h2>{title}</h2>{sub && <span>{sub}</span>}</div>
        {action}
      </header>
    )}
    <div className="panel-body">{children}</div>
  </section>
)

export const Stat = ({ label, value, icon, note, tone }) => (
  <div className="panel stat h-100">
    <div className="d-flex justify-content-between align-items-start">
      <span className="stat-label">{label}</span>
      <span className="stat-icon"><i className={`bi bi-${icon}`} /></span>
    </div>
    <div className="stat-value">{value}</div>
    {note && <div className={`stat-note ${tone || ''}`}>{note}</div>}
  </div>
)

const TONES = { Paid: 'ok', Cancelled: 'bad', Returned: 'warn', Ready: 'ok', Sent: 'ok', 'In Stock': 'ok', VIP: 'gold', Loyal: 'info', Regular: 'mute', Inactive: 'warn', Unpaid: 'bad', Out: 'bad', Low: 'warn', 'In Stitching': 'info', Received: 'mute', Delivered: 'mute', Scheduled: 'info', Overdue: 'bad', Today: 'warn', Upcoming: 'mute' }
export const Badge = ({ children }) => <span className={`pill pill-${TONES[children] || 'mute'}`}>{children}</span>

export const Avatar = ({ name, lg }) => <span className={`avatar ${lg ? 'avatar-lg' : ''}`}>{initials(name)}</span>

export const Chips = ({ options, value, onChange }) => (
  <div className="chips">
    {options.map((o) => <button key={o} type="button" className={value === o ? 'active' : ''} aria-pressed={value === o} onClick={() => onChange(o)}>{o}</button>)}
  </div>
)

export function DataTable({ columns, rows, search, filters, exportName, onRow, size = 10 }) {
  const [q, setQ] = useState('')
  const [f, setF] = useState('All')
  const [page, setPage] = useState(0)
  const shown = rows.filter((r) => (!q || search(r).toLowerCase().includes(q.toLowerCase())) && (!filters || f === 'All' || filters.test(r, f)))
  const pages = Math.max(1, Math.ceil(shown.length / size))
  const p = Math.min(page, pages - 1)
  const text = (c, r) => (c.csv ? c.csv(r) : r[c.key])
  const exportRows = () => downloadCsv(exportName, shown.map((r) => Object.fromEntries(columns.filter((c) => c.label).map((c) => [c.label, text(c, r)]))))
  return (
    <section className="panel">
      <div className="toolbar no-print">
        {search && (
          <div className="search-box">
            <i className="bi bi-search" />
            <input aria-label="Search table" placeholder="Search…" value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }} />
          </div>
        )}
        {filters && <Chips options={['All', ...filters.options]} value={f} onChange={(v) => { setF(v); setPage(0) }} />}
        <div className="ms-auto d-flex gap-2">
          {exportName && <button className="btn btn-ghost btn-sm" disabled={!shown.length} onClick={exportRows}><i className="bi bi-download me-1" />CSV</button>}
          <button className="btn btn-ghost btn-sm" onClick={() => window.print()}><i className="bi bi-printer me-1" />Print</button>
        </div>
      </div>
      <div className="table-responsive">
        <table className="table data-table stack align-middle mb-0">
          <thead><tr>{columns.map((c) => <th key={c.key} className={c.num ? 'text-end' : ''}>{c.label}</th>)}</tr></thead>
          <tbody>
            {shown.slice(p * size, (p + 1) * size).map((r) => (
              <tr key={r.id} className={onRow ? 'clickable' : ''} onClick={onRow ? () => onRow(r) : undefined} tabIndex={onRow ? 0 : undefined} onKeyDown={onRow ? (e) => e.key === 'Enter' && onRow(r) : undefined}>
                {columns.map((c) => <td key={c.key} data-label={c.label} className={c.num ? 'text-end num' : ''}>{c.render ? c.render(r) : r[c.key]}</td>)}
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={columns.length} className="empty"><i className="bi bi-inbox" />No records found</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="pager no-print">
        <span>{shown.length} records</span>
        <div className="d-flex align-items-center gap-2">
          <button className="btn btn-ghost btn-sm" aria-label="Previous page" disabled={p === 0} onClick={() => setPage(p - 1)}><i className="bi bi-chevron-left" /></button>
          <span>{p + 1} / {pages}</span>
          <button className="btn btn-ghost btn-sm" aria-label="Next page" disabled={p >= pages - 1} onClick={() => setPage(p + 1)}><i className="bi bi-chevron-right" /></button>
        </div>
      </div>
    </section>
  )
}

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  // Portal to <body> so an invoice can be printed with the page behind hidden.
  return createPortal(
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`dialog ${wide ? 'dialog-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header><h2>{title}</h2><button className="btn-close" aria-label="Close" onClick={onClose} /></header>
        <div className="dialog-body">{children}</div>
      </div>
    </div>,
    document.body
  )
}

// fields: { name, label, type, options, required, col, value }
export function FormModal({ title, fields, onClose, onSave, submit = 'Save' }) {
  const [v, setV] = useState(() => Object.fromEntries(fields.map((f) => [f.name, f.value ?? (f.options ? (f.options[0].value ?? f.options[0]) : '')])))
  const save = (e) => {
    e.preventDefault()
    const out = { ...v }
    fields.forEach((f) => {
      if (f.type === 'number') out[f.name] = Number(out[f.name] || 0)
      else if (typeof out[f.name] === 'string') out[f.name] = out[f.name].trim()
    })
    if (fields.some((f) => f.required && out[f.name] === '')) return
    onSave(out)
    onClose()
  }
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={save} className="row g-3">
        {fields.map((f, i) => {
          const props = { id: `f-${f.name}`, className: f.options ? 'form-select' : 'form-control', required: f.required, value: v[f.name], onChange: (e) => setV({ ...v, [f.name]: e.target.value }) }
          return (
            <div key={f.name} className={`col-sm-${f.col || 6}`}>
              <label className="form-label" htmlFor={props.id}>{f.label}</label>
              {f.options ? (
                <select {...props}>{f.options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}</select>
              ) : f.type === 'textarea' ? <textarea {...props} rows="3" /> : (
                <input {...props} type={f.type || 'text'} min={f.type === 'number' ? 0 : undefined} step={f.type === 'number' ? 'any' : undefined} autoFocus={i === 0} />
              )}
            </div>
          )
        })}
        <div className="col-12 d-flex justify-content-end gap-2 pt-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-gold">{submit}</button>
        </div>
      </form>
    </Modal>
  )
}
