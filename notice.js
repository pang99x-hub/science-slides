/* 새 소식(2026-11-22 «업데이트 내용이나 사용방법 같은 공지가 메인화면이나 선생님 페이지에 바로 나올 수 있게»)
   2026-11-23 «새소식이 한줄로 메인화면에 계속 떠있으면 좋겠고»: 닫는 카드 대신 늘 떠 있는 한 줄로 바꿨다.
   notice.json 최근 소식 다섯 개의 제목을 <div id="notice"> 자리 한 줄에서 4초마다 돌리고, 누르면 그 소식을 펼쳐 본다.
   아직 펼쳐 보지 않은 소식에는 «NEW» 표시가 붙는다(localStorage kkumteul:notice-seen에 본 id를 적는다).
   새 소식은 notice.json 맨 위에 하나 더 적으면 된다. 빌드할 필요 없다.
   data-who="teacher"인 자리는 로그인한 선생님에게만, who가 "all"인 소식은 누구에게나 띄운다.
   data-mode="list"인 자리(사용 안내 쪽)는 지난 소식을 모두 펼쳐 적는다. */
(function () {
  'use strict';
  var box = document.getElementById('notice');
  if (!box || !window.fetch) return;
  var SEEN = 'kkumteul:notice-seen', list = box.getAttribute('data-mode') === 'list';
  var teacher = false;
  try { teacher = !!JSON.parse(localStorage.getItem('science-room:session') || 'null'); } catch (e) { /* 처음 */ }
  var css = '.nt-line{margin:0 0 16px;border:1.5px solid var(--ink,#1b2333);border-radius:12px;background:#fffbe6}'
    + '.nt-line summary{list-style:none;display:flex;align-items:center;gap:10px;min-height:44px;padding:6px 14px;cursor:pointer;font-size:15px;line-height:1.35}'
    + '.nt-line summary::-webkit-details-marker{display:none}'
    + '.nt-line .nt-tag{flex:none;font:800 12px/1 var(--f-body,inherit);color:#fff;background:#1f7a4d;border-radius:999px;padding:5px 9px}'
    + '.nt-line .nt-t{flex:1;min-width:0;font-weight:700;color:var(--ink,#1b2333);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.nt-line .nt-new{flex:none;font:800 11px/1 var(--f-body,inherit);color:#fff;background:#d6452b;border-radius:999px;padding:4px 7px}'
    + '.nt-line .nt-date{flex:none;font-size:13px;color:#4b566a}'
    + '.nt-line .nt-ar{flex:none;transition:transform .15s;color:#4b566a}.nt-line[open] .nt-ar{transform:rotate(180deg)}'
    + '.nt-line .nt-body{padding:0 16px 14px;border-top:1px dashed #c9c2a0}'
    + '.nt-line ul{margin:10px 0;padding-left:1.2em;display:grid;gap:4px;color:#2b3446;font-size:15px;line-height:1.55}'
    + '.nt-line .nt-acts{display:flex;flex-wrap:wrap;gap:8px}'
    + '@media (max-width:520px){.nt-line .nt-date{display:none}}'
    + '.nt-card{margin:0 0 14px;padding:14px 18px;border:1.5px solid var(--ink,#1b2333);border-radius:14px;background:#fff}'
    + '.nt-card .nt-top{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:0 0 6px}'
    + '.nt-card .nt-tag{font:800 12px/1 var(--f-body,inherit);color:#fff;background:#1f7a4d;border-radius:999px;padding:5px 9px}'
    + '.nt-card h2{margin:0;font-size:19px;line-height:1.3}.nt-card .nt-date{font-size:13px;color:#4b566a}'
    + '.nt-card ul{margin:6px 0 4px;padding-left:1.2em;display:grid;gap:4px;color:#2b3446;font-size:15px;line-height:1.55}';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // items는 운영자가 notice.json에 적는 글이라 <b> 같은 꾸밈을 그대로 쓴다
  function items(n) { return n.items && n.items.length ? '<ul>' + n.items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' : ''; }
  function card(n) {
    return '<section class="nt-card" data-id="' + esc(n.id) + '">'
      + '<p class="nt-top"><span class="nt-tag">새 소식</span><span class="nt-date">' + esc(n.date || n.id) + '</span></p>'
      + '<h2>' + esc(n.title) + '</h2>' + items(n) + '</section>';
  }
  function line(n, fresh) {
    var acts = (n.link ? '<a class="btn small main" href="' + esc(n.link.href) + '">' + esc(n.link.text || '자세히 보기') + '</a>' : '')
      + '<a class="btn small" href="board.html#news">지난 소식 모두 보기</a>';   // 2026-11-23 지난 소식은 «이야기 › 새 소식» 탭에
    return '<details class="nt-line" data-id="' + esc(n.id) + '"><summary>'
      + '<span class="nt-tag">새 소식</span><span class="nt-t">' + esc(n.title) + '</span>'
      + (fresh ? '<span class="nt-new">NEW</span>' : '') + '<span class="nt-date">' + esc(n.date || n.id) + '</span>'
      + '<svg class="nt-ar" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
      + '</summary><div class="nt-body">' + items(n) + (acts ? '<div class="nt-acts">' + acts + '</div>' : '') + '</div></details>';
  }
  fetch(box.getAttribute('data-src') || 'notice.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : []; }).then(function (all) {
    if (!Array.isArray(all) || !all.length) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    if (list) { box.innerHTML = all.map(card).join(''); return; }
    var mine = all.filter(function (n) { return n.who === 'all' || teacher || box.getAttribute('data-who') !== 'teacher'; });
    // 2026-11-28 «새소식이 돌아가면서 제목이 나오고, 클릭하면 볼수있게»: 최근 다섯 개 제목을 4초마다 돌리고, 누르면 그때 보이는 소식을 펼친다
    var pool = mine.slice(0, 5), at = 0, seen = '';
    if (!pool.length) return;
    try { seen = localStorage.getItem(SEEN) || ''; } catch (e) { /* 막혀도 보인다 */ }
    function show(i) {
      var was = box.firstChild, open = was && was.open;
      at = (i + pool.length) % pool.length;
      box.innerHTML = line(pool[at], seen < pool[at].id);
      var d = box.firstChild, n = pool[at];
      if (pool.length > 1) d.querySelector('.nt-date').insertAdjacentHTML('afterend', '<span class="nt-date">' + (at + 1) + '/' + pool.length + '</span>');
      if (open) d.open = true;
      d.addEventListener('toggle', function () {
        if (!d.open) return;
        if (seen < n.id) { seen = n.id; try { localStorage.setItem(SEEN, n.id); } catch (e) { /* 표시만 남는다 */ } }
        var x = d.querySelector('.nt-new'); if (x) x.remove();
      });
      // 마우스가 올라가 있을 때만 멈춘다 — 누르면 남는 초점·폰 터치로 멈추면 닫은 뒤에도 다시 돌지 않았다(11/28)
      d.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hold = true; });
      d.addEventListener('pointerleave', function () { hold = false; });
    }
    var hold = false;
    show(0);
    if (pool.length > 1) setInterval(function () {
      var d = box.firstChild;
      if (d && d.open) { hold = false; return; }
      if (hold || document.hidden) return;   // 펼쳐 읽는 중·손이 올라가 있을 때는 멈춘다
      show(at + 1);
    }, 4000);
  }).catch(function () { /* 소식이 없어도 쪽은 그대로 */ });
})();
