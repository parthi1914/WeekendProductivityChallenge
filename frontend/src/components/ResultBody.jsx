import { useState } from 'react'
import Icon from '../icons.jsx'
import { to12 } from '../utils.js'

function ScheduleView({ d, onRemind, lead, setLead }) {
  return (
    <div className="card">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 13, color: 'var(--mut)' }}>Remind me</span>
        <select value={lead} onChange={e => setLead(+e.target.value)} style={{ padding: '5px 8px', border: '1px solid var(--line)', borderRadius: 7, fontSize: 13 }}>
          {[5, 10, 15, 30].map(v => <option key={v} value={v}>{v} min</option>)}
        </select>
        <span style={{ fontSize: 13, color: 'var(--mut)' }}>before each block</span>
      </div>
      {(d.schedule || []).map((s, i) => (
        <div className="slot" key={i}>
          <div className="time">{to12(s.start)}</div>
          <div className="body"><b>{s.task}</b>{s.note ? <span>{s.note}</span> : null}</div>
          <button className="mini" onClick={() => onRemind(s.task, s.start)}><Icon name="bell" size={13} />Remind</button>
        </div>
      ))}
    </div>
  )
}

function Prioritized({ d }) {
  return (d.tasks || []).map((t, i) => (
    <div className="card" key={i}>
      <div className="taskrow">
        <div><h4>{t.task}</h4><p>{t.reason}</p>{t.est_minutes ? <div className="est">≈ {t.est_minutes} min</div> : null}</div>
        <span className={'pill ' + t.priority}>{t.priority}</span>
      </div>
    </div>
  ))
}

function Breakdown({ d }) {
  return (
    <>
      {d.first_step ? <div className="card startcard"><h5>Start here</h5><p>{d.first_step}</p></div> : null}
      <div className="card">
        {d.goal ? <h4 style={{ marginTop: 0 }}>{d.goal}</h4> : null}
        {(d.steps || []).map((s, i) => (
          <div className="step" key={i}>
            <div className="num">{s.n ?? i + 1}</div>
            <div style={{ flex: 1 }}><b>{s.step}</b>{s.est_minutes ? <div className="est">≈ {s.est_minutes} min</div> : null}</div>
          </div>
        ))}
      </div>
    </>
  )
}

function Section({ title, items }) {
  if (!items || (Array.isArray(items) && !items.length)) return null
  return (
    <div className="sec" style={{ marginBottom: 14 }}>
      <h5>{title}</h5>
      {Array.isArray(items) ? <ul>{items.map((x, i) => <li key={i}>{x}</li>)}</ul> : <p>{items}</p>}
    </div>
  )
}

function Summary({ d }) {
  return (
    <div className="card">
      <Section title="Executive summary" items={d.executive_summary} />
      <Section title="Key discussion points" items={d.key_points} />
      <Section title="Action items" items={d.action_items} />
      <Section title="Risks" items={d.risks} />
      <Section title="Decisions made" items={d.decisions} />
      <Section title="Next steps" items={d.next_steps} />
    </div>
  )
}

function CopyBtn({ text }) {
  const [ok, setOk] = useState(false)
  return (
    <button className="mini" onClick={async () => { try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1400) } catch {} }}>
      {ok ? 'Copied' : 'Copy'}
    </button>
  )
}

function Replies({ d }) {
  return (d.drafts || []).map((r, i) => (
    <div className="card" key={i}>
      <div className="tone"><span className="pill">{r.tone}</span><CopyBtn text={r.body} /></div>
      <p className="draftbody">{r.body}</p>
    </div>
  ))
}

function Insights({ d }) {
  return (
    <div className="card">
      <Section title="Can be postponed" items={d.postpone} />
      <Section title="Potential blockers" items={d.blockers} />
      <Section title="Duplicate work" items={d.duplicates} />
      <Section title="Missing dependencies" items={d.missing_dependencies} />
      {d.tip ? <div className="tip">{d.tip}</div> : null}
    </div>
  )
}

export default function ResultBody({ tool, result, onRemind, lead, setLead }) {
  if (tool === 'prioritize') return <Prioritized d={result} />
  if (tool === 'breakdown') return <Breakdown d={result} />
  if (tool === 'plan') return <ScheduleView d={result} onRemind={onRemind} lead={lead} setLead={setLead} />
  if (tool === 'summarize') return <Summary d={result} />
  if (tool === 'reply') return <Replies d={result} />
  if (tool === 'insights') return <Insights d={result} />
  return null
}
