import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { seed, day } from './data.js'
import { billTotal, inr } from './utils.js'

const KEY = 'bawa-crm-v1'
const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback } catch { return fallback } }

export function StoreProvider({ children }) {
  const [db, setDb] = useState(() => read(KEY, null) || seed())
  const [user, setUser] = useState(() => read(KEY + '-user', null))
  const [theme, setTheme] = useState(() => read(KEY + '-theme', 'light'))
  const [toasts, setToasts] = useState([])

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(db)) }, [db])
  useEffect(() => { localStorage.setItem(KEY + '-user', JSON.stringify(user)) }, [user])
  useEffect(() => { localStorage.setItem(KEY + '-theme', JSON.stringify(theme)); document.documentElement.dataset.bsTheme = theme }, [theme])

  const toast = useCallback((msg) => {
    const id = Math.random()
    setToasts((t) => [...t, { id, msg }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800)
  }, [])

  const add = (key, row) => setDb((d) => ({ ...d, [key]: [row, ...d[key]] }))
  const patch = (key, id, changes) => setDb((d) => ({ ...d, [key]: d[key].map((x) => (x.id === id ? { ...x, ...changes } : x)) }))

  // Creates a bill, reduces stock, and updates the customer's points and balance.
  const createInvoice = ({ customerId, staffId, items, discount, total, mode, redeemed = 0 }) => {
    const credit = mode === 'Credit'
    const invoice = { id: `BM-${db.nextNo}`, date: day(), customerId, staffId, items, discount, total, mode, redeemed, status: credit && total > redeemed ? 'Unpaid' : 'Paid' }
    setDb((d) => ({
      ...d,
      nextNo: d.nextNo + 1,
      invoices: [invoice, ...d.invoices],
      products: d.products.map((p) => {
        const lines = items.filter((i) => i.productId === p.id)
        if (!lines.length) return p
        const sizes = { ...p.sizes }
        lines.forEach((l) => { sizes[l.size] -= l.qty })
        return { ...p, sizes }
      }),
      customers: d.customers.map((c) => (c.id === customerId ? { ...c, points: c.points - redeemed + Math.floor(total / 100), due: c.due + (credit ? total - redeemed : 0) } : c)),
    }))
    return invoice
  }

  const moveStock = (products, productId, changes) => products.map((p) => {
    if (p.id !== productId) return p
    const sizes = { ...p.sizes }
    Object.entries(changes).forEach(([size, n]) => { sizes[size] = (sizes[size] || 0) + n })
    return { ...p, sizes }
  })

  // Money, points and due adjustments when a bill's value drops to newTotal.
  const settle = (inv, newTotal) => {
    const customer = db.customers.find((c) => c.id === inv.customerId)
    const redeemed = inv.redeemed || 0
    const pointsBack = Math.max(0, redeemed - newTotal)
    const reduction = inv.total - newTotal - pointsBack
    const dueCut = inv.status === 'Unpaid' ? Math.min(reduction, customer?.due || 0) : 0
    const earnedLost = Math.floor(inv.total / 100) - Math.floor(newTotal / 100)
    return { pointsBack, dueCut, refund: reduction - dueCut, redeemed: redeemed - pointsBack, points: pointsBack - earnedLost }
  }
  const adjustCustomer = (customers, id, s) => customers.map((c) => (c.id === id ? { ...c, points: Math.max(0, c.points + s.points), due: c.due - s.dueCut } : c))

  const returnItem = (invoiceId, index, qty) => {
    const inv = db.invoices.find((i) => i.id === invoiceId)
    const line = inv.items[index]
    const items = inv.items.map((l, i) => (i === index ? { ...l, qty: l.qty - qty } : l)).filter((l) => l.qty > 0)
    const total = billTotal(items, inv.discount)
    const s = settle(inv, total)
    const text = `Returned ${qty} x ${line.name} (${line.size}), value ${inr(inv.total - total)}`
    const status = !items.length ? 'Returned' : inv.status === 'Unpaid' && total === s.redeemed ? 'Paid' : inv.status
    setDb((d) => ({
      ...d,
      invoices: d.invoices.map((i) => (i.id === invoiceId ? { ...i, items, total, status, redeemed: s.redeemed, history: [...(i.history || []), { date: day(), text }] } : i)),
      products: moveStock(d.products, line.productId, { [line.size]: qty }),
      customers: adjustCustomer(d.customers, inv.customerId, s),
    }))
    return s
  }

  const exchangeItem = (invoiceId, index, qty, newSize) => {
    const inv = db.invoices.find((i) => i.id === invoiceId)
    const line = inv.items[index]
    const items = inv.items.map((l) => ({ ...l }))
    items[index].qty -= qty
    const same = items.find((l) => l.productId === line.productId && String(l.size) === newSize && l.price === line.price)
    if (same) same.qty += qty
    else items.splice(index + 1, 0, { ...line, size: newSize, qty })
    const text = `Exchanged ${qty} x ${line.name}: size ${line.size} to ${newSize}`
    setDb((d) => ({
      ...d,
      invoices: d.invoices.map((i) => (i.id === invoiceId ? { ...i, items: items.filter((l) => l.qty > 0), history: [...(i.history || []), { date: day(), text }] } : i)),
      products: moveStock(d.products, line.productId, { [line.size]: qty, [newSize]: -qty }),
    }))
  }

  const cancelInvoice = (invoiceId) => {
    const inv = db.invoices.find((i) => i.id === invoiceId)
    const s = settle(inv, 0)
    setDb((d) => ({
      ...d,
      invoices: d.invoices.filter((i) => i.id !== invoiceId),
      cancelled: [{ ...inv, status: 'Cancelled', history: [...(inv.history || []), { date: day(), text: 'Bill cancelled' }] }, ...(d.cancelled || [])],
      products: inv.items.reduce((list, l) => moveStock(list, l.productId, { [l.size]: l.qty }), d.products),
      customers: adjustCustomer(d.customers, inv.customerId, s),
    }))
    return s
  }

  const setShop = (shop) => setDb((d) => ({ ...d, shop }))

  const reset = () => { setDb(seed()); toast('Sample data restored') }

  return (
    <Ctx.Provider value={{ db, add, patch, createInvoice, returnItem, exchangeItem, cancelInvoice, setShop, reset, user, setUser, theme, setTheme, toast }}>
      {children}
      <div className="toast-stack" role="status">
        {toasts.map((t) => <div key={t.id} className="app-toast"><i className="bi bi-check-circle-fill" />{t.msg}</div>)}
      </div>
    </Ctx.Provider>
  )
}
