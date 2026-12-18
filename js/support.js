/* Support(고객센터) 페이지 — 공지사항 게시판
   자주 묻는 질문(FAQS)은 질문마다 한 줄로 '전체' 맨 위에 고정되고, 분류 'FAQ' 로 모아 볼 수 있습니다.
   내용은 js/support-data.js 에서 수정 */
(() => {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (d) => d.replace(/-/g, '.');
  const paras = (arr) => arr.map((p) => `<p>${esc(p)}</p>`).join('');
  const FAQ_CAT = 'FAQ';
  // 주소의 #부분만 바꿈 (현재 경로 유지, 실패해도 기능은 계속 동작)
  const setHash = (h) => { try { history.replaceState(null, '', location.pathname + location.search + (h ? '#' + h : '')); } catch (e) { /* 무시 */ } };

  // 고정 글 → 최신순
  const notices = [...NOTICES].sort((a, b) => (b.pinned === true) - (a.pinned === true) || b.date.localeCompare(a.date));

  // 자주 묻는 질문: 질문 하나하나를 공지와 같은 한 줄로
  //  - pinned 가 false 가 아닌 질문은 '전체' 맨 위에 고정
  //  - 'FAQ' 분류에서는 모든 질문 표시
  const faqs = FAQS.map((f, i) => ({ isFaq: true, id: `faq-${i + 1}`, category: FAQ_CAT, pinned: f.pinned !== false, title: f.q, body: f.a }));
  const all = [...faqs.filter((f) => f.pinned), ...notices];

  // 분류 순서: 공지 글에 나온 순서 + 맨 끝에 FAQ
  const categories = [...new Set(notices.map((n) => n.category).filter(Boolean))];
  if (faqs.length) categories.push(FAQ_CAT);

  const $list = document.getElementById('notices');
  const $filters = document.getElementById('noticeFilters');
  const $count = document.getElementById('noticeCount');
  let current = 'all';

  // 분류 글자 탭
  if (categories.length) {
    const items = [{ key: 'all', label: '전체' }, ...categories.map((c) => ({ key: c, label: c }))];
    const paint = () => {
      $filters.innerHTML = items.map((f) => `
        <button type="button" class="text-tab ${current === f.key ? 'is-active' : ''}" aria-pressed="${current === f.key}" data-key="${esc(f.key)}">${esc(f.label)}</button>`).join('');
    };
    $filters.addEventListener('click', (e) => {
      const b = e.target.closest('[data-key]');
      if (!b) return;
      current = b.dataset.key;
      paint();
      render();
    });
    paint();
  } else {
    $filters.hidden = true;
  }

  const chev = '<svg class="notice__chev" viewBox="0 0 10 6" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M1 1l4 4 4-4"/></svg>';

  function row(n) {
    if (n.isFaq) {
      return `
        <details class="notice faq" id="${n.id}">
          <summary>
            <span class="notice__cat notice__cat--faq">${FAQ_CAT}</span>
            <span class="notice__title"><span class="faq__q-text" aria-hidden="true">Q.</span> ${esc(n.title)}</span>
            ${chev}
          </summary>
          <div class="notice__body">${paras(n.body)}</div>
        </details>`;
    }
    return `
      <details class="notice" id="notice-${esc(n.id)}">
        <summary>
          ${n.pinned ? '<span class="notice__pin">고정</span>' : ''}
          ${n.category ? `<span class="notice__cat">${esc(n.category)}</span>` : ''}
          <span class="notice__title">${esc(n.title)}</span>
          <time datetime="${esc(n.date)}">${fmt(n.date)}</time>
          ${chev}
        </summary>
        <div class="notice__body">${paras(n.body)}</div>
      </details>`;
  }

  function render() {
    const list = current === 'all' ? all
      : current === FAQ_CAT ? faqs
      : notices.filter((n) => n.category === current);
    $count.innerHTML = current === FAQ_CAT ? `질문 <strong>${list.length}</strong>개` : `글 <strong>${list.length}</strong>개`;
    $list.innerHTML = list.length ? list.map(row).join('') : '<p class="about-empty">등록된 글이 없습니다.</p>';
  }
  render();

  // 글을 열면 주소에 남겨 링크 공유 가능
  $list.addEventListener('toggle', (e) => {
    if (e.target.matches('details.notice') && e.target.open) setHash(e.target.id);
  }, true);

  /* 탭 전환은 js/tabs.js 에서 처리 */

  // 주소로 바로 열기: support.html#notice-xxx / #faq-n
  const h = location.hash.slice(1);
  if (h.startsWith('faq-') && !document.getElementById(h)) {
    // 고정하지 않은 질문이면 FAQ 분류로 전환
    const btn = $filters.querySelector(`[data-key="${FAQ_CAT}"]`);
    if (btn) btn.click();
  }
  if (h.startsWith('faq-') || h.startsWith('notice-')) {
    const d = document.getElementById(h);
    if (d) { d.open = true; setTimeout(() => d.scrollIntoView({ block: 'center' }), 50); }
  }
})();
