// Where this visit came from: `?ref=` or `utm_source` in the link, else the
// site that sent the person, else "direct". Sent once with a sign-up and with
// the anonymous counters (see count.ts). Read when the page loads and kept only
// in memory: no cookie, nothing stored in the browser. Only the site's name is
// kept, and only the first part of our own path, because /m/<token> links are
// private.
function readSource(): { from: string; page: string } | null {
  try {
    const page = `/${window.location.pathname.split('/')[1]}`
    const query = new URLSearchParams(window.location.search)
    // Links pasted mid-sentence arrive as "?ref=dm-1204."; same link.
    const tag = (query.get('ref') || query.get('utm_source') || '').trim().replace(/[.,;:!?)]+$/, '')
    const host = document.referrer ? new URL(document.referrer).hostname : ''
    const from = tag || (host === window.location.hostname ? '' : host)
    return { from: (from || 'direct').slice(0, 80), page }
  } catch {
    return null
  }
}

export const visit = readSource()

export const visitSource = visit && `${visit.from} ${visit.page}`
