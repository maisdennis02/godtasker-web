import { API_URL } from './api'
import { visit } from './source'

// Anonymous totals of the public pages: which page, where the visit came from
// and what was pressed. The server only adds 1 to that day's sum. No cookie, no
// identifier, and nothing at all for people who are signed in.
export type CountedEvent =
  | 'visit'
  | 'engaged'
  | 'click_signup'
  | 'click_app'
  | 'click_mission'
  | 'mission_created'
  | 'mission_opened'
  | 'mission_completed'

const PUBLIC_PAGES = ['/', '/login', '/beta', '/missao', '/m', '/privacy', '/terms', '/delete-account']
const ENGAGED_AFTER_MS = 30_000

export function count(event: CountedEvent) {
  try {
    const page = `/${window.location.pathname.split('/')[1]}`
    if (!PUBLIC_PAGES.includes(page)) return
    navigator.sendBeacon(`${API_URL}/c`, JSON.stringify({ page, event, source: visit?.from }))
  } catch {
    // Counting must never get in the way of the page.
  }
}

// Called once per page load. Buttons are counted by their `data-count`.
export function startCounting(signedIn: boolean) {
  if (signedIn) return
  count('visit')

  // Robots open a page and leave: a person touches it or stays a while.
  let engaged = false
  const engage = () => {
    if (engaged) return
    engaged = true
    count('engaged')
  }
  window.addEventListener('pointerdown', engage, { once: true })
  window.addEventListener('keydown', engage, { once: true })
  window.setTimeout(() => {
    if (document.visibilityState === 'visible') engage()
  }, ENGAGED_AFTER_MS)

  // Capture phase: before the router changes the page the click belongs to.
  document.addEventListener(
    'click',
    e => {
      const button = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-count]') : null
      if (button) count(button.dataset.count as CountedEvent)
    },
    { capture: true }
  )
}
