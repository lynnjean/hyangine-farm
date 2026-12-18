/* =========================================================
   관리자 로그인
   아이디·비밀번호는 구글 Apps Script 가 확인합니다.
   (Apps Script → 프로젝트 설정 → 스크립트 속성 ADMIN_ID / ADMIN_PASSWORD)
   사이트 파일에는 아이디·비밀번호를 저장하지 않습니다.
   ========================================================= */
(() => {
  const SESSION_KEY = 'hyangine_admin_session';
  const MAX_TRIES = 5;

  const $ = (id) => document.getElementById(id);

  const useApi = typeof Api !== 'undefined' && Api.enabled;
  const readSession = () => { try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch { return null; } };

  function isAuthed() {
    const s = readSession();
    if (!s || !(s.exp > Date.now())) return false;
    return useApi && !!s.token;
  }

  // admin.js 에서 사용: 서버 요청용 토큰, 만료 시 로그인 화면으로
  window.AdminSession = {
    token: () => (readSession() || {}).token || '',
    expired: () => { sessionStorage.removeItem(SESSION_KEY); alert('로그인이 만료되었어요. 다시 로그인해 주세요.'); location.reload(); },
  };

  let started = false;
  function enter() {
    document.body.classList.remove('is-locked');
    $('loginScreen').hidden = true;
    if (!started) { started = true; window.initAdmin(); }
  }

  async function lock() {
    const token = window.AdminSession.token();
    sessionStorage.removeItem(SESSION_KEY);
    if (useApi && token) { try { await Api.call('logout', { token }, { timeout: 5000 }); } catch (e) { /* 무시 */ } }
    location.reload();
  }

  function showLogin() {
    document.body.classList.add('is-locked');
    $('loginScreen').hidden = false;
    setTimeout(() => $('loginId').focus(), 30);
  }

  $('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const $err = $('loginError');
    const $btn = $('loginBtn');

    const id = $('loginId').value.trim();
    const pw = $('loginPw').value;
    if (!id || !pw) { $err.textContent = '아이디와 비밀번호를 입력해 주세요.'; return; }

    $btn.classList.add('is-loading');
    $err.textContent = '';

    // 구글 시트(Apps Script)로 확인
    if (useApi) {
      try {
        const res = await Api.call('login', { id, password: pw });
        sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id, token: res.token, exp: Date.now() + (res.expiresIn || 3600) * 1000 }));
        $('loginForm').reset();
        enter();
      } catch (err) {
        $('loginPw').value = '';
        $('loginPw').focus();
        if (err.code === 'wrong') {
          const b = err.body || {};
          $err.textContent = `아이디 또는 비밀번호가 올바르지 않습니다. (${b.tries || 1}/${b.max || MAX_TRIES})`;
        } else {
          $err.textContent = err.message;
        }
      } finally {
        $btn.classList.remove('is-loading');
      }
      return;
    }

    // 구글 시트가 연결되지 않으면 로그인할 수 없습니다 (사이트에 비밀번호를 두지 않음)
    $btn.classList.remove('is-loading');
    $err.textContent = '구글 시트가 연결되지 않아 로그인할 수 없어요. (js/config.js 확인)';
  });

  $('logoutBtn').addEventListener('click', () => {
    if (confirm('로그아웃할까요?')) lock();
  });

  if (isAuthed()) enter();
  else showLogin();
})();
