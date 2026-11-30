const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));
let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.setViewport({width:440,height:956,isMobile:true,hasTouch:true});
await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});
const tapSticker=async()=>{const r=await p.evaluate(()=>{const s=[...document.querySelectorAll('.oreel .pst, .overlay .pst')].find(x=>{const b=x.getBoundingClientRect();return b.width&&b.top>0&&b.bottom<innerHeight});if(!s)return null;const b=s.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}});if(!r)return false;await p.mouse.click(r.x,r.y);await W(900);return true;};
const tagInfo=()=>p.evaluate(()=>{const t=document.querySelector('.stk-tag');if(!t)return null;const b=t.getBoundingClientRect();const hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);return {href:t.getAttribute('href'),text:t.textContent,vis:b.width>0&&b.top>=0&&b.bottom<=innerHeight&&b.left>=0&&b.right<=innerWidth+2,top:hit===t||t.contains(hit),cx:b.left+b.width/2,cy:b.top+b.height/2}});
// 1) 친구 피드 → 사진 보기(Candids) → 스티커
await p.goto('http://localhost:3917/?u=f1');await W(2500);
await p.evaluate(()=>{let id=null;STK.forEach((v,k)=>{if(v.length&&!id)id=k});const btn=document.querySelector(`.grid button[data-pid="${id}"]`);openFeedViewer(id,btn);});await W(1500);
ok(await tapSticker(),'친구 피드 보기에서 스티커가 보이고 눌림');
let ti=await tagInfo();ok(!!ti,'스티커 누르면 붙인 친구 이름표가 뜸'+(ti?' ('+ti.text+')':''));
ok(ti&&ti.vis,'이름표가 화면 안에 다 보임(잘리지 않음)');ok(ti&&ti.top,'이름표가 맨 위에 있어 누를 수 있음');
ok(ti&&/u=f2|@/.test(ti.href||''),'이름표는 붙인 친구(f2) 피드로 가는 링크');
await p.mouse.click(ti.cx,ti.cy);await W(1800);
ok(await p.evaluate(()=>/u=f2|@/.test(location.search)&&!/u=f1/.test(location.search)),'이름표 누르면 그 친구 피드로 이동 ('+await p.evaluate(()=>location.search)+')');
ok(await p.evaluate(()=>!document.querySelector('.oreel')),'이동하면서 사진 보기는 닫힘');
// 2) 뒤로가기 하면 원래 친구 피드
await p.goBack();await W(1800);ok(await p.evaluate(()=>/u=f1/.test(location.search)),'뒤로가기로 원래 친구 피드로 돌아옴');
// 3) 사진 맨 위쪽에 붙은 스티커도 이름표가 화면 안에
await p.goto('http://localhost:3917/?u=f1');await W(2500);
await p.evaluate(()=>{let id=null;STK.forEach((v,k)=>{if(v.length&&!id)id=k});STK.get(id).forEach(r=>{r.y=0.02;r.x=0.9});const btn=document.querySelector(`.grid button[data-pid="${id}"]`);openFeedViewer(id,btn);});await W(1500);
await tapSticker();ti=await tagInfo();ok(ti&&ti.vis&&ti.top,'사진 맨 위·오른쪽 끝 스티커도 이름표가 화면 안에 보이고 누를 수 있음');
// 4) 같은 스티커 다시 누르면 닫힘, 다른 곳 누르면 닫힘
await tapSticker();ok(!(await tagInfo()),'같은 스티커 다시 누르면 이름표 닫힘');
await tapSticker();await p.mouse.click(60,500);await W(400);ok(!(await tagInfo()),'다른 곳 누르면 이름표 닫힘');
// 5) 넘기면 닫힘
const tapped5=await tapSticker();console.log('  (5단계 전 이름표:',JSON.stringify(await tagInfo()),'눌림',tapped5,')');const moved=await p.evaluate(()=>{const r=document.getElementById('sreels');const a=r.scrollTop;const rs=[...r.querySelectorAll('.reel')];const o=rs.find(x=>Math.abs(x.offsetTop-a)>50);r.scrollTop=o.offsetTop;return r.scrollTop!==a});await W(500);ok(moved&&!(await tagInfo()),'넘기면(스크롤) 이름표 닫힘');await p.evaluate(()=>document.querySelectorAll('.stk-tag').forEach(t=>t.remove()));
// 6) 게시물 크게 보기(사진 페이지)에서도
await p.goto('http://localhost:3917/?u=f1');await W(2500);
await p.evaluate(()=>{let id=null;STK.forEach((v,k)=>{if(v.length&&!id)id=k});openPost(id);});await W(1500);
const had=await tapSticker();ti=await tagInfo();console.log('  (6단계: 눌림',had,'이름표',JSON.stringify(ti),'overlay',await p.evaluate(()=>!!document.querySelector('.overlay')),'oreel',await p.evaluate(()=>document.querySelectorAll('.oreel').length),')');
if(had){ok(ti&&ti.vis&&ti.top,'사진 페이지에서도 이름표가 보이고 누를 수 있음');await p.mouse.click(ti.cx,ti.cy);await W(1800);ok(await p.evaluate(()=>/u=f2|@/.test(location.search)&&!document.querySelector('.overlay.page')),'사진 페이지에서 이름표 누르면 닫고 그 친구 피드로');}
else console.log('(사진 페이지에 보이는 스티커 없음 — 건너뜀)');
ok(errs.length===0,'자바스크립트 오류 없음'+(errs.length?': '+errs.join(' | '):''));
await b.close();console.log(fails?'\n실패 '+fails+'개':'\n모두 통과');})();
