import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../store.jsx'
import { PageHead, Card, Stat, Chips, Avatar, Badge } from '../ui.jsx'
import { AreaChart, BarList } from '../charts.jsx'
import { day, CATEGORIES, STAGES } from '../data.js'
import { inr, shortInr, sum, customerStats, stockOf, LOW, fmtDate } from '../utils.js'

export const dailySales = (invoices, n) => Array.from({ length: n }, (_, i) => {
  const date = day(i - n + 1)
  return { label: fmtDate(date).slice(0, 6), value: sum(invoices.filter((x) => x.date === date), (x) => x.total) }
})
export const byCategory = (invoices) => CATEGORIES.map((c) => ({
  label: c,
  value: sum(invoices, (i) => sum(i.items.filter((l) => l.category === c), (l) => l.price * l.qty) * (1 - i.discount / 100)),
})).sort((a, b) => b.value - a.value)

export default function Dashboard() {
  const { db, user } = useStore()
  const [range, setRange] = useState('30 Days')
  const n = parseInt(range)
  const today = db.invoices.filter((i) => i.date === day())
  const yest = sum(db.invoices.filter((i) => i.date === day(-1)), (i) => i.total)
  const todayTotal = sum(today, (i) => i.total)
  const change = yest ? ((todayTotal - yest) / yest) * 100 : 0
  const month = db.invoices.filter((i) => i.date > day(-30))
  const monthTotal = sum(month, (i) => i.total)
  const due = sum(db.customers, (c) => c.due)
  const openLeads = db.leads.filter((l) => l.stage !== 'Won')
  const top = db.customers.map((c) => ({ ...c, ...customerStats(c, db.invoices) })).sort((a, b) => b.spent - a.spent).slice(0, 5)
  const tasks = db.followups.filter((f) => !f.done).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5)
  const low = db.products.filter((p) => stockOf(p) <= LOW)
  const hour = new Date().getHours()

  return (
    <>
      <PageHead eyebrow={new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
        title={`${hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'}, ${user.name.split(' ')[0]}`}
        sub="Here is how Bawa Menswear is doing today.">
        <Link to="/customers?new=1" className="btn btn-ghost"><i className="bi bi-person-plus me-1" />Customer</Link>
        <Link to="/billing" className="btn btn-gold"><i className="bi bi-bag-plus me-1" />New Bill</Link>
      </PageHead>

      <div className="row g-3 mb-3">
        <div className="col-sm-6 col-xl-3"><Stat label="Today's Sales" icon="cash-stack" value={inr(todayTotal)} note={`${change >= 0 ? '▲' : '▼'} ${Math.abs(change).toFixed(1)}% vs yesterday · ${today.length} bills`} tone={change >= 0 ? 'up' : 'down'} /></div>
        <div className="col-sm-6 col-xl-3"><Stat label="Last 30 Days" icon="graph-up-arrow" value={shortInr(monthTotal)} note={`Avg bill ${inr(month.length ? monthTotal / month.length : 0)}`} /></div>
        <div className="col-sm-6 col-xl-3"><Stat label="Open Pipeline" icon="kanban" value={shortInr(sum(openLeads, (l) => l.value))} note={`${openLeads.length} active leads`} /></div>
        <div className="col-sm-6 col-xl-3"><Stat label="Customer Dues" icon="wallet2" value={inr(due)} note={`${db.customers.filter((c) => c.due > 0).length} customers to collect`} tone="down" /></div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-xl-8">
          <Card title="Sales Trend" sub={`Daily billing · ${inr(sum(db.invoices.filter((i) => i.date > day(-n)), (i) => i.total))}`} className="h-100" action={<Chips options={['7 Days', '30 Days', '60 Days']} value={range} onChange={setRange} />}>
            <AreaChart data={dailySales(db.invoices, n)} label={`Daily sales for last ${n} days`} />
          </Card>
        </div>
        <div className="col-xl-4"><Card title="Category Mix" sub="Last 30 days" className="h-100"><BarList data={byCategory(month)} /></Card></div>
      </div>

      <div className="row g-3">
        <div className="col-xl-4"><Card title="Top Customers" className="h-100" action={<Link to="/customers">View all</Link>}>
          {top.map((c) => <Link key={c.id} to={`/customers/${c.id}`} className="list-row"><Avatar name={c.name} /><span><b>{c.name}</b><small>{c.orders} bills · {c.area}</small></span><strong>{shortInr(c.spent)}</strong></Link>)}
        </Card></div>
        <div className="col-xl-4"><Card title="Follow-ups" className="h-100" action={<Link to="/followups">View all</Link>}>
          {tasks.map((f) => <Link key={f.id} to="/followups" className="list-row"><span className="stat-icon"><i className={`bi bi-${f.type === 'Call' ? 'telephone' : f.type === 'Visit' ? 'shop' : 'whatsapp'}`} /></span><span><b>{f.who}</b><small>{f.note}</small></span><Badge>{f.date < day() ? 'Overdue' : f.date === day() ? 'Today' : 'Upcoming'}</Badge></Link>)}
          {!tasks.length && <div className="empty">No pending follow-ups</div>}
        </Card></div>
        <div className="col-xl-4"><Card title="Pipeline & Stock" className="h-100" action={<Link to="/leads">Pipeline</Link>}>
          <BarList format={(v) => `${v} leads`} data={STAGES.map((s) => ({ label: s, value: db.leads.filter((l) => l.stage === s).length }))} />
          <Link to="/inventory" className="alert-strip"><i className="bi bi-exclamation-triangle" />{low.length} products at or below {LOW} pieces</Link>
        </Card></div>
      </div>
    </>
  )
}
