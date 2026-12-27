// Where this visit came from, sent once with a sign-up. Read when the page
// loads and kept only in memory: no cookie, nothing stored in the browser. Only
// the site's name is kept, and only the first part of our own path, because
// /m/<token> links are private.
function readSource(): string | null {
  try {
    const page = `/${window.location.pathname.split('/')[1]}`
    const utm = new URLSearchParams(window.location.search).get('utm_source')
    const host = document.referrer ? new URL(document.referrer).hostname : ''
    const from = utm || (host === window.location.hostname ? '' : host)
    return `${(from || 'direct').slice(0, 80)} ${page}`
  } catch {
    return null
  }
}

export const visitSource = readSource()
