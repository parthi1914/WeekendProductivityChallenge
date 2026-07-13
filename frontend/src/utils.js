export function load(key, fb) { try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : fb } catch { return fb } }
export function save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)) } catch {} }
export function loadStr(key) { try { return localStorage.getItem(key) || '' } catch { return '' } }
export function saveStr(key, v) { try { localStorage.setItem(key, v) } catch {} }
export const uid = () => Math.random().toString(36).slice(2, 10)

export function fmtWhen(ts) {
  const d = new Date(ts)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' · ' +
         d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}
export function to12(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  const ap = h < 12 ? 'AM' : 'PM'
  const h12 = ((h + 11) % 12) + 1
  return h12 + ':' + String(m).padStart(2, '0') + ' ' + ap
}
export function targetTs(hhmm, lead) {
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date(); d.setHours(h, m, 0, 0)
  let t = d.getTime() - lead * 60000
  if (t < Date.now()) t += 86400000
  return t
}
export function countdown(ts, now) {
  let s = Math.max(0, Math.floor((ts - now) / 1000))
  const dd = Math.floor(s / 86400); s -= dd * 86400
  const hh = Math.floor(s / 3600); s -= hh * 3600
  const mm = Math.floor(s / 60)
  if (dd > 0) return `in ${dd}d ${hh}h`
  if (hh > 0) return `in ${hh}h ${mm}m`
  if (mm > 0) return `in ${mm}m`
  return 'now'
}
