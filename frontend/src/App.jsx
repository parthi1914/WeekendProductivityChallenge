import { useState, useEffect, useRef } from 'react'
import Icon from './icons.jsx'
import { TOOLS } from './data.js'
import { apiUrl, callAI } from './api.js'
import { load, save, saveStr, uid, fmtWhen, to12, targetTs } from './utils.js'
import Sidebar from './components/Sidebar.jsx'
import ResultBody from './components/ResultBody.jsx'
import RemindersView from './components/RemindersView.jsx'

export default function App() {
  const [view, setView] = useState('prioritize')
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [lead, setLead] = useState(10)
  const [apiField, setApiField] = useState(apiUrl())

  const [history, setHistory] = useState(() => load('pp_history', []))
  const [favorites, setFavorites] = useState(() => load('pp_favorites', []))
  const [reminders, setReminders] = useState(() => load('pp_reminders', []))
  const [toasts, setToasts] = useState([])
  const [now, setNow] = useState(Date.now())

  useEffect(() => save('pp_history', history), [history])
  useEffect(() => save('pp_favorites', favorites), [favorites])
  useEffect(() => save('pp_reminders', reminders), [reminders])

  const remRef = useRef(reminders); remRef.current = reminders
  const pushToast = (title, body) => {
    const id = uid()
    setToasts(t => [...t, { id, title, body }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 6000)
  }

  // reminder engine: tick, fire due reminders, drive countdowns
  useEffect(() => {
    const tick = () => {
      const t = Date.now(); setNow(t)
      const due = remRef.current.filter(r => !r.fired && r.fireAt <= t)
      if (due.length) {
        due.forEach(r => {
          pushToast('Reminder: ' + r.task, `Starts at ${to12(r.time)} — ${r.lead} min heads-up`)
          try { if (window.Notification && Notification.permission === 'granted') new Notification('ProductivityPilot', { body: `${r.task} — starts at ${to12(r.time)}` }) } catch {}
        })
        setReminders(list => list.map(r => (!r.fired && r.fireAt <= t) ? { ...r, fired: true } : r))
      }
    }
    const iv = setInterval(tick, 10000); tick()
    return () => clearInterval(iv)
  }, [])

  const isTool = TOOLS.some(t => t.id === view)
  const tool = TOOLS.find(t => t.id === view)
  const clear = () => { setResult(null); setError('') }
  const configured = !!apiUrl()

  function go(next) {
    setView(next)
    if (TOOLS.some(t => t.id === next)) { setText(''); clear() }
  }

  async function run() {
    clear()
    if (!text.trim()) { setError('Enter some text, or click "use sample".'); return }
    setLoading(true)
    const r = await callAI(view, text)
    if (r.ok) {
      setResult(r.data)
      setHistory(h => [{ id: uid(), tool: view, label: tool.title, input: text, result: r.data, ts: Date.now() }, ...h].slice(0, 50))
    } else setError(r.error)
    setLoading(false)
  }

  const favKey = (tl, inp) => tl + '::' + inp
  const isFav = result && favorites.some(f => f.key === favKey(view, text))
  function toggleFav() {
    if (!result) return
    const key = favKey(view, text)
    if (favorites.some(f => f.key === key)) setFavorites(favorites.filter(f => f.key !== key))
    else { setFavorites([{ id: uid(), key, tool: view, label: tool.title, input: text, result, ts: Date.now() }, ...favorites]); pushToast('Saved to favorites', tool.title) }
  }

  function addReminder(task, time) {
    const fireAt = targetTs(time, lead)
    setReminders(r => [{ id: uid(), task, time, lead, fireAt, fired: false }, ...r])
    pushToast('Reminder set', `${task} — ${lead} min before ${to12(time)}`)
    try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission() } catch {}
  }

  function openSaved(item) { setView(item.tool); setText(item.input); setResult(item.result); setError('') }
  const counts = { history: history.length, favorites: favorites.length, reminders: reminders.filter(r => !r.fired).length }

  return (
    <div className="app">
      <Sidebar view={view} go={go} counts={counts} />

      <main className="main">
        {isTool && (
          <>
            <div className="head"><h1>{tool.title}</h1><p>{tool.desc}</p></div>
            {!configured && (
              <div className="notice">
                <span>Backend not connected. Add your Lambda Function URL in Settings to run the AI.</span>
                <button className="link" onClick={() => setView('settings')}>Open Settings</button>
              </div>
            )}
            <div className="panel pad">
              <textarea value={text} placeholder={tool.ph} onChange={e => setText(e.target.value)} />
              <div className="row">
                <button className="btn" onClick={run} disabled={loading}>{loading ? 'Thinking…' : 'Run'}</button>
                <button className="link" onClick={() => { setText(tool.sample); clear() }}>use sample</button>
              </div>
            </div>
            {error ? <div className="err">{error}</div> : null}
            {result ? (
              <>
                <div className="resbar">
                  <h3>Result</h3>
                  <button className={'ghost' + (isFav ? ' active' : '')} onClick={toggleFav}>
                    <Icon name="star" fill={isFav ? 'currentColor' : 'none'} size={15} />{isFav ? 'Saved' : 'Save to favorites'}
                  </button>
                </div>
                <div className="results">
                  <ResultBody tool={view} result={result} onRemind={addReminder} lead={lead} setLead={setLead} />
                </div>
              </>
            ) : null}
          </>
        )}

        {view === 'history' && (
          <>
            <div className="head"><h1>History</h1><p>Your recent runs. Click any to reopen its result.</p></div>
            {history.length === 0
              ? <div className="panel empty">No runs yet — try a tool and it'll show up here.</div>
              : (
                <div className="panel">
                  {history.map((h, i) => (
                    <div className="listitem" key={h.id} style={{ borderTop: i ? '1px solid var(--line)' : 'none', cursor: 'pointer' }} onClick={() => openSaved(h)}>
                      <span style={{ color: 'var(--accent)' }}><Icon name={h.tool} /></span>
                      <div className="grow"><h4>{h.label}</h4><p>{h.input.replace(/\n/g, ' ').slice(0, 80)}</p></div>
                      <span className="meta">{fmtWhen(h.ts)}</span>
                    </div>
                  ))}
                  <div style={{ padding: 12, textAlign: 'center' }}><button className="link" onClick={() => setHistory([])}>Clear history</button></div>
                </div>
              )}
          </>
        )}

        {view === 'favorites' && (
          <>
            <div className="head"><h1>Favorites</h1><p>Results you starred. Click to reopen, or remove.</p></div>
            {favorites.length === 0
              ? <div className="panel empty">Nothing saved yet — star a result to keep it here.</div>
              : (
                <div className="panel">
                  {favorites.map((f, i) => (
                    <div className="listitem" key={f.id} style={{ borderTop: i ? '1px solid var(--line)' : 'none' }}>
                      <span style={{ color: 'var(--accent)' }}><Icon name={f.tool} /></span>
                      <div className="grow" style={{ cursor: 'pointer' }} onClick={() => openSaved(f)}><h4>{f.label}</h4><p>{f.input.replace(/\n/g, ' ').slice(0, 80)}</p></div>
                      <span className="meta">{fmtWhen(f.ts)}</span>
                      <button className="mini" onClick={() => setFavorites(favorites.filter(x => x.id !== f.id))}><Icon name="trash" size={13} /></button>
                    </div>
                  ))}
                </div>
              )}
          </>
        )}

        {view === 'reminders' && (
          <RemindersView
            reminders={reminders} setReminders={setReminders} now={now} lead={lead} setLead={setLead}
            enableNotif={() => { try { Notification.requestPermission().then(() => pushToast('Notifications', 'Browser reminders enabled.')) } catch { pushToast('Notifications', 'Not available here.') } }}
          />
        )}

        {view === 'settings' && (
          <>
            <div className="head"><h1>Settings</h1><p>Connect the app to your deployed backend.</p></div>
            <div className="panel pad">
              <div className="field">
                <label>Lambda Function URL</label>
                <input value={apiField} placeholder="https://xxxx.lambda-url.us-east-1.on.aws/" onChange={e => setApiField(e.target.value)} />
              </div>
              <div className="row">
                <button className="btn" onClick={() => { saveStr('pp_api', apiField.trim()); pushToast('Saved', 'Backend URL updated.') }}>Save</button>
                <span style={{ fontSize: 13, color: 'var(--mut)' }}>Currently: {apiUrl() ? <span className="code">{apiUrl()}</span> : 'not set'}</span>
              </div>
              <p style={{ fontSize: 13, color: 'var(--mut)', marginTop: 14, marginBottom: 0 }}>
                Stored in your browser. To bake it into the build for everyone, set <span className="code">VITE_API_URL</span> in <span className="code">.env</span> before <span className="code">npm run build</span>.
              </p>
            </div>
          </>
        )}
      </main>

      <div className="toasts">
        {toasts.map(t => (
          <div className="toast" key={t.id}>
            <span style={{ color: '#8f91d6', marginTop: 1 }}><Icon name="bell" size={16} /></span>
            <div className="tb"><b>{t.title}</b><span>{t.body}</span></div>
          </div>
        ))}
      </div>
    </div>
  )
}
