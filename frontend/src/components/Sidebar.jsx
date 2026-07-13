import Icon from '../icons.jsx'
import { TOOLS } from '../data.js'

export default function Sidebar({ view, go, counts }) {
  return (
    <aside className="side">
      <div className="brand">
        <div className="logo"><Icon name="bolt" size={18} /></div>
        <div><b>ProductivityPilot</b><span>AI work assistant</span></div>
      </div>

      <div className="navlabel">Tools</div>
      {TOOLS.map(t => (
        <button key={t.id} className={'nav' + (view === t.id ? ' on' : '')} onClick={() => go(t.id)}>
          <Icon name={t.id} /> {t.label}
        </button>
      ))}

      <div className="navlabel">Library</div>
      <button className={'nav' + (view === 'history' ? ' on' : '')} onClick={() => go('history')}>
        <Icon name="history" /> History {counts.history ? <span className="ct">{counts.history}</span> : null}
      </button>
      <button className={'nav' + (view === 'favorites' ? ' on' : '')} onClick={() => go('favorites')}>
        <Icon name="star" /> Favorites {counts.favorites ? <span className="ct">{counts.favorites}</span> : null}
      </button>
      <button className={'nav' + (view === 'reminders' ? ' on' : '')} onClick={() => go('reminders')}>
        <Icon name="bell" /> Reminders {counts.reminders ? <span className="ct">{counts.reminders}</span> : null}
      </button>

      <div style={{ marginTop: 'auto' }} />
      <button className={'nav' + (view === 'settings' ? ' on' : '')} onClick={() => go('settings')}>
        <Icon name="settings" /> Settings
      </button>
    </aside>
  )
}
