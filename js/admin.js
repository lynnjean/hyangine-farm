window.initAdmin = () => {
  /* ---------------- State ----------------
     구글 시트 연결 시(js/config.js) 주문은 Apps Script 에서 불러오고 저장합니다.
     연결 전(데모 모드)에는 이 브라우저(localStorage)의 데이터를 사용합니다. */
  const useApi = typeof Api !== 'undefined' && Api.enabled;
  let orders = useApi ? [] : OrderStore.all();
  const selected = new Set();
  const filters = { q: '', variety: '', pay: '', ship: '' };
  let pendingAction = null;

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------------- Bulk action rules ----------------
     각 액션은 (order) => 실패 사유 문자열 | null 을 반환하는 check와
     성공 시 상태를 바꾸는 apply를 가진다. */
  const ACTIONS = {
    pay: {
      label: '입금 확인',
      desc: '선택한 주문을 입금 완료 상태로 변경합니다.',
      check: (o) => o.pay === PAY.CANCEL ? '취소된 주문입니다'
        : o.pay === PAY.DONE ? '이미 입금 확인된 주문입니다' : null,
      apply: (o) => { o.pay = PAY.DONE; },
    },
    ready: {
      label: '배송 준비',
      desc: '선택한 주문을 배송 준비 상태로 변경합니다.',
      check: (o) => o.ship === SHIP.CANCEL ? '취소된 주문입니다'
        : o.pay !== PAY.DONE ? '입금 확인 전 주문입니다'
        : o.ship === SHIP.READY ? '이미 배송 준비 상태입니다'
        : o.ship !== SHIP.NONE ? `이미 ${o.ship} 상태입니다` : null,
      apply: (o) => { o.ship = SHIP.READY; },
    },
    shipping: {
      label: '배송 중',
      desc: '선택한 주문을 배송 중 상태로 변경합니다.',
      check: (o) => o.ship === SHIP.CANCEL ? '취소된 주문입니다'
        : o.ship === SHIP.SHIPPING ? '이미 배송 중입니다'
        : o.ship === SHIP.DONE ? '이미 배송 완료된 주문입니다'
        : o.ship !== SHIP.READY ? '배송 준비 단계를 먼저 진행해야 합니다' : null,
      apply: (o) => { o.ship = SHIP.SHIPPING; },
    },
    done: {
      label: '처리 완료',
      desc: '선택한 주문을 배송 완료 상태로 변경합니다.',
      check: (o) => o.ship === SHIP.CANCEL ? '취소된 주문입니다'
        : o.ship === SHIP.DONE ? '이미 배송 완료된 주문입니다'
        : o.ship !== SHIP.SHIPPING ? '배송 중 상태의 주문만 완료 처리할 수 있습니다' : null,
      apply: (o) => { o.ship = SHIP.DONE; },
    },
    cancel: {
      label: '취소',
      desc: '선택한 주문을 취소합니다. 취소 후에는 되돌릴 수 없습니다.',
      danger: true,
      check: (o) => o.ship === SHIP.CANCEL ? '이미 취소된 주문입니다'
        : (o.ship === SHIP.SHIPPING || o.ship === SHIP.DONE) ? `${o.ship} 상태의 주문은 취소할 수 없습니다` : null,
      apply: (o) => { o.pay = PAY.CANCEL; o.ship = SHIP.CANCEL; },
    },
  };

  /* ---------------- Helpers ---------------- */
  const badgeClass = {
    [PAY.WAIT]: 'wait', [PAY.DONE]: 'ok', [PAY.CANCEL]: 'cancel',
    [SHIP.NONE]: 'none', [SHIP.READY]: 'ready', [SHIP.SHIPPING]: 'ship', [SHIP.DONE]: 'done',
  };
  const badge = (s) => `<span class="badge badge--${badgeClass[s] || 'none'}">${s}</span>`;

  function toast(msg, type = '') {
    const el = document.createElement('div');
    el.className = `toast ${type ? 'toast--' + type : ''}`;
    el.textContent = msg;
    $('toasts').appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function filtered() {
    const q = filters.q.trim().toLowerCase();
    return orders.filter((o) => {
      if (filters.pay && o.pay !== filters.pay) return false;
      if (filters.ship && o.ship !== filters.ship) return false;
      if (filters.variety) {
        const p = findProduct(o.productId);
        if (!p || p.variety !== filters.variety) return false;
      }
      if (q && ![o.no, o.customer, o.productName, o.phone, o.depositor, o.recipient && o.recipient.name, o.recipient && o.recipient.phone].filter(Boolean).some((v) => String(v).toLowerCase().includes(q))) return false;
      return true;
    });
  }

  /* ---------------- Render ---------------- */
  function renderStats() {
    const count = (fn) => orders.filter(fn).length;
    const items = [
      { label: '전체', n: orders.length, f: {} },
      { label: '입금 대기', n: count((o) => o.pay === PAY.WAIT), f: { pay: PAY.WAIT } },
      { label: '배송 준비', n: count((o) => o.ship === SHIP.READY), f: { ship: SHIP.READY } },
      { label: '배송 중', n: count((o) => o.ship === SHIP.SHIPPING), f: { ship: SHIP.SHIPPING } },
      { label: '배송 완료', n: count((o) => o.ship === SHIP.DONE), f: { ship: SHIP.DONE } },
      { label: '취소', n: count((o) => o.ship === SHIP.CANCEL), f: { ship: SHIP.CANCEL } },
    ];
    $('stats').innerHTML = items.map((it, i) => {
      const active = (it.f.pay || '') === filters.pay && (it.f.ship || '') === filters.ship;
      return `<button type="button" class="stat ${active ? 'is-active' : ''}" data-i="${i}"><span>${it.label}</span><b>${it.n}</b></button>`;
    }).join('');
    $('stats').onclick = (e) => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      const f = items[b.dataset.i].f;
      filters.pay = f.pay || ''; filters.ship = f.ship || '';
      $('fPay').value = filters.pay; $('fShip').value = filters.ship;
      render();
    };
  }

  // 주문자 칸: 보내는 분 + (다를 때만) 받는 분 · 입금자명
  function customerCell(o) {
    const r = o.recipient;
    const extra = [];
    if (r && r.name && r.name !== o.customer) extra.push(`받는 분 ${esc(r.name)}`);
    if (o.depositor && o.depositor !== o.customer) extra.push(`입금자 ${esc(o.depositor)}`);
    return esc(o.customer) + extra.map((t) => `<small class="cell-sub">${t}</small>`).join('');
  }

  function renderTable(list, flashIds = new Set()) {
    $('tbody').innerHTML = list.map((o) => `
      <tr data-id="${o.id}" class="${selected.has(o.id) ? 'is-selected' : ''} ${flashIds.has(o.id) ? 'is-flash' : ''}">
        <td class="col-check"><input type="checkbox" ${selected.has(o.id) ? 'checked' : ''} aria-label="${esc(o.no)} 선택" /></td>
        <td data-k="no"><span class="order-no">${esc(o.no)}</span></td>
        <td data-k="date" class="muted">${formatDateTime(o.createdAt)}</td>
        <td data-k="customer">${customerCell(o)}</td>
        <td data-k="product">${esc(o.productName)}</td>
        <td data-k="option" class="muted">${esc(o.option)} × ${o.qty}</td>
        <td data-k="amount" class="num">${won(o.amount)}</td>
        <td data-k="pay">${badge(o.pay)}</td>
        <td data-k="ship">${badge(o.ship)}</td>
      </tr>`).join('');
    $('empty').hidden = list.length > 0;
  }

  function renderSelection(list) {
    // 화면에서 사라진(필터된) 주문도 선택은 유지하되, 카운트는 전체 선택 기준
    const n = selected.size;
    $('selCount').textContent = n;
    $('bulkbar').hidden = n === 0;

    const visibleSelected = list.filter((o) => selected.has(o.id)).length;
    const all = $('checkAll');
    all.checked = list.length > 0 && visibleSelected === list.length;
    all.indeterminate = visibleSelected > 0 && visibleSelected < list.length;

    $('dlSelected').textContent = `${n}건`;
    $('dlFiltered').textContent = `${list.length}건`;
    document.querySelector('[data-scope="selected"]').disabled = n === 0;
    document.querySelector('[data-scope="filtered"]').disabled = list.length === 0;

    const total = list.reduce((s, o) => s + o.amount, 0);
    $('summaryText').textContent = `검색 결과 ${list.length}건 · 합계 ${won(total)}`;
  }

  function render(flashIds) {
    const list = filtered();
    renderStats();
    renderTable(list, flashIds);
    renderSelection(list);
  }

  /* ---------------- Filters ---------------- */
  VARIETIES.forEach((v) => $('fVariety').insertAdjacentHTML('beforeend', `<option>${v}</option>`));
  Object.values(PAY).forEach((v) => $('fPay').insertAdjacentHTML('beforeend', `<option>${v}</option>`));
  Object.values(SHIP).forEach((v) => $('fShip').insertAdjacentHTML('beforeend', `<option>${v}</option>`));

  let qTimer;
  $('q').addEventListener('input', (e) => { clearTimeout(qTimer); qTimer = setTimeout(() => { filters.q = e.target.value; render(); }, 120); });
  $('fVariety').addEventListener('change', (e) => { filters.variety = e.target.value; render(); });
  $('fPay').addEventListener('change', (e) => { filters.pay = e.target.value; render(); });
  $('fShip').addEventListener('change', (e) => { filters.ship = e.target.value; render(); });
  $('clearFilters').addEventListener('click', () => {
    Object.keys(filters).forEach((k) => (filters[k] = ''));
    $('filterForm').reset();
    render();
  });

  /* ---------------- Selection ---------------- */
  $('tbody').addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-id]');
    if (!tr) return;
    const id = tr.dataset.id;
    selected.has(id) ? selected.delete(id) : selected.add(id);
    tr.classList.toggle('is-selected', selected.has(id));
    tr.querySelector('input').checked = selected.has(id);
    renderSelection(filtered());
  });
  $('checkAll').addEventListener('change', (e) => {
    const list = filtered();
    list.forEach((o) => (e.target.checked ? selected.add(o.id) : selected.delete(o.id)));
    render();
  });
  $('clearSel').addEventListener('click', () => { selected.clear(); render(); });

  /* ---------------- Modals ---------------- */
  const openModal = (id) => $(id).classList.add('is-open');
  const closeModal = (id) => $(id).classList.remove('is-open');
  document.querySelectorAll('.modal').forEach((m) => m.addEventListener('click', (e) => {
    if (e.target === m || e.target.hasAttribute('data-close')) m.classList.remove('is-open');
  }));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { document.querySelectorAll('.modal.is-open').forEach((m) => m.classList.remove('is-open')); closeDropdown(); }
  });

  /* ---------------- Bulk actions ---------------- */
  $('bulkbar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    if (!b) return;
    const action = ACTIONS[b.dataset.action];
    const targets = orders.filter((o) => selected.has(o.id));
    const willFail = targets.filter((o) => action.check(o)).length;

    pendingAction = b.dataset.action;
    $('confirmTitle').textContent = `${targets.length}건을 '${action.label}' 처리할까요?`;
    $('confirmDesc').innerHTML = esc(action.desc) + (willFail ? `<br><span style="color:var(--danger)">이 중 ${willFail}건은 현재 상태상 처리되지 않을 수 있습니다.</span>` : '');
    $('confirmList').innerHTML = targets.map((o) => `<div><span class="order-no">${esc(o.no)}</span><span>${esc(o.customer)} · ${o.pay} / ${o.ship}</span></div>`).join('');
    const ok = $('confirmOk');
    ok.textContent = action.label + ' 실행';
    ok.className = `btn btn--sm ${action.danger ? 'btn--danger' : 'btn--black'}`;
    openModal('confirmModal');
  });

  $('confirmOk').addEventListener('click', async () => {
    const action = ACTIONS[pendingAction];
    if (!action) return;
    const ok = $('confirmOk');
    if (ok.classList.contains('is-loading')) return;
    ok.classList.add('is-loading');

    const finish = (successes, failures) => {
      // 성공한 주문은 선택 해제, 실패한 주문은 선택 유지 (재처리 편의)
      successes.forEach((id) => selected.delete(id));
      ok.classList.remove('is-loading');
      closeModal('confirmModal');
      render(new Set(successes));
      showResult(action, successes.length, failures);
    };

    // 구글 시트: 서버가 같은 규칙으로 검사·저장하고 최신 목록을 돌려줌
    if (useApi) {
      const before = new Map(orders.map((o) => [o.id, o]));
      try {
        const res = await Api.call('bulk', { token: AdminSession.token(), kind: pendingAction, ids: [...selected] });
        orders = res.orders;
        const now = new Map(orders.map((o) => [o.id, o]));
        const failures = res.failures.map(({ id, reason }) => ({ o: now.get(id) || before.get(id) || { no: id, customer: '' }, reason }));
        finish(res.successes, failures);
      } catch (err) {
        ok.classList.remove('is-loading');
        if (err.code === 'auth') return AdminSession.expired();
        toast(err.message, 'error');
      }
      return;
    }

    // 데모 모드: 서버 호출을 흉내내는 짧은 지연
    setTimeout(() => {
      const successes = [];
      const failures = [];
      orders.forEach((o) => {
        if (!selected.has(o.id)) return;
        const reason = action.check(o);
        if (reason) failures.push({ o, reason });
        else { action.apply(o); successes.push(o.id); }
      });
      OrderStore.save(orders);
      finish(successes, failures);
    }, 450);
  });

  function showResult(action, okCount, failures) {
    $('resultTitle').textContent = `'${action.label}' 처리 결과`;
    $('resultStats').innerHTML = `
      <div class="ok"><span>성공</span><b>${okCount}건</b></div>
      <div class="fail"><span>실패</span><b>${failures.length}건</b></div>`;
    $('resultFails').innerHTML = failures.length
      ? `<p style="margin:0 0 8px;font-size:12px;color:var(--gray-700)">실패한 주문은 선택 상태로 남겨두었습니다.</p>
         <ul class="fail-list">${failures.map(({ o, reason }) => `<li><span class="order-no">${esc(o.no)} · ${esc(o.customer)}</span><em>${esc(reason)}</em></li>`).join('')}</ul>`
      : '';
    if (failures.length) openModal('resultModal');
    else toast(`${okCount}건 '${action.label}' 처리 완료`);
  }

  /* ---------------- Excel (XLSX) ---------------- */
  const dd = $('excelDropdown');
  function closeDropdown() { dd.classList.remove('is-open'); $('excelBtn').setAttribute('aria-expanded', 'false'); }
  $('excelBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    const open = dd.classList.toggle('is-open');
    $('excelBtn').setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (e) => { if (!dd.contains(e.target)) closeDropdown(); });

  dd.querySelector('.dropdown__menu').addEventListener('click', (e) => {
    const b = e.target.closest('[data-scope]');
    if (!b || b.disabled) return;
    closeDropdown();
    const scope = b.dataset.scope;
    const list = scope === 'selected' ? orders.filter((o) => selected.has(o.id)) : filtered();
    downloadXlsx(list, scope);
  });

  function downloadXlsx(list, scope) {
    const btn = $('excelBtn');
    if (typeof XLSX === 'undefined') {
      toast('엑셀 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.', 'error');
      return;
    }
    const scopeLabel = scope === 'selected' ? '선택주문' : '검색결과';
    btn.classList.add('is-loading');
    toast(`${scopeLabel} ${list.length}건 엑셀 생성 중…`);

    setTimeout(() => {
      try {
        const rows = list.map((o) => ({
          주문번호: o.no,
          주문일시: formatDateTime(o.createdAt),
          '보내는 분': o.customer,
          '보내는 분 연락처': o.phone || '',
          '받는 분': (o.recipient && o.recipient.name) || o.customer,
          '받는 분 연락처': (o.recipient && o.recipient.phone) || o.phone || '',
          주소: (o.recipient && o.recipient.address) || '',
          입금자명: o.depositor || o.customer,
          상품명: o.productName,
          옵션: o.option,
          수량: o.qty,
          금액: o.amount,
          입금상태: o.pay,
          배송상태: o.ship,
        }));
        const ws = XLSX.utils.json_to_sheet(rows);
        ws['!cols'] = [18, 17, 10, 15, 16, 8, 6, 12, 10, 10].map((w) => ({ wch: w }));
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, '주문목록');
        const d = new Date();
        const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}_${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
        XLSX.writeFile(wb, `향이네농장_주문_${scopeLabel}_${list.length}건_${stamp}.xlsx`);
        toast(`다운로드 완료 · ${scopeLabel} ${list.length}건`);
      } catch (err) {
        console.error(err);
        toast('엑셀 파일 생성에 실패했습니다.', 'error');
      } finally {
        btn.classList.remove('is-loading');
      }
    }, 300);
  }

  /* ---------------- 새로고침(구글 시트) / 데모 초기화 ---------------- */
  async function loadFromSheet() {
    const $btn = $('resetBtn');
    $btn.classList.add('is-loading');
    $('empty').textContent = '주문을 불러오는 중…';
    $('empty').hidden = orders.length > 0;
    try {
      const res = await Api.call('list', { token: AdminSession.token() });
      orders = res.orders;
      // 사라진 주문은 선택에서 제외
      const ids = new Set(orders.map((o) => o.id));
      [...selected].forEach((id) => { if (!ids.has(id)) selected.delete(id); });
      $('empty').textContent = '조건에 맞는 주문이 없습니다.';
      render();
    } catch (err) {
      if (err.code === 'auth') return AdminSession.expired();
      $('empty').textContent = '주문을 불러오지 못했어요. [새로고침]을 눌러 다시 시도해 주세요.';
      $('empty').hidden = orders.length > 0;
      toast(err.message, 'error');
    } finally {
      $btn.classList.remove('is-loading');
    }
  }

  if (useApi) {
    $('resetBtn').textContent = '새로고침';
    $('resetBtn').title = '구글 시트에서 최신 주문 불러오기';
    $('resetBtn').addEventListener('click', loadFromSheet);
  } else {
    $('resetBtn').addEventListener('click', () => {
      if (!confirm('주문 데이터를 데모 샘플로 초기화할까요? 쇼핑몰에서 접수된 테스트 주문도 삭제됩니다.')) return;
      orders = OrderStore.reset();
      selected.clear();
      render();
      toast('데모 데이터로 초기화했습니다');
    });
  }

  render();
  if (useApi) loadFromSheet();
};
