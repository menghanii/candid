// 7가지 수정 확인: ⋯ 메뉴(칸이 어긋나도), 블루닷 넘기기 안내, 주인 프로필 오른쪽 위, 메시지 왼쪽 보낸 친구 프로필, 스티커 숨기기, 궤도 첫 화면 그룹 같이
// 사용: node seventest.js [chromium|webkit]
const which = process.argv[2] || 'chromium';
const W = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? '✅' : '❌') + ' ' + m); if (!c) fails++; };
(async () => {
  let b, p;
  if (which === 'webkit') { const { webkit, devices } = require('playwright'); b = await webkit.launch(); const c = await b.newContext({ ...devices['iPhone 14 Pro Max'] }); p = await c.newPage(); }
  else { const pp = require('puppeteer-core'); b = await pp.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' }); p = await b.newPage(); await p.setViewport({ width: 430, height: 932, isMobile: true, hasTouch: true }); }
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const INIT = () => { window.__cur = R => { const mid = R.scrollTop + R.clientHeight / 2; return [...R.querySelectorAll('.reel[data-id]')].find(x => x.offsetTop <= mid && x.offsetTop + x.offsetHeight > mid) || null; }; };
  if (which === 'webkit') await p.addInitScript(INIT); else await p.evaluateOnNewDocument(INIT);
  const tap = async (x, y) => which === 'webkit' ? p.touchscreen.tap(x, y) : p.mouse.click(x, y);
  const center = sel => p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  await p.goto('http://localhost:3917/'); await p.evaluate(() => { sessionStorage.clear(); localStorage.clear(); sessionStorage.setItem('demo_login', '1'); });

  // ---- (1) ⋯ 메뉴: 투표 칸, 칸 위치가 어긋나 있어도(사진·답이 늦게 그려져 정렬이 틀어진 경우) ----
  await p.goto('http://localhost:3917/?u=f1'); await W(2500);
  await p.evaluate(() => document.querySelector('.grid button[data-pid="m1"]').click()); await W(1500);
  ok(await p.evaluate(() => { const h = document.querySelector('.oreel > .rtop'); return !!h && !h.closest('#sreels'); }), '맨 위 줄(뒤로·⋯)은 스크롤 칸 밖에 있음(게시물이 위에 덮이지 않음)');
  await p.evaluate(() => { const R = document.getElementById('sreels'); R.style.scrollSnapType = 'none'; R.scrollTop = R.querySelector('.reel[data-id="q1"]').offsetTop + 120; }); await W(500); // 120px 어긋남(맞춤 끄고 — iPhone 에서 칸 크기가 늦게 바뀌어 어긋나는 경우)
  let m = await center('.oreel [data-more]'); await tap(m.x, m.y); await W(700);
  const menu1 = await p.evaluate(() => [...document.querySelectorAll('.menu-item')].map(x => x.textContent).join('|'));
  ok(/신고하기/.test(menu1), `투표 칸이 120px 어긋나 있어도 ⋯ 누르면 메뉴가 뜸 (${menu1 || '안 뜸'})`);
  await p.evaluate(() => closeSheet()); await W(400);
  // 메뉴가 지금 보는 칸 것인지: 사진 칸에서는 '사진 저장'이 있어야
  await p.evaluate(() => { const R = document.getElementById('sreels'); R.scrollTop = R.querySelector('.reel[data-id="m1"]').offsetTop + 80; }); await W(500);
  m = await center('.oreel [data-more]'); await tap(m.x, m.y); await W(700);
  ok(/사진 저장/.test(await p.evaluate(() => [...document.querySelectorAll('.menu-item')].map(x => x.textContent).join('|'))), '⋯ 메뉴는 지금 보는 칸의 메뉴(사진 칸 → 사진 저장 있음)');
  await p.evaluate(() => closeSheet()); await W(400);
  await p.evaluate(() => { const R = document.getElementById('sreels'); R.style.scrollSnapType = ''; R.scrollTop = R.querySelector('.reel[data-id="m1"]').offsetTop; }); await W(400);

  // ---- (6) 피드 주인 프로필: 왼쪽 위가 아니라 오른쪽 좋아요 위 ----
  ok(await p.evaluate(() => !document.querySelector('.oreel .rtop .av, .oreel .rtop .gav, .oreel-who')), '왼쪽 위(뒤로 옆)에는 주인 프로필이 없음');
  const own = await p.evaluate(() => { const R = document.getElementById('sreels'), c = __cur(R); const a = c.querySelector('.rside > .rown'), like = c.querySelector('.rside [data-like]'); if (!a) return null; const ar = a.getBoundingClientRect(), lr = like.getBoundingClientRect(); return { href: a.getAttribute('href'), above: ar.bottom <= lr.top + 1, sameX: Math.abs((ar.left + ar.width / 2) - (lr.left + lr.width / 2)) < 4, w: Math.round(a.querySelector('.av, .gav').getBoundingClientRect().width), first: a === c.querySelector('.rside').firstElementChild }; });
  ok(own && own.above && own.sameX && own.first, '주인 프로필은 오른쪽 줄 맨 위, 좋아요 바로 위 가운데 ' + JSON.stringify(own));
  ok(own && own.w === 32, `주인 프로필 크기는 예전 왼쪽 위와 같은 32px (${own && own.w})`);
  ok(own && /u=f1|@/.test(own.href), '주인 프로필 → 그 친구(f1) 피드 링크');

  // ---- (5) 메시지 왼쪽 보낸 친구 프로필 ----
  const msg = await p.evaluate(() => { const c = __cur(document.getElementById('sreels')); const av = c.querySelector('.rmsg > .rav'), mt = c.querySelector('.rmsg > .rmt'); if (!av || !mt) return null; const a = av.getBoundingClientRect(), t = mt.getBoundingClientRect(), tx = mt.querySelector('.rtext')?.getBoundingClientRect(), fr = mt.querySelector('.rfrom').getBoundingClientRect(), top = document.querySelector('#sreels .reel .rown .av, #sreels .reel .rown .gav')?.getBoundingClientRect();
    return { left: a.right <= t.left, w: Math.round(a.width), topW: Math.round(top?.width || 0), mid: Math.abs((a.top + a.height / 2) - ((tx ? tx.top : fr.top) + fr.bottom) / 2) < 6, link: av.tagName === 'A' ? av.getAttribute('href') : null, author: findAny(c.dataset.id)?.author_id }; });
  ok(msg && msg.left, '보낸 친구 프로필이 메시지·from 왼쪽에 있음');
  ok(msg && msg.w === 32 && msg.w === msg.topW, `크기는 주인 프로필과 같음 (${msg && msg.w} = ${msg && msg.topW})`);
  ok(msg && msg.mid, '메시지·from 두 줄 높이의 가운데');
  ok(msg && (msg.author ? new RegExp('u=' + msg.author + '|@').test(msg.link || '') : msg.link === null), `누르면 보낸 친구 피드로 (${msg && msg.link})`);
  // 익명: 누를 수 없음
  const anon = await p.evaluate(() => { const r = [...document.querySelectorAll('#sreels .reel[data-id]')].find(x => !findAny(x.dataset.id)?.author_id); return r ? { a: r.querySelector('.rmsg > .rav').tagName, has: !!r.querySelector('.rav .gfrom') } : 'none'; });
  ok(anon === 'none' || (anon.a === 'SPAN' && anon.has), '익명·로그인 안 한 친구는 프로필만(누를 수 없음) ' + JSON.stringify(anon));
  // 프로필 사진이 실제로 채워짐(친구가 아니어도 받아 옴)
  await W(800);
  ok(await p.evaluate(() => [...document.querySelectorAll('#sreels .rav .gfrom[data-au]')].every(e => e.dataset.done)), '보낸 친구 프로필 사진을 받아 채움');
  // 눌러서 이동: 로그인한 친구가 보낸 칸(데모는 그룹 사진) — 궤도에서 그룹 열기
  await p.goto('http://localhost:3917/?home=1'); await W(2800);
  await p.evaluate(() => document.querySelector('.orb[data-k="g:g1"]').click()); await W(1500);
  const ga = await p.evaluate(() => { const c = __cur(document.getElementById('sreels')); const a = c.querySelector('.rmsg > .rav'); return { tag: a.tagName, href: a.getAttribute('href'), au: findAny(c.dataset.id).author_id, done: a.querySelector('.gfrom').dataset.done, own: c.querySelector('.rside > .rown')?.getAttribute('href') }; });
  ok(ga.tag === 'A' && new RegExp('u=' + ga.au + '|@').test(ga.href), `로그인한 친구가 보낸 칸: 프로필이 그 친구(${ga.au}) 피드 링크`);
  ok(/g=/.test(ga.own || ''), `그룹 사진은 오른쪽 위가 그룹 프로필(→ 그룹 페이지): ${ga.own}`);
  m = await p.evaluate(() => { const r = __cur(document.getElementById('sreels')).querySelector('.rav').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await tap(m.x, m.y); await W(1600);
  ok(await p.evaluate(au => new URLSearchParams(location.search).get('u') === au || location.search.includes('@'), ga.au) && await p.evaluate(() => !document.querySelector('.oreel')), `보낸 친구 프로필 누르면 보기를 닫고 그 친구(${ga.au}) 피드로 (${await p.evaluate(() => location.search)})`);
  await p.goBack(); await W(1800);
  ok(await p.evaluate(() => !!document.querySelector('.oreel') || /home/.test(location.search) || !!document.getElementById('orbitv')), '뒤로가기로 원래 화면으로');
  // ---- (7) 스티커 숨기기 ----
  await p.goto('http://localhost:3917/?u=f1'); await W(2500);
  await p.evaluate(() => { let id = null; STK.forEach((v, k) => { if (v.length && !id) id = k; }); document.querySelector(`.grid button[data-pid="${id}"]`).click(); }); await W(1500);
  const st0 = await p.evaluate(() => { const c = __cur(document.getElementById('sreels')); const sh = c.querySelector('.rside [data-stk-toggle]'), share = [...c.querySelectorAll('.rside .rbtn')].find(b => /공유/.test(b.textContent)); const l = c.querySelector('.stk-layer'); return { btn: !!sh, below: sh && share && sh.getBoundingClientRect().top > share.getBoundingClientRect().bottom - 1 && sh.previousElementSibling === share, vis: l && getComputedStyle(l).display !== 'none', label: sh?.textContent.trim() }; });
  ok(st0.btn && st0.below, '공유 바로 아래에 스티커 버튼 ' + JSON.stringify(st0));
  ok(st0.vis, '처음엔 스티커가 보임');
  m = await p.evaluate(() => { const r = __cur(document.getElementById('sreels')).querySelector('[data-stk-toggle]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await tap(m.x, m.y); await W(500);
  const st1 = await p.evaluate(() => ({ hidden: [...document.querySelectorAll('#sreels .stk-layer')].every(l => getComputedStyle(l).display === 'none'), labels: [...new Set([...document.querySelectorAll('[data-stk-toggle]')].map(b => b.textContent.trim() + ':' + b.getAttribute('aria-pressed')))] }));
  ok(st1.hidden, '누르면 모든 칸의 스티커가 숨겨짐');
  ok(st1.labels.length === 1 && /숨김:true/.test(st1.labels[0]), '모든 칸 버튼이 "숨김"으로 ' + st1.labels);
  await p.evaluate(() => closeViewer()); await W(700);
  await p.evaluate(() => { let id = null; STK.forEach((v, k) => { if (v.length && !id) id = k; }); document.querySelector(`.grid button[data-pid="${id}"]`).click(); }); await W(1500);
  ok(await p.evaluate(() => [...document.querySelectorAll('#sreels .stk-layer')].every(l => getComputedStyle(l).display === 'none')), '다시 열어도 숨김 유지');
  m = await p.evaluate(() => { const r = __cur(document.getElementById('sreels')).querySelector('[data-stk-toggle]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await tap(m.x, m.y); await W(500);
  ok(await p.evaluate(() => { const c = __cur(document.getElementById('sreels')); return getComputedStyle(c.querySelector('.stk-layer')).display !== 'none' && /스티커/.test(c.querySelector('[data-stk-toggle]').textContent); }), '한 번 더 누르면 다시 보임');
  await p.evaluate(() => closeViewer()); await W(600);

  // ---- (3) 블루닷 넘기기 안내 ----
  await p.goto('http://localhost:3917/?home=1'); await W(2800);
  await p.evaluate(() => { const o = [...document.querySelectorAll('.orb')].find(o => +(o.querySelector('.on')?.textContent || 0) >= 3); o.click(); });
  for (let k = 0; k < 60 && !(await p.evaluate(() => !!document.querySelector('.oreel'))); k++) await W(10); // 워프 인 뒤 보기가 열리는 순간
  const h0 = await p.evaluate(() => { const n = document.querySelector('.oreel .rnext'); if (!n) return null; const cs = getComputedStyle(n); return { vis: !n.classList.contains('off') && cs.pointerEvents !== 'none', dot: !!n.querySelector('svg ellipse, svg path'), txt: n.textContent.trim() }; });
  ok(h0 && h0.vis, '보기가 열리는 순간 넘기기 안내도 같이 보임');
  ok(h0 && h0.dot && h0.txt === '', '"n장 더" 글자 없이 그림(화살표)으로');
  await W(900);
  const n = await p.evaluate(() => document.querySelectorAll('#sreels .reel[data-id]').length);
  // 넘기는 동안에도 사라지지 않음
  await p.evaluate(() => { const R = document.getElementById('sreels'); R.scrollTop = R.clientHeight * 0.4; }); await W(60);
  ok(await p.evaluate(() => !document.querySelector('.oreel .rnext').classList.contains('off') && !document.querySelector('.oreel .rnext').classList.contains('quiet')), '넘기는 중에도 사라지지 않음');
  for (let i = 1; i < n - 1; i++) { await p.evaluate(i => { const R = document.getElementById('sreels'); R.scrollTop = R.querySelectorAll('.reel[data-id]')[i].offsetTop; }, i); await W(250);
    if (!(await p.evaluate(() => !document.querySelector('.oreel .rnext').classList.contains('off')))) { ok(false, `${i + 1}번째 장에서 사라짐(아직 남았는데)`); break; } }
  ok(true, `마지막 전(${n - 1}장)까지 계속 보임`);
  await p.evaluate(() => { const R = document.getElementById('sreels'); const rs = R.querySelectorAll('.reel[data-id]'); R.scrollTop = rs[rs.length - 1].offsetTop; }); await W(300);
  ok(await p.evaluate(() => !document.querySelector('.oreel .rnext').classList.contains('off')), '마지막 게시물에서도 보임(아래에 끝 카드)');
  await p.evaluate(() => { const R = document.getElementById('sreels'); R.scrollTop = R.querySelector('.rend').offsetTop; }); await W(300);
  ok(await p.evaluate(() => document.querySelector('.oreel .rnext').classList.contains('off')), '끝 카드까지 다 보면 사라짐');
  await p.evaluate(() => { const R = document.getElementById('sreels'); R.scrollTop = 0; }); await W(300);
  m = await center('.oreel .rnext'); const t0 = await p.evaluate(() => document.getElementById('sreels').scrollTop); await tap(m.x, m.y); await W(1000);
  ok(await p.evaluate(t0 => document.getElementById('sreels').scrollTop > t0 + 100, t0), '블루닷을 누르면 다음 장으로');
  ok(await p.evaluate(() => { const nb = document.querySelector('.oreel .rnext').getBoundingClientRect(), c = __cur(document.getElementById('sreels')); return ![...c.querySelectorAll('.rinfo, .rside')].some(e => { const r = e.getBoundingClientRect(); return r.width && !(r.bottom <= nb.top || r.top >= nb.bottom || r.right <= nb.left || r.left >= nb.right); }); }), '블루닷이 글·오른쪽 버튼과 겹치지 않음');
  await p.evaluate(() => document.querySelector('.oreel [data-x]').dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))); await W(700);
  ok(await p.evaluate(() => !document.querySelector('.oreel')), '뒤로 버튼으로 닫힘');

  // ---- (4) 궤도 첫 화면: 저장본으로 그릴 때도 그룹이 친구와 같이 ----
  const gs = await p.evaluate(() => {
    const snap = { mg: [...MYG.mem], mf: [...MYG.fol], gth: [...GTHUMBS] };
    const full = orbitSources(HOME.posts, CACHE.home.owners).filter(x => x.g).length;
    const keep = { mem: MYG.mem, fol: MYG.fol, at: MYG.at }; MYG.mem = new Map(); MYG.fol = new Map(); MYG.at = 0; // 앱 시작 직후(서버에서 그룹 관계 받기 전)
    const before = orbitSources(HOME.posts, CACHE.home.owners).filter(x => x.g).length;
    restoreSnapGroups(snap); const after = orbitSources(HOME.posts, CACHE.home.owners).filter(x => x.g).length;
    Object.assign(MYG, keep); return { full, before, after };
  });
  ok(gs.full > 0 && gs.before === 0, `(재현) 서버 응답 전에는 그룹이 빠짐: ${gs.before}/${gs.full}`);
  ok(gs.after === gs.full, `저장본의 그룹 관계로 처음부터 그룹 ${gs.after}/${gs.full}개 같이`);
  await p.goto('http://localhost:3917/?home=1'); for (let i = 0; i < 100 && !(await p.evaluate(() => document.querySelectorAll('#ogal .orb').length)); i++) await W(20);
  const o0 = await p.evaluate(() => ({ pre: document.getElementById('ogal')?.classList.contains('pre'), n: document.querySelectorAll('#ogal .orb').length, fi: [...new Set([...document.querySelectorAll('#ogal .orb')].map(o => o.style.getPropertyValue('--fi')))] }));
  await W(600);
  const o1 = await p.evaluate(() => ({ pre: document.getElementById('ogal')?.classList.contains('pre'), op: getComputedStyle(document.getElementById('ogal')).opacity }));
  ok(o1.pre === false && +o1.op === 1, `궤도 요소는 한꺼번에 나타남(준비 후 같이 페이드, 0.6초 안에 다 보임: ${JSON.stringify(o1)})`);
  ok(o0.n > 0 && o0.fi.length === 1 && o0.fi[0] === '0s', `친구·그룹 ${o0.n}개가 순서대로 하나씩 뜨는 지연 없음 ` + JSON.stringify(o0.fi));
  ok(errs.length === 0, '자바스크립트 오류 없음' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); console.log(`\n[${which}] ` + (fails ? `실패 ${fails}개` : '모두 통과'));
})();
