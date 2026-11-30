// 왼쪽 끝에서 밀어 닫기: 워프 아웃 없이 오른쪽으로 빠져나감 / 뒤로 버튼은 워프 아웃
const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.setViewport({width:430,height:932,isMobile:true,hasTouch:true});await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]);
await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});
await p.goto('http://localhost:3917/?home=1');await W(2800);
await p.evaluate(()=>document.querySelector('.orb[data-k="u:f1"]').click());await W(900);
const cdp=await p.target().createCDPSession();
const swipe=async(dx)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:8,y:500}]});for(let x=8;x<=8+dx;x+=20){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:502}]});await W(16);}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
// 미는 동안 화면이 실제로 손가락을 따라가는지(계산된 위치로 확인)
await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:8,y:500}]});for(let x=8;x<=88;x+=20){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:502}]});await W(16);}
const mv=await p.evaluate(()=>{const o=document.querySelector('.oreel');return Math.round(o.getBoundingClientRect().left)});
await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await W(400);
ok(mv>=60,'미는 동안 화면이 손가락을 따라 움직임 ('+mv+'px)');
await swipe(60);await W(400);ok(await p.evaluate(()=>!!document.querySelector('.oreel')&&!document.querySelector('.oreel').style.transform),'조금만 밀면 제자리로 돌아옴');
await swipe(200);await W(60);
const m=await p.evaluate(()=>{const o=document.querySelector('.oreel');return o?{out:o.classList.contains('warpout'),tr:o.style.transform}:null});
ok(m&&!m.out&&/translateX\(100%\)/.test(m.tr),'충분히 밀면 워프 아웃 없이 오른쪽으로 빠져나감 '+JSON.stringify(m));
await W(500);ok(await p.evaluate(()=>!document.querySelector('.oreel')&&!document.getElementById('orbitv').className.match(/diving|warpback/)),'닫힌 뒤 궤도 그대로');
await p.evaluate(()=>document.querySelector('.orb[data-k="u:f1"]').click());await W(900);
await p.evaluate(()=>document.querySelector('.oreel [data-x]').dispatchEvent(new PointerEvent('pointerup',{bubbles:true})));await W(60);
ok(await p.evaluate(()=>document.querySelector('.oreel')?.classList.contains('warpout')),'뒤로 버튼은 워프 아웃 그대로');
ok(errs.length===0,'JS 오류 없음 '+errs.join('|'));await b.close();console.log(fails?'실패 '+fails+'개':'모두 통과');})();
