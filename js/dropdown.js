/* 디자인 시스템 드롭다운 — 기본 <select>를 그대로 두고(값 보관·change 이벤트) 화면용 UI만 교체
   사용: enhanceSelect(document.getElementById('sort'))
   키보드: ↑↓ 이동 · Enter/Space 선택 · Esc 닫기 · Home/End */
function enhanceSelect(select) {
  if (!select || select.dataset.enhanced) return;
  select.dataset.enhanced = '1';
  const host = select.closest('.sort') || select.parentElement;
  host.classList.add('is-enhanced');

  const id = 'dd-' + (select.id || Math.random().toString(36).slice(2));
  const opts = [...select.options];

  const dd = document.createElement('div');
  dd.className = 'dd';
  dd.innerHTML = `
    <button type="button" class="dd__btn" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}">
      <span class="dd__value"></span>
      <svg class="dd__chev" viewBox="0 0 10 6" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M1 1l4 4 4-4"/></svg>
    </button>
    <ul class="dd__menu" role="listbox" id="${id}" tabindex="-1" aria-label="${select.getAttribute('aria-label') || ''}">
      ${opts.map((o, i) => `<li class="dd__opt" role="option" data-i="${i}" aria-selected="false">${o.text}</li>`).join('')}
    </ul>`;
  select.insertAdjacentElement('afterend', dd);

  const btn = dd.querySelector('.dd__btn');
  const menu = dd.querySelector('.dd__menu');
  const items = [...menu.children];
  let focus = 0;

  function paint() {
    const i = select.selectedIndex;
    dd.querySelector('.dd__value').textContent = opts[i].text;
    items.forEach((li, k) => li.setAttribute('aria-selected', k === i));
  }
  function setFocus(k) {
    focus = (k + items.length) % items.length;
    items.forEach((li, j) => li.classList.toggle('is-focus', j === focus));
    menu.setAttribute('aria-activedescendant', `${id}-${focus}`);
  }
  items.forEach((li, k) => (li.id = `${id}-${k}`));

  function open() {
    dd.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    setFocus(select.selectedIndex);
    menu.focus({ preventScroll: true });
  }
  function close(returnFocus = true) {
    dd.classList.remove('is-open');
    btn.setAttribute('aria-expanded', 'false');
    items.forEach((li) => li.classList.remove('is-focus'));
    if (returnFocus) btn.focus({ preventScroll: true });
  }
  function choose(k, viaKeyboard = false) {
    if (select.selectedIndex !== k) {
      select.selectedIndex = k;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    paint();
    close(viaKeyboard); // 마우스 선택 시 포커스 링이 남지 않도록
  }

  btn.addEventListener('click', () => (dd.classList.contains('is-open') ? close(false) : open()));
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); }
  });
  menu.addEventListener('click', (e) => {
    const li = e.target.closest('.dd__opt');
    if (li) choose(Number(li.dataset.i), false);
  });
  menu.addEventListener('mousemove', (e) => {
    const li = e.target.closest('.dd__opt');
    if (li) setFocus(Number(li.dataset.i));
  });
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setFocus(focus + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setFocus(focus - 1); }
    else if (e.key === 'Home') { e.preventDefault(); setFocus(0); }
    else if (e.key === 'End') { e.preventDefault(); setFocus(items.length - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(focus, true); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') { close(false); }
  });
  document.addEventListener('click', (e) => { if (!dd.contains(e.target) && dd.classList.contains('is-open')) close(false); });
  select.addEventListener('change', paint); // 외부에서 값이 바뀌어도 동기화

  paint();
}
