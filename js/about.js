/* About 페이지 렌더링 — 내용은 js/about-data.js 에서 수정 */
(() => {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (d) => d.replace(/-/g, '.');
  const paras = (arr) => arr.map((p) => `<p>${esc(p)}</p>`).join('');
  const byDate = (a, b) => b.date.localeCompare(a.date);
  // 주소의 #부분만 바꿈 (현재 경로 유지, 실패해도 기능은 계속 동작)
  const setHash = (h) => { try { history.replaceState(null, '', location.pathname + location.search + (h ? '#' + h : '')); } catch (e) { /* 무시 */ } };

  /* 1. 농장 소개 */
  document.getElementById('introTitle').textContent = FARM_INTRO.title;
  document.getElementById('introBody').innerHTML = paras(FARM_INTRO.body);
  document.getElementById('introFacts').innerHTML = FARM_INTRO.facts
    .map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join('');

  /* 2. 먹는 방법 */
  document.getElementById('guides').innerHTML = FARM_GUIDES.map((g, i) => `
    <article class="guide">
      <header class="guide__head">
        <span class="guide__num">${String(i + 1).padStart(2, '0')}</span>
        <h3>${esc(g.variety)}</h3>
        <span class="guide__season">제철 ${esc(g.season)}</span>
      </header>
      <ul class="guide__tips">${g.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      <div class="guide__storage"><b>보관</b><p>${esc(g.storage)}</p></div>
    </article>`).join('');

  /* 3. 농장 이야기 */
  const posts = [...FARM_POSTS].sort(byDate);
  document.getElementById('posts').innerHTML = posts.length ? posts.map((p) => `
    <article class="post" id="post-${esc(p.id)}">
      <button type="button" class="post__card" data-post="${esc(p.id)}" aria-haspopup="dialog">
        <div class="post__media">${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy" />` : ''}</div>
        <time datetime="${esc(p.date)}">${fmt(p.date)}</time>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.body[0] || '')}</p>
        <span class="post__more">읽어보기 →</span>
      </button>
    </article>`).join('') : '<p class="about-empty">아직 등록된 글이 없습니다.</p>';

  const $modal = document.getElementById('postModal');
  function openPost(id) {
    const p = posts.find((x) => x.id === id);
    if (!p) return;
    document.getElementById('postModalBody').innerHTML = `
      ${p.image ? `<div class="post-view__media"><img src="${esc(p.image)}" alt="" /></div>` : ''}
      <time datetime="${esc(p.date)}">${fmt(p.date)}</time>
      <h2 id="postModalTitle">${esc(p.title)}</h2>
      <div class="post-view__body">${paras(p.body)}</div>`;
    $modal.classList.add('is-open');
    setHash('post-' + p.id);
    $modal.querySelector('[data-close]').focus();
  }
  function closePost() {
    $modal.classList.remove('is-open');
    setHash('stories');
  }
  document.getElementById('posts').addEventListener('click', (e) => {
    const b = e.target.closest('[data-post]');
    if (b) openPost(b.dataset.post);
  });
  $modal.addEventListener('click', (e) => { if (e.target === $modal || e.target.closest('[data-close]')) closePost(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $modal.classList.contains('is-open')) closePost(); });

  /* 탭 전환은 js/tabs.js 에서 처리 */

  /* 주소로 바로 열기: about.html#post-xxx */
  const h = location.hash.slice(1);
  if (h.startsWith('post-')) openPost(h.slice(5));
})();
