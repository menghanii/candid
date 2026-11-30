// 키보드가 올라왔을 때(iPhone: 보이는 영역이 줄고 위로 밀림) 댓글 창이 키보드 위에 딱 맞는지 — visualViewport 흉내 (데모)
const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));
let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.setViewport({width:430,height:932,isMobile:true,hasTouch:true});
await p.evaluateOnNewDocument(()=>{const vv=new EventTarget();vv.height=932;vv.offsetTop=0;vv.width=430;Object.defineProperty(window,'visualViewport',{value:vv});window.__kb=(h,t)=>{vv.height=h;vv.offsetTop=t;vv.dispatchEvent(new Event('resize'));};});
await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});
await p.goto('http://localhost:3917/?home=1');await W(2800);
await p.evaluate(()=>document.querySelector('.orb[data-k^="u:"]').click());await W(1800);
await p.evaluate(()=>{const c=curReel(document.getElementById('sreels'));openComments(c.dataset.id,findAny(c.dataset.id)?.owner_id)});await W(1200);
const geo=()=>p.evaluate(()=>{const w=document.querySelector('.sheet-wrap:not(.closing)'),r=w.getBoundingClientRect(),bar=w.querySelector('.cbar').getBoundingClientRect(),sh=w.querySelector('.sheet').getBoundingClientRect();return {kb:w.classList.contains('kb'),top:Math.round(r.top),bottom:Math.round(r.bottom),barB:Math.round(bar.bottom),shT:Math.round(sh.top),shB:Math.round(sh.bottom)}});
let g=await geo();ok(!g.kb&&g.bottom===932,'키보드 없을 땐 그대로 '+JSON.stringify(g));
// 키보드: 보이는 영역 높이 520, 화면이 300 위로 밀림
await p.evaluate(()=>__kb(520,300));await W(300);g=await geo();
ok(g.kb&&g.top===300&&g.bottom===820,'키보드가 뜨면 창이 보이는 영역(300~820)에 맞춰짐 '+JSON.stringify(g));
ok(g.shB<=820&&g.barB<=820&&g.barB>=780,'입력줄이 키보드 바로 위에 붙음(아래로 뒤 화면이 안 보임)');
ok(g.shT>=300,'창 위쪽도 보이는 영역 안');
await p.evaluate(()=>__kb(932,0));await W(300);g=await geo();
ok(!g.kb&&g.bottom===932,'키보드가 내려가면 원래대로 '+JSON.stringify(g));
ok(errs.length===0,'자바스크립트 오류 없음'+(errs.length?': '+errs.join(' | '):''));
await b.close();console.log(fails?'\n실패 '+fails+'개':'\n모두 통과');})();
