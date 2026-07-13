import { loadStr } from './utils.js'

// Resolve the backend URL: runtime Settings override -> build-time env -> none.
export function apiUrl() {
  return loadStr('pp_api') || import.meta.env.VITE_API_URL || ''
}

// POST { action, text } to the Lambda Function URL; expects { result } or { error }.
export async function callAI(action, text) {
  const url = apiUrl()
  if (!url) return { ok: false, error: 'No backend URL set. Open Settings and paste your Lambda Function URL.' }
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, text }),
    })
    const data = await res.json()
    if (data.error) return { ok: false, error: data.error }
    if (!data.result) return { ok: false, error: 'Unexpected response from backend.' }
    return { ok: true, data: data.result }
  } catch (e) {
    return { ok: false, error: 'Request failed: ' + e.message + ' (check the URL and that CORS is enabled)' }
  }
}
