const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));
let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
for(const noIO of [false,true]){
 console.log(noIO?'\n— iPhone 흉내(화면 감지 꺼짐) —':'— 기본 —');
 const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 if(noIO)await p.evaluateOnNewDocument(()=>{window.IntersectionObserver=class{observe(){}unobserve(){}disconnect(){}};});
 await p.setViewport({width:440,height:956,isMobile:true,hasTouch:true});
 const fresh=async()=>{await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});await p.goto('http://localhost:3917/?home=1');await W(2800);};
 const cnt=k=>p.evaluate(k=>{const o=document.querySelector(`.orb[data-k="${k}"]`);return o?(o.classList.contains('new')?+(o.querySelector('.on')?.textContent||0):0):-1},k);
 const open=k=>p.evaluate(k=>document.querySelector(`.orb[data-k="${k}"]`).click(),k);
 const gone=()=>p.evaluate(()=>!document.querySelector('.oreel'));
 const scrollTo=i=>p.evaluate(i=>{const $r=document.getElementById('sreels');const rs=$r.querySelectorAll('.reel[data-id]');$r.scrollTop=rs[Math.min(i,rs.length-1)].offsetTop;},i);
 // 1) 뒤로 버튼
 await fresh();const c0=await cnt('u:f1');await open('u:f1');await W(800);await scrollTo(1);await W(500);
 await p.evaluate(()=>{const x=document.querySelector('.oreel [data-x]');x.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));});await W(700);
 ok(await gone(),'뒤로 버튼으로 닫힘');ok(await cnt('u:f1')===c0-2,`뒤로 버튼: 본 2장만큼 줄어듦 (${c0}→${await cnt('u:f1')})`);
 // 2) 브라우저/기기 뒤로가기(popstate)
 await open('u:f2');await W(800);await p.goBack();await W(700);ok(await gone(),'기기 뒤로가기로 닫힘');ok(await p.evaluate(()=>!!document.getElementById('orbitv')),'궤도 화면 그대로');
 // 3) 가장자리 스와이프
 await open('g:g1');await W(800);
 await p.evaluate(()=>{const ov=document.querySelector('.oreel');const mk=(t,x)=>{const tc=new Touch({identifier:1,target:ov,clientX:x,clientY:400});ov.dispatchEvent(new TouchEvent(t,{touches:t==='touchend'?[]:[tc],changedTouches:[tc],bubbles:true}));};mk('touchstart',8);mk('touchmove',150);mk('touchmove',260);mk('touchend',260);});await W(800);
 ok(await gone(),'왼쪽 가장자리 스와이프로 닫힘');
 // 4) 휙 넘기고 바로 닫기 → 지나온 장 전부
 await open('g:g2');await W(300);const n2=await p.evaluate(()=>document.querySelectorAll('#sreels .reel[data-id]').length);await scrollTo(99);await W(30);
 await p.evaluate(()=>document.querySelector('.oreel [data-x]').dispatchEvent(new PointerEvent('pointerup',{bubbles:true})));await W(700);
 ok(await gone(),'휙 넘기고 바로 닫아도 닫힘');ok(await cnt('g:g2')===0,`휙 넘긴 ${n2}장 모두 본 것 (남은 숫자 ${await cnt('g:g2')})`);
 // 5) 다른 친구 보고 와도 앞 친구 숫자 그대로
 const before=await cnt('u:f1');await open('u:f2');await W(500);await p.goBack();await W(800);ok(await cnt('u:f1')===before,`다른 친구 보고 와도 앞 친구 숫자 그대로 (${before}→${await cnt('u:f1')})`);
 // 6) 열자마자 닫기(0.1초) — 닫힘
 await open('u:f1');await W(100);await p.goBack();await W(700);ok(await gone(),'열자마자 닫아도 닫힘');
 // 7) 다시 열고 닫기 반복(겹침 없음)
 for(let i=0;i<3;i++){await open('u:f2');await W(400);await p.goBack();await W(500);} ok(await p.evaluate(()=>document.querySelectorAll('.oreel').length===0),'세 번 열고 닫아도 화면이 남지 않음');
 // 8) 내 피드 격자 → Candids 보기 → 뒤로
 await p.goto('http://localhost:3917/?u=demo');await W(2500);const has=await p.evaluate(()=>{const b=document.querySelector('.grid button[data-pid]');if(b)b.click();return !!b});await W(900);
 ok(has&&await p.evaluate(()=>!!document.querySelector('.oreel')),'피드 사진 누르면 Candids 보기 열림');
 await p.evaluate(()=>document.querySelector('.oreel [data-x]').dispatchEvent(new PointerEvent('pointerup',{bubbles:true})));await W(700);
 ok(await gone(),'피드에서 연 Candids 보기도 뒤로로 닫힘');ok(await p.evaluate(()=>location.search.includes('u=demo')),'닫은 뒤 내 피드에 그대로');
 ok(errs.length===0,'자바스크립트 오류 없음'+(errs.length?': '+errs.join(' | '):''));
 await p.close();}
await b.close();console.log(fails?`\n실패 ${fails}개`:'\n모두 통과');})();
