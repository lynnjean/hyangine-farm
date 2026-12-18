/* 알약 탭 — .about-tabs 의 링크(#섹션id)를 탭으로, .about-section 을 탭 패널로 전환
   - 선택한 탭의 내용만 보임
   - 주소 #id 로 해당 탭 열기 (탭 안의 글 주소 #notice-xxx, #faq-1, #post-xxx 도 지원)
   - 키보드: ← → 이동, Home / End
   ※ 각 페이지 스크립트(about.js, support.js)보다 뒤에 불러옵니다. */
(() => {
  const list = document.querySelector('.about-tabs');
  if (!list) return;
  // 주소의 #부분만 바꿈 (현재 경로 유지, 실패해도 기능은 계속 동작)
  const setHash = (h) => { try { history.replaceState(null, '', location.pathname + location.search + (h ? '#' + h : '')); } catch (e) { /* 무시 */ } };
  const tabs = [...list.querySelectorAll('a[href^="#"]')];
  const panels = tabs.map((t) => document.getElementById(t.hash.slice(1)));
  if (panels.some((p) => !p)) return;

  list.setAttribute('role', 'tablist');
  tabs.forEach((t, i) => {
    const p = panels[i];
    t.setAttribute('role', 'tab');
    t.id = t.id || `tab-${p.id}`;
    t.setAttribute('aria-controls', p.id);
    p.setAttribute('role', 'tabpanel');
    p.setAttribute('aria-labelledby', t.id);
    p.tabIndex = -1;
  });

  function activate(i, { focus = false, updateHash = true } = {}) {
    tabs.forEach((t, k) => {
      const on = k === i;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      panels[k].hidden = !on;
    });
    if (focus) tabs[i].focus();
    if (updateHash) setHash(panels[i].id);

    // 탭 바가 화면 위로 지나가 있으면 탭 바 위치로 올려줌 (내용 시작이 보이도록)
    const top = list.getBoundingClientRect().top;
    if (top < 0) {
      const y = window.scrollY + list.parentElement.getBoundingClientRect().top + list.offsetTop - 80;
      window.scrollTo({ top: Math.max(0, y) });
    }
  }

  list.addEventListener('click', (e) => {
    const t = e.target.closest('[role="tab"]');
    if (!t) return;
    e.preventDefault();
    activate(tabs.indexOf(t));
  });

  list.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    let n = null;
    if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = tabs.length - 1;
    if (n !== null) { e.preventDefault(); activate(n, { focus: true }); }
  });

  // 처음 열 탭: 주소의 #id 가 패널이거나 패널 안의 요소면 그 탭, 아니면 첫 탭
  const target = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
  let start = 0;
  if (target) {
    const k = panels.findIndex((p) => p === target || p.contains(target));
    if (k > -1) start = k;
  }
  activate(start, { updateHash: false });
})();
