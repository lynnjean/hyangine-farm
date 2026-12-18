/* =========================================================
   Orders — 이 기기에서 주문한 내역 다시 보기
   - 목록: 주문할 때 브라우저에 저장해 둔 주문 (data.js 의 MyOrders)
   - 상태: 구글 시트 연결 시 주문번호+연락처로 최신 입금·배송 상태를 불러옴
   - 찾기: 다른 기기에서 주문했으면 주문번호+연락처로 찾아서 목록에 추가
   ========================================================= */
(() => {
  // 입금 계좌 (주문 완료 화면과 같은 정보)
  const BANK = { name: '농협', number: '903079-56-021659', holder: '오행숙' };
  const CONTACT = '010-2698-6431';

  const $ = (id) => document.getElementById(id);
  const $list = $('ordersList');
  const useApi = typeof Api !== 'undefined' && Api.enabled;
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const digits = (v) => String(v || '').replace(/\D/g, '');

  const toast = (msg, type = '') => {
    const el = document.createElement('div');
    el.className = `toast ${type ? 'toast--' + type : ''}`;
    el.textContent = msg;
    $('toasts').appendChild(el);
    setTimeout(() => el.remove(), 2800);
  };

  /* ---------------- 진행 단계 ---------------- */
  const STEPS = ['주문 접수', '입금 확인', '배송 준비', '배송 중', '배송 완료'];
  function stepIndex(o) {
    if (o.ship === SHIP.DONE) return 4;
    if (o.ship === SHIP.SHIPPING) return 3;
    if (o.ship === SHIP.READY) return 2;
    if (o.pay === PAY.DONE) return 1;
    return 0;
  }
  const isCancelled = (o) => o.pay === PAY.CANCEL || o.ship === SHIP.CANCEL;

  /* ---------------- 그리기 ---------------- */
  // 주문할 때 입력한 정보 (받는 분 · 보내는 분 · 입금자)
  function details(o) {
    const rows = [];
    const row = (k, v) => { if (v) rows.push(`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`); };
    row('받는 분', o.recipientName);
    row('받는 분 연락처', o.recipientPhone);
    row('배송 주소', o.address);
    const sameSender = o.senderName && o.senderName === o.recipientName && digits(o.senderPhone) === digits(o.recipientPhone);
    if (!sameSender) {
      row('보내는 분', o.senderName);
      row('보내는 분 연락처', o.senderPhone);
    }
    row('입금자명', o.depositor);
    if (!rows.length) return '';
    return `
      <details class="my-order__info">
        <summary>주문 정보 보기</summary>
        <dl>${rows.join('')}</dl>
      </details>`;
  }

  function card(o) {
    const cancelled = isCancelled(o);
    const step = stepIndex(o);
    const waiting = !cancelled && o.pay === PAY.WAIT;
    return `
      <article class="my-order ${cancelled ? 'is-cancelled' : ''}">
        <header class="my-order__head">
          <span class="order-no">${esc(o.no)}</span>
          <time>${o.createdAt ? formatDateTime(o.createdAt) : ''}</time>
        </header>

        <div class="my-order__main">
          <div>
            <b>${esc(o.productName)}</b>
            <span>${esc(o.option)} × ${Number(o.qty) || 1}</span>
          </div>
          <strong>${won(Number(o.amount) || 0)}</strong>
        </div>

        ${cancelled
          ? '<p class="my-order__cancel">취소된 주문이에요.</p>'
          : `<ol class="steps" aria-label="진행 상태: ${STEPS[step]}">
              ${STEPS.map((s, i) => `<li class="${i < step ? 'is-done' : ''} ${i === step ? 'is-now' : ''}">${s}</li>`).join('')}
            </ol>`}

        ${waiting ? `
          <div class="bank-box">
            <div>
              <span>입금 계좌 · 입금자명 ${esc(o.depositor || '')}</span>
              <strong>${BANK.name} ${BANK.number}</strong>
              <small>예금주 ${BANK.holder} · ${won(Number(o.amount) || 0)}</small>
            </div>
            <button type="button" class="copy-btn" data-copy="${BANK.number}">계좌 복사</button>
          </div>` : ''}

        ${details(o)}

        <footer class="my-order__foot">
          <span>문의 <a href="tel:${digits(CONTACT)}">${CONTACT}</a></span>
          <button type="button" class="icon-btn" data-remove="${esc(o.no)}" aria-label="주문 ${esc(o.no)} 목록에서 삭제" title="삭제">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>
          </button>
        </footer>
      </article>`;
  }

  function render() {
    const list = MyOrders.all();
    $('ordersCount').textContent = list.length ? `주문 ${list.length}건` : '';
    $list.innerHTML = list.length
      ? list.map(card).join('')
      : `<div class="orders__empty">
           <p>이 기기에서 주문한 내역이 없어요.</p>
           <a class="btn" href="catalog.html">상품 보러 가기 →</a>
         </div>`;
  }

  /* ---------------- 최신 상태 불러오기 ---------------- */
  // 서버(또는 데모 저장소)에서 받은 주문으로 내 목록의 상태를 갱신
  function merge(found, phoneByNo = {}) {
    const mine = MyOrders.all();
    found.forEach((f) => {
      const cur = mine.find((x) => x.no === f.no) || {};
      MyOrders.upsert({ ...cur, ...f, phone: cur.phone || phoneByNo[f.no] });
    });
  }

  function demoLookup(items) {
    const all = OrderStore.all();
    return all.filter((o) => items.some((w) => w.no === o.no &&
      (digits(w.phone) === digits(o.phone) || digits(w.phone) === digits(o.recipient && o.recipient.phone))))
      .map((o) => ({
        no: o.no, createdAt: o.createdAt, productId: o.productId, productName: o.productName,
        option: o.option, qty: o.qty, amount: o.amount, depositor: o.depositor || o.customer,
        recipientName: (o.recipient && o.recipient.name) || o.customer,
        recipientPhone: (o.recipient && o.recipient.phone) || o.phone, address: (o.recipient && o.recipient.address) || '',
        senderName: o.customer, senderPhone: o.phone, pay: o.pay, ship: o.ship,
      }));
  }

  async function lookup(items) {
    if (useApi) return (await Api.call('lookup', { items })).orders;
    return demoLookup(items);
  }

  async function refresh({ quiet = false } = {}) {
    const mine = MyOrders.all();
    if (!mine.length) return;
    try {
      const found = await lookup(mine.slice(0, 30).map(({ no, phone }) => ({ no, phone })));
      merge(found);
      render();
      if (!quiet) toast('최신 상태로 불러왔어요');
    } catch (err) {
      if (!quiet) toast(err.message || '상태를 불러오지 못했어요.', 'error');
    }
  }

  /* ---------------- 이벤트 ---------------- */

  $list.addEventListener('click', async (e) => {
    const copy = e.target.closest('[data-copy]');
    if (copy) {
      try { await navigator.clipboard.writeText(copy.dataset.copy); toast('계좌번호를 복사했어요'); }
      catch (err) { toast(`복사가 안 되면 직접 적어주세요: ${BANK.name} ${copy.dataset.copy}`); }
      return;
    }
    const rm = e.target.closest('[data-remove]');
    if (rm) openRemove(rm.dataset.remove, rm);
  });

  /* ---------------- 삭제 확인 팝업 ---------------- */
  const $modal = $('removeModal');
  let pendingNo = null;
  let opener = null;
  function openRemove(no, btn) {
    pendingNo = no;
    opener = btn;
    $modal.classList.add('is-open');
    $('removeOk').focus({ focusVisible: false });
  }
  function closeRemove() {
    $modal.classList.remove('is-open');
    pendingNo = null;
    if (opener && document.contains(opener)) opener.focus();
  }
  $('removeOk').addEventListener('click', () => {
    if (pendingNo) {
      MyOrders.remove(pendingNo);
      render();
      toast('목록에서 삭제했어요');
    }
    opener = null;
    closeRemove();
  });
  $modal.addEventListener('click', (e) => {
    if (e.target === $modal || e.target.hasAttribute('data-close')) closeRemove();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $modal.classList.contains('is-open')) closeRemove();
  });

  let finding = false;
  $('findForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (finding) return;
    const no = $('findNo').value.trim().toUpperCase();
    const phone = $('findPhone').value.trim();
    const $msg = $('findMsg');
    $msg.classList.remove('is-error');
    if (!no || digits(phone).length < 8) {
      $msg.textContent = '주문번호와 연락처를 모두 입력해 주세요.';
      $msg.classList.add('is-error');
      return;
    }
    finding = true;
    const btn = e.target.querySelector('[type="submit"]');
    btn.disabled = true;
    $msg.textContent = '찾는 중…';
    try {
      const found = await lookup([{ no, phone }]);
      if (!found.length) {
        $msg.textContent = '일치하는 주문이 없어요. 주문번호와 연락처를 다시 확인해 주세요.';
        $msg.classList.add('is-error');
      } else {
        merge(found, { [found[0].no]: phone });
        render();
        $msg.textContent = '주문을 찾아서 목록에 추가했어요.';
        e.target.reset();
      }
    } catch (err) {
      $msg.textContent = err.message || '조회하지 못했어요. 잠시 후 다시 시도해 주세요.';
      $msg.classList.add('is-error');
    } finally {
      finding = false;
      btn.disabled = false;
    }
  });

  render();
  refresh({ quiet: true }); // 들어올 때 최신 상태로 한 번 갱신
})();
