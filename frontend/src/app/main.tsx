import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { registerSW } from 'virtual:pwa-register'
import './app.css'
import './redesign.css'
import { initAnalytics } from '@/shared/analytics'
import App from './App'
import { createSampleStore } from './lib/sample'
import { hideSplash } from './splash'
import { store } from './state/store'
import UiProvider from './state/UiProvider'

initAnalytics()

// 개발 서버에서 /app/?sample 로 열면 예시 데이터로 시작한다
if (import.meta.env.DEV && new URLSearchParams(location.search).has('sample')) {
  store.replace(createSampleStore(store.get()))
  history.replaceState(null, '', location.pathname)
}

registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename="/app">
      <UiProvider>
        <App />
      </UiProvider>
    </BrowserRouter>
  </StrictMode>,
)

hideSplash()

// 아이폰 Safari 는 터치 이벤트를 듣고 있어야 누름(:active) 효과가 보인다
document.addEventListener('touchstart', () => {}, { passive: true })
