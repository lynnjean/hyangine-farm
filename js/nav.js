/* 모바일 메뉴 (햄버거)
   - 헤더의 .nav 링크를 그대로 가져와 만듭니다 (메뉴를 바꾸면 자동 반영)
   - 화면 폭 720px 이하에서만 버튼이 보입니다 (css/style.css)
   - Esc / 링크 클릭 / 바깥 클릭으로 닫힘, 열려 있는 동안 배경 스크롤 잠금 */
(() => {
  const header = document.querySelector('.site-header');
  const nav = header && header.querySelector('.nav');
  if (!nav) return;

  // 햄버거 버튼
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'menu-btn';
  btn.setAttribute('aria-label', '메뉴 열기');
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', 'mobileMenu');
  btn.innerHTML = '<span></span><span></span>';
  header.querySelector('.site-header__inner').appendChild(btn);

  // 메뉴 패널 (헤더 안에 두면 backdrop-filter 때문에 위치가 어긋나서 body 에 붙임)
  const panel = document.createElement('div');
  panel.className = 'mobile-menu';
  panel.id = 'mobileMenu';
  panel.hidden = true;
  panel.tabIndex = -1; // 열릴 때 포커스 받는 자리 (테두리 없이)
  const links = [...nav.querySelectorAll('a')].map((a) => {
    const active = a.classList.contains('is-active');
    return `<a href="${a.getAttribute('href')}" class="${active ? 'is-active' : ''}"${active ? ' aria-current="page"' : ''}>
      <span>${a.textContent.trim()}</span><i aria-hidden="true">→</i></a>`;
  }).join('');
  const social = document.querySelector('.footer-social');
  panel.innerHTML = `
    <nav class="mobile-menu__nav" aria-label="모바일 메뉴">${links}</nav>
    ${social ? `<div class="mobile-menu__social">${social.innerHTML}</div>` : ''}`;
  document.body.appendChild(panel);

  const isOpen = () => btn.getAttribute('aria-expanded') === 'true';

  function open() {
    panel.hidden = false;
    void panel.offsetWidth; // 화면에 먼저 그린 뒤 열림 애니메이션 시작
    panel.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', '메뉴 닫기');
    document.documentElement.classList.add('menu-open');
    panel.focus({ preventScroll: true }); // Tab 을 누르면 첫 메뉴로 이동
  }
  function close({ returnFocus = true } = {}) {
    if (!isOpen()) return;
    panel.classList.remove('is-open');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', '메뉴 열기');
    document.documentElement.classList.remove('menu-open');
    setTimeout(() => { if (!isOpen()) panel.hidden = true; }, 250);
    if (returnFocus) btn.focus({ preventScroll: true });
  }

  btn.addEventListener('click', () => (isOpen() ? close() : open()));
  panel.addEventListener('click', (e) => {
    if (e.target.closest('a')) close({ returnFocus: false }); // 같은 페이지 #링크여도 닫힘
    else if (e.target === panel) close();
  });
  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') close();
    // 포커스가 메뉴 밖으로 나가지 않도록 (버튼 ↔ 메뉴 링크 사이 순환)
    if (e.key === 'Tab') {
      const items = [btn, ...panel.querySelectorAll('a')];
      const i = items.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
      else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
    }
  });
  // 화면이 넓어지면 자동으로 닫기
  matchMedia('(min-width: 721px)').addEventListener('change', (m) => { if (m.matches) close({ returnFocus: false }); });
})();
