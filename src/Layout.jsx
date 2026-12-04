import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom'
import { useStore } from './store.jsx'
import { Avatar } from './ui.jsx'
import { day } from './data.js'
import { stockOf, LOW } from './utils.js'

const NAV = [
  ['Overview', [['/', 'speedometer2', 'Dashboard']]],
  ['Sales', [['/billing', 'bag-plus', 'New Bill'], ['/invoices', 'receipt', 'Invoices'], ['/alterations', 'scissors', 'Alterations']]],
  ['Relationships', [['/customers', 'people', 'Customers'], ['/leads', 'kanban', 'Lead Pipeline'], ['/followups', 'telephone-outbound', 'Follow-ups'], ['/campaigns', 'megaphone', 'Campaigns']]],
  ['Business', [['/inventory', 'box-seam', 'Inventory'], ['/suppliers', 'truck', 'Suppliers'], ['/team', 'person-badge', 'Team'], ['/reports', 'bar-chart-line', 'Reports'], ['/settings', 'gear', 'Settings']]],
]

const TABS = [['/', 'speedometer2', 'Home'], ['/customers', 'people', 'Customers'], ['/billing', 'bag-plus', 'Bill'], ['/leads', 'kanban', 'Leads']]

export const Brand = () => (
  <div className="brand">
    <span className="brand-mark">B</span>
    <span><strong>BAWA</strong><small>MENSWEAR</small></span>
  </div>
)

export default function Layout() {
  const { db, user, setUser, theme, setTheme } = useStore()
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(null)
  const [q, setQ] = useState('')
  const loc = useLocation()
  const go = useNavigate()
  useEffect(() => { setOpen(false); setMenu(null); setQ(''); window.scrollTo(0, 0) }, [loc.pathname, loc.search])

  const overdue = db.followups.filter((f) => !f.done && f.date <= day()).length
  const low = db.products.filter((p) => stockOf(p) <= LOW).length
  const ready = db.alterations.filter((a) => a.stage === 'Ready').length
  const alerts = [
    overdue && ['/followups', 'telephone', `${overdue} follow-ups need attention`],
    low && ['/inventory', 'exclamation-triangle', `${low} products low on stock`],
    ready && ['/alterations', 'scissors', `${ready} alteration${ready > 1 ? 's' : ''} ready for pickup`],
  ].filter(Boolean)

  const term = q.trim().toLowerCase()
  const hits = term ? [
    ...db.customers.filter((c) => `${c.name} ${c.phone}`.toLowerCase().includes(term)).map((c) => [`/customers/${c.id}`, 'person', c.name, c.phone]),
    ...db.products.filter((p) => `${p.name} ${p.sku}`.toLowerCase().includes(term)).map((p) => [`/inventory?p=${p.id}`, 'tag', p.name, p.sku]),
    ...db.invoices.filter((i) => i.id.toLowerCase().includes(term)).map((i) => [`/invoices?id=${i.id}`, 'receipt', i.id, 'Invoice']),
  ].slice(0, 7) : []

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <Brand />
        <nav>
          {NAV.map(([group, links]) => (
            <div key={group}>
              <div className="nav-group">{group}</div>
              {links.map(([to, icon, label]) => (
                <NavLink key={to} to={to} end={to === '/'}>
                  <i className={`bi bi-${icon}`} />{label}
                  {to === '/followups' && overdue > 0 && <em>{overdue}</em>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-foot">Demo workspace · v1.0</div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <button className="icon-btn d-lg-none" aria-label="Open menu" onClick={() => setOpen(true)}><i className="bi bi-list" /></button>
          <div className="search-box global">
            <i className="bi bi-search" />
            <input aria-label="Search" placeholder="Search customer, product, invoice…" value={q} onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && hits[0]) { go(hits[0][0]); setQ('') } if (e.key === 'Escape') setQ('') }} />
            {term && (
              <div className="popover-menu start">
                {hits.map(([to, icon, a, b]) => <Link key={to} to={to} onClick={() => setQ('')}><i className={`bi bi-${icon}`} /><span>{a}<small>{b}</small></span></Link>)}
                {!hits.length && <div className="p-3 text-secondary">No matches</div>}
              </div>
            )}
          </div>
          <div className="ms-auto d-flex align-items-center gap-2">
            <Link to="/billing" className="btn btn-gold text-nowrap d-none d-lg-inline-block"><i className="bi bi-plus-lg me-1" />New Bill</Link>
            <button className="icon-btn" aria-label="Toggle theme" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}><i className={`bi bi-${theme === 'light' ? 'moon-stars' : 'sun'}`} /></button>
            <div className="position-relative">
              <button className="icon-btn" aria-label="Notifications" aria-expanded={menu === 'n'} onClick={() => setMenu(menu === 'n' ? null : 'n')}><i className="bi bi-bell" />{alerts.length > 0 && <span className="dot" />}</button>
              {menu === 'n' && (
                <div className="popover-menu">
                  {alerts.map(([to, icon, text]) => <Link key={to} to={to} onClick={() => setMenu(null)}><i className={`bi bi-${icon}`} /><span>{text}</span></Link>)}
                  {!alerts.length && <div className="p-3 text-secondary">All caught up</div>}
                </div>
              )}
            </div>
            <div className="position-relative">
              <button className="user-btn" aria-expanded={menu === 'u'} onClick={() => setMenu(menu === 'u' ? null : 'u')}>
                <Avatar name={user.name} />
                <span className="d-none d-md-block"><b>{user.name}</b><small>{user.role}</small></span>
              </button>
              {menu === 'u' && (
                <div className="popover-menu">
                  <Link to="/settings" onClick={() => setMenu(null)}><i className="bi bi-gear" /><span>Settings</span></Link>
                  <button onClick={() => { setUser(null); go('/') }}><i className="bi bi-box-arrow-right" /><span>Sign out</span></button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main key={loc.pathname} className="content"><Outlet /></main>
        <nav className="tabbar d-lg-none" aria-label="Quick navigation">
          {TABS.map(([to, icon, label]) => <NavLink key={to} to={to} end={to === '/'}><i className={`bi bi-${icon}`} />{label}</NavLink>)}
          <button onClick={() => setOpen(true)}><i className="bi bi-grid" />More</button>
        </nav>
      </div>
    </div>
  )
}
