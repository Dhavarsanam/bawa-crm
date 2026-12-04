import { day } from './data.js'

export const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN')
export const shortInr = (n) => (n >= 100000 ? `₹${(n / 100000).toFixed(2)}L` : n >= 1000 ? `₹${(n / 1000).toFixed(1)}K` : `₹${Math.round(n)}`)
export const fmtDate = (s) => new Date(s + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
export const sum = (list, f) => list.reduce((a, x) => a + f(x), 0)
export const stockOf = (p) => sum(Object.values(p.sizes), (n) => n)
export const LOW = 8
export const initials = (n) => n.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

export const billTotal = (items, discountPct = 0) => {
  const gross = sum(items, (i) => i.price * i.qty)
  return gross - Math.round((gross * discountPct) / 100)
}

// Apparel GST: 5% up to ₹2,500 per piece, 18% above. MRP is tax inclusive.
export const gstRate = (price) => (price <= 2500 ? 5 : 18)
export const gstIn = (items, discountPct = 0) => sum(items, (i) => {
  const unit = i.price * (1 - discountPct / 100)
  const line = unit * i.qty
  return line - line / (1 + gstRate(unit) / 100)
})

export function customerStats(c, invoices) {
  const mine = invoices.filter((i) => i.customerId === c.id)
  const spent = sum(mine, (i) => i.total)
  const last = mine.reduce((a, i) => (i.date > a ? i.date : a), '')
  const segment = spent >= 40000 ? 'VIP' : !last || last < day(-30) ? 'Inactive' : mine.length >= 8 ? 'Loyal' : 'Regular'
  return { orders: mine.length, spent, last, segment, mine }
}

export function downloadCsv(name, rows) {
  if (!rows.length) return
  // Prefix formula-like cells so spreadsheets treat them as text.
  const cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"` }
  const csv = [Object.keys(rows[0]), ...rows.map(Object.values)].map((r) => r.map(cell).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }))
  a.download = `${name}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}
