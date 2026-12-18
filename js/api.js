/* =========================================================
   구글 시트(Apps Script) 연결
   - js/config.js 의 sheetApiUrl 이 있으면 Api.enabled === true
   - Content-Type 을 text/plain 으로 보내야 브라우저 사전 요청(CORS preflight) 없이
     Apps Script 웹 앱으로 바로 전달됩니다.
   ========================================================= */
const Api = (() => {
  const url = ((window.HYANGINE_CONFIG || {}).sheetApiUrl || '').trim();

  // 서버 오류 코드 → 사용자 안내 문구
  const MESSAGES = {
    network: '서버에 연결하지 못했어요. 인터넷 연결을 확인하고 잠시 후 다시 시도해 주세요.',
    not_for_sale: '지금은 판매하지 않는 상품이에요. 새로고침 후 다시 확인해 주세요.',
    bad_option: '옵션 정보가 올바르지 않아요. 새로고침 후 다시 시도해 주세요.',
    bad_qty: '수량을 다시 확인해 주세요.',
    bad_input: '받는 분 이름·연락처·주소를 다시 확인해 주세요.',
    bad_email: '올바른 이메일 형식이 아닙니다.',
    not_configured: '관리자 비밀번호가 아직 설정되지 않았어요. (Apps Script 스크립트 속성 확인)',
    locked: '로그인 시도가 너무 많습니다. 1분 후 다시 시도해 주세요.',
    auth: '로그인이 만료되었어요. 다시 로그인해 주세요.',
    busy: '조회 요청이 많아요. 1분 뒤에 다시 시도해 주세요.',
    unknown_action: '서버(Apps Script)가 예전 버전이에요. 관리자에게 알려주세요.',
    server: '서버에서 오류가 발생했어요. 잠시 후 다시 시도해 주세요.',
  };

  async function call(action, data = {}, { timeout = 20000 } = {}) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, ...data }),
        signal: ctrl.signal,
      });
    } catch (err) {
      throw apiError('network');
    } finally {
      clearTimeout(timer);
    }
    let body;
    try { body = await res.json(); } catch (err) { throw apiError('server'); }
    if (!body.ok) throw apiError(body.error || 'server', body);
    return body;
  }

  function apiError(code, body) {
    const err = new Error(MESSAGES[code] || MESSAGES.server);
    err.code = code;
    err.body = body;
    return err;
  }

  return { enabled: !!url, call, message: (code) => MESSAGES[code] || MESSAGES.server };
})();
