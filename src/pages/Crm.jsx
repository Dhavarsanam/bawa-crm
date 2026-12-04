import { useState } from 'react'
import { useStore } from '../store.jsx'
import { PageHead, Card, Stat, Chips, FormModal, Badge } from '../ui.jsx'
import { STAFF, STAGES, SOURCES, day } from '../data.js'
import { shortInr, fmtDate, sum, customerStats } from '../utils.js'

const staffName = (id) => STAFF.find((s) => s.id === id)?.name || ''

export function Leads() {
  const { db, add, patch, toast } = useStore()
  const [form, setForm] = useState(false)
  const [drag, setDrag] = useState(null)
  const move = (id, stage) => {
    const l = db.leads.find((x) => x.id === id)
    if (!l || l.stage === stage) return
    patch('leads', id, { stage }); toast(`${l.title} → ${stage}`)
  }
  const won = db.leads.filter((l) => l.stage === 'Won')
  return (
    <>
      <PageHead eyebrow="Relationships" title="Lead Pipeline" sub={`Wedding, bulk and special orders. Drag cards between stages. Won ${shortInr(sum(won, (l) => l.value))} of ${shortInr(sum(db.leads, (l) => l.value))}.`}>
        <button className="btn btn-gold" onClick={() => setForm(true)}>+ New Lead</button>
      </PageHead>
      <div className="board board-5">
        {STAGES.map((stage, i) => {
          const items = db.leads.filter((l) => l.stage === stage)
          return (
            <div className="lane" key={stage} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); move(drag, stage); setDrag(null) }}>
              <header>{stage}<span>{items.length} · {shortInr(sum(items, (l) => l.value))}</span></header>
              {items.map((l) => (
                <article key={l.id} className="ticket draggable" draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', l.id); setDrag(l.id) }}>
                  <small>{l.source} · {staffName(l.staffId).split(' ')[0]}</small>
                  <b>{l.title}</b>
                  <p><i className="bi bi-telephone me-1" />{l.phone}</p>
                  <div className="d-flex justify-content-between"><small>{fmtDate(l.next)}</small><strong>{shortInr(l.value)}</strong></div>
                  {i < STAGES.length - 1 && <button className="btn btn-ghost btn-sm w-100 mt-2" onClick={() => move(l.id, STAGES[i + 1])}>Move to {STAGES[i + 1]} →</button>}
                </article>
              ))}
              {!items.length && <div className="empty">Drop here</div>}
            </div>
          )
        })}
      </div>
      {form && <FormModal title="New Lead" onClose={() => setForm(false)}
        fields={[
          { name: 'title', label: 'Lead / requirement', col: 12, required: true },
          { name: 'phone', label: 'Mobile', type: 'tel', required: true },
          { name: 'value', label: 'Expected value (₹)', type: 'number', required: true },
          { name: 'source', label: 'Source', options: SOURCES },
          { name: 'staffId', label: 'Assigned to', options: STAFF.map((s) => ({ value: s.id, label: s.name })) },
          { name: 'next', label: 'Next follow-up', type: 'date', value: day(1), required: true },
        ]}
        onSave={(v) => { add('leads', { id: `L${db.leads.length + 1}`, stage: 'New', ...v }); toast('Lead added') }} />}
    </>
  )
}

export function Followups() {
  const { db, add, patch, toast } = useStore()
  const [tab, setTab] = useState('Pending')
  const [form, setForm] = useState(false)
  const open = db.followups.filter((f) => !f.done)
  const list = db.followups.filter((f) => (tab === 'Done' ? f.done : !f.done)).sort((a, b) => a.date.localeCompare(b.date))
  const when = (f) => (f.date < day() ? 'Overdue' : f.date === day() ? 'Today' : 'Upcoming')
  return (
    <>
      <PageHead eyebrow="Relationships" title="Follow-ups" sub="Never miss a call, visit or reminder."><button className="btn btn-gold" onClick={() => setForm(true)}>+ Schedule</button></PageHead>
      <div className="row g-3 mb-3">
        <div className="col-sm-4"><Stat label="Overdue" icon="alarm" value={open.filter((f) => when(f) === 'Overdue').length} /></div>
        <div className="col-sm-4"><Stat label="Due Today" icon="calendar-check" value={open.filter((f) => when(f) === 'Today').length} /></div>
        <div className="col-sm-4"><Stat label="Upcoming" icon="calendar3" value={open.filter((f) => when(f) === 'Upcoming').length} /></div>
      </div>
      <Card title="Task List" action={<Chips options={['Pending', 'Done']} value={tab} onChange={setTab} />}>
        {list.map((f) => (
          <div key={f.id} className="list-row">
            <span className="stat-icon"><i className={`bi bi-${f.type === 'Call' ? 'telephone' : f.type === 'Visit' ? 'shop' : 'whatsapp'}`} /></span>
            <span><b>{f.who}</b><small>{f.type} · {f.note} · {fmtDate(f.date)}</small></span>
            {!f.done && <Badge>{when(f)}</Badge>}
            <button className="btn btn-ghost btn-sm" onClick={() => { patch('followups', f.id, { done: !f.done }); toast(f.done ? 'Reopened' : 'Marked done') }}>{f.done ? 'Reopen' : <><i className="bi bi-check2 me-1" />Done</>}</button>
          </div>
        ))}
        {!list.length && <div className="empty"><i className="bi bi-check2-circle" />Nothing to show</div>}
      </Card>
      {form && <FormModal title="Schedule Follow-up" onClose={() => setForm(false)}
        fields={[
          { name: 'who', label: 'Customer / lead', required: true },
          { name: 'type', label: 'Type', options: ['Call', 'WhatsApp', 'Visit'] },
          { name: 'date', label: 'Date', type: 'date', value: day(), required: true },
          { name: 'note', label: 'Note', col: 12, required: true },
        ]}
        onSave={(v) => { add('followups', { id: `F${db.followups.length + 1}`, done: false, ...v }); toast('Follow-up scheduled') }} />}
    </>
  )
}

export function Campaigns() {
  const { db, add, toast } = useStore()
  const [form, setForm] = useState(false)
  const rows = db.customers.map((c) => customerStats(c, db.invoices))
  const audiences = ['All', 'VIP', 'Loyal', 'Regular', 'Inactive']
  const size = (a) => (a === 'All' ? rows.length : rows.filter((r) => r.segment === a).length)
  const md = (s) => (s ? s.slice(5) : '')
  const week = Array.from({ length: 8 }, (_, i) => md(day(i)))
  const birthdays = db.customers.filter((c) => week.includes(md(c.birthday))).sort((a, b) => week.indexOf(md(a.birthday)) - week.indexOf(md(b.birthday)))
  return (
    <>
      <PageHead eyebrow="Marketing" title="Campaigns" sub="Reach the right segment with the right offer. Demo mode: no messages are actually sent.">
        <button className="btn btn-gold" onClick={() => setForm(true)}>+ New Campaign</button>
      </PageHead>
      <div className="row g-3 mb-3">{audiences.slice(1).map((a) => <div className="col-6 col-xl-3" key={a}><Stat label={`${a} Segment`} icon="people" value={size(a)} note="customers" /></div>)}</div>
      <div className="row g-3">
        <div className="col-xl-8">
          <div className="row g-3">
            {db.campaigns.map((m) => (
              <div className="col-md-6" key={m.id}>
                <div className="panel panel-body h-100">
                  <div className="d-flex justify-content-between mb-2"><span className="eyebrow">{m.channel}</span><Badge>{m.status}</Badge></div>
                  <h3 className="h5">{m.name}</h3>
                  <p className="note">{m.message}</p>
                  <small className="text-secondary">{m.audience} · {m.reach} recipients · {fmtDate(m.date)}</small>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="col-xl-4">
          <Card title="Birthdays This Week">
            {birthdays.map((c) => <div className="list-row" key={c.id}><span className="stat-icon"><i className="bi bi-cake2" /></span><span><b>{c.name}</b><small>{c.phone}</small></span><strong>{fmtDate(day(week.indexOf(md(c.birthday)))).slice(0, 6)}</strong></div>)}
            {!birthdays.length && <div className="empty">No birthdays this week</div>}
          </Card>
        </div>
      </div>
      {form && <FormModal title="New Campaign" submit="Schedule" onClose={() => setForm(false)}
        fields={[
          { name: 'name', label: 'Campaign name', col: 12, required: true },
          { name: 'audience', label: 'Audience', options: audiences.map((a) => ({ value: a, label: `${a} (${size(a)})` })) },
          { name: 'channel', label: 'Channel', options: ['WhatsApp', 'SMS', 'Email'] },
          { name: 'date', label: 'Send on', type: 'date', value: day(1), required: true },
          { name: 'message', label: 'Message', type: 'textarea', col: 12, required: true },
        ]}
        onSave={(v) => { add('campaigns', { id: `M${db.campaigns.length + 1}`, status: 'Scheduled', reach: size(v.audience), ...v }); toast('Campaign saved') }} />}
    </>
  )
}
