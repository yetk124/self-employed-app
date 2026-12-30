/* domain 랜딩 공통 스크립트 — 아래 SITE 값만 바꾸면 전 페이지에 반영돼요 */
window.SITE = {
  name: 'domain',
  url: 'https://domain-app.kr',            // 임시 도메인
  appUrl: '/app/',                          // 앱 주소
  ga4: 'G-XXXXXXXXXX',                      // GA4 측정 ID 받으면 교체
  email: 'hello@domain-app.kr',             // 임시
  kakaoId: '@domain사장님',                  // 임시 카카오톡 채널
  kakaoUrl: 'https://pf.kakao.com/_domain', // 임시
  instagram: '@domain.app',                 // 임시
  hours: '평일 10:00~18:00',
  reply: '접수 후 24시간 안에 답변 (주말·공휴일은 다음 영업일)',
  inquiryEndpoint: ''                       // 예: https://내-서버.onrender.com/api/inquiries
};

/* GA4: 진짜 ID일 때만 로드 */
(function(){
  const id = SITE.ga4;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function(){ dataLayer.push(arguments); };
  if (!id || /X{4,}/.test(id)) return;
  const s = document.createElement('script');
  s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.appendChild(s);
  gtag('js', new Date()); gtag('config', id);
})();
const track = (name, params) => { try { gtag('event', name, params || {}); } catch (e) {} };

document.addEventListener('DOMContentLoaded', () => {
  /* 연락처·앱 주소 채우기 */
  document.querySelectorAll('[data-app]').forEach(a => { a.href = SITE.appUrl + (a.dataset.hash || ''); });
  document.querySelectorAll('[data-c]').forEach(el => {
    const k = el.dataset.c, v = SITE[k];
    if (v == null) return;
    el.textContent = v;
    if (el.tagName === 'A') {
      if (k === 'email') el.href = 'mailto:' + v;
      if (k === 'kakaoId') el.href = SITE.kakaoUrl;
      if (k === 'instagram') el.href = 'https://instagram.com/' + v.replace('@', '');
    }
  });
  document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());

  /* 헤더 구분선 */
  const hd = document.querySelector('.hd');
  const onScroll = () => hd && hd.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* 모바일 고정 CTA: 첫 화면 버튼이 안 보이면 등장 */
  const m = document.querySelector('.mcta'), anchor = document.querySelector('[data-hero-cta]');
  if (m && anchor && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => m.classList.toggle('show', !e.isIntersecting && e.boundingClientRect.top < 0)).observe(anchor);
  } else if (m) m.classList.add('show');

  /* 복사 버튼 */
  document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const v = SITE[b.dataset.copy];
    try { await navigator.clipboard.writeText(v); toast('복사했어요: ' + v); }
    catch (e) { toast(v); }
  }));

  /* 분석 이벤트 */
  document.querySelectorAll('[data-track]').forEach(el => el.addEventListener('click', () => track(el.dataset.track, { location: el.dataset.loc || '' })));
  document.querySelectorAll('.faq details').forEach(d => d.addEventListener('toggle', () => { if (d.open) track('faq_open', { question: d.querySelector('summary').textContent.trim() }); }));
});

/* 3단계 장면: + 버튼 톡톡 → 오늘 이익 올라가기 */
let tapStarted=false;
function tapDemo(){
  if(tapStarted) return; tapStarted=true;
  const mini=document.querySelector('.sc-tap .mini'); if(!mini) return;
  const rows=[...mini.querySelectorAll('.mrow')], f=mini.querySelector('.finger'), tot=document.getElementById('tap-total');
  const fmt=n=>n.toLocaleString('ko-KR')+'원';
  const base=rows.map(r=>+r.querySelector('.cnt').dataset.n);
  const sum=()=>rows.reduce((a,r)=>a+(+r.querySelector('.cnt').textContent)*(+r.dataset.price),0);
  tot.textContent=fmt(sum());
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let k=0;
  setInterval(()=>{
    if(!mini.closest('.scene').classList.contains('play')||document.documentElement.classList.contains('paused')) return;
    const r=rows[[0,1,0,2,1,0][k%6]], pl=r.querySelector('.plus'), c=r.querySelector('.cnt');
    f.style.left=(pl.offsetLeft-4)+'px'; f.style.top=(pl.offsetTop-4)+'px';
    f.classList.remove('tap'); void f.offsetWidth; f.classList.add('tap');
    setTimeout(()=>{c.textContent=+c.textContent+1;c.classList.add('bump');setTimeout(()=>c.classList.remove('bump'),220);
      tot.textContent=fmt(sum());tot.parentElement.classList.remove('up');void tot.offsetWidth;tot.parentElement.classList.add('up')},180);
    k++; if(k%18===0) rows.forEach((r,i)=>r.querySelector('.cnt').textContent=base[i]);
  },1100);
}
/* 움직임 멈추기: 자동 재생 모션을 사용자가 멈출 수 있게 */
document.addEventListener('DOMContentLoaded', () => {
  const b = document.querySelector('[data-motion]'); if (!b) return;
  const set = on => { document.documentElement.classList.toggle('paused', on); b.setAttribute('aria-pressed', on); b.textContent = on ? '움직임 다시 보기' : '움직임 멈추기'; };
  let on = false; try { on = localStorage.getItem('domain.motion') === 'off'; } catch (e) {}
  set(on);
  b.addEventListener('click', () => { on = !on; set(on); try { localStorage.setItem('domain.motion', on ? 'off' : 'on'); } catch (e) {} });
});
/* 화면에 보일 때만 모션 재생 */
document.documentElement.classList.add('js');
document.addEventListener('DOMContentLoaded', () => {
  const els = document.querySelectorAll('.scene, .feat .panel');
  const go = el => { el.classList.add('play'); if (el.classList.contains('sc-tap')) tapDemo(); if (el.querySelector('[data-count]')) countUp(el); };
  if (!('IntersectionObserver' in window)) { els.forEach(go); return; }
  const loops = el => el.classList.contains('sc-ocr') || el.classList.contains('sc-tap');
  const io = new IntersectionObserver(es => es.forEach(e => {
    const el = e.target;
    if (e.isIntersecting) { if (!el.classList.contains('play')) go(el); else if (loops(el)) el.classList.add('play'); if (!loops(el)) io.unobserve(el); }
    else if (loops(el)) el.classList.remove('play');
  }), { threshold: .35 });
  els.forEach(el => io.observe(el));
});
function countUp(root){
  root.querySelectorAll('[data-count]').forEach(el=>{
    const to=+el.dataset.count, d=1300, t0=performance.now()+1500;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){el.textContent=to;return}
    el.textContent='0.0';
    const step=t=>{const k=Math.min(1,Math.max(0,(t-t0)/d)),e=1-Math.pow(1-k,3);el.textContent=(to*e).toFixed(1);if(k<1)requestAnimationFrame(step)};
    requestAnimationFrame(step);
  });
}

function toast(msg) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2800);
}
