/* 새 소식(2026-11-22 «업데이트 내용이나 사용방법 같은 공지가 메인화면이나 선생님 페이지에 바로 나올 수 있게»)
   notice.json 맨 위 소식을 <div id="notice"> 자리에 카드로 띄운다. «닫기»를 누르면 이 기기에서는 다음 소식이 올라올 때까지 숨긴다.
   새 소식은 notice.json 맨 위에 하나 더 적으면 된다(id가 바뀌면 다시 뜬다). 빌드할 필요 없다.
   data-who="teacher"인 자리(첫 화면)는 로그인한 선생님에게만, who가 "all"인 소식은 누구에게나 띄운다.
   data-mode="list"인 자리(사용 안내 쪽)는 지난 소식을 모두 펼쳐 적는다. */
(function () {
  'use strict';
  var box = document.getElementById('notice');
  if (!box || !window.fetch) return;
  var SEEN = 'kkumteul:notice-seen', list = box.getAttribute('data-mode') === 'list';
  var teacher = false;
  try { teacher = !!JSON.parse(localStorage.getItem('science-room:session') || 'null'); } catch (e) { /* 처음 */ }
  var css = '.nt-card{position:relative;margin:0 0 18px;padding:16px 52px 16px 18px;border:2px solid var(--ink,#1b2333);border-radius:16px;background:#fffbe6;box-shadow:4px 4px 0 var(--ink,#1b2333)}'
    + '.nt-card .nt-top{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:0 0 6px}'
    + '.nt-card .nt-tag{font:800 12px/1 var(--f-body,inherit);letter-spacing:.04em;color:#fff;background:#1f7a4d;border-radius:999px;padding:5px 9px}'
    + '.nt-card h2{margin:0;font-size:19px;line-height:1.3}.nt-card .nt-date{font-size:13px;color:#4b566a}'
    + '.nt-card ul{margin:6px 0 10px;padding-left:1.2em;display:grid;gap:4px;color:#2b3446;font-size:15px;line-height:1.55}'
    + '.nt-card .nt-acts{display:flex;flex-wrap:wrap;gap:8px}'
    + '.nt-card .nt-x{position:absolute;right:10px;top:10px;width:36px;height:36px;border:0;border-radius:50%;background:none;font-size:22px;line-height:1;cursor:pointer;color:#39445a}'
    + '.nt-card .nt-x:hover{background:rgba(0,0,0,.06)}'
    + '.nt-list .nt-card{background:#fff;box-shadow:none;border-width:1.5px;padding-right:18px}';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function card(n, closable) {
    // items는 운영자가 notice.json에 적는 글이라 <b> 같은 꾸밈을 그대로 쓴다
    return '<section class="nt-card" data-id="' + esc(n.id) + '" aria-label="새 소식">'
      + '<p class="nt-top"><span class="nt-tag">새 소식</span><span class="nt-date">' + esc(n.date || n.id) + '</span></p>'
      + '<h2>' + esc(n.title) + '</h2>'
      + (n.items && n.items.length ? '<ul>' + n.items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' : '')
      + (closable && n.link ? '<div class="nt-acts"><a class="btn small main" href="' + esc(n.link.href) + '">' + esc(n.link.text || '자세히 보기') + '</a><button class="btn small" type="button" data-nt="close">닫기</button></div>' : '')
      + (closable ? '<button class="nt-x" type="button" data-nt="close" aria-label="소식 닫기">×</button>' : '')
      + '</section>';
  }
  fetch(box.getAttribute('data-src') || 'notice.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : []; }).then(function (all) {
    if (!Array.isArray(all) || !all.length) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    if (list) { box.className = (box.className + ' nt-list').trim(); box.innerHTML = all.map(function (n) { return card(n, false); }).join(''); return; }
    var mine = all.filter(function (n) { return n.who === 'all' || teacher || box.getAttribute('data-who') !== 'teacher'; });
    var n = mine[0], seen = '';
    if (!n) return;
    try { seen = localStorage.getItem(SEEN) || ''; } catch (e) { /* 막혀도 보인다 */ }
    if (seen >= n.id) return;
    box.innerHTML = card(n, true);
    box.onclick = function (e) {
      if (!e.target.closest('[data-nt="close"]')) return;
      try { localStorage.setItem(SEEN, n.id); } catch (e2) { /* 이번만 닫힌다 */ }
      box.innerHTML = '';
    };
  }).catch(function () { /* 소식이 없어도 쪽은 그대로 */ });
})();
