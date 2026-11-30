// 댓글을 쓰면 Candids 말풍선에 바로 뜨고, 지우면 사라짐 (데모, 서버에 안 씀)
const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.setViewport({width:430,height:932,isMobile:true,hasTouch:true});
await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});
await p.goto('http://localhost:3917/?home=1');await W(2800);
await p.evaluate(()=>document.querySelector('.orb[data-k="u:f1"]').click());await W(1800);
// 댓글 없는 칸으로 이동
const id=await p.evaluate(()=>{const R=document.getElementById('sreels');const r=[...R.querySelectorAll('.reel[data-id]')].find(r=>r.querySelector('.rcpeek')&&!(CPEEK.get(r.dataset.id)||[]).length);if(!r)return null;R.scrollTop=r.offsetTop;return r.dataset.id;});
ok(!!id,'댓글 없는 칸이 있음 '+id);await W(900);
ok(await p.evaluate(id=>{const r=document.querySelector(`#sreels .reel[data-id="${id}"]`);return r.querySelector('.rcpeek').hidden&&!r.querySelector('.rcb')},id),'처음엔 말풍선 없음');
await p.evaluate(id=>document.querySelector(`#sreels .reel[data-id="${id}"] [data-cmt]`).click(),id);await W(900);
await p.evaluate(()=>{const i=document.querySelector('[data-cin]');i.value='방금 쓴 댓글';document.querySelector('[data-cgo]').click();});await W(1500);
const inList=await p.evaluate(()=>[...document.querySelectorAll('[data-cl] .crow')].length);
ok(inList>0,'댓글 창에 댓글이 들어감 ('+inList+')');
const bub=await p.evaluate(id=>{const r=document.querySelector(`#sreels .reel[data-id="${id}"]`);return {hid:r.querySelector('.rcpeek').hidden,t:r.querySelector('.rcb:not(.leave) .rcb-t')?.textContent}},id);
ok(!bub.hid&&bub.t==='방금 쓴 댓글','댓글 창을 닫기 전에도 Candids 말풍선에 바로 뜸 '+JSON.stringify(bub));
await p.evaluate(()=>closeSheet());await W(600);
ok(await p.evaluate(id=>document.querySelector(`#sreels .reel[data-id="${id}"] .rcb:not(.leave) .rcb-t`)?.textContent==='방금 쓴 댓글',id),'창을 닫은 뒤에도 말풍선 유지');
// 지우면 사라짐
await p.evaluate(id=>document.querySelector(`#sreels .reel[data-id="${id}"] [data-cmt]`).click(),id);await W(900);
await p.evaluate(()=>document.querySelector('[data-cl] .crow [data-cmore]').click());await W(200);
const hasDel=await p.evaluate(()=>!!document.querySelector('.cmenu [data-act=del]'));await p.evaluate(()=>document.querySelector('.cmenu')?.remove());
if(hasDel){await p.evaluate(()=>(()=>{document.querySelector('[data-cl] .crow [data-cmore]').click();return new Promise(r=>setTimeout(()=>{document.querySelector('.cmenu [data-act=del]').click();r()},50))})());await W(400);
ok(await p.evaluate(()=>!!document.querySelector('.askw')&&/삭제할까요/.test(document.querySelector('.askw').textContent)),'삭제를 누르면 "댓글을 삭제할까요?" 확인 창');
await p.evaluate(()=>document.querySelector('.askw [data-n]').click());await W(600);
ok(await p.evaluate(()=>document.querySelectorAll('[data-cl] .crow').length===1),'취소하면 댓글이 그대로');
await p.evaluate(()=>(()=>{document.querySelector('[data-cl] .crow [data-cmore]').click();return new Promise(r=>setTimeout(()=>{document.querySelector('.cmenu [data-act=del]').click();r()},50))})());await W(400);await p.evaluate(()=>document.querySelector('.askw [data-y]').click());await W(1200);
ok(await p.evaluate(id=>{const r=document.querySelector(`#sreels .reel[data-id="${id}"]`);return r.querySelector('.rcpeek').hidden&&!r.querySelector('.rcb')},id),'댓글을 지우면 말풍선도 사라짐');}
else ok(false,'삭제 버튼 없음');
await p.evaluate(()=>closeSheet());await W(400);
// 댓글 창만 열고 닫아도(바뀐 것 없음) 다른 칸 말풍선이 깜빡이지 않음
const other=await p.evaluate(()=>{const R=document.getElementById('sreels');const r=[...R.querySelectorAll('.reel[data-id]')].find(r=>(CPEEK.get(r.dataset.id)||[]).length);R.scrollTop=r.offsetTop;return r.dataset.id;});await W(900);
const before=await p.evaluate(id=>document.querySelector(`#sreels .reel[data-id="${id}"] .rcb:not(.leave)`),other);
await p.evaluate(id=>{window.__b=document.querySelector(`#sreels .reel[data-id="${id}"] .rcb:not(.leave)`);document.querySelector(`#sreels .reel[data-id="${id}"] [data-cmt]`).click()},other);await W(1200);
ok(await p.evaluate(()=>window.__b?.isConnected),'바뀐 게 없으면 지금 말풍선을 다시 그리지 않음');
ok(errs.length===0,'자바스크립트 오류 없음'+(errs.length?': '+errs.join(' | '):''));
await b.close();console.log(fails?'\n실패 '+fails+'개':'\n모두 통과');})();
