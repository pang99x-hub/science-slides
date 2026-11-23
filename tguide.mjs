// 선생님 사용 안내(teacher-guide.html, 2026-11-22 «꿈틀도 기능 사용법 안내가 있어야겠는데»).
//   실제 화면 사진(guide/t-*.webp)으로 수업방 만들기부터 의견판·통계까지 한 쪽에 차례로 보여 준다.
//   사진은 수업방/test/teacher-guide-shots.mjs(의견판은 wall2-browser.mjs)가 찍는다. 화면이 바뀌면 다시 찍는다.
//   make-index.mjs가 부르고, 혼자 돌려도 된다: node tguide.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fig = (src, cap, cls = '') => `<figure class="shot ${cls}"><img src="guide/${src}.webp" alt="${esc(cap)}" loading="lazy"><figcaption>${cap}</figcaption></figure>`;

// 수업 중 왼쪽 도구 막대(엔진 core.js·room.js와 같은 이름)
const TOOLS = [
  ['묶음 1 · 판서', [['판서', '화면 위에 바로 써요(C)'], ['칠판', '빈 칠판을 펼쳐요(B)'], ['판서 지우기', '이 장에 쓴 것을 지워요']]],
  ['묶음 2 · 학생', [['모두 이리로', '다른 장을 보던 학생까지 지금 장으로 데려와요'], ['주목', '학생 화면을 «선생님을 보세요»로 가려요. 풀 때 바로 활동을 시작할 수도 있어요'], ['한 낱말', '질문 하나를 던지면 학생 답이 낱말 구름으로 모여요'], ['모둠', '모둠을 짜고 모둠 판을 봐요(모둠 활동 장이 있는 차시)'], ['빠른 퀴즈', '퀴즈 장으로 가서 모두 함께 시작해요(퀴즈가 있는 차시)']]],
  ['묶음 3 · 수업방', [['수업방 설정', '참여 코드·QR, 들어온 학생, 따라오기 방식을 봐요']]],
  ['묶음 4 · 보기', [['한눈에 보기', '모든 장을 한 화면에 펼쳐 골라 가요(Esc)'], ['전체 화면', '화면을 꽉 채워요(F)']]],
  ['⋯ 더보기', [['발표자 화면', '발표자 메모와 다음 장을 따로 띄워요(S)'], ['의견·오류 남기기', '이 장에 대한 의견이나 찾은 오류를 이야기 쪽에 남겨요'], ['이름 보기', '막대 그림 옆에 이름을 늘 펼쳐 둬요']]],
];

const SECTIONS = [
  { id: 'start', h: '시작하기', body: `
    <ol class="steps"><li>자료실 첫 화면에서 <b>구글로 로그인</b>해요. 처음이면 이름·학교를 적어 가입 신청을 하고, 승인되면 바로 써요(승인 알림을 받을 수도 있어요).</li>
    <li>로그인하면 오른쪽 위 <b>☰ 메뉴</b>에서 선생님 페이지·이야기·쪽지·내 정보·<b>사용 안내</b>로 갈 수 있어요.</li>
    <li>새 기능이 생기면 선생님 페이지와 첫 화면 위에 <b>새 소식</b> 한 줄이 늘 떠 있어요. 누르면 내용이 펼쳐지고, 아직 안 본 소식에는 <b>NEW</b>가 붙어요. 지난 소식은 <b>이야기 › 새 소식</b> 탭에 모여 있어요.</li></ol>
    ${fig('t-notice', '선생님 페이지 · 위쪽 «새 소식» 한 줄과 탭 넷(수업 열기 · 내 수업 · 의견판 · 수업 통계)')}` },
  { id: 'room', h: '수업방 만들기', body: `
    <p>수업방은 <b>과목마다 하나</b> 만들어요. 가르치는 반을 쉼표로 적으면 링크 하나를 여러 반이 함께 써요.</p>
    ${fig('t-make', '«수업 열기» 탭 아래 · 새 수업방 만들기', 'narrow')}
    <ul class="pts"><li><b>학생 표시</b>: 익명 · 번호만 · 번호와 이름. 번호를 받으면 수업 중 누가 들어왔는지 번호 칸으로 보여요.</li><li>모두 나중에 수업방의 «설정»에서 바꿀 수 있어요.</li></ul>` },
  { id: 'link', h: '반 링크 올리고 수업 열기', body: `
    <ol class="steps"><li>수업방 카드를 펼쳐 <b>반 링크</b>를 반 클래스룸에 한 번 올려 둬요. 학생은 처음 한 번 반·번호를 고르고, 로그인 없이 들어와 언제든 복습해요.</li>
    <li>수업 때는 선생님도 같은 링크를 열고 <b>반과 차시</b>를 골라요(또는 «차시 바로 시작»). 그 반 학생만 수업 차시로 옮겨 오고, 다른 반은 복습을 그대로 해요.</li>
    <li>장을 넘기면 학생 화면도 따라와요.</li></ol>
    ${fig('t-room', '수업방 카드 · 반 링크 열기 · 복사 · 차시 바로 시작', 'narrow')}
    <p class="small">학생 쪽 화면은 <a href="guide.html">수업 참여 방법</a>에서 미리 볼 수 있어요. 그 주소를 과목 링크와 함께 올려 두면 학생이 미리 익혀요.</p>` },
  { id: 'tools', h: '수업 중 도구 막대', body: `
    <p>수업 화면 왼쪽(휴대폰은 아래)에 도구 막대가 있어요. 마우스를 올리면 이름이 뜨고, <b>«⋯ 더보기» → 이름 보기</b>를 누르면 이름이 늘 펼쳐져요.</p>
    <div class="two">${fig('t-class', '수업 중 선생님 화면 · 이름 보기를 켠 도구 막대')}${fig('t-more', '«⋯ 더보기» · 자주 안 쓰는 도구')}</div>
    <div class="tools">${TOOLS.map(([g, list]) => `<div class="tg"><b>${g}</b><dl>${list.map(([n, d]) => `<dt>${n}</dt><dd>${d}</dd>`).join('')}</dl></div>`).join('')}</div>
    <p class="small">«학생» 묶음은 수업방으로 수업할 때만 나타나요. 혼자 여는 차시에는 판서·보기 도구만 있어요.</p>` },
  { id: 'panel', h: '수업방 설정 판', body: `
    <p>도구 막대의 <b>수업방 설정</b>을 누르면 큰 참여 코드와 QR, 들어온 학생 수, 학생 화면 방식(모두 따라오기 · 자유롭게)을 한 판에서 봐요. 클래스룸 링크를 못 찾는 학생은 QR을 찍거나 코드를 넣으면 돼요.</p>
    ${fig('t-panel', '수업방 설정 판 · 참여 코드 · QR · 학생 현황 · 따라오기')}` },
  { id: 'box', h: '내 수업: 담고, 고치고, 수업하기', body: `
    <ol class="steps"><li>과목·단원·차시를 골라 <b>내 수업에 담기</b>를 눌러요. 로그인하면 어느 컴퓨터에서든 열려요.</li>
    <li><b>수정</b>을 누르면 편집기가 열려요. 장 순서를 바꾸고, 글을 고치고, 새 장을 넣어요.</li>
    <li><b>수업하기</b>로 열면 수업방 학생 화면도 고친 수업 그대로 받아요.</li>
    <li>내려받기 · 선생님들께 공유하기 · 삭제는 <b>«⋯»</b> 안에 있어요.</li></ol>
    ${fig('t-box', '«내 수업» 탭 · 수업하기 · 수정 · ⋯(내려받기 · 공유 · 삭제)', 'narrow')}
    <p>처음부터 만들고 싶으면 같은 탭 위쪽 <b>새 수업 만들기</b>에 이름을 적어요. 빈 화면에서 시작해요.</p>` },
  { id: 'edit', h: '편집기', body: `
    <p>위쪽 단추로 글 상자 · 그림 · 도형 · 표 · <b>＋ 슬라이드</b>(다른 차시의 장 가져오기) · <b>＋ 의견판</b>을 넣어요. 배경 · 색 조합을 바꾸거나 <b>AI로 수정</b>에 고칠 내용을 적을 수도 있어요. 왼쪽 장 목록은 끌어서 순서를 바꿔요. «내 수업»에서 연 수업은 손을 멈추면 저절로 저장되고, «내 수업에 저장»으로 바로 저장할 수도 있어요.</p>
    ${fig('t-edit', '편집기 · 왼쪽 장 목록, 위쪽 넣기 단추, 아래 발표자 메모')}` },
  { id: 'browse', h: '자료 찾기와 공유', body: `
    <p>«내 수업» 탭 아래 <b>자료 찾기</b>에서 꿈틀 기본 자료와 <b>선생님들이 공유한 수업</b>을 단원별로 미리 보고, 마음에 들면 내 수업에 담아 고쳐 써요. 내 수업을 공유하면 승인된 선생님 모두가 여기서 봐요.</p>
    ${fig('t-browse', '자료 찾기 · 과목 · 대단원 · 단원으로 고르기')}` },
  { id: 'wall', h: '의견판', body: `
    <p>학생들이 <b>휴대폰으로 생각을 카드에 적어 붙이면</b> 선생님 화면에 바로 모여 보이는 판이에요(패들릿과 비슷해요). 두 가지로 써요.</p>
    <div class="two">
      <div class="box"><b>수업 안에서</b><p>«내 수업» → <b>수정</b> → 편집기 <b>«＋ 의견판»</b>에서 서식(담벼락 · 찬반 토론 · 예측→관찰→설명 · 출구 카드 등)과 질문을 고르면 장이 들어가요. 수업하다 그 장에 오면 반 학생 휴대폰에 판이 열리고, 반마다 판이 따로 남아요.</p></div>
      <div class="box"><b>따로 열기</b><p>선생님 페이지 <b>«의견판» 탭</b>에서 질문만 적고 «의견판 열기». 새 창에 큰 화면(QR · 참여 코드)이 떠요. 연수 · 학급회의처럼 차시 없이 쓸 때 좋아요. 참가자는 로그인 없이 들어와요.</p></div>
    </div>
    <div class="two w21">${fig('t-wall-board', '선생님 화면 · 칸마다 모인 카드, 비슷한 카드 묶기')}${fig('t-wall-phone', '학생 휴대폰 · «＋ 내 생각 붙이기»', 'phone')}</div>
    <ul class="pts"><li>카드는 끌어서 옮기고, 비슷한 카드 위에 놓으면 <b>묶여요</b>(«비슷한 카드 +1»).</li>
    <li>쓰기 시간(1 · 3 · 5분), <b>먼저 쓰고 보기</b>, <b>확인 뒤 공개</b>, 1인 공감 수를 정할 수 있어요.</li>
    <li>판 오른쪽 위 <b>«⋯»</b>에서 지난 판 다시 보기, <b>내보내기</b>(엑셀용 CSV · 인쇄)를 해요.</li></ul>
    ${fig('t-wall-solo', '따로 연 의견판 · 프로젝터 화면(질문 · 칸 · QR · 참여 코드)')}` },
  { id: 'stats', h: '수업 통계', body: `
    <p>수업방에서 한 수업이 끝나면 그 수업의 숫자(참여 · 응답 · 퀴즈 정답률 · 딴짓 알림)가 «수업 통계» 탭에 쌓여요. 반 · 기간으로 골라 보고, 약한 문제와 성취기준별 정답률을 봐요. <b>학생 이름 · 번호는 남기지 않아요.</b></p>
    ${fig('t-stats', '«수업 통계» 탭 · 우리 반 수업 요약')}` },
  { id: 'board', h: '이야기 · 쪽지', body: `
    <p>☰ 메뉴의 <b>이야기</b>에는 선생님끼리 수업 이야기를, <b>오류 · 요청</b>에는 찾은 오류와 바라는 점을 남겨요. 글쓴이 이름을 누르면 그 선생님과 <b>쪽지</b>를 주고받아요. 알림을 켜면 쪽지 · 답글이 오면 기기로 알려 줘요.</p>
    ${fig('t-board', '이야기 쪽')}` },
];

export function teacherGuidePage(site) {
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>선생님 사용 안내 · ${esc(site.name)}</title>
<meta name="description" content="수업방 만들기, 수업 중 도구, 내 수업 고치기, 의견판, 수업 통계까지 실제 화면으로 보여 줘요.">
<link rel="icon" href="icons/icon-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hahmlet:wght@700;800&family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap">
<style>
:root { color-scheme: light; --paper: #f2f5f3; --paper-2: #fbfcf9; --grid: #dbe4e2; --ink: #1d2433; --ink-2: #4b566a; --ink-3: #6b7587; --rule: #c3cecd; --accent: #1f5f4a; --accent-soft: #dcebe4; --hl: #ffe27a;
  --f-display: "Hahmlet", "Apple SD Gothic Neo", "Malgun Gothic", serif; --f-body: "IBM Plex Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
html { scroll-behavior: smooth; scroll-padding-top: 16px; }
body { margin: 0; color: var(--ink); font: 400 17px/1.65 var(--f-body); word-break: keep-all; overflow-wrap: break-word; background-color: var(--paper);
  background-image: linear-gradient(var(--grid) 1px, transparent 1px), linear-gradient(90deg, var(--grid) 1px, transparent 1px); background-size: 32px 32px; }
.wrap { max-width: 1040px; margin: 0 auto; padding-block: 28px 64px; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); display: grid; gap: 22px; }
.topnav { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between; }
.topnav img { height: 54px; margin-block: -12px -6px; }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 40px; padding: 0 16px; border: 2px solid var(--ink); border-radius: 999px; background: var(--paper-2); color: var(--ink); font: 700 15px/1.2 var(--f-body); text-decoration: none; }
.btn:hover { background: var(--accent); border-color: var(--accent); color: var(--paper-2); }
.btn.main { background: var(--ink); color: var(--paper-2); }
h1 { margin: 0; font: 800 clamp(32px, 6vw, 50px)/1.1 var(--f-display); }
.lead { margin: 8px 0 0; color: var(--ink-2); max-width: 44em; }
.toc { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0; list-style: none; }
.toc a { display: inline-flex; align-items: center; gap: 6px; min-height: 34px; padding: 0 12px; border: 1.5px solid var(--ink); border-radius: 999px; background: var(--paper-2); color: var(--ink); font: 600 14px/1 var(--f-body); text-decoration: none; }
.toc a span { font: 700 12px/1 var(--f-body); color: var(--accent); }
.toc a:hover { background: var(--accent-soft); }
section.sec { background: var(--paper-2); border: 2px solid var(--ink); border-radius: 14px; box-shadow: 5px 5px 0 var(--ink); padding: clamp(18px, 3vw, 30px); display: grid; gap: 14px; }
section.sec > header { display: flex; align-items: baseline; gap: 12px; }
section.sec > header .no { font: 700 14px/1 var(--f-body); letter-spacing: .12em; color: var(--accent); }
section.sec h2 { margin: 0; font: 800 clamp(24px, 3.4vw, 32px)/1.2 var(--f-display); }
section.sec p { margin: 0; color: var(--ink-2); }
.steps, .pts { margin: 0; padding-left: 1.4em; display: grid; gap: 6px; color: var(--ink-2); }
.small { font-size: 15px; }
.shot { margin: 0; display: grid; gap: 6px; justify-items: start; }
.shot img { width: 100%; height: auto; border: 1.5px solid var(--ink); border-radius: 10px; background: #fff; display: block; }
.shot.narrow img { max-width: 720px; }
.shot.phone img { max-width: 260px; border-radius: 22px; border-width: 6px; }
.shot figcaption { font-size: 14px; color: var(--ink-3); }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; align-items: start; }
.two.w21 { grid-template-columns: 2.4fr 1fr; }
.two:has(.shot) .shot img { max-height: 560px; object-fit: contain; object-position: left top; }
.box { border: 1.5px solid var(--rule); border-radius: 12px; padding: 12px 16px; background: #fff; }
.box p { margin-top: 4px; font-size: 15px; }
.tools { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 10px; }
.tg { border: 1.5px solid var(--rule); border-radius: 12px; padding: 12px 16px; background: #fff; }
.tg > b { font-size: 14px; color: var(--accent); letter-spacing: .04em; }
.tg dl { margin: 6px 0 0; display: grid; grid-template-columns: max-content 1fr; gap: 6px 12px; font-size: 15px; }
.tg dt { font-weight: 700; } .tg dd { margin: 0; color: var(--ink-2); }
.news h2 { margin: 0 0 10px; font: 800 26px/1.2 var(--f-display); }
.foot { color: var(--ink-3); font-size: 14px; text-align: center; }
.topnav > span { display: flex; align-items: center; gap: 8px; }
.toc li { flex: none; } .toc a { white-space: nowrap; }
/* 2026-11-23 «버튼이 널부러져있는데»: 폰에서는 위 단추를 한 줄로, 목차는 옆으로 넘기는 한 줄(위에 붙음) */
@media (max-width: 720px) {
  .topnav { flex-wrap: nowrap; } .topnav .btn { min-height: 40px; padding: 0 12px; font-size: 14px; white-space: nowrap; } .topnav img { height: 40px; margin-block: -8px -4px; }
  .toc { position: sticky; top: env(safe-area-inset-top, 0px); z-index: 5; flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch; margin-inline: -16px; padding: 8px 16px; background: var(--paper, #f3f5f4); border-bottom: 1px solid var(--rule, #c3cecd); }
  .toc::-webkit-scrollbar { display: none; }
}
@media (max-width: 720px) { .two, .two.w21 { grid-template-columns: 1fr; } .tg dl { grid-template-columns: 1fr; gap: 0 0; } .tg dd { margin-bottom: 6px; } }
</style>
</head>
<body>
<div class="wrap">
  <nav class="topnav"><a class="btn" href="index.html">← 자료실 첫 화면</a><span><a class="btn main" href="teach.html">선생님 페이지</a> <img src="brand/frame.svg" alt="${esc(site.name)}"></span></nav>
  <header>
    <h1>선생님 사용 안내</h1>
    <p class="lead">수업방을 만들어 수업하고, 내 수업을 고치고, 의견판과 통계를 쓰는 방법을 실제 화면으로 보여 드려요. 필요한 곳만 골라 보세요.</p>
  </header>
  <ul class="toc">${SECTIONS.map((s, i) => `<li><a href="#${s.id}"><span>${i + 1}</span>${s.h}</a></li>`).join('')}<li><a href="board.html#news"><span>★</span>새 소식</a></li></ul>
${SECTIONS.map((s, i) => `  <section class="sec" id="${s.id}"><header><span class="no">${String(i + 1).padStart(2, '0')}</span><h2>${s.h}</h2></header>${s.body}
  </section>`).join('\n')}
  <p class="foot">궁금한 점이나 찾은 오류는 ☰ 메뉴 «이야기 → 오류·요청»에 남겨 주세요.</p>
</div>
</body>
</html>
`;
}

// 혼자 돌릴 때: node tguide.mjs
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const here = dirname(fileURLToPath(import.meta.url));
  const site = JSON.parse(readFileSync(join(here, 'site.json'), 'utf8'));
  writeFileSync(join(here, 'teacher-guide.html'), teacherGuidePage(site));
  console.log('teacher-guide.html');
}
