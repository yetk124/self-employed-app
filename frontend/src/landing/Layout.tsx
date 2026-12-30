import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Link, useLocation } from 'react-router'
import { track } from '@/shared/analytics'
import { SITE } from '@/shared/config'
import Toaster from '@/shared/Toaster'

interface Props {
  title: string
  description: string
  crumb?: ReactNode
  /** 첫 화면에는 모바일 하단에 시작 버튼을 고정한다. */
  isHome?: boolean
  children: ReactNode
}

export default function Layout({ title, description, crumb, isHome, children }: Props) {
  const shellRef = useRef<HTMLDivElement>(null)
  const isScrolled = useIsScrolled()
  useScrollToHash()
  useClickTracking(shellRef)

  return (
    <div className={isHome ? 'shell is-home' : 'shell'} ref={shellRef}>
      <title>{title}</title>
      <meta name="description" content={description} />
      <a className="sr" href="#main">
        본문으로 건너뛰기
      </a>
      <header className={isScrolled ? 'hd scrolled' : 'hd'}>
        <div className="wrap">
          <Link className="logo" to="/" aria-label="domain 홈" translate="no">
            <img src="/img/logo.png" alt="domain" width={135} height={30} />
          </Link>
          <nav className="nav" aria-label="주요 메뉴">
            <Link to="/#features">기능</Link>
            <Link to="/#margins">메뉴별 마진</Link>
            <Link to="/#faq">자주 묻는 질문</Link>
            <Link to="/contact">문의하기</Link>
          </nav>
          <div className="hd-act">
            <a className="login" href={`${SITE.appUrl}#login`} data-track="login_click">
              로그인
            </a>{' '}
            <a className="btn btn-red btn-sm" href={SITE.appUrl} data-track="cta_click" data-loc="header">
              무료로 시작하기
            </a>
          </div>
        </div>
      </header>
      {crumb && (
        <nav className="crumb wrap" aria-label="현재 위치">
          {crumb}
        </nav>
      )}
      <main id="main" className={isHome ? undefined : 'page'}>
        {children}
      </main>
      <footer className="ft">
        <div className="wrap">
          <div className="cols">
            <div>
              <img loading="lazy" decoding="async" src="/img/logo.png" alt="domain" width={117} height={26} />
              <p style={{ margin: 0 }}>
                외식업 사장님을 위한
                <br />
                메뉴별 실제 마진 계산 서비스
              </p>
            </div>
            <div>
              <h3>바로가기</h3>
              <ul>
                <li>
                  <Link to="/#features">기능 소개</Link>
                </li>
                <li>
                  <Link to="/#margins">메뉴별 마진</Link>
                </li>
                <li>
                  <Link to="/#faq">자주 묻는 질문</Link>
                </li>
                <li>
                  <Link to="/contact">문의하기</Link>
                </li>
                <li>
                  <a href={SITE.appUrl}>앱 시작하기</a>
                </li>
              </ul>
            </div>
            <div>
              <h3>
                연락처 <span className="tmp">임시</span>
              </h3>
              <ul>
                <li>
                  이메일 <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
                </li>
                <li>
                  카카오톡{' '}
                  <a href={SITE.kakaoUrl} target="_blank" rel="noopener">
                    {SITE.kakaoId}
                  </a>
                </li>
                <li>
                  인스타그램{' '}
                  <a href={SITE.instagramUrl} target="_blank" rel="noopener">
                    {SITE.instagram}
                  </a>
                </li>
                <li>
                  <span>{SITE.hours}</span>
                </li>
              </ul>
            </div>
          </div>
          <p className="copy">
            <Link to="/terms">이용약관</Link> ·{' '}
            <Link to="/privacy">
              <b>개인정보처리방침</b>
            </Link>
            <br />© {new Date().getFullYear()} domain 팀. 베타 서비스예요.
          </p>
        </div>
      </footer>
      {isHome && <StickyStartButton />}
      <Toaster />
    </div>
  )
}

/** 본문의 시작 버튼이 위로 사라지면 나타나는 모바일용 버튼 */
function StickyStartButton() {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const startButton = document.querySelector('[data-hero-cta]')
    if (!startButton) return
    const observer = new IntersectionObserver(([entry]) =>
      setIsVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0),
    )
    observer.observe(startButton)
    return () => observer.disconnect()
  }, [])

  return (
    <div className={isVisible ? 'mcta show' : 'mcta'}>
      <a className="btn btn-red" href={SITE.appUrl} data-track="cta_click" data-loc="mobile_sticky">
        무료로 시작하기
      </a>
    </div>
  )
}

function useIsScrolled() {
  const [isScrolled, setIsScrolled] = useState(false)
  useEffect(() => {
    const update = () => setIsScrolled(scrollY > 8)
    update()
    addEventListener('scroll', update, { passive: true })
    return () => removeEventListener('scroll', update)
  }, [])
  return isScrolled
}

/** 화면을 옮기면 #id 위치로, 없으면 맨 위로 스크롤한다. */
function useScrollToHash() {
  const { hash, pathname } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else scrollTo(0, 0)
  }, [hash, pathname])
}

/** data-track 이 붙은 요소의 클릭과 자주 묻는 질문을 펼친 기록을 남긴다. */
function useClickTracking(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const handleClick = (event: MouseEvent) => {
      const target = (event.target as Element).closest<HTMLElement>('[data-track]')
      if (target?.dataset.track) track(target.dataset.track, { location: target.dataset.loc ?? '' })
    }
    const handleToggle = (event: Event) => {
      const details = event.target as HTMLDetailsElement
      if (!details.open || !details.matches('.faq details')) return
      track('faq_open', { question: details.querySelector('summary')?.textContent?.trim() })
    }
    root.addEventListener('click', handleClick)
    // toggle 은 버블링하지 않아 캡처 단계에서 받는다
    root.addEventListener('toggle', handleToggle, true)
    return () => {
      root.removeEventListener('click', handleClick)
      root.removeEventListener('toggle', handleToggle, true)
    }
  }, [ref])
}
