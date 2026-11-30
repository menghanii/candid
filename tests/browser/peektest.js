// 댓글 말풍선·넘기기 안내 확인 (chromium|webkit)
const which = process.argv[2] || 'chromium';
const W = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? '✅' : '❌') + ' ' + m); if (!c) fails++; };
(async () => {
  let b, p;
  if (which === 'webkit') { const { webkit, devices } = require('playwright'); b = await webkit.launch(); const c = await b.newContext({ ...devices['iPhone 14 Pro Max'] }); p = await c.newPage(); }
  else { const pp = require('puppeteer-core'); b = await pp.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' }); p = await b.newPage(); await p.setViewport({ width: 430, height: 932, isMobile: true, hasTouch: true }); }
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const tap = async (x, y) => which === 'webkit' ? p.touchscreen.tap(x, y) : p.mouse.click(x, y);
  await p.goto('http://localhost:3917/'); await p.evaluate(() => { sessionStorage.clear(); localStorage.clear(); sessionStorage.setItem('demo_login', '1'); });
  await p.goto('http://localhost:3917/?home=1'); await W(2800);
  // 실제 댓글이 있는 칸(데모 f0)으로 시작: 지수 궤도 열기
  await p.evaluate(() => document.querySelector('.orb[data-k="u:f1"]').click()); await W(1800);
  const info = await p.evaluate(() => [...document.querySelectorAll('#sreels .reel[data-id]')].map(r => ({ id: r.dataset.id, n: CPEEK.get(r.dataset.id)?.length || 0, vis: r.querySelector('.rcpeek') ? !r.querySelector('.rcpeek').hidden : null, q: findAny(r.dataset.id)?.media_type === 'question' })));
  ok(info.every(x => x.q ? x.vis === null : (x.n > 0) === !!x.vis), '댓글 있는 칸만 말풍선 자리가 보임 ' + JSON.stringify(info));
  const withC = info.find(x => x.n > 0);
  ok(!!withC, '댓글 있는 칸이 있음(시험 데이터)');
  ok(await p.evaluate(() => { const c = curReel(document.getElementById('sreels')); return !c.querySelector('.rcb') || CPEEK.get(c.dataset.id)?.length > 0; }), '댓글 없는 칸에는 말풍선 없음');
  // 댓글 있는 칸으로 넘기면 말풍선이 뜸
  await p.evaluate(id => { const R = document.getElementById('sreels'); R.scrollTop = R.querySelector(`.reel[data-id="${id}"]`).offsetTop; }, withC.id); await W(900);
  const bub = await p.evaluate(id => { const r = document.querySelector(`#sreels .reel[data-id="${id}"]`); const e = r.querySelector('.rcb:not(.leave)'); if (!e) return null; const cs = getComputedStyle(e), br = e.getBoundingClientRect(), mr = r.querySelector('.rmsg').getBoundingClientRect(); return { txt: e.querySelector('.rcb-t').textContent, op: +cs.opacity, above: br.bottom <= mr.top + 1, body: CPEEK.get(id)[0].body }; }, withC.id);
  ok(bub && bub.op > 0.9 && bub.txt === bub.body, '넘겨 온 칸에 첫 댓글 말풍선이 보임 ' + JSON.stringify(bub));
  ok(bub && bub.above, '말풍선은 메시지 위');
  // 다른 칸 말풍선은 비움
  ok(await p.evaluate(id => [...document.querySelectorAll('#sreels .reel[data-id]')].filter(r => r.dataset.id !== id).every(r => !r.querySelector('.rcb')), withC.id), '다른 칸에는 말풍선이 남지 않음');
  // 여러 개면 바뀜: 예시 2개를 넣고 다시 시작
  await p.evaluate(id => { CPEEK.set(id, [{ body: '첫 댓글', profiles: { name: 'A' } }, { body: '둘째 댓글', profiles: { name: 'B' } }]); const R = document.getElementById('sreels'); R._cpId = undefined; startPeek(R); }, withC.id); await W(300);
  const t1 = await p.evaluate(() => document.querySelector('#sreels .rcb:not(.leave) .rcb-t')?.textContent);
  await W(3800);
  const t2 = await p.evaluate(() => document.querySelector('#sreels .rcb:not(.leave) .rcb-t')?.textContent);
  ok(t1 === '첫 댓글' && t2 === '둘째 댓글', `3.5초마다 다음 댓글로 (${t1} → ${t2})`);
  ok(await p.evaluate(() => document.querySelectorAll('#sreels .rcb').length <= 2), '지나간 말풍선은 지워짐(쌓이지 않음)');
  // 누르면 댓글 창
  const m = await p.evaluate(() => { const r = document.querySelector('#sreels .rcb:not(.leave)').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await tap(m.x, m.y); await W(800);
  ok(await p.evaluate(() => !!document.querySelector('.sheet-wrap, .sheet') && /Comments|댓글/.test(document.querySelector('.sheet-wrap, .sheet').textContent)), '말풍선 누르면 댓글 창이 열림');
  await p.evaluate(() => closeSheet()); await W(500);
  // 닫으면 멈춤
  await p.evaluate(() => document.querySelector('.oreel [data-x]').dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))); await W(800);
  ok(await p.evaluate(() => !document.querySelector('.oreel')), '뒤로 버튼으로 닫힘');
  // 넘기기 안내: 화살표 하나(블루닷 없음), 아래로 움직임
  await p.evaluate(() => document.querySelector('.orb[data-k="u:f1"]').click()); await W(1500);
  const h = await p.evaluate(() => { const n = document.querySelector('.oreel .rnext'); return { dot: !!n.querySelector('ellipse, .rnd'), svgs: n.querySelectorAll('svg').length, anim: getComputedStyle(n.querySelector('svg')).animationName, w: Math.round(n.getBoundingClientRect().width), hgt: Math.round(n.getBoundingClientRect().height) }; });
  ok(!h.dot && h.svgs === 1, '블루닷 없이 화살표 하나 ' + JSON.stringify(h));
  ok(h.w >= 44 && h.hgt >= 30, '누르는 범위는 넉넉함');
  const rm = await p.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  ok(rm ? h.anim === 'none' : h.anim === 'rdown', `애니메이션: 동작 줄이기 ${rm ? '켜짐 → 멈춤' : '꺼짐 → 아래로'} (${h.anim})`);
  if (which !== 'webkit' && rm) { await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]); await W(100);
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('.oreel .rnext svg')).animationName === 'rdown'), '동작 줄이기를 끄면 화살표가 아래로 움직임'); }
  // from 위치: 댓글이 있든 없든 같음
  const fy = await p.evaluate(async () => { const R = document.getElementById('sreels'), rs = [...R.querySelectorAll('.reel[data-id]')].filter(r => r.querySelector('.rcpeek')); const out = [];
    for (const [i, has] of [[0, true], [0, false]]) { const r = rs[i]; CPEEK.set(r.dataset.id, has ? [{ body: '댓글', profiles: { name: 'A' } }] : []); r.querySelector('.rcpeek').hidden = !has; R.scrollTop = r.offsetTop; R._cpId = undefined; startPeek(R); await new Promise(z => setTimeout(z, 300)); out.push(Math.round(r.querySelector('.rfrom').getBoundingClientRect().top)); }
    return out; });
  ok(fy[0] === fy[1], `댓글 말풍선이 있어도 from 위치 그대로 (${fy.join(' = ')})`);
  // 스티커: 글 영역 빈 곳 아래에 있어도 눌림
  await p.evaluate(() => closeViewer()); await W(600);
  await p.goto('http://localhost:3917/?u=f1'); await W(2500);
  await p.evaluate(() => { let id = null; STK.forEach((v, k) => { if (v.length && !id) id = k; }); document.querySelector(`.grid button[data-pid="${id}"]`).click(); }); await W(1500);
  const sp = await p.evaluate(() => { const c = curReel(document.getElementById('sreels')), info = c.querySelector('.rinfo').getBoundingClientRect(), st = c.querySelector('.stk-layer .pst'), L = st.closest('.stk-layer').getBoundingClientRect();
    // 스티커를 글 영역 오른쪽 빈 곳 위로 옮김(사진 칸 안)
    const y = Math.min(L.bottom - 10, info.top + 10), x = info.right - 60; st.style.left = ((x - L.left) / L.width * 100) + '%'; st.style.top = ((y - L.top) / L.height * 100) + '%';
    const r = st.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { x: r.left + r.width / 2, y: r.top + r.height / 2, inInfo: y >= info.top - 2, self: hit === st || st.contains(hit), hit: hit?.className }; });
  ok(sp.self, '글 영역과 겹친 자리의 스티커도 눌림(빈 곳이 가리지 않음) ' + JSON.stringify(sp));
  await tap(sp.x, sp.y); await W(900);
  ok(await p.evaluate(() => !!document.querySelector('.stk-tag')), '스티커 누르면 이름표가 뜨고 유지됨');
  await p.evaluate(() => { const R = document.getElementById('sreels'); R.scrollTop += 4; }); await W(300);
  ok(await p.evaluate(() => !!document.querySelector('.stk-tag')), '몇 픽셀 움직임으로는 이름표가 닫히지 않음');
  await p.evaluate(() => { const R = document.getElementById('sreels'); R.scrollTop += R.clientHeight; }); await W(500);
  ok(await p.evaluate(() => !document.querySelector('.stk-tag')), '실제로 넘기면 이름표 닫힘');
  // 글·버튼은 그대로 눌림
  await p.evaluate(() => { const R = document.getElementById('sreels'); R.scrollTop = curReel(R).offsetTop; }); await W(500);
  const lk = await p.evaluate(() => { const b = curReel(document.getElementById('sreels')).querySelector('.rside [data-like]').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  const before = await p.evaluate(() => SOC.get(curReel(document.getElementById('sreels')).dataset.id)?.liked);
  await tap(lk.x, lk.y); await W(600);
  ok(await p.evaluate(b => SOC.get(curReel(document.getElementById('sreels')).dataset.id)?.liked !== b, before), '오른쪽 좋아요 버튼은 그대로 눌림');
  ok(errs.length === 0, '자바스크립트 오류 없음' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); console.log(`\n[${which}] ` + (fails ? `실패 ${fails}개` : '모두 통과'));
})();
