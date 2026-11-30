const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.setViewport({width:430,height:932,isMobile:true,hasTouch:true});
await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});
await p.goto('http://localhost:3917/?home=1');await W(2500);await p.goto('http://localhost:3917/?u=f1');await W(2500);
const r=await p.evaluate(()=>({back:!!document.querySelector('header.top .back'),ttl:(document.querySelector('header.top .ttl')?.textContent||'').trim(),name:document.body.textContent.includes(S.prof?.name||'@@')}));
ok(r.back,'친구 피드: 뒤로 버튼 있음');ok(r.ttl==='','뒤로 옆 이름 없음 ('+r.ttl+')');ok(r.name,'이름은 아래 프로필에 그대로');
await p.evaluate(()=>document.querySelector('header.top .back').click());await W(1500);ok(await p.evaluate(()=>!/u=f1/.test(location.search)),'뒤로 버튼 동작');
await p.goto('http://localhost:3917/');await W(2000);ok(await p.evaluate(()=>!!document.querySelector('header.top .logo')||!document.querySelector('header.top .back')),'내 피드는 로고 그대로');
ok(errs.length===0,'JS 오류 없음 '+errs.join('|'));await b.close();console.log(fails?'실패 '+fails+'개':'모두 통과');})();
