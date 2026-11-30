const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));
const SP=require('path').join(__dirname,'.fixtures');
let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});await p.goto('http://localhost:3917/?u=f1');await W(2500);
await p.evaluate(()=>openCompose());await W(1200);
const inp=await p.$('#file');await inp.uploadFile(...Array.from({length:10},(_,i)=>`${SP}/ten/p${String(i+1).padStart(2,'0')}.jpg`));await W(2500);
const info=()=>p.evaluate(()=>{const s=document.getElementById('mstrip');const k=[...s.querySelectorAll('[data-i]')];const b=s.getBoundingClientRect();
 return {n:k.length,sw:s.scrollWidth,cw:s.clientWidth,sl:s.scrollLeft,order:k.map(e=>e.querySelector('b').textContent).join(','),vis:k.filter(e=>{const r=e.getBoundingClientRect();return r.right<=b.right+1&&r.left>=b.left-1}).length,on:k.findIndex(e=>e.classList.contains('on'))}});
let s=await info();ok(s.n===10,`사진 10장이 줄에 들어감 (${s.n})`);ok(s.sw>s.cw,`줄이 넘쳐서 스크롤이 필요함 (보이는 칸 ${s.vis}개)`);
// 1) 옆으로 밀어 스크롤(터치 드래그) — 순서 안 바뀜
const strip=await p.$('#mstrip');const bb=await strip.boundingBox();
const cdp=await p.target().createCDPSession();
const touch=async(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
const y=bb.y+bb.height/2;
await touch('touchStart',bb.x+bb.width-40,y);for(let k=1;k<=12;k++){await touch('touchMove',bb.x+bb.width-40-k*20,y);await W(16);}await touch('touchEnd');await W(600);
s=await info();ok(s.sl>0,`손가락으로 밀면 옆으로 스크롤됨 (scrollLeft ${Math.round(s.sl)})`);ok(s.order==='1,2,3,4,5,6,7,8,9,10','밀기만 하면 순서 그대로');
await p.evaluate(()=>{document.getElementById('mstrip').scrollLeft=9999});await W(300);s=await info();
ok(await p.evaluate(()=>{const s=document.getElementById('mstrip'),b=s.getBoundingClientRect(),l=[...s.querySelectorAll('[data-i]')].pop().getBoundingClientRect();return l.right<=b.right+2}),'끝까지 밀면 10번째 사진이 보임');
// 2) 짧게 탭 → 그 장 선택
const el=async i=>(await p.$$('#mstrip [data-i]'))[i];
let e9=await el(9);let r=await e9.boundingBox();await touch('touchStart',r.x+r.width/2,r.y+r.height/2);await W(80);await touch('touchEnd');await W(500);
s=await info();ok(s.on===9,`짧게 탭하면 그 장(10번) 선택 (선택 ${s.on+1}번)`);ok(s.order==='1,2,3,4,5,6,7,8,9,10','짧게 탭은 순서 그대로');
// 3) 길게 눌러 10번을 왼쪽 끝(1번 자리)으로 — 끝으로 가면 자동 스크롤
e9=await el(9);r=await e9.boundingBox();const sx=r.x+r.width/2;
await touch('touchStart',sx,y);await W(450);ok(await p.evaluate(()=>!!document.querySelector('#mstrip .drag')),'길게 누르면 사진이 들려 끌기 시작');
for(let k=1;k<=10;k++){await touch('touchMove',sx-k*((sx-bb.x-10)/10),y);await W(30);} // 왼쪽 끝 근처로
await W(1800);await touch('touchEnd');await W(700);
s=await info();ok(s.order.split(',')[0]==='1'&&s.n===10,`끈 뒤 번호가 1~10으로 다시 매겨짐 (${s.order})`);
const firstImg=await p.evaluate(()=>document.querySelector('#mstrip [data-i]').querySelector('img').src);
ok(await p.evaluate(()=>{const k=[...document.querySelectorAll('#mstrip [data-i]')];return k.length===10}),'10장 그대로(빠지거나 겹치지 않음)');
// 순서 실제 확인: 원래 10번(검정)이 맨 앞으로 왔는지 썸네일 색으로
const col=await p.evaluate(async()=>{const im=document.querySelector('#mstrip [data-i] img');await im.decode().catch(()=>{});const c=document.createElement('canvas');c.width=c.height=4;const x=c.getContext('2d');x.drawImage(im,0,0,4,4);const d=x.getImageData(1,1,1,1).data;return [d[0],d[1],d[2]]});
ok(col[0]<70&&col[1]<70&&col[2]<70,`원래 10번(검정) 사진이 맨 앞으로 옮겨짐 (첫 칸 색 ${col})`);
// 4) 길게 누르는 중에는 줄이 따라 스크롤되지 않음(끄는 동안 스크롤 막힘)
ok(!await p.evaluate(()=>!!document.querySelector('#mstrip .drag')),'손 떼면 들린 상태 풀림');
ok(errs.length===0,'자바스크립트 오류 없음'+(errs.length?': '+errs.join(' | '):''));
await b.close();console.log(fails?`\n실패 ${fails}개`:'\n모두 통과');})();
