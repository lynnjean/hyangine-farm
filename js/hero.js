/* 메인 Hero 슬라이드 — 품목별 이미지 전환 + 태그 + 카탈로그 필터 연동 */
(() => {
  const hero = document.getElementById('hero');
  if (!hero) return;
  const slides = [...hero.querySelectorAll('.hero__slide')];
  const $now = document.getElementById('heroNow');
  const $tags = document.getElementById('heroTags');
  const menuLinks = [...hero.querySelectorAll('.hero__menu a[data-variety]')];
  const INTERVAL = 5000;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let idx = 0;
  let timer = null;

  document.getElementById('heroTotal').textContent = String(slides.length).padStart(2, '0');

  // 카탈로그 필터 칩이 있으면 해당 품목으로 필터링, 없으면 Catalog 페이지로 이동
  function goToVariety(v) {
    const chip = document.querySelector(`#filters [data-key="${v}"]`);
    if (chip) chip.click();
  }

  function render() {
    const hasFilters = Boolean(document.getElementById('filters'));
    slides.forEach((s, i) => s.classList.toggle('is-active', i === idx));
    menuLinks.forEach((a) => {
      const on = a.dataset.variety === slides[idx].dataset.variety;
      a.classList.toggle('is-active', on);
      a.setAttribute('aria-current', on ? 'true' : 'false');
    });
    $now.textContent = String(idx + 1).padStart(2, '0');
    const s = slides[idx];
    const tags = s.dataset.tags.split(',');
    const varietyHref = hasFilters ? '#catalog' : `catalog.html?variety=${encodeURIComponent(s.dataset.variety)}`;
    $tags.innerHTML =
      tags.map((t) => `<span class="tag-pill">${t}</span>`).join('') +
      `<a href="${varietyHref}" class="tag-pill tag-pill--solid" data-variety="${s.dataset.variety}">${s.dataset.variety}</a>`;
  }

  function go(n) {
    idx = (n + slides.length) % slides.length;
    render();
  }

  function start() {
    if (reduce) return;
    stop();
    timer = setInterval(() => go(idx + 1), INTERVAL);
  }
  function stop() { clearInterval(timer); }

  document.getElementById('heroNext').addEventListener('click', () => { go(idx + 1); start(); });
  hero.addEventListener('mouseenter', stop);
  hero.addEventListener('mouseleave', start);

  // 좌상단 메뉴의 품목 → 해당 품목 슬라이드로 전환
  // 우하단 검정 태그 → 카탈로그에서 해당 품목 필터
  hero.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-variety]');
    if (!a) return;
    if (a.closest('.hero__menu')) {
      e.preventDefault();
      const i = slides.findIndex((s) => s.dataset.variety === a.dataset.variety);
      if (i > -1) { go(i); start(); }
    } else {
      goToVariety(a.dataset.variety);
    }
  });

  // 스와이프 (모바일)
  let x0 = null;
  hero.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; stop(); }, { passive: true });
  hero.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1));
    x0 = null;
    start();
  });

  // 화면 밖이면 자동 전환 중지
  new IntersectionObserver(([en]) => (en.isIntersecting ? start() : stop())).observe(hero);

  render();
})();
