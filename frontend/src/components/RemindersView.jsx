import { useState } from 'react'
import Icon from '../icons.jsx'
import { uid, to12, targetTs, countdown } from '../utils.js'

export default function RemindersView({ reminders, setReminders, now, lead, setLead, enableNotif }) {
  const [task, setTask] = useState('')
  const [time, setTime] = useState('14:00')
  const upcoming = reminders.filter(r => !r.fired).sort((a, b) => a.fireAt - b.fireAt)
  const past = reminders.filter(r => r.fired)

  return (
    <>
      <div className="head">
        <h1>Reminders</h1>
        <p>Get a heads-up before a task's time. Fires while this app is open; enable browser notifications for alerts.</p>
      </div>

      <div className="panel pad" style={{ marginBottom: 18 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px 130px auto', gap: 12, alignItems: 'end' }}>
          <div className="field"><label>Task</label><input value={task} placeholder="e.g. Customer call with Acme" onChange={e => setTask(e.target.value)} /></div>
          <div className="field"><label>Time</label><input type="time" value={time} onChange={e => setTime(e.target.value)} /></div>
          <div className="field"><label>Remind before</label>
            <select value={lead} onChange={e => setLead(+e.target.value)}>{[5, 10, 15, 30, 60].map(v => <option key={v} value={v}>{v} min</option>)}</select>
          </div>
          <button className="btn" onClick={() => {
            if (!task.trim()) return
            const fireAt = targetTs(time, lead)
            setReminders(r => [{ id: uid(), task, time, lead, fireAt, fired: false }, ...r])
            setTask('')
          }}>Add</button>
        </div>
        <div style={{ marginTop: 12 }}>
          <button className="ghost" onClick={enableNotif}><Icon name="bell" size={14} />Enable browser notifications</button>
        </div>
      </div>

      {upcoming.length === 0 && past.length === 0
        ? <div className="panel empty">No reminders yet. Add one above, or set one from a “Plan my day” schedule.</div>
        : null}

      {upcoming.length > 0 && (
        <div className="panel" style={{ marginBottom: 14 }}>
          {upcoming.map((r, i) => (
            <div className="listitem" key={r.id} style={{ borderTop: i ? '1px solid var(--line)' : 'none' }}>
              <span style={{ color: 'var(--accent)' }}><Icon name="bell" /></span>
              <div className="grow"><h4>{r.task}</h4><p>Alert at {to12(r.time)} · {r.lead} min before start</p></div>
              <span className="countdown">{countdown(r.fireAt, now)}</span>
              <button className="mini" onClick={() => setReminders(list => list.filter(x => x.id !== r.id))}><Icon name="trash" size={13} /></button>
            </div>
          ))}
        </div>
      )}

      {past.length > 0 && (
        <>
          <div style={{ fontSize: 12, color: 'var(--mut)', textTransform: 'uppercase', letterSpacing: '.05em', margin: '4px 4px 8px', fontWeight: 600 }}>Done</div>
          <div className="panel">
            {past.map((r, i) => (
              <div className="listitem" key={r.id} style={{ borderTop: i ? '1px solid var(--line)' : 'none', opacity: .6 }}>
                <span style={{ color: 'var(--mut)' }}><Icon name="bell" /></span>
                <div className="grow"><h4>{r.task}</h4><p>Fired · was set for {to12(r.time)}</p></div>
                <button className="mini" onClick={() => setReminders(list => list.filter(x => x.id !== r.id))}><Icon name="trash" size={13} /></button>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  )
}
