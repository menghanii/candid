// 댓글 창 사용성: 2/3 높이로 열림 · 위로 끌면 전체 화면 · 조금 내리면 원래 높이 · 많이 내리면 닫힘 · ⋯ 다시 누르면 닫힘
// · 답글 펼치기는 서버 안 거치고 바로 · @ 목록은 창 안(안 잘림), 목록에서 끌어도 창이 안 닫힘 · 키보드 떠 있을 때 (데모)
const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));
let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.setViewport({width:430,height:932,isMobile:true,hasTouch:true});
await p.evaluateOnNewDocument(()=>{const vv=new EventTarget();vv.height=932;vv.offsetTop=0;vv.width=430;Object.defineProperty(window,'visualViewport',{value:vv});window.__kb=(h,t)=>{vv.height=h;vv.offsetTop=t;vv.dispatchEvent(new Event('resize'));};});
await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});
await p.goto('http://localhost:3917/?home=1');await W(2800);
await p.evaluate(async()=>{const id='f0';const root=(await sb.from('comments').select('id').eq('post_id',id)).data[0];for(let i=0;i<3;i++)await sb.from('comments').insert({post_id:id,user_id:'f1',body:'답글 '+i,parent_id:root.id});for(let i=0;i<10;i++)await sb.from('comments').insert({post_id:id,user_id:'f2',body:'댓글 '+i});});
const openC=async()=>{await p.evaluate(()=>openComments('f0',findAny('f0')?.owner_id));await W(1300);};
const st=()=>p.evaluate(()=>{const w=document.querySelector('.sheet-wrap:not(.closing)');if(!w)return {open:false};const r=w.querySelector('.sheet').getBoundingClientRect();return {open:true,full:w.classList.contains('full'),top:Math.round(r.top),h:Math.round(r.height)}});
const drag=async(sel,dy,steps=8)=>{const r=await p.evaluate(s=>{const e=document.querySelector('.sheet-wrap:not(.closing) '+s).getBoundingClientRect();return {x:e.left+e.width/2,y:e.top+Math.min(e.height/2,20)}},sel);
 await p.touchscreen.touchStart(r.x,r.y);for(let i=1;i<=steps;i++){await p.touchscreen.touchMove(r.x,r.y+dy*i/steps);await W(16);}await p.touchscreen.touchEnd();await W(450);};
await openC();let s=await st();
ok(s.open&&!s.full&&Math.abs(s.h/932-0.66)<0.04,'처음엔 화면 2/3 높이 '+JSON.stringify(s));
await drag('h3',-160);s=await st();ok(s.open&&s.full&&s.h>860,'제목을 위로 끌면 전체 화면 '+JSON.stringify(s));
await drag('.grab',110);s=await st();ok(s.open&&!s.full,'전체 화면에서 조금 내리면 원래 높이 '+JSON.stringify(s));
await drag('.grab',260);s=await st();ok(!s.open,'많이 내리면 닫힘');
// ⋯ 다시 누르면 닫힘
await openC();
const more=()=>p.evaluate(()=>{const b=document.querySelector('[data-cl] .crow [data-cmore]').getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}});
let m=await more();await p.touchscreen.tap(m.x,m.y);await W(250);ok(await p.evaluate(()=>!!document.querySelector('.cmenu')),'⋯ 누르면 메뉴');
await p.touchscreen.tap(m.x,m.y);await W(250);ok(await p.evaluate(()=>!document.querySelector('.cmenu')),'같은 ⋯ 를 다시 누르면 닫힘');
await p.touchscreen.tap(m.x,m.y);await W(250);ok(await p.evaluate(()=>!!document.querySelector('.cmenu')),'또 누르면 다시 열림');
const h3=await p.evaluate(()=>{const e=document.querySelector('.sheet-wrap:not(.closing) h3').getBoundingClientRect();return {x:e.right+40,y:e.top+e.height/2}});await p.touchscreen.tap(h3.x,h3.y);await W(250);ok(await p.evaluate(()=>!document.querySelector('.cmenu')&&!!document.querySelector('.sheet-wrap:not(.closing)')),'메뉴 밖을 누르면 메뉴만 닫힘');
// 답글 펼치기: 서버를 안 거치고 바로
const t=await p.evaluate(async()=>{let n=0;const f=sb.from.bind(sb);sb.from=(...a)=>{n++;return f(...a)};const b=document.querySelector('[data-tog]');const t0=performance.now();b.click();const dt=performance.now()-t0;const shown=document.querySelectorAll('[data-cl] .crow.sub').length;await new Promise(r=>setTimeout(r,400));sb.from=f;return {dt:Math.round(dt),shown,calls:n}});
ok(t.shown===3&&t.calls===0&&t.dt<80,'답글 보기는 서버 없이 바로 펼침 '+JSON.stringify(t));
// @ 목록: 창 안(안 잘림) + 목록에서 끌어도 창 안 닫힘
const typ=async v=>{await p.evaluate(v=>{const i=document.querySelector('[data-cin]');i.focus();i.value=v;i.setSelectionRange(v.length,v.length);i.dispatchEvent(new Event('input',{bubbles:true}));},v);await W(700);};
await typ('@');
const pg=await p.evaluate(()=>{const pop=document.querySelector('.mpop'),sh=document.querySelector('.sheet-wrap:not(.closing) .sheet');if(!pop)return null;const a=pop.getBoundingClientRect(),z=sh.getBoundingClientRect(),i=document.querySelector('[data-cin]').getBoundingClientRect();return {n:pop.querySelectorAll('.mrow').length,top:Math.round(a.top),bottom:Math.round(a.bottom),shT:Math.round(z.top),shB:Math.round(z.bottom),inT:Math.round(i.top)}});
ok(pg&&pg.n>=3&&pg.top>=pg.shT&&pg.bottom<=pg.inT,'@ 목록이 창 안, 입력칸 바로 위에 다 보임 '+JSON.stringify(pg));
await drag('.mpop',140);s=await st();ok(s.open,'@ 목록 위에서 끌어 내려도 창이 안 닫힘');
await drag('.mpop',-140);s=await st();ok(s.open&&!s.full,'@ 목록 위에서 끌어 올려도 전체 화면 전환 안 함');
const row=await p.evaluate(()=>{const e=document.querySelector('.mpop .mrow').getBoundingClientRect();return {x:e.left+e.width/2,y:e.top+e.height/2,n:document.querySelector('.mpop .mrow b').textContent}});
await p.touchscreen.tap(row.x,row.y);await W(300);
ok(await p.evaluate(n=>document.querySelector('[data-cin]').value==='@'+n+' ',row.n),'목록에서 탭으로 고르기 ('+row.n+')');
// 키보드가 떠 있을 때(보이는 영역 520, 300 위로 밀림): 창이 그 안을 꽉 채우고 @ 목록·입력칸 모두 보임
await p.evaluate(()=>__kb(520,300));await W(300);await typ('@');
const kb=await p.evaluate(()=>{const sh=document.querySelector('.sheet-wrap:not(.closing) .sheet').getBoundingClientRect(),pop=document.querySelector('.mpop')?.getBoundingClientRect(),i=document.querySelector('[data-cin]').getBoundingClientRect();return {shT:Math.round(sh.top),shB:Math.round(sh.bottom),popT:pop&&Math.round(pop.top),inB:Math.round(i.bottom)}});
ok(kb.shT>=300&&kb.shB<=820&&kb.inB<=820&&kb.popT>=kb.shT,'키보드 위 보이는 영역(300~820) 안에 창·@ 목록·입력칸 '+JSON.stringify(kb));
await p.evaluate(()=>__kb(932,0));await W(300);
ok(errs.length===0,'자바스크립트 오류 없음'+(errs.length?': '+errs.join(' | '):''));
await b.close();console.log(fails?'\n실패 '+fails+'개':'\n모두 통과');})();
