// 알림을 눌렀을 때(앱이 켜져 있던 상태): 열려 있던 전체 화면(Candids 보기·작성 화면 등)을 닫고 목표 화면이 보여야 함
const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.setViewport({width:430,height:932,isMobile:true,hasTouch:true});
await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});
const top=()=>p.evaluate(()=>{const e=document.elementFromPoint(215,400);return e?.closest('.oreel, .page-ov, .composer, .overlay, .libw, .sheet-wrap, .ostack')?.className?.split(' ')[0]||'page'});
// 1) Candids 보기를 보던 중
await p.goto('http://localhost:3917/?home=1');await W(2800);await p.evaluate(()=>document.querySelector('.orb[data-k="u:f1"]').click());await W(1200);
await p.evaluate(()=>openAppLink('https://candid-feed.com/?u=f2'));await W(1500);
ok(await p.evaluate(()=>/u=f2/.test(location.search)),'주소는 목표(친구 f2 피드)로 바뀜');ok(await top()==='page','Candids 보기가 닫히고 목표 화면이 보임 (맨 위: '+await top()+')');
// 2) 작성 화면을 열어 둔 중
await p.goto('http://localhost:3917/?u=f1');await W(2500);await p.evaluate(()=>{try{composeTo(S.prof)}catch{}});await W(1200);
const had=await top();await p.evaluate(()=>openAppLink('https://candid-feed.com/?home=1'));await W(2000);
ok(await p.evaluate(()=>!!document.getElementById('orbitv')),'목표(홈)로 이동');ok(await top()==='page','작성 화면('+had+')이 닫히고 목표 화면이 보임 (맨 위: '+await top()+')');
// 3) 사진 하나 바로 열기(p)
await p.goto('http://localhost:3917/?home=1');await W(2800);await p.evaluate(()=>document.querySelector('.orb[data-k="g:g1"]').click());await W(1200);
await p.evaluate(()=>openAppLink('https://candid-feed.com/?u=f1&p=m1'));await W(2000);
ok(await p.evaluate(()=>{const R=document.getElementById('sreels');return document.querySelectorAll('.oreel').length===1&&!!R&&curReel(R)?.dataset.id==='m1'}),'다른 보기를 보던 중에도 알림의 그 사진이 열림(예전 보기는 닫히고 그 사진부터)');
// 2-1) 작성 중(내용 있음)이면 물어보고, '닫기'를 누르면 이동
await p.goto('http://localhost:3917/?u=f1');await W(2500);await p.evaluate(()=>{try{composeTo(S.prof)}catch{}});await W(1200);
await p.evaluate(()=>{const tx=document.querySelector('.page-ov #text');if(tx){tx.value='보내려던 글';tx.dispatchEvent(new Event('input',{bubbles:true}));}});
await p.evaluate(()=>openAppLink('https://candid-feed.com/?u=f2'));await W(1500);
ok(await p.evaluate(()=>!!document.querySelector('.ask, .sheet-wrap, [role=alertdialog]')&&/u=f1/.test(location.search)),'작성 중이면 먼저 물어봄(아직 이동 안 함)');
await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='닫기');b?.click();});await W(1500);
ok(await p.evaluate(()=>/u=f2/.test(location.search)&&!document.querySelector('.page-ov')),'닫기를 누르면 작성 화면을 닫고 목표로 이동');
// 4) 뒤로가기: 목표 화면에서 뒤로 가면 앱이 깨지지 않음
await p.goBack();await W(1500);ok(await p.evaluate(()=>!document.querySelector('.oreel .reels:empty')),'뒤로가기 후에도 화면 정상');
ok(errs.length===0,'JS 오류 없음 '+errs.join('|'));await b.close();console.log(fails?'실패 '+fails+'개':'모두 통과');})();
