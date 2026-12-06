// Opening splash gate: the home hero intro waits for the splash wipe so the two play back to back.
// The splash only plays once per page load, and only when the site is opened on the home page.
export const SPLASH =
  typeof window !== 'undefined' &&
  (window.location.pathname.replace(/\/+$/, '') || '/') === '/' &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches

let release: () => void = () => {}
const gate = new Promise<void>((res) => {
  release = res
})
if (!SPLASH) release()

export const introGate = () => gate
export const releaseIntro = () => release()
