// 워프 인·아웃, 하단 메뉴 미끄러짐 (동작 켠 상태·끈 상태)
const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.setViewport({width:430,height:932,isMobile:true,hasTouch:true});
for (const rm of ['no-preference','reduce']) {
  await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:rm}]);
  await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});
  await p.goto('http://localhost:3917/?home=1');await W(2800);const tag=rm==='reduce'?'[동작 줄이기] ':'';
  if(rm!=='reduce'){const fl=await p.evaluate(()=>new Promise(res=>{document.querySelector('.orb[data-k="u:f1"]').click();const t0=performance.now(),s=[];const f=()=>{const o=document.querySelector('.oreel');s.push(o?+getComputedStyle(o).opacity:-1);if(performance.now()-t0<1100)requestAnimationFrame(f);else res(s);};requestAnimationFrame(f);}));
    let full=false,dip=0;for(const x of fl){if(x>=0.999)full=true;else if(full&&x>=0&&x<0.98)dip=Math.max(dip,1-x);}
    ok(dip<0.02,'워프 인 중 뒤 화면이 다시 비치는 깜빡임 없음 (다시 투명해진 정도 '+dip.toFixed(2)+')');
    await p.evaluate(()=>document.querySelector('.oreel [data-x]').dispatchEvent(new PointerEvent('pointerup',{bubbles:true})));await W(900);}
  await p.evaluate(()=>document.querySelector('.orb[data-k="u:f1"]').click());await W(120);
  const mid=await p.evaluate(()=>({win:!!document.querySelector('.oreel.warpin'),div:document.getElementById('orbitv')?.classList.contains('diving'),org:document.querySelector('.oreel')?.style.getPropertyValue('--wx')}));
  ok(rm==='reduce'?!mid.win&&!mid.div:mid.win&&mid.div&&!!mid.org,tag+(rm==='reduce'?'효과 없이 바로 열림':'워프 인 효과가 나옴 '+JSON.stringify(mid)));
  await W(700);
  const o=await p.evaluate(()=>({reel:!!document.querySelector('.oreel'),fx:(()=>{const o=document.querySelector('.oreel');if(!o)return true;const c=getComputedStyle(o);return !(+c.opacity===1&&(c.transform==='none'||c.transform==='matrix(1, 0, 0, 1, 0, 0)'));})(),div:document.getElementById('orbitv').classList.contains('diving'),hid:[...document.querySelectorAll('.orb')].some(o=>o.style.visibility==='hidden'),warp:!!document.querySelector('.oreel')?._warp}));
  ok(o.reel&&!o.fx&&!o.div&&!o.hid,tag+'보기가 다 펼쳐진 뒤 효과 흔적 없이 정리됨 '+JSON.stringify(o));
  ok(rm==='reduce'?true:o.warp,tag+'보기가 돌아갈 별을 기억');
  const gp=await p.evaluate(()=>{const c=[...document.querySelectorAll('#sreels .reel.rph')].find(r=>Math.abs(r.getBoundingClientRect().top)<5);if(!c)return null;const w=c.querySelector('.rcar .carwrap').getBoundingClientRect(),m=c.querySelector('.rmsg').getBoundingClientRect();return Math.round(m.top-w.bottom)});
  ok(gp===null||gp===12,tag+'메시지는 사진 바로 아래(12px) — 워프 인으로 열어도 ('+gp+'px)');
  await p.evaluate(()=>document.querySelector('.oreel [data-x]').dispatchEvent(new PointerEvent('pointerup',{bubbles:true})));await W(100);
  const c1=await p.evaluate(()=>({out:document.querySelector('.oreel')?.classList.contains('warpout'),back:document.getElementById('orbitv')?.classList.contains('warpback')}));
  ok(rm==='reduce'?!c1.out:c1.out,tag+(rm==='reduce'?'닫을 때 흐려지며':'닫을 때 워프 아웃 '+JSON.stringify(c1)));
  await W(600);
  const c2=await p.evaluate(()=>({reel:!!document.querySelector('.oreel'),back:document.getElementById('orbitv').classList.contains('warpback'),op:+getComputedStyle(document.getElementById('ogal')).opacity,tr:getComputedStyle(document.getElementById('ogal')).transform}));
  ok(!c2.reel&&!c2.back&&c2.op===1&&(c2.tr==='none'),tag+'닫힌 뒤 궤도가 원래대로 '+JSON.stringify(c2));
  // 다시 열고 닫기 반복
  for(let k=0;k<2;k++){await p.evaluate(()=>document.querySelector('.orb[data-k="g:g1"]').click());await W(800);await p.evaluate(()=>document.querySelector('.oreel [data-x]').dispatchEvent(new PointerEvent('pointerup',{bubbles:true})));await W(700);}
  ok(await p.evaluate(()=>!document.querySelector('.oreel, .odive')&&!document.getElementById('orbitv').className.match(/diving|warpback/)),tag+'여러 번 열고 닫아도 깨끗');
  // 기기 뒤로가기로 닫기
  await p.evaluate(()=>document.querySelector('.orb[data-k="u:f1"]').click());await W(800);await p.goBack();await W(800);
  ok(await p.evaluate(()=>!document.querySelector('.oreel')&&!!document.getElementById('orbitv')),tag+'기기 뒤로가기로도 닫힘');
  // 하단 메뉴
  const pill0=await p.evaluate(()=>{const n=document.querySelector('.bnav'),pl=n.querySelector('.bpill'),on=n.querySelector('button.on');return {x:Math.round(pl.getBoundingClientRect().left),onx:Math.round(on.getBoundingClientRect().left),op:getComputedStyle(pl).opacity}});
  ok(Math.abs(pill0.x-pill0.onx)<2&&pill0.op==='1',tag+'선택 표시가 지금 메뉴(Candids) 아래 '+JSON.stringify(pill0));
  const fb=await p.evaluate(()=>{const r=document.querySelector('.bnav button[data-k="feed"]').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}});
  await p.touchscreen.tap(fb.x,fb.y);await W(1500);
  const pill1=await p.evaluate(()=>{const n=document.querySelector('.bnav'),pl=n.querySelector('.bpill'),on=n.querySelector('button.on');return {x:Math.round(pl.getBoundingClientRect().left),onx:Math.round(on.getBoundingClientRect().left),k:on.dataset.k,app:document.getElementById('app').className}});
  ok(pill1.k==='feed'&&Math.abs(pill1.x-pill1.onx)<2,tag+'나를 누르면 선택 표시가 나로 이동 '+JSON.stringify(pill1));
  ok(!/navin/.test(pill1.app),tag+'밀려 들어오는 효과는 끝나면 정리');
  const cb=await p.evaluate(()=>{const r=document.querySelector('.bnav button[data-k="create"]').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}});
  await p.touchscreen.tap(cb.x,cb.y);await W(700);
  ok(await p.evaluate(()=>{const n=document.querySelector('.bnav'),pl=n.querySelector('.bpill'),on=n.querySelector('button.on');return Math.abs(pl.getBoundingClientRect().left-on.getBoundingClientRect().left)<2&&on.dataset.k==='feed'}),tag+'만들기(⊕)는 창만 열리고 선택 표시는 그대로');
  await p.evaluate(()=>{try{closeSheet()}catch{}});await W(500);
}
ok(errs.length===0,'JS 오류 없음 '+errs.join('|'));await b.close();console.log(fails?'실패 '+fails+'개':'모두 통과');})();
