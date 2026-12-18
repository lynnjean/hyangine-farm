(() => {
  const params = new URLSearchParams(location.search);
  const $app = document.getElementById('app');
  const product = findProduct(params.get('id'));

  // 없는 상품 주소면 다른 상품을 보여주지 않고 안내
  if (!product) {
    $app.innerHTML = `
      <section class="pdp-missing">
        <h1>상품을 찾을 수 없습니다</h1>
        <p>주소가 잘못되었거나 판매가 끝난 상품일 수 있어요.</p>
        <a class="btn btn--black" href="catalog.html">전체 상품 보기 →</a>
      </section>`;
    return;
  }

  const state = { opt: 0, qty: 1 };
  const gallery = product.gallery && product.gallery.length ? product.gallery : [product.image];
  const img = (i) => gallery[i % gallery.length];

  const toast = (msg, type = '') => {
    const el = document.createElement('div');
    el.className = `toast ${type ? 'toast--' + type : ''}`;
    el.textContent = msg;
    document.getElementById('toasts').appendChild(el);
    setTimeout(() => el.remove(), 2800);
  };

  // 관련 상품: 품절 제외 · 판매 중 먼저(같은 품종 우선), 모자라면 준비 중 상품으로 채움 — 2개
  const pool = PRODUCTS.filter((p) => p.id !== product.id && !p.soldOut);
  const rank = (p) => (p.onSale ? 0 : 2) + (p.variety === product.variety ? 0 : 1);
  const related = [...pool].sort((a, b) => rank(a) - rank(b) || a.order - b.order).slice(0, 2);

  const optionsText = product.options.map((o) => o.label).join(' / ');
  const tips = (typeof EAT_TIPS !== 'undefined' && EAT_TIPS[product.variety]) || [];

  $app.innerHTML = `
    <article class="pdp">
      <!-- 1. 타이틀 · 설명 · 스펙 | 메인 이미지 -->
      <section class="pdp-row pdp-intro">
        <div class="pdp-intro__text">
          <span class="pdp-kicker"><a href="catalog.html">Catalog</a> / <a href="catalog.html?variety=${encodeURIComponent(product.variety)}">${product.variety}</a></span>
          <h1 class="pdp-title">${product.en}<i>.</i></h1>
          <div class="pdp-name-ko">${product.name}</div>
          <p class="pdp-text">${product.summary} 향이네 농장의 ${product.variety}은(는) 나무에서 충분히 익힌 뒤 수확해, 주문이 들어오면 한 알씩 선별해 보내드립니다.</p>

          <!-- 옵션 · 가격 · 수량 · 구매 -->
          <div class="pdp-buy" id="buy">
          <div class="pdp-buy__options">
            <span class="eyebrow">옵션</span>
            <div class="opt-tiles" id="options" role="radiogroup" aria-label="옵션 선택">
              ${product.options.map((o, i) => `
                <button type="button" role="radio" class="opt-tile" data-i="${i}">
                  <b>${o.label}</b><small>${isPreparing(product) ? '준비 중' : won(o.price)}</small>
                </button>`).join('')}
            </div>
            <ul class="pdp-links">
              ${tips.length ? '<li><a href="#eat">먹는 방법</a></li>' : ''}
              <li><a href="#spec">상품 상세 정보</a></li>
              <li><a href="#ship">배송 안내</a></li>
              <li><a href="#refund">교환 및 환불 안내</a></li>
            </ul>
          </div>

          <div class="pdp-buy__purchase">
            <span class="eyebrow">가격</span>
            <div class="buy-price" id="unitPrice"></div>
            <div class="buy-line">
              <span class="eyebrow">수량</span>
              <span class="qty">
                <button type="button" id="minus" aria-label="수량 줄이기">−</button>
                <output id="qty">1</output>
                <button type="button" id="plus" aria-label="수량 늘리기">+</button>
              </span>
            </div>
            <div class="buy-total"><span id="totalLabel"></span><strong id="total"></strong></div>
            <button class="buy-btn" id="buyBtn" type="button"${product.onSale ? '' : ' disabled'}>${product.onSale ? '구매하기' : product.soldOut ? '품절' : '판매 준비 중'}</button>
            <p class="buy-note">${product.onSale ? '배송비 무료 · 입금 확인 후 1~3일 내 출고' : product.soldOut ? '이번 시즌 준비 물량이 모두 판매되었어요 · 다음 수확 때 다시 만나요' : '현재 수확 시즌 준비 중입니다 · 곧 만나보실 수 있어요'}</p>
          </div>
          </div>
        </div>

        <div class="pdp-intro__media">
          <div class="frame">
            <img src="${img(0)}" alt="${product.name}" />
          </div>
        </div>
      </section>

      <!-- 3. 스토리 텍스트 -->
      <section class="pdp-row pdp-story">
        <div class="pdp-story__text">
          <span class="eyebrow">Hand Picked</span>
          <p class="pdp-text">모든 과일은 향이네 가족이 직접 손으로 수확하고 선별합니다. 따뜻한 하우스 햇살 아래 나무에서 완숙된 ${product.variety}만 골라, 상처 없이 한 알씩 상자에 담습니다.</p>
        </div>
      </section>

      <!-- 4. 와이드 이미지 -->
      <section class="pdp-row pdp-wide">
        <div class="frame"><img src="${img(2)}" alt="${product.name} 상세 이미지" /></div>
      </section>

      ${tips.length ? `
      <!-- 5-0. 맛있게 먹는 방법 -->
      <section class="pdp-row pdp-eat" id="eat">
        <div class="pdp-eat__head">
          <span class="eyebrow">먹는 방법</span>
          <h3>${product.variety} 맛있게 먹는 법</h3>
        </div>
        <ol class="pdp-eat__list">
          ${tips.map((t, i) => `
            <li>
              <span class="pdp-eat__num">${String(i + 1).padStart(2, '0')}</span>
              <b>${t.title}</b>
              <p>${t.text}</p>
            </li>`).join('')}
        </ol>
      </section>` : ''}

      <!-- 5. 상세 정보 · 배송 · 교환/환불 -->
      <section class="pdp-row pdp-info">
        <div class="pdp-info__block" id="spec">
          <span class="eyebrow">상품 상세 정보</span>
          <table class="spec">
            <tr><th>상품명</th><td>${product.name}</td></tr>
            <tr><th>품종</th><td>${product.variety}</td></tr>
            <tr><th>구성</th><td>${optionsText}</td></tr>
            <tr><th>원산지</th><td>국내산 (제주)</td></tr>
            <tr><th>생산자</th><td>향이네 농장</td></tr>
            <tr><th>보관 방법</th><td>서늘한 곳 또는 냉장 보관</td></tr>
          </table>
        </div>
        <div class="pdp-info__block" id="ship">
          <span class="eyebrow">배송 안내</span>
          <ul>
            <li>무통장 입금 확인 후 1~3일 이내 출고됩니다.</li>
            <li>택배사 사정 및 기상 상황에 따라 배송이 지연될 수 있습니다.</li>
            <li>제주 및 도서산간 지역도 추가 배송비 없이 발송됩니다.</li>
            <li>배송 준비 → 배송 중 → 배송 완료 순으로 진행됩니다.</li>
          </ul>
        </div>
        <div class="pdp-info__block" id="refund">
          <span class="eyebrow">교환 및 환불 안내</span>
          <ul>
            <li>신선식품 특성상 단순 변심에 의한 교환·환불은 어렵습니다.</li>
            <li>파손 또는 상품 이상 시 수령 후 24시간 이내 사진과 함께 연락주세요.</li>
            <li>확인 후 재발송 또는 환불해 드립니다.</li>
            <li>배송 준비 전 단계의 주문은 연락 주시면 취소 가능합니다.</li>
          </ul>
        </div>
      </section>

      ${related.length ? `
      <!-- 6. 텍스트 | 관련 상품 -->
      <section class="pdp-row pdp-related">
        <div class="pdp-related__text">
          <span class="eyebrow">From Jeju</span>
          <p class="pdp-text">제주의 화산토와 따뜻한 기후에서 자란 감귤은 향이 깊고 과즙이 풍부합니다. 향이네 농장의 다른 감귤도 만나보세요.</p>
        </div>
        <div class="pdp-related__items">
          ${related.map((p) => `
            <a class="rel-card" href="product.html?id=${p.id}">
              <div class="frame"><img src="${p.image}" alt="${p.name}" loading="lazy" />${p.onSale ? '' : '<span class="rel-card__tag">준비 중</span>'}</div>
              <p><b>${p.name}</b><span>${p.onSale ? won(minPrice(p)) + (p.options.length > 1 ? '~' : '') : '준비 중'}</span></p>
            </a>`).join('')}
        </div>
        <a class="pdp-arrow" href="catalog.html">전체 상품 보기</a>
      </section>
      ` : ''}
    </article>

    <!-- 모바일 하단 고정 구매 바 -->
    <div class="sticky-buy" id="stickyBuy">
      <div><span id="stickyLabel"></span><strong id="stickyTotal"></strong></div>
      <button class="buy-btn" type="button" id="stickyBtn"${product.onSale ? '' : ' disabled'}>${product.onSale ? '구매하기' : product.soldOut ? '품절' : '판매 준비 중'}</button>
    </div>
  `;

  const $opts = document.getElementById('options');

  function update() {
    const o = product.options[state.opt];
    [...$opts.children].forEach((b, i) => {
      b.classList.toggle('is-active', i === state.opt);
      b.setAttribute('aria-checked', i === state.opt);
    });
    const prep = isPreparing(product); // 판매 전이면 가격 대신 '준비 중'
    const total = prep ? '준비 중' : won(o.price * state.qty);
    document.getElementById('qty').textContent = state.qty;
    document.getElementById('unitPrice').textContent = prep ? '준비 중' : won(o.price);
    document.getElementById('totalLabel').textContent = `${o.label} × ${state.qty}`;
    document.getElementById('total').textContent = total;
    document.getElementById('stickyLabel').textContent = `${o.label} × ${state.qty}`;
    document.getElementById('stickyTotal').textContent = total;
  }

  $opts.addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]');
    if (b) { state.opt = Number(b.dataset.i); update(); }
  });
  document.getElementById('minus').onclick = () => { if (state.qty > 1) { state.qty--; update(); } };
  document.getElementById('plus').onclick = () => { if (state.qty < 20) { state.qty++; update(); } };

  // 모바일: 구매 영역이 화면 밖일 때 하단 구매 바 표시
  const $sticky = document.getElementById('stickyBuy');
  new IntersectionObserver(([en]) => {
    $sticky.classList.toggle('is-shown', !en.isIntersecting && en.boundingClientRect.top < 0);
  }).observe(document.querySelector('.pdp-buy__purchase'));

  // 주문 모달
  const $modal = document.getElementById('orderModal');
  const $form = document.getElementById('orderForm');
  const open = () => {
    const o = product.options[state.opt];
    document.getElementById('orderSummary').innerHTML = `
      <div><span>${product.name} · ${o.label} × ${state.qty}</span></div>
      <div style="margin-top:6px"><span>결제 금액</span><strong>${won(o.price * state.qty)}</strong></div>`;
    $form.hidden = false;
    $done.hidden = true;
    $modal.setAttribute('aria-labelledby', 'orderTitle');
    $modal.classList.add('is-open');
    setTimeout(() => document.getElementById('oName').focus(), 50);
  };

  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // 주문 완료 화면: 주문번호 · 입금 금액 · 입금자명 · 계좌
  const $done = document.getElementById('orderDone');
  const showDone = ({ no, amount, depositor, line }) => {
    document.getElementById('orderDoneSummary').innerHTML = `
      ${no ? `<div><span>주문번호</span><strong>${no}</strong></div>` : ''}
      <div><span>${line}</span></div>
      <div><span>입금하실 금액</span><strong>${won(amount)}</strong></div>
      <div><span>입금자명</span><strong>${esc(depositor)}</strong></div>`;
    $form.hidden = true;
    $done.hidden = false;
    $modal.setAttribute('aria-labelledby', 'orderDoneTitle');
    setTimeout(() => $done.querySelector('[data-close]').focus(), 50);
  };

  // 계좌 복사
  $modal.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
      toast('계좌번호를 복사했어요');
    } catch (err) {
      toast(`복사가 안 되면 직접 적어주세요: 농협 ${b.dataset.copy}`);
    }
  });
  const close = () => $modal.classList.remove('is-open');

  if (product.onSale) {
    document.getElementById('buyBtn').onclick = open;
    document.getElementById('stickyBtn').onclick = open;
  }
  $modal.addEventListener('click', (e) => { if (e.target === $modal || e.target.hasAttribute('data-close')) close(); });

  // 보내는 분이 다르면 보내는 분 칸, 입금자명이 다르면 입금자명 칸을 열고 필수로
  const $same = document.getElementById('oSameSender');
  const $diffDep = document.getElementById('oDiffDepositor');
  const syncFields = () => {
    const showSender = !$same.checked;
    document.getElementById('senderFields').hidden = !showSender;
    $form.senderName.required = showSender;
    $form.senderPhone.required = showSender;
    document.getElementById('depositorField').hidden = !$diffDep.checked;
    $form.depositor.required = $diffDep.checked;
  };
  $same.addEventListener('change', () => { syncFields(); if (!$same.checked) $form.senderName.focus(); });
  $diffDep.addEventListener('change', () => { syncFields(); if ($diffDep.checked) $form.depositor.focus(); });
  syncFields();
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  let submitting = false;
  $form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return; // 두 번 눌러 중복 주문되는 것 방지
    const o = product.options[state.opt];
    const v = (k) => $form[k].value.trim();
    const rName = v('name'), rPhone = v('phone');
    const address = [v('address'), v('address2')].filter(Boolean).join(' ');
    const senderName = $same.checked ? rName : v('senderName');
    const senderPhone = $same.checked ? rPhone : v('senderPhone');
    const depositor = $diffDep.checked ? v('depositor') : senderName;

    const line = `${product.name} · ${o.label} × ${state.qty}`;
    const done = (no, amount) => {
      // 이 기기의 '내 주문'에 저장 (Orders 페이지에서 다시 보기)
      if (no) {
        MyOrders.upsert({
          no, phone: senderPhone, createdAt: new Date().toISOString(),
          productId: product.id, productName: product.name, option: o.label, qty: state.qty,
          amount: amount || o.price * state.qty, depositor, recipientName: rName,
          recipientPhone: rPhone, address, senderName, senderPhone,
          pay: PAY.WAIT, ship: SHIP.NONE,
        });
      }
      $form.reset();
      syncFields();
      showDone({ no, amount: amount || o.price * state.qty, depositor, line });
    };

    // 구글 시트 연결 시: 서버에 저장 (금액은 서버가 가격표로 다시 계산)
    if (Api.enabled) {
      const $btn = $form.querySelector('[type="submit"]');
      const label = $btn.textContent;
      submitting = true;
      $btn.disabled = true;
      $btn.textContent = '접수 중…';
      try {
        const res = await Api.call('order', {
          order: {
            productId: product.id,
            option: o.label,
            qty: state.qty,
            recipient: { name: rName, phone: rPhone, address },
            senderName,
            senderPhone,
            depositor,
          },
        });
        done(res.no, res.amount);
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        submitting = false;
        $btn.disabled = false;
        $btn.textContent = label;
      }
      return;
    }

    // 데모 모드: 이 브라우저에만 저장
    const now = new Date();
    const list = OrderStore.all();
    const todayNo = makeOrderNo(now, 0).slice(0, 10);
    const seq = list.filter((x) => x.no.startsWith(todayNo)).length + 1;
    const no = makeOrderNo(now, 100 + seq);
    OrderStore.add({
      id: 'o' + now.getTime(),
      no,
      createdAt: now.toISOString(),
      customer: senderName,           // 보내는 분(주문자)
      phone: senderPhone,
      recipient: { name: rName, phone: rPhone, address },
      depositor,
      productId: product.id,
      productName: product.name,
      option: o.label,
      qty: state.qty,
      amount: o.price * state.qty,
      pay: PAY.WAIT,
      ship: SHIP.NONE,
    });
    done(no);
  });

  update();
})();
