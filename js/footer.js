/* 뉴스레터 구독 폼
   - 구글 시트 연결 시(js/config.js): '구독' 탭에 이메일 저장
   - 데모 모드: 이 브라우저(localStorage)에만 저장 */
(() => {
  const form = document.getElementById('newsletterForm');
  if (!form) return;
  const input = document.getElementById('newsletterEmail');
  const msg = document.getElementById('newsletterMsg');
  const KEY = 'hyangine_newsletter';
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const show = (text, isError = false) => {
    msg.textContent = text;
    msg.classList.toggle('is-error', isError);
    input.setAttribute('aria-invalid', String(isError));
  };

  input.addEventListener('input', () => { if (msg.classList.contains('is-error')) show(''); });

  let busy = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    const email = input.value.trim().toLowerCase();
    if (!email) return show('이메일을 입력해 주세요.', true);
    if (!EMAIL_RE.test(email)) return show('올바른 이메일 형식이 아닙니다.', true);

    if (typeof Api !== 'undefined' && Api.enabled) {
      const btn = form.querySelector('[type="submit"]');
      busy = true;
      btn.disabled = true;
      show('신청 중…');
      try {
        const res = await Api.call('subscribe', { email });
        show(res.duplicate ? '이미 구독 중인 이메일입니다.' : '구독 신청이 완료되었습니다. 수확 소식을 보내드릴게요!');
        form.reset();
      } catch (err) {
        show(err.message, true);
      } finally {
        busy = false;
        btn.disabled = false;
      }
      return;
    }

    let list = [];
    try { list = JSON.parse(localStorage.getItem(KEY)) || []; } catch (err) { list = []; }
    if (list.some((x) => x.email === email)) {
      show('이미 구독 중인 이메일입니다.');
    } else {
      list.push({ email, at: new Date().toISOString() });
      localStorage.setItem(KEY, JSON.stringify(list));
      show('구독 신청이 완료되었습니다. 수확 소식을 보내드릴게요!');
    }
    form.reset();
  });
})();

/* 맨 위로 버튼 — 스크롤을 내리기 시작하면 오른쪽 아래에 표시 */
(() => {
  const SHOW_AFTER = 200; // px
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'to-top';
  btn.setAttribute('aria-label', '맨 위로 이동');
  btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  document.body.appendChild(btn);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ticking = false;
  const update = () => {
    btn.classList.toggle('is-shown', window.scrollY > SHOW_AFTER);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    // 키보드 사용자를 위해 페이지 맨 위 로고로 포커스 이동
    const logo = document.querySelector('.site-header .logo');
    if (logo) logo.focus({ preventScroll: true });
  });

  update();
})();

/* 관리자 숨은 입구 — 하단 'Hyangine' 의 i 점 위에 투명한 링크를 맞춰 올림
   글꼴마다 점 위치가 달라서, 같은 글꼴로 'i'를 그려 점의 위치를 직접 찾음 */
(() => {
  const brand = document.querySelector('.footer-brand');
  if (!brand) return;
  const word = brand.querySelector('.footer-wordmark');
  const iEl = brand.querySelector('.wm-i');
  const secret = brand.querySelector('.footer-secret');
  if (!word || !iEl || !secret) return;

  // 기준선(baseline) 측정용 표식
  const mark = document.createElement('span');
  mark.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
  mark.setAttribute('aria-hidden', 'true');
  iEl.appendChild(mark);

  function findDot() {
    const cs = getComputedStyle(word);
    const fs = parseFloat(cs.fontSize);
    const W = Math.ceil(fs), H = Math.ceil(fs * 1.4), x0 = Math.round(fs * 0.3), base = Math.round(fs * 1.1);
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    ctx.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('i', x0, base);
    const px = ctx.getImageData(0, 0, W, H).data;
    const inkRow = (y) => { for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 80) return true; return false; };
    let top = 0;
    while (top < H && !inkRow(top)) top++;
    let bottom = top;
    while (bottom < H && inkRow(bottom)) bottom++; // 점 아래 빈 줄에서 멈춤
    let left = W, right = 0;
    for (let y = top; y < bottom; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 80) { left = Math.min(left, x); right = Math.max(right, x); }
    if (top >= H || right < left) return null;
    return { cx: (left + right) / 2 - x0, cy: (top + bottom) / 2 - base, size: Math.max(right - left, bottom - top) };
  }

  function place() {
    const dot = findDot();
    if (!dot) return;
    const b = brand.getBoundingClientRect();
    const i = iEl.getBoundingClientRect();
    const baseY = mark.getBoundingClientRect().top;
    const size = Math.max(24, dot.size * 1.6); // 손가락으로도 누를 수 있게 점보다 조금 크게
    secret.style.width = secret.style.height = size + 'px';
    secret.style.left = (i.left - b.left + dot.cx - size / 2) + 'px';
    secret.style.top = (baseY - b.top + dot.cy - size / 2) + 'px';
  }

  (document.fonts ? document.fonts.ready : Promise.resolve()).then(place);
  let t;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(place, 100); });
})();
