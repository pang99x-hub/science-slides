// 자료실 첫 화면(index.html)을 site.json과 lessons.json으로 만든다. 단원 빌드가 끝날 때마다 불린다.
//   node make-index.mjs
import { addPwa } from './pwa.mjs';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { joinPage, teachPage, boardPage, policyPage } from './pages.mjs';
import { guidePage } from './guide.mjs';
import { teacherGuidePage } from './tguide.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const site = JSON.parse(readFileSync(join(here, 'site.json'), 'utf8'));
const { units } = existsSync(join(here, 'lessons.json')) ? JSON.parse(readFileSync(join(here, 'lessons.json'), 'utf8')) : { units: [] };
// 차시 폴더에 slides.pdf(tools/pdf.mjs가 만든 화면 모음)가 있으면 링크를 단다
const pdfOf = (l) => { const p = posix.join(posix.dirname(l.student), 'slides.pdf'); return existsSync(join(here, p)) ? p : null; };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 참여 코드 넣기: 반·과목 방(6자리)은 join.html로, 한 번 쓰는 방(4자리)은 선생님이 연 차시 학생용으로
const JOIN_JS = String.raw`
(function () {
  var f = document.getElementById('joinf'); if (!f) return;
  var qs = new URLSearchParams(location.search);
  var API = (qs.get('roomapi') || f.dataset.api || '').replace(/\/$/, '');
  var pass = qs.get('roomapi') ? 'roomapi=' + encodeURIComponent(qs.get('roomapi')) : '';
  var say = function (t) { document.getElementById('joinmsg').textContent = t; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var stored = function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  var tail = pass ? '&' + pass : '';
  // 이 기기에서 로그인한 승인 선생님: 내 수업방을 바로 연다
  var sess = stored('science-room:session'), rooms = stored('science-room:classes') || [];
  if (sess && sess.token && sess.status === 'approved') {
    var tm = document.getElementById('tmine');
    tm.innerHTML = '<p class="who2"><b>' + esc(String(sess.name || sess.email).replace(/\s*선생님$/, '')) + '</b> 선생님 · 로그인됨 · <a href="teach.html' + (pass ? '?' + pass : '') + '">선생님 페이지</a></p>'
      + (rooms.length ? '<ul>' + rooms.map(function (r) { return '<li><span><b>' + esc(r.name || '수업방') + '</b> <span class="sub">' + esc((r.classes || []).join(' · ') || r.code) + '</span></span><a class="btn main" href="join.html?room=' + esc(r.code) + tail + '">수업 열기</a></li>'; }).join('') + '</ul>' : '<p class="who2">아직 만든 수업방이 없어요.</p>');
    tm.hidden = false; document.getElementById('tguest').hidden = true;
    // 짝대기 세 개 메뉴(선생님 페이지와 같은 것). shortcut: 안 읽은 쪽지 수는 선생님 페이지에서 마지막으로 본 값이다, 첫 화면에서도 바로 맞아야 하면 /me 를 부른다
    var tp = 'teach.html' + (pass ? '?' + pass : ''), bp = 'board.html' + (pass ? '?' + pass : ''), tm = (sess.talk || 0) + (sess.mine || 0);
    function pd(n) { return n ? '<i class="pdot">' + esc(n) + '</i>' : ''; }   // 새 소식: 쪽지 + 이야기 새 글 + 내 글 반응(저장해 둔 값)
    var dot = pd(sess.notes);
    document.getElementById('prof').innerHTML = '<details class="pmenu"><summary aria-label="내 메뉴"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>' + pd((sess.notes || 0) + tm) + '</summary><div>'
      + '<a href="' + tp + '">선생님 페이지</a><a href="' + bp + '#talk">이야기' + pd(tm) + '</a><a href="' + bp + '#notes">쪽지' + dot + '</a><a href="teacher-guide.html">사용 안내</a><a href="policy.html">약관·개인정보</a></div></details>';
    document.addEventListener('click', function (e) { var m = document.querySelector('.pmenu[open]'); if (m && !m.contains(e.target)) m.open = false; });
    var tg = document.getElementById('tgo'); tg.textContent = rooms.length ? '새 수업방 만들기 · 선생님 페이지' : '새 수업방 만들기'; tg.href = 'teach.html' + (pass ? '?' + pass : '') + '#makecard';
    if (rooms.length) tg.classList.remove('main');
  }
  // 학생: 이 기기로 들어갔던 반·과목 수업방 다시 들어가기
  var seen = [];
  try { for (var k = 0; k < localStorage.length; k++) { var key = localStorage.key(k); if (/^science-room:me:\d{6}$/.test(key)) seen.push(key.slice(16)); } } catch (e) {}
  seen = seen.filter(function (c) { return !rooms.some(function (r) { return r.code === c; }); }).slice(0, 4);
  if (seen.length) Promise.all(seen.map(function (c) { return fetch(API + '/rooms/' + c).then(function (r) { return r.json(); }).then(function (i) { return i.open ? { c: c, i: i, me: stored('science-room:me:' + c) || {} } : null; }, function () { return null; }); })).then(function (list) {
    list = list.filter(Boolean); if (!list.length) return;
    var sm = document.getElementById('smine');
    sm.innerHTML = '<p class="who2">이 기기로 들어갔던 수업방</p><ul>' + list.map(function (x) { return '<li><span><b>' + esc(x.i.name || '수업방') + '</b> <span class="sub">' + esc([x.me.cls, x.me.num ? x.me.num + '번' : ''].filter(Boolean).join(' ')) + '</span></span><a class="btn main" href="join.html?room=' + x.c + tail + '">다시 들어가기</a></li>'; }).join('') + '</ul>';
    sm.hidden = false;
  });
  // 참여 코드(네·여섯 자리) 또는 수업 링크(…?room=코드)에서 코드를 꺼낸다
  var codeOf = function (v) { v = String(v || ''); var m = v.match(/[?&]room=(\d{6}|\d{4})(?!\d)/); if (m) return m[1]; v = v.replace(/\s+/g, ''); return /^(\d{4}|\d{6})$/.test(v) ? v : ''; };
  f.onsubmit = function (e) { e.preventDefault(); enter(f.code.value); };
  f.code.addEventListener('input', function () { if (/room=/.test(f.code.value)) { var c = codeOf(f.code.value); if (c) { f.code.value = c; enter(c); } } });
  var pb = document.getElementById('pastego');
  if (pb && navigator.clipboard && navigator.clipboard.readText) { pb.hidden = false; pb.onclick = function () { navigator.clipboard.readText().then(function (x) { var c = codeOf(x); if (!c) { say('복사해 둔 글에 수업 링크나 코드가 없어요.'); return; } f.code.value = c; enter(c); }, function () { say('붙여넣기를 허용하지 않았어요. 칸을 길게 눌러 붙여 넣어 주세요.'); }); }; }
  var qb = document.getElementById('qrgo');
  if (qb) { if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) qb.hidden = true; else qb.onclick = scan; }
  // 카메라로 QR 읽기: 브라우저가 QR을 읽을 줄 알면(BarcodeDetector) 그것으로, 아니면(아이폰 등) jsQR을 불러 읽는다
  function scan() {
    var box = document.createElement('div'); box.className = 'qrcam'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'QR 찍기');
    box.innerHTML = '<div class="qv"><video playsinline muted autoplay></video><div class="qf"></div></div><p class="qm" aria-live="polite">카메라를 켜는 중…</p><button class="btn" type="button">닫기</button>';
    document.body.appendChild(box);
    var v = box.querySelector('video'), m = box.querySelector('.qm'), stream = null, stop = false, det = null;
    var cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    var close = function () { stop = true; if (stream) stream.getTracks().forEach(function (k) { k.stop(); }); box.remove(); };
    box.querySelector('button').onclick = close;
    var found = function (x) { if (stop) return; var c = codeOf(x); if (!c) { m.textContent = '수업 QR이 아니에요. 선생님 화면의 QR을 찍어 주세요.'; return; } close(); f.code.value = c; enter(c); };
    var lib = function () { return window.jsQR ? Promise.resolve() : new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); };
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then(function (s) {
      if (stop) { s.getTracks().forEach(function (k) { k.stop(); }); return; }
      stream = s; v.srcObject = s; return v.play();
    }).then(function () {
      if ('BarcodeDetector' in window) { try { det = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { det = null; } }
      return det ? null : lib();
    }).then(function () {
      if (stop) return;
      m.textContent = '선생님 화면의 QR을 노란 네모 안에 맞춰 주세요';
      var last = 0, busy = false;
      var tick = function (now) {
        if (stop) return; requestAnimationFrame(tick);
        if (busy || now - last < 180 || v.readyState < 2 || !v.videoWidth) return; last = now;
        if (det) { busy = true; det.detect(v).then(function (r) { busy = false; if (r && r[0]) found(r[0].rawValue); }, function () { busy = false; }); return; }
        var k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight)); cv.width = Math.round(v.videoWidth * k); cv.height = Math.round(v.videoHeight * k);
        cx.drawImage(v, 0, 0, cv.width, cv.height);
        var img = cx.getImageData(0, 0, cv.width, cv.height), q = window.jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
        if (q && q.data) found(q.data);
      };
      requestAnimationFrame(tick);
    }).catch(function (e) {
      m.textContent = e && e.name === 'NotAllowedError' ? '카메라를 허용하지 않았어요. 설정에서 카메라를 허용하거나, 링크를 붙여 넣어 주세요.' : '카메라나 QR 읽기를 열지 못했어요. 코드나 링크를 넣어 주세요.';
    });
  }
  function enter(raw) {
    var code = codeOf(raw);
    if (!code) { say('참여 코드(숫자 네·여섯 자리)나 수업 링크를 넣어 주세요.'); return; }
    say('확인하는 중…');
    fetch(API + '/rooms/' + code).then(function (r) { return r.json(); }).then(function (info) {
      if (!info.open) { say('열려 있는 수업방이 아니에요. 코드를 다시 확인해 주세요.'); return; }
      if (info.locked) { say('선생님이 방을 잠갔어요.'); return; }
      var go = info.wall ? 'wall.html?room=' + code : info.persist ? 'join.html?room=' + code : info.path ? (info.path.indexOf('deck/') === 0 ? 'deck.html?d=' + info.path.slice(5) + '&role=student&' : info.path + '/student.html?') + 'room=' + code : '';
      if (!go) { say('이 코드는 선생님이 띄운 차시 화면에서 넣어요. 그 차시의 체험하기를 열고 사람 모양 단추를 눌러 주세요.'); return; }
      location.href = go + (pass ? '&' + pass : '');
    }, function () { say('연결하지 못했어요. 인터넷 연결을 확인해 주세요.'); });
  };
})();
`;

const unitHtml = (u) => `
  <details class="unit" id="${esc(u.subjectSlug)}-${esc(u.unit)}">
    <summary class="unit-head">
      <h2><span class="code">${esc(u.unit)}</span>${esc(u.unitTitle)}</h2>
      <span class="cnt">${u.lessons.length}차시</span>
    </summary>
    <div class="unit-body">
    <p class="crumbs">${esc(u.subject)} · ${esc(u.area)}</p>
    <p class="std"><b>성취기준 ${esc(u.standard)}</b> ${esc(u.standardText)}</p>
    <ol class="lessons">
${u.lessons.map((l) => `      <li class="lesson">
        <div class="top"><span class="no">${l.n}차시</span><span class="react" data-l="${esc(l.teacher.replace(/\/teacher\.html$/, ''))}" data-t="${esc(`${u.subject} ${u.unit} ${l.n}차시 ${l.title}`)}"><button type="button" data-a="like" aria-label="공감">♡ <b>0</b></button><button type="button" data-a="talk" aria-label="댓글">💬 <b>0</b></button><button type="button" data-a="send" aria-label="공유" title="공유"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg></button></span>${pdfOf(l) ? `<a class="pdf" href="${esc(pdfOf(l))}" download="${esc(`${u.unit} ${l.n}차시 ${l.title}.pdf`)}" title="장마다 마지막 단계까지 연 화면 모음(A4 가로, 인쇄·복습용)">PDF 받기</a>` : ''}</div>
        <h3>${esc(l.title)}</h3>
        <p class="q">${esc(l.question)}</p>
        <p class="meta">${esc(u.textbook)} ${esc(l.pages)}쪽 기준 · ${l.slides}장</p>
        <div class="go"><a class="btn main" href="${esc(l.student)}" title="학생 화면으로 혼자 넘겨 보며 조작해 봐요">체험하기</a><a class="btn" href="${esc(l.teacher)}" title="발표자 메모가 있는 선생님 화면(수업방 없이 띄울 때)">선생님 화면</a></div>
      </li>`).join('\n')}
    </ol>
    <p class="upd">${esc(u.updated)} 고침</p>
    </div>
  </details>`;

const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<script>if (!/^(localhost|127\\.0\\.0\\.1|)$/.test(location.hostname) && /[?&]roomapi=/.test(location.search)) { var u = new URL(location.href); u.searchParams.delete('roomapi'); history.replaceState(null, '', u); }</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(site.sub)} · ${esc(site.name)}</title>
<meta name="description" content="${esc(site.tagline)}">
${site.draft ? '<meta name="robots" content="noindex">\n' : ''}<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hahmlet:wght@700;800&family=IBM+Plex+Sans+KR:wght@400;500;600;700&family=Nanum+Pen+Script&display=swap">
<style>
/* 슬라이드와 같은 «모눈 실험 노트». 프로젝터·종이 느낌 그대로 밝은 판 하나로 둔다 */
:root {
  color-scheme: light;
  --paper: #f2f5f3; --paper-2: #fbfcf9; --grid: #dbe4e2; --grid-strong: #c9d5d3;
  --ink: #1d2433; --ink-2: #4b566a; --ink-3: #6b7587; --rule: #c3cecd;
  --accent: #1f5f4a; --accent-soft: #dcebe4; --hl: #ffe27a; --stamp: #c8402f;
  --f-display: "Hahmlet", "Apple SD Gothic Neo", "Malgun Gothic", serif;
  --f-body: "IBM Plex Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif;
  --f-pen: "Nanum Pen Script", "Apple SD Gothic Neo", cursive;
}
* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body {
  margin: 0; color: var(--ink); font: 400 17px/1.6 var(--f-body); word-break: keep-all; overflow-wrap: break-word;
  background-color: var(--paper);
  background-image: linear-gradient(var(--grid) 1px, transparent 1px), linear-gradient(90deg, var(--grid) 1px, transparent 1px);
  background-size: 32px 32px;
}
.wrap { max-width: 1120px; margin: 0 auto; padding-block: 0 48px; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); }
.draft { background: var(--hl); color: var(--ink); text-align: center; font-weight: 600; padding: 8px 16px; }
header { padding-block: 48px 28px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; }
.brand { font-size: 13px; font-weight: 700; letter-spacing: .18em; color: var(--accent); margin: 0; }
h1 { font: 800 clamp(36px, 7vw, 64px)/1.05 var(--f-display); margin: 0; letter-spacing: -.01em; text-wrap: balance; }
.tag { font-size: 19px; color: var(--ink-2); margin: 0; max-width: 40em; }
/* 상표 꿈틀(2026-11-12): 틀을 깨고 올라오는 새싹. 노란 틀은 제목 옆, 테두리 틀은 다른 쪽 화면, 글자만은 바닥글, 그림만은 아이콘 */
header { position: relative; }
/* 짝대기 단추: 큰 제목 첫 줄의 가운데 높이에 맞추고, 제목이 단추 밑으로 들어가지 않게 자리를 비운다 */
#prof { position: absolute; top: calc(48px + (clamp(36px, 7vw, 64px) * 1.05 - 44px) / 2); right: 0; z-index: 9; } #prof:not(:empty) ~ h1 { padding-right: 56px; }
.pmenu { position: relative; } .pmenu summary { list-style: none; position: relative; width: 44px; height: 44px; display: grid; place-items: center; border: 2px solid var(--ink); border-radius: 12px; background: var(--paper-2); color: var(--ink); cursor: pointer; } .pmenu summary::-webkit-details-marker { display: none; }
.pdot { font-style: normal; padding: 2px 7px; border-radius: 99px; background: var(--stamp); color: var(--paper-2); font: 700 12px/1.2 var(--f-body); } .pmenu summary .pdot { position: absolute; top: -8px; right: -8px; }
.pmenu > div { position: absolute; right: 0; top: 50px; display: grid; min-width: 168px; background: var(--paper-2); border: 2px solid var(--ink); border-radius: 10px; overflow: hidden; }
.pmenu > div > a { min-height: 44px; padding: 0 16px; display: flex; align-items: center; gap: 8px; font: 700 15px/1.2 var(--f-body); color: var(--ink); text-decoration: none; } .pmenu > div > a:hover { background: var(--accent-soft); }
h1 .nm { display: inline-block; margin: -1.1em 0 -.35em .12em; vertical-align: -.2em; transform: rotate(-5deg); line-height: 0; }
h1 .nm img { height: 2em; display: block; }
@media (max-width: 760px) { h1 .nm { margin: -.2em 0 -.2em .1em; vertical-align: -.35em; } h1 .nm img { height: 1.7em; } }
footer { position: relative; }
.stat { margin: 0; white-space: nowrap; max-width: 100%; font-size: clamp(11px, 3.4vw, 17px); overflow: hidden; font-weight: 700; color: var(--ink); justify-self: start; background: var(--paper-2, #fff); border: 2px solid var(--ink); border-radius: 999px; padding: 4px 14px; }
.stat b { color: var(--accent); font-size: 1.15em; }
.stat .since { font-size: .78em; font-weight: 500; color: var(--ink-3, #6b7587); margin-left: 4px; }
/* 통계가 칸보다 길면 왼쪽으로 흘러가며 보인다(같은 줄을 두 번 이어 붙여 끊김 없이) */
.stat .run { display: inline-block; }
.stat.roll .run { animation: statroll var(--roll, 20s) linear infinite; padding-right: 0; }
.stat.roll:hover .run { animation-play-state: paused; }
@keyframes statroll { to { transform: translateX(-50%); } }
@media (prefers-reduced-motion: reduce) { .stat.roll .run { animation: none; } .stat { white-space: normal; border-radius: 14px; } }
.tabs { display: flex; flex-wrap: wrap; gap: 8px; }
.tabs button { min-height: 40px; padding: 0 18px; border: 2px solid var(--ink); border-radius: 999px; background: var(--paper-2); color: var(--ink); font: 700 16px/1 var(--f-body); cursor: pointer; }
.tabs button[aria-selected="true"] { background: var(--ink); color: var(--paper-2); }
#subjtabs { align-items: baseline; gap: 4px 20px; margin: 20px 0 4px; border-bottom: 3px solid var(--ink); padding-bottom: 6px; }
#subjtabs button { min-height: 48px; padding: 0; border: 0; background: none; font: 800 clamp(26px, 5vw, 40px)/1.15 var(--f-display); color: var(--ink-2); opacity: .45; }
#subjtabs button[aria-selected="true"] { background: none; color: var(--ink); opacity: 1; }
#subjnote { font: 600 15px/1.3 var(--f-body); color: var(--ink-2); }
header .vine { height: 46px; margin-top: -18px; justify-self: start; }
.sec h2 .grow { height: 50px; vertical-align: -6px; margin-left: 12px; }
footer .sig { position: absolute; right: 2px; top: 6px; height: 84px; }
footer p { padding-right: 120px; }
.pen { font-family: var(--f-pen); font-size: 30px; color: var(--ink-2); margin: 4px 0 0; transform: rotate(-1deg); transform-origin: left; }
.how { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; margin-bottom: 36px; }
.card { background: var(--paper-2); border: 2px solid var(--ink); border-radius: 8px; padding: 18px 20px; min-width: 0; }
.card h2 { font: 700 20px var(--f-display); margin: 0 0 8px; }
.card ul { margin: 0; padding-left: 20px; display: grid; gap: 4px; }
kbd { font: 600 13px var(--f-body); border: 1.5px solid var(--ink-2); border-bottom-width: 3px; border-radius: 5px; padding: 0 6px; background: var(--paper); }
.unit { background: var(--paper-2); border: 2px solid var(--ink); border-radius: 10px; box-shadow: 4px 4px 0 var(--ink); margin-bottom: 12px; scroll-margin-top: 12px; }
.unit[open] { box-shadow: 6px 6px 0 var(--ink); margin-bottom: 24px; }
.unit-head { display: flex; align-items: center; gap: 12px; padding: 14px 18px; cursor: pointer; list-style: none; border-radius: 8px; }
.unit-head::-webkit-details-marker { display: none; }
.unit-head::after { content: ""; flex: none; width: 12px; height: 12px; border-right: 3px solid var(--ink); border-bottom: 3px solid var(--ink); transform: rotate(45deg) translateY(-3px); transition: transform .2s; }
.unit[open] > .unit-head::after { transform: rotate(-135deg) translateY(-3px); }
.unit-head:hover { background: var(--accent-soft); }
.unit-head:focus-visible { outline: 4px solid var(--hl); outline-offset: 2px; }
.unit-head h2 { flex: 1 1 auto; min-width: 0; }
.unit-head .cnt { flex: none; font-size: 14px; font-weight: 600; color: var(--ink-2); border: 1.5px solid var(--rule); border-radius: 999px; padding: 2px 10px; background: var(--paper); }
.unit-body { display: grid; gap: 6px; padding: 0 22px 14px; }
.unit-body .lessons { margin-top: 10px; }
.allbtn { display: flex; flex-wrap: wrap; gap: 8px; margin-left: auto; }
.allbtn .btn { min-height: 38px; font-size: 15px; }
.subj { margin: 28px 0 4px; font: 800 clamp(28px, 5vw, 40px)/1.15 var(--f-display); display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; border-bottom: 3px solid var(--ink); padding-bottom: 8px; }
.subj span { font: 600 15px/1.3 var(--f-body); color: var(--ink-2); }
.area { margin: 22px 0 10px; font: 700 21px/1.3 var(--f-display); color: var(--accent); }
.crumbs { margin: 0; font-size: 14px; color: var(--ink-2); letter-spacing: .02em; }
.unit h2 { font: 800 clamp(22px, 3.6vw, 30px)/1.15 var(--f-display); margin: 0; display: flex; flex-wrap: wrap; gap: 4px 14px; align-items: baseline; }
.code { font: 600 .55em var(--f-body); border: 2px solid var(--ink); border-radius: 999px; padding: 1px 12px; }
.std { margin: 0; font-size: 15px; color: var(--ink-2); max-width: 60em; }
.std b { color: var(--ink); margin-right: 6px; }
.lessons { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 262px), 1fr)); gap: 14px; }
.lesson { border: 2px solid var(--ink); border-radius: 8px; background: var(--paper); padding: 14px 16px; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.lesson .top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.pdf { font: 600 13px/1 var(--f-body); color: var(--ink-2); text-decoration: none; border: 1.5px solid var(--rule); border-radius: 999px; padding: 5px 10px; background: var(--paper-2); white-space: nowrap; }
.pdf::before { content: "↓ "; }
.saybox { position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%); z-index: 50; font: 600 14px/1 var(--f-body); color: #fff; background: rgba(20, 28, 44, .92); border-radius: 999px; padding: 12px 18px; opacity: 0; pointer-events: none; transition: opacity .2s; } .saybox.on { opacity: 1; }
.react { margin-left: auto; display: flex; align-items: center; gap: 2px; } .react button { font: 600 13px/1 var(--f-body); color: var(--ink-3); background: none; border: 0; border-radius: 999px; padding: 6px 7px; cursor: pointer; display: inline-flex; align-items: center; gap: 3px; } .react button:hover { color: var(--accent); background: var(--paper-2); } .react button.on { color: var(--stamp); } .react b { font-weight: 600; }
.pdf:hover { border-color: var(--accent); color: var(--accent); }
.pdf:focus-visible { outline: 4px solid var(--hl); outline-offset: 2px; }
.lesson .no { align-self: flex-start; font-size: 13px; font-weight: 700; color: var(--paper-2); background: var(--accent); border-radius: 999px; padding: 1px 10px; }
.lesson h3 { font: 700 22px/1.25 var(--f-display); margin: 4px 0 0; }
.lesson .q { font-family: var(--f-pen); font-size: 24px; line-height: 1.15; color: var(--ink-2); margin: 0; }
.lesson .meta { font-size: 13px; color: var(--ink-3); margin: 2px 0 8px; }
.go { margin-top: auto; display: flex; flex-wrap: wrap; gap: 8px; }
.go .btn { padding: 0 14px; }
.btn { display: inline-flex; align-items: center; min-height: 44px; padding: 0 16px; border: 2px solid var(--ink); border-radius: 999px; color: var(--ink); background: var(--paper-2); text-decoration: none; font-weight: 600; }
.btn.main { background: var(--ink); color: var(--paper-2); }
.btn:hover { background: var(--accent); border-color: var(--accent); color: var(--paper-2); }
.btn:focus-visible { outline: 4px solid var(--hl); outline-offset: 2px; }
.doors { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 18px; margin-bottom: 40px; }
.door { background: var(--paper-2); border: 2px solid var(--ink); border-radius: 10px; box-shadow: 6px 6px 0 var(--ink); padding: 20px 22px; display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.door .who { margin: 0; font-size: 13px; font-weight: 700; letter-spacing: .18em; color: var(--accent); }
.door h2 { margin: 0; font: 800 clamp(26px, 4vw, 32px)/1.15 var(--f-display); }
.door p { margin: 0; color: var(--ink-2); }
.door .small { font-size: 14px; color: var(--ink-3); }
.joinf { display: flex; gap: 8px; align-items: stretch; }
.joinf input { font: 800 30px/1 var(--f-display); letter-spacing: .18em; flex: 1 1 0; width: 0; min-width: 0; min-height: 56px; padding: 6px 12px; border: 2px solid var(--ink); border-radius: 8px; background: var(--paper); color: var(--ink); text-align: center; }
.joinf input:focus-visible { outline: 4px solid var(--hl); outline-offset: 2px; }
.joinf .btn { min-height: 56px; flex: none; padding: 0 22px; }
.joinmore, .door .links { display: flex; flex-wrap: wrap; gap: 8px; }
.joinmore .btn, .door .links .btn { flex: 1 1 0; min-width: max-content; justify-content: center; }
.door .links .wide { flex-basis: 100%; min-height: 56px; }
.door .links { row-gap: 12px; }
@media (max-width: 520px) { .door .links .btn:not(.wide) { min-width: 0; padding-inline: 8px; font-size: 14px; white-space: nowrap; } }   /* 2026-11-23 «버튼은 모바일에서는 한줄로»: 사용 안내·학생 쪽 화면 보기를 나란히 */
.joinf input { box-sizing: border-box; height: 56px; min-height: 0; padding-block: 0; }
.mine[hidden] { display: none; }
/* 두 칸을 같은 틀로: 설명 한 줄 → 큰 단추 줄(56px) → 같은 너비 단추 두 개 → 점선 아래 한 줄 */
.door .more { border-top: 1px dashed var(--rule); padding-top: 10px; }
.door .more a { font-weight: 700; color: var(--ink-2); text-decoration: none; }
.door .more a:hover { color: var(--accent); }
.door .more a:focus-visible { outline: 4px solid var(--hl); outline-offset: 2px; }
.qrcam { position: fixed; inset: 0; z-index: 50; background: rgba(20, 24, 33, .94); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 16px; }
.qrcam .qv { position: relative; width: min(92vw, 560px); }
.qrcam video { display: block; width: 100%; max-height: 66vh; object-fit: cover; border-radius: 12px; background: #000; }
.qrcam .qf { position: absolute; left: 50%; top: 50%; width: min(58vw, 280px); aspect-ratio: 1; transform: translate(-50%, -50%); border: 4px solid #ffd84a; border-radius: 16px; box-shadow: 0 0 0 999px rgba(0, 0, 0, .25); pointer-events: none; }
.qrcam .qm { color: #fff; font-weight: 600; text-align: center; margin: 0; max-width: 560px; }
.qrcam .btn { background: #fff; }
.joinmsg { min-height: 1.4em; font-weight: 600; color: var(--stamp) !important; }
.joinmsg:empty { display: none; }
.door ol { margin: 0; padding-left: 1.3em; display: grid; gap: 4px; color: var(--ink-2); }
.mine { display: grid; gap: 8px; }
.mine .who2 { margin: 0; font-size: 15px; color: var(--ink-2); }
.mine ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.mine li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; padding: 10px 12px; border: 2px solid var(--ink); border-radius: 8px; background: var(--paper); }
.mine li b { font-family: var(--f-display); font-size: 18px; }
.mine li .sub { font-size: 14px; color: var(--ink-3); }
.mine .btn { min-height: 40px; }
.door details { border-top: 1px dashed var(--rule); padding-top: 10px; display: grid; gap: 8px; }
.door details summary { cursor: pointer; font-weight: 700; color: var(--ink-2); }
.door details p { font-size: 15px; margin-top: 6px; }
button.btn { font: inherit; font-weight: 600; cursor: pointer; }
.sec { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; margin: 0 0 16px; }
.sec h2 { margin: 0; font: 800 clamp(24px, 4vw, 30px)/1.2 var(--f-display); }
.sec p { margin: 0; color: var(--ink-2); font-size: 15px; }
.upd { text-align: right; font-size: 12px; color: var(--ink-3); margin: 10px 0 0; }
.app { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; background: var(--paper-2); border: 2px dashed var(--ink-3); border-radius: 10px; padding: 12px 16px; margin: 0 0 22px; }
.app img { width: 52px; height: 52px; border-radius: 12px; border: 2px solid var(--ink); }
.app .txt { flex: 1 1 240px; min-width: 0; display: grid; gap: 2px; }
.app b { font-size: 17px; }
.app span { font-size: 14px; color: var(--ink-2); }
.app .row { display: flex; flex-wrap: wrap; gap: 8px; }
footer { border-top: 2px solid var(--ink); padding-top: 18px; display: grid; gap: 8px; font-size: 14px; color: var(--ink-2); }
footer p { margin: 0; }
footer a { color: var(--accent); }
</style>
</head>
<body>
${site.draft ? '<div class="draft">미리보기 — 아직 공개하지 않은 판입니다</div>\n' : ''}<div class="wrap">
<header>
  <span id="prof"></span>
  <h1>${esc(site.sub)} <span class="nm"><img src="brand/tag.svg" alt="${esc(site.name)}"></span></h1>
  <p class="tag">${esc(site.tagline)}</p>
  <p class="stat" id="stat" hidden><span class="run"></span></p>
  <p class="pen">보고, 끌어 보고, 다시 생각하기</p>
  <img class="vine" src="brand/vine.svg" alt="">
</header>
<div class="nt-wrap"><div id="notice"></div><script src="notice.js" defer></script></div>

<section class="app" id="app" aria-label="앱으로 설치하기">  <img src="icons/icon-192.png" alt="">
  <div class="txt"><b>앱으로 설치하기</b><span id="apphow">설치하면 바탕화면 아이콘으로 바로 열려요.</span></div>
  <div class="row"><button class="btn main" type="button" id="appin" hidden>설치</button><button class="btn" type="button" id="appsave">모든 차시 미리 받아 두기</button></div>
</section>

<div class="doors">
  <section class="door" id="student">
    <p class="who">학생</p>
    <h2>수업 참여하기</h2>
    <p>선생님 화면의 참여 코드를 넣어요.</p>
    <form class="joinf" id="joinf" data-api="${esc(site.roomApi || '')}"><input name="code" inputmode="numeric" maxlength="400" autocomplete="off" placeholder="000000" aria-label="참여 코드 또는 수업 링크"><button class="btn main" type="submit">들어가기</button></form>
    <div class="joinmore"><button class="btn" type="button" id="qrgo">QR로 들어가기</button><button class="btn" type="button" id="pastego" hidden>링크 붙여넣기</button></div>
    <p class="joinmsg" id="joinmsg" aria-live="polite"></p>
    <div id="smine" class="mine" hidden></div>
    <p class="more"><a href="guide.html">참여 방법 미리 해 보기 →</a></p>
  </section>
  <section class="door" id="teacher">
    <p class="who">선생님</p>
    <h2>수업 열기</h2>
    <div id="tguest"><p>구글로 로그인해 과목 수업방을 만들어요.</p></div>
    <div id="tmine" class="mine" hidden></div>
    <div class="links"><a class="btn main wide" href="teach.html" id="tgo">구글로 로그인하고 시작하기</a><a class="btn" href="teacher-guide.html">선생님 사용 안내</a><a class="btn" href="guide.html">학생 쪽 화면 보기</a></div>
    <details><summary>수업방 없이 화면만 띄울 때</summary>
      <p>자료 카드의 <b>선생님 화면</b>에는 장마다 발표자 메모(발문·예시 답·지도 유의점)가 있어요.</p>
      <p><kbd>S</kbd> 발표자 화면 · <kbd>→</kbd> 다음 단계 · <kbd>F</kbd> 전체 화면 · <kbd>C</kbd> 판서 · <kbd>B</kbd> 칠판 · <kbd>Esc</kbd> 한눈에 보기</p>
      <p>파일 하나에 다 들어 있어 내려받으면 인터넷 없이도 열려요(글꼴만 기본 글꼴로 바뀌고, 수업방은 인터넷이 있어야 해요). 복습·인쇄용으로는 장마다 정답까지 연 <b>PDF</b>도 있어요.</p>
    </details>
  </section>
</div>

<div class="sec"><h2>수업 자료<img class="grow" src="brand/grow.svg" alt=""></h2><div class="allbtn"><button class="btn" type="button" id="openall">모두 펼치기</button><button class="btn" type="button" id="closeall">모두 접기</button></div></div>
<div class="tabs" id="subjtabs" role="tablist" aria-label="과목">${[...new Map(units.map((u) => [u.subjectSlug, u.subject]))].map(([k, v]) => `<button type="button" role="tab" data-s="${esc(k)}">${esc(v)}</button>`).join('')}<span id="subjnote"></span></div>

${units.map((u, i) => { const p = units[i - 1]; return (!p || p.subject !== u.subject ? `${p ? '</section>' : ''}<section class="subjsec" id="${esc(u.subjectSlug)}" data-s="${esc(u.subjectSlug)}" data-t="${esc(u.textbook ? u.textbook + ' 기준' : '')}">` : '') + (!p || p.area.split(' › ')[0] !== u.area.split(' › ')[0] || p.subject !== u.subject ? `<h3 class="area">${esc(u.area.split(' › ')[0])}</h3>` : '') + unitHtml(u); }).join('\n')}${units.length ? '</section>' : ''}

<footer>
  <img class="sig" src="brand/word.svg" alt="">
  <p>${site.author ? `만든 곳: ${esc(site.author)} · ` : ''}수업자료는 <a href="${esc(site.licenseUrl)}" target="_blank" rel="noopener">${esc(site.license)}</a> — 출처를 밝히면 비영리로 고쳐 쓰고 나눌 수 있습니다.${site.contact ? ` 문의·고칠 점: ${esc(site.contact)}` : ''}</p>
  <p><b>교육 목적으로만 쓸 수 있습니다. 출판사·교육 업체 등이 영리 목적으로 쓰거나 복제·가공·재배포하려면 먼저 제작자의 허락을 받아야 합니다.</b></p>
  <p>교과서 쪽수는 미래엔 통합과학2 기준이며, 다른 교과서는 성취기준으로 찾아 쓰면 됩니다. 통계는 장마다 출처를 적었습니다.</p>
</footer>
</div>
<script>${JOIN_JS}</script>
<script>
// 첫 화면 통계(2026-11-13 «우리 통계 넣기로 한것도 넣자. 길면 왼쪽으로 돌면서», «통합과학 1 몇차시 2 몇차시 이렇게 넣자»): 선생님·학교 수, 열린 수업·학생 참여 횟수, 과목별 차시 수.
// 워커가 숫자만 준다. 0인 것은 빼고, 못 받으면 줄을 숨긴 채 둔다
(() => {
  const api = (new URLSearchParams(location.search).get('roomapi') || ${JSON.stringify(site.roomApi || '')}).replace(/\\/$/, ''), el = document.getElementById('stat'), run = el.querySelector('.run');
  const n = (v) => '<b>' + Number(v).toLocaleString('ko-KR') + '</b>';
  if (api) fetch(api + '/count').then((r) => r.json()).then((j) => {
    window.__talks(j.talks || []);
    const parts = [j.teachers > 0 && '선생님 ' + n(j.teachers) + '명', j.schools > 0 && '학교 ' + n(j.schools) + '곳', j.total > 0 && '열린 수업 ' + n(j.total) + '회', j.students > 0 && '학생 참여 ' + n(j.students) + '회'].filter(Boolean);
    if (!parts.length) return;
    // 과목별 차시 수는 빌드 때 lessons.json에서 센다(차시가 바뀌면 따라 바뀐다)
    const line = parts.concat(${JSON.stringify(Object.entries(units.reduce((m, u) => ({ ...m, [u.subject]: (m[u.subject] || 0) + u.lessons.length }), {})))}.map(([k, v]) => k + ' ' + n(v) + '차시')).join(' · ') + (j.total > 0 ? ' <span class="since">횟수는 2026.11.13부터</span>' : '');
    run.innerHTML = line; el.hidden = false;
    if (run.offsetWidth > el.clientWidth - 28) { run.innerHTML = line + '&emsp;·&emsp;' + line + '&emsp;·&emsp;'; el.classList.add('roll'); el.style.setProperty('--roll', Math.round(run.offsetWidth / 2 / 40) + 's'); }   // 1초에 40px쯤
  }).catch(() => {});
})();
</script>
<script>
// 차시 카드의 공감·댓글·공유(2026-11-15). 수는 누구에게나 보이고, 공감·댓글은 승인된 선생님만(게시판의 그 차시 이야기 글 — 수업방/src/board.mjs talk). 공유는 누구나
(() => {
  const api = (new URLSearchParams(location.search).get('roomapi') || ${JSON.stringify(site.roomApi || '')}).replace(/\\/$/, ''), pass = new URLSearchParams(location.search).get('roomapi'), q = pass ? '?roomapi=' + encodeURIComponent(pass) : '';
  const T = {}, LKEY = 'science-slides:liked', box = (l) => document.querySelector('.react[data-l="' + l + '"]');
  let liked = []; try { liked = JSON.parse(localStorage.getItem(LKEY)) || []; } catch (e) {}
  const paint = (l) => { const x = box(l), t = T[l] || {}; if (!x) return; const on = liked.includes(l), b = x.querySelector('[data-a="like"]'); b.classList.toggle('on', on); b.firstChild.textContent = on ? '♥ ' : '♡ '; b.setAttribute('aria-pressed', on); b.querySelector('b').textContent = t.likes || 0; x.querySelector('[data-a="talk"] b').textContent = t.comments || 0; };
  // 공유 창이 없는 컴퓨터에서는 주소를 복사하고 화면 아래에 잠깐 알린다
  const say = (t) => { let o = document.querySelector('.saybox'); if (!o) { o = document.createElement('div'); o.className = 'saybox'; o.setAttribute('role', 'status'); document.body.append(o); } o.textContent = t; o.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => o.classList.remove('on'), 2000); };
  window.__talks = (list) => { list.forEach((t) => { T[t.lesson] = t; }); document.querySelectorAll('.react').forEach((x) => paint(x.dataset.l)); };
  window.__talks([]);
  const sess = () => { try { const s = JSON.parse(localStorage.getItem('science-room:session')); return s && s.token && s.status === 'approved' ? s : null; } catch (e) { return null; } };
  const talk = (x, body) => fetch(api + '/board/talk', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ session: sess().token, lesson: x.dataset.l, title: x.dataset.t, ...body }) }).then((r) => r.json());
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.react button'); if (!b) return;
    const x = b.parentNode, l = x.dataset.l, a = b.dataset.a;
    if (a === 'send') { const u = new URL(l + '/teacher.html', location.href).href; if (navigator.share) navigator.share({ title: x.dataset.t, url: u }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(u).then(() => say('주소를 복사했어요'), () => say('주소를 복사하지 못했어요')); return; }
    if (!sess()) { location.href = 'teach.html' + q; return; }   // 공감·댓글은 로그인한 선생님만
    if (a === 'like') {
      // 누르는 즉시 바꾸고 서버 답으로 맞춘다. 실패하면 되돌린다
      const was = liked.slice(), t0 = T[l], on = !liked.includes(l);
      liked = liked.filter((k) => k !== l).concat(on ? [l] : []); T[l] = { ...t0, likes: Math.max(0, ((t0 && t0.likes) || 0) + (on ? 1 : -1)) }; paint(l);
      b.disabled = true; talk(x, { like: on }).then((j) => { if (!j.id) throw 0; return j; }).catch(() => { liked = was; T[l] = t0; paint(l); return {}; }).then((j) => { if (j.id) { T[l] = { ...T[l], id: j.id, likes: j.likes }; liked = liked.filter((k) => k !== l).concat(j.liked ? [l] : []); try { localStorage.setItem(LKEY, JSON.stringify(liked)); } catch (e) {} paint(l); } }).catch(() => {}).then(() => { b.disabled = false; }); return; }
    const go = (id) => { location.href = 'board.html' + q + '#p' + id; };   // 댓글: 이야기 쪽에서 그 글을 연다
    if (T[l] && T[l].id) go(T[l].id); else talk(x, {}).then((j) => { if (j.id) go(j.id); }).catch(() => {});
  });
})();
</script>
<script>
// 단원 접기: 처음엔 모두 접고, 슬라이드의 집 단추(#과목-단원)로 오면 그 단원만 펼친다. 펼친 단원은 이 기기가 기억한다
(() => {
  const all = [...document.querySelectorAll('details.unit')], KEY = 'science-slides:open-units';
  let keep = []; try { keep = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(all.filter((d) => d.open).map((d) => d.id))); } catch (e) {} };
  all.forEach((d) => { if (keep.includes(d.id)) d.open = true; d.addEventListener('toggle', save); });
  // 과목 탭(2026-11-12 구성 개편): 한 과목만 보이고, 고른 과목은 이 기기가 기억한다. 주소의 #과목·#과목-단원으로 오면 그 과목 탭을 연다
  const secs = [...document.querySelectorAll('.subjsec')], tabs = [...document.querySelectorAll('#subjtabs button')], TKEY = 'science-slides:subject';
  const show = (s) => { if (!secs.some((x) => x.dataset.s === s)) s = secs[0] && secs[0].dataset.s; secs.forEach((x) => { x.hidden = x.dataset.s !== s; }); document.getElementById('subjnote').textContent = (secs.find((x) => x.dataset.s === s) || { dataset: {} }).dataset.t || ''; tabs.forEach((b) => b.setAttribute('aria-selected', b.dataset.s === s)); try { localStorage.setItem(TKEY, s); } catch (e) {} };
  tabs.forEach((b) => { b.onclick = () => show(b.dataset.s); });
  let first = null; try { first = localStorage.getItem(TKEY); } catch (e) {}
  show(first);
  const go = () => { const id = decodeURIComponent(location.hash.slice(1)), d = id && (document.getElementById(id) || document.querySelector('details[id^="' + CSS.escape(id) + '-"]'));   /* 옛 중단원 꼬리(#tongsci1-3-3)는 첫 소단원으로 */ const sec = d && d.closest('.subjsec'); if (sec) show(sec.dataset.s); if (d && d.tagName === 'DETAILS') { d.open = true; d.scrollIntoView({ block: 'start' }); } };
  go(); addEventListener('hashchange', go);
  document.getElementById('openall').onclick = () => { all.forEach((d) => { d.open = true; }); save(); };
  document.getElementById('closeall').onclick = () => { all.forEach((d) => { d.open = false; }); save(); };
})();
(() => {
  const how = document.getElementById('apphow'), inb = document.getElementById('appin'), save = document.getElementById('appsave');
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  let ask = null;
  if (installed) how.textContent = '앱으로 열려 있어요. 한 번 연 차시는 인터넷이 없어도 열려요.';
  else if (ios) how.textContent = '사파리 아래쪽 공유 단추(□↑)를 누르고 «홈 화면에 추가»를 고르면 앱처럼 설치돼요.';
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; inb.hidden = false; how.textContent = '«설치»를 누르면 바탕화면·앱 목록에 아이콘이 생겨요.'; });
  inb.addEventListener('click', async () => { if (!ask) return; ask.prompt(); const r = await ask.userChoice; ask = null; inb.hidden = true; if (r.outcome === 'accepted') how.textContent = '설치했어요. 바탕화면·앱 목록의 «과학 수업» 아이콘으로 여세요.'; });
  addEventListener('appinstalled', () => { inb.hidden = true; });
  save.addEventListener('click', async () => {
    if (!('serviceWorker' in navigator)) { how.textContent = '이 브라우저는 미리 받아 두기를 지원하지 않아요.'; return; }
    const reg = await navigator.serviceWorker.ready, data = await (await fetch('lessons.json')).json();
    const urls = data.units.flatMap((u) => u.lessons.flatMap((l) => [l.teacher, l.student])).map((x) => new URL(x, location.href).href);
    save.disabled = true; how.textContent = '차시 화면 받는 중… 0 / ' + urls.length;
    navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.type === 'save-progress') { how.textContent = e.data.n < e.data.total ? '차시 화면 받는 중… ' + e.data.n + ' / ' + e.data.total : '모든 차시를 받아 두었어요. 인터넷이 없어도 열려요(수업방은 인터넷이 필요해요).'; if (e.data.n >= e.data.total) save.disabled = false; } });
    reg.active.postMessage({ type: 'save-all', urls });
  });
})();
</script>
</body>
</html>
`;
writeFileSync(join(here, 'index.html'), html);
writeFileSync(join(here, 'guide.html'), guidePage(site));
writeFileSync(join(here, 'teacher-guide.html'), teacherGuidePage(site));
writeFileSync(join(here, 'join.html'), joinPage(site, units));
writeFileSync(join(here, 'teach.html'), teachPage(site, units));
writeFileSync(join(here, 'board.html'), boardPage(site, units));
writeFileSync(join(here, 'policy.html'), policyPage(site));
writeFileSync(join(here, '.nojekyll'), '');
console.log(`설치형 웹 앱 머리말 ${addPwa(here)}쪽`);
console.log(`반 수업방 쪽 join.html · teach.html`);
console.log(`자료실 첫 화면 index.html · 단원 ${units.length}개 · 차시 ${units.reduce((a, u) => a + u.lessons.length, 0)}개`);
