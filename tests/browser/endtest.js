// Candids 끝 카드: 궤도에서 연 보기의 마지막에만 · 큰 블루닷 + 문구 + 버튼 · 작은 닷 16마리(같은 크기, 내용 피해 떠다님) · 버튼 동작 (데모)
const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));
let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]); // 시험용 Chrome 은 기본이 '동작 줄이기'
await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});
await p.goto('http://localhost:3917/?home=1');await W(2800);
await p.evaluate(()=>document.querySelector('.orb[data-k="u:f1"]').click());await W(1800);
const info=await p.evaluate(()=>{const R=document.getElementById('sreels'),rs=[...R.querySelectorAll('.reel')];return {last:rs[rs.length-1].classList.contains('rend'),n:R.querySelectorAll('.rend').length,faces:document.querySelectorAll('.oreel .rface img, .oreel .rface .av').length}});
ok(info.last&&info.n===1,'궤도에서 연 Candids 맨 끝에 끝 카드 하나');
ok(await p.evaluate(()=>{const c=curReel(document.getElementById('sreels'));return !!document.querySelector('.oreel .rnext:not(.off)')}),'첫 칸에서 아래 화살표');
await p.evaluate(()=>{const R=document.getElementById('sreels');R.scrollTop=[...R.querySelectorAll('.reel[data-id]')].pop().offsetTop;});await W(700);
ok(await p.evaluate(()=>!document.querySelector('.oreel .rnext').classList.contains('off')),'마지막 게시물에서도 화살표(끝 카드가 있음)');
await p.evaluate(()=>{const R=document.getElementById('sreels');R.scrollTop=R.querySelector('.rend').offsetTop;});await W(1500);
const c=await p.evaluate(()=>{const k=document.querySelector('.rend');return {h2:k.querySelector('h2').textContent,p:k.querySelector('p').textContent,a:k.querySelector('a.btn').textContent.trim(),href:k.querySelector('a.btn').getAttribute('href'),send:k.querySelector('[data-endsend]')?.textContent.trim(),big:!!k.querySelector('.rend-av svg.dotc')}});
ok(c.h2==='지수의 최근 순간, 다 봤어요'&&c.p==='지수의 지난 순간들도 보러 갈까요?','문구 '+JSON.stringify(c));
ok(c.big,'가운데는 큰 블루닷');
ok(c.a==='지수 피드 보러 가기'&&/u=f1/.test(c.href)&&c.send==='지수에게 사진 보내기','버튼 두 개');
const d1=await p.evaluate(()=>{const k=document.querySelector('.rend'),cr=k.getBoundingClientRect(),ir=k.querySelector('.rend-in').getBoundingClientRect();return [...k.querySelectorAll('.rend-space .rd')].map(e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.left-cr.left),y:Math.round(r.top-cr.top),w:Math.round(e.querySelector('svg').getBoundingClientRect().width),t:e.style.transform,inside:r.right>ir.left&&r.left<ir.right&&r.bottom>ir.top&&r.top<ir.bottom}})});
ok(d1.length===24,'작은 닷 24마리');
ok(new Set(d1.map(d=>Math.round(d.w/2))).size===1||Math.max(...d1.map(d=>d.w))-Math.min(...d1.map(d=>d.w))<=8,'같은 크기 ('+[...new Set(d1.map(d=>d.w))].join(',')+'px, 회전 때문에 조금 다를 수 있음)');
ok(new Set(d1.map(d=>d.x+','+d.y)).size>=20,'서로 다른 자리에 흩어져 있음');
const kinds=await p.evaluate(()=>{const m={};document.querySelectorAll('.rend .rend-space .rd').forEach(e=>{const k=[...e.classList].find(c=>c.startsWith('k-'));m[k]=(m[k]||0)+1});return m});
ok(Object.keys(kinds).length===8&&Object.values(kinds).every(n=>n===3),'8색이 3마리씩 고르게 '+JSON.stringify(kinds));
ok(d1.every(d=>/rotate\(/.test(d.t)),'각도가 제각각(회전 있음)');
ok(await p.evaluate(()=>{const k=document.querySelector('.rend');return +getComputedStyle(k.querySelector('.rend-space')).zIndex<+getComputedStyle(k.querySelector('.rend-in')).zIndex&&getComputedStyle(k.querySelector('.rend-space')).pointerEvents==='none'}),'작은 닷은 가운데 내용 뒤로 지나가고 누르는 걸 막지 않음');
await W(1500);
const d2=await p.evaluate(()=>[...document.querySelectorAll('.rend .rend-space .rd')].map(e=>e.style.transform));
ok(d2.filter((t,i)=>t!==d1[i].t).length>=18,'시간이 지나면 떠다님');
// 멈추지 않고 일정한 속도로(0.5초마다 거의 같은 거리), 화면 밖으로 안 나감
const pos=()=>p.evaluate(()=>{const k=document.querySelector('.rend').getBoundingClientRect();return [...document.querySelectorAll('.rend .rend-space .rd')].map(e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2-k.left,r.top+r.height/2-k.top]})});
const P=[];for(let i=0;i<4;i++){P.push(await pos());await W(500);}
const seg=[0,1,2].map(j=>P[j].map((q,i)=>Math.hypot(P[j+1][i][0]-q[0],P[j+1][i][1]-q[1])));
const moving=seg.every(sg=>sg.filter(v=>v>3).length>=21);
const steady=P[0].map((_,i)=>{const a=seg.map(sg=>sg[i]);return Math.max(...a)-Math.min(...a)}).filter(x=>x<4).length;
ok(moving,'0.5초마다 계속 움직임(멈추지 않음)');
ok(steady>=18,'속도가 일정함('+steady+'/24마리가 구간마다 거의 같은 거리, 튕긴 순간 제외)');
ok(P.flat().every(([x,y])=>x>=0&&y>=0&&x<=390&&y<=844),'화면 밖으로 안 나감(가장자리에서 튕김)');
ok(await p.evaluate(()=>!!document.querySelector('.oreel .rface img, .oreel .rface .av, .oreel [data-like]')),'Candids 나머지(버튼·얼굴)도 정상');
// 사진 보내기 → Candids 닫고 글쓰기
await p.evaluate(()=>document.querySelector('[data-endsend]').click());await W(1200);
ok(await p.evaluate(()=>!document.querySelector('.oreel')&&!!document.querySelector('#pick, .composer')),'사진 보내기 → 글쓰기 화면');
// 피드 격자에서 연 Candids 에는 끝 카드 없음
await p.goto('http://localhost:3917/?u=f1');await W(2500);
await p.evaluate(()=>document.querySelector('.grid button[data-pid]').click());await W(1500);
ok(await p.evaluate(()=>!!document.querySelector('.oreel')&&!document.querySelector('.rend')),'피드에서 연 Candids 엔 끝 카드 없음');
// 그룹: 이름은 꼬리표, 제목은 짧게, 멤버면 '사진 올리기'
await p.goto('http://localhost:3917/?home=1');await W(2800);
await p.evaluate(()=>document.querySelector('.orb[data-k^="g:"]').click());await W(1800);
await p.evaluate(()=>{const R=document.getElementById('sreels');R.scrollTop=R.querySelector('.rend').offsetTop;});await W(800);
const gc=await p.evaluate(()=>{const k=document.querySelector('.rend');return {tag:k.querySelector('.rend-tag')?.textContent,h2:k.querySelector('h2').textContent,p:k.querySelector('p').textContent,a:k.querySelector('a.btn').textContent.trim(),send:k.querySelector('[data-endsend]')?.textContent.trim(),lines:Math.round(k.querySelector('h2').getBoundingClientRect().height/30)}});
ok(gc.tag&&gc.h2==='최근 순간, 다 봤어요'&&gc.p==='지난 순간들도 보러 갈까요?'&&gc.lines===1,'그룹: 이름 꼬리표 + 한 줄 제목 '+JSON.stringify(gc));
ok(gc.a==='그룹 보러 가기'&&gc.send==='사진 올리기','그룹 버튼(멤버)');
// '동작 줄이기'를 켠 사람에게는 멈춘 채로
await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);await p.goto('http://localhost:3917/?home=1');await W(2800);
await p.evaluate(()=>document.querySelector('.orb[data-k="u:f1"]').click());await W(1800);
await p.evaluate(()=>{const R=document.getElementById('sreels');R.scrollTop=R.querySelector('.rend').offsetTop;});await W(800);
const r1=await p.evaluate(()=>document.querySelector('.rend .rd').style.transform);await W(1200);
ok(r1&&r1===await p.evaluate(()=>document.querySelector('.rend .rd').style.transform),'동작 줄이기면 멈춘 채로(자리는 흩어져 있음)');
ok(errs.length===0,'자바스크립트 오류 없음'+(errs.length?': '+errs.join(' | '):''));
await b.close();console.log(fails?'\n실패 '+fails+'개':'\n모두 통과');})();
