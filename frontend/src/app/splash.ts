import { readText, writeText } from './lib/storage'

const SHOWN_KEY = 'domain.splash'
const DURATION_MS = 1400
const FADE_OUT_MS = 400

/** app/index.html 의 시작 화면을 치운다. 같은 세션에서 다시 열면 바로 없앤다. */
export function hideSplash() {
  const splash = document.getElementById('splash')
  if (!splash) return

  const session = () => sessionStorage
  const wasShown = readText(SHOWN_KEY, session) === '1'
  writeText(SHOWN_KEY, '1', session)
  if (wasShown) {
    splash.remove()
    return
  }
  const fadeOut = () => {
    splash.classList.add('out')
    setTimeout(() => splash.remove(), FADE_OUT_MS)
  }
  splash.addEventListener('click', fadeOut)
  setTimeout(fadeOut, DURATION_MS)
}
