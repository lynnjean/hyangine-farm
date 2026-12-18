/* 상품 목록 (메인 판매 중 미리보기 · Catalog 페이지 공용)
   - #grid 의 data-sale-only="true": 판매 중(onSale) 상품만 표시
   - #grid 의 data-page-size: 보여줄 개수 (없으면 전체)
   - #moreBtn 이 <a> 이면 Catalog 페이지로 이동하는 링크, <button> 이면 더 불러오기 */
(() => {
  const $filters = document.getElementById('filters');
  const $grid = document.getElementById('grid');
  if (!$grid) return;
  const $count = document.getElementById('count');
  const $sort = document.getElementById('sort');
  const $more = document.getElementById('moreBtn');

  const PAGE_SIZE = Number($grid.dataset.pageSize) || Infinity;
  const SALE_ONLY = $grid.dataset.saleOnly === 'true';
  const isCatalogPage = document.body.dataset.page === 'catalog';
  const params = new URLSearchParams(location.search);
  const initVariety = $filters && VARIETIES.includes(params.get('variety')) ? params.get('variety') : 'all';

  const state = { variety: initVariety, sort: params.get('sort') || 'recommend', visible: PAGE_SIZE };
  if ($sort) {
    $sort.value = state.sort;
    if (typeof enhanceSelect === 'function') enhanceSelect($sort);
  }

  const filterList = [{ key: 'all', label: '모든 품목' }, ...VARIETIES.map((v) => ({ key: v, label: v }))];

  function renderFilters() {
    if (!$filters) return;
    $filters.innerHTML = filterList.map((f) => `
      <button type="button" role="tab" class="chip ${state.variety === f.key ? 'is-active' : ''}"
        aria-selected="${state.variety === f.key}" data-key="${f.key}">${f.label}</button>
    `).join('');
  }

  function getList() {
    let list = PRODUCTS.filter((p) => {
      if (SALE_ONLY && !p.onSale) return false;
      return state.variety === 'all' || p.variety === state.variety;
    });
    // 가격순 정렬에서 준비 중(가격 미정) 상품은 맨 뒤로
    const prep = (a, b) => isPreparing(a) - isPreparing(b);
    if (state.sort === 'low') list = [...list].sort((a, b) => prep(a, b) || minPrice(a) - minPrice(b));
    else if (state.sort === 'high') list = [...list].sort((a, b) => prep(a, b) || minPrice(b) - minPrice(a));
    else list = [...list].sort((a, b) => (b.onSale ? 1 : 0) - (a.onSale ? 1 : 0) || a.order - b.order); // 추천순: 판매 중 먼저
    return list;
  }

  // Catalog 페이지: 필터·정렬 상태를 주소에 남겨 공유/뒤로가기 가능
  function syncUrl() {
    if (!isCatalogPage) return;
    const q = new URLSearchParams();
    if (state.variety !== 'all') q.set('variety', state.variety);
    if (state.sort !== 'recommend') q.set('sort', state.sort);
    try { history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '')); } catch (e) { /* 무시 */ }
  }

  function renderCard(p, spotlight) {
    const tagClass = p.onSale ? 'card__tag card__tag--sale' : 'card__tag card__tag--muted';
    const tagText = p.onSale ? `판매 중 · ${p.variety}` : p.soldOut ? `${p.variety} · 품절` : `${p.variety} · 준비 중`;
    const price = isPreparing(p) ? '준비 중' : `${won(minPrice(p))}${p.options.length > 1 ? ' <small>~</small>' : ''}`;
    const opts = spotlight
      ? `<p class="card__opts">${p.options.map((o) => `${o.label} · ${isPreparing(p) ? '준비 중' : won(o.price)}`).join(' / ')}</p>`
      : '';
    return `
      <a class="card ${spotlight ? 'card--spotlight' : ''} ${p.onSale ? '' : 'card--off'}" href="product.html?id=${p.id}">
        <div class="card__media">
          <img src="${p.image}" alt="${p.name}" loading="lazy" />
          <span class="${tagClass}">${tagText}</span>
        </div>
        <div class="card__body">
          ${spotlight ? '<span class="card__eyebrow">Now Available</span>' : ''}
          <div class="card__row">
            <h3 class="card__name">${p.name}</h3>
            <span class="card__price">${price}</span>
          </div>
          <p class="card__desc">${p.summary}</p>
          ${opts}
          <span class="card__link">${p.onSale ? '주문하기 →' : '자세히 보기 →'}</span>
        </div>
      </a>
    `;
  }

  function renderGrid() {
    const list = getList();
    const shown = list.slice(0, state.visible);
    if ($count) $count.innerHTML = `상품 <strong>${list.length}</strong>개`;

    const isSingle = SALE_ONLY && shown.length === 1;
    const isTwo = SALE_ONLY && shown.length === 2;
    $grid.classList.toggle('grid--single', isSingle);
    $grid.classList.toggle('grid--two', isTwo);
    $grid.innerHTML = shown.length
      ? shown.map((p) => renderCard(p, isSingle)).join('')
      : '<p class="empty">현재 판매 중인 상품이 없습니다.</p>';

    if ($more) {
      if ($more.tagName === 'A') {
        $more.href = 'catalog.html' + (state.variety !== 'all' ? '?variety=' + encodeURIComponent(state.variety) : '');
      } else {
        $more.hidden = list.length <= state.visible;
      }
    }
    syncUrl();
  }

  if ($filters) {
    $filters.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-key]');
      if (!btn) return;
      state.variety = btn.dataset.key;
      state.visible = PAGE_SIZE;
      renderFilters();
      renderGrid();
    });
  }

  if ($sort) $sort.addEventListener('change', () => { state.sort = $sort.value; renderGrid(); });
  if ($more && $more.tagName !== 'A') {
    $more.addEventListener('click', () => { state.visible += PAGE_SIZE; renderGrid(); });
  }

  renderFilters();
  renderGrid();
})();
