// 댓글 답글(접기·펼치기, 들여쓰기, 답글의 답글은 같은 칸 + @이름) · @ 친구 언급(이름·아이디로 찾기) · 말풍선엔 답글 제외 · 삭제 확인 (데모)
const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));
let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.setViewport({width:430,height:932,isMobile:true,hasTouch:true});
await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});
await p.goto('http://localhost:3917/?home=1');await W(2800);
const PID='f0';
const openC=async()=>{await p.evaluate(id=>{closeSheet?.();openComments(id,findAny(id)?.owner_id)},PID);await W(1300);};
await openC();
const rows=()=>p.evaluate(()=>[...document.querySelectorAll('[data-cl] .crow')].map(r=>({sub:r.classList.contains('sub'),txt:r.querySelector('.cbody').textContent,men:[...r.querySelectorAll('.cmen')].map(a=>a.textContent)})));
let r=await rows();ok(r.length===1&&!r[0].sub,'처음엔 원래 댓글 하나 '+JSON.stringify(r));
ok(await p.evaluate(()=>!!document.querySelector('[data-rep]')),'댓글마다 "답글 달기"');
// 1) 답글 달기
await p.evaluate(()=>document.querySelector('[data-rep]').click());await W(300);
ok(await p.evaluate(()=>/태윤님에게 답글 남기는 중/.test(document.querySelector('.creply')?.textContent||'')&&document.querySelector('[data-cin]').value===''),'답글 중 표시가 뜨고, 원래 댓글에 다는 답글엔 @이름이 안 붙음');
await p.evaluate(()=>{const i=document.querySelector('[data-cin]');i.value='나도 ㅋㅋ';document.querySelector('[data-cgo]').click();});await W(1200);
r=await rows();ok(r.length===2&&r[1].sub&&r[1].txt==='나도 ㅋㅋ','답글이 원래 댓글 밑에 들여 써서 보임 '+JSON.stringify(r));
ok(await p.evaluate(()=>!document.querySelector('.creply')),'보낸 뒤 답글 중 표시가 사라짐');
const ind=await p.evaluate(()=>{const s=[...document.querySelectorAll('[data-cl] .crow')];return Math.round(s[1].querySelector('.c-av').getBoundingClientRect().left-s[0].querySelector('.c-av').getBoundingClientRect().left)});
ok(ind>=30&&ind<=50,'답글 들여쓰기 '+ind+'px');
// 접기·펼치기
await p.evaluate(()=>document.querySelector('[data-tog]').click());await W(900);
r=await rows();ok(r.length===1&&/답글 1개 보기/.test(await p.evaluate(()=>document.querySelector('[data-tog]').textContent)),'숨기면 "답글 1개 보기"만');
// 다른 사람이 단 답글(지수) → 그 답글에 다시 답글: 같은 들여쓰기 + @지수
await p.evaluate(async id=>{const root=(await sb.from('comments').select('id, parent_id').eq('post_id',id)).data.find(c=>!c.parent_id);await sb.from('comments').insert({post_id:id,user_id:'f1',body:'맞아 이거 최고',parent_id:root.id});},PID);
await openC();
ok(/답글 2개 보기/.test(await p.evaluate(()=>document.querySelector('[data-tog]')?.textContent||'')),'다시 열면 답글은 접혀 있음(답글 2개 보기)');
await p.evaluate(()=>document.querySelector('[data-tog]').click());await W(900);
await p.evaluate(()=>{const s=[...document.querySelectorAll('[data-cl] .crow.sub')].find(x=>/최고/.test(x.textContent));s.querySelector('[data-rep]').click();});await W(300);
ok(await p.evaluate(()=>document.querySelector('[data-cin]').value==='@지수 '),'답글에 다는 답글은 @지수 가 자동으로');
await p.evaluate(()=>{const i=document.querySelector('[data-cin]');i.value+='인정';document.querySelector('[data-cgo]').click();});await W(1200);
r=await rows();const last=r[r.length-1];
ok(r.filter(x=>x.sub).length===3&&last.sub,'답글의 답글도 같은 들여쓰기 '+JSON.stringify(r));
ok(last.men.join()==='@지수','@지수 가 파란 언급으로 표시');
// 입력줄은 댓글이 많아도 화면 아래에 붙어 있음(잘리지 않음)
await p.evaluate(async id=>{for(let i=0;i<14;i++)await sb.from('comments').insert({post_id:id,user_id:'f2',body:'긴 목록 '+i});},PID);await openC();
const bar=await p.evaluate(()=>{const b=document.querySelector('.sheet-wrap:not(.closing) .cbar'),r=b.getBoundingClientRect();return {pos:getComputedStyle(b).position,bottom:Math.round(r.bottom),top:Math.round(r.top),h:innerHeight}});
ok(bar.pos==='sticky'&&bar.bottom<=bar.h+1&&bar.top<bar.h-40,'댓글이 많아도 입력줄·게시 버튼이 화면 안에 '+JSON.stringify(bar));
// 2) @ 친구 고르기: 아이디·이름으로 찾기
const typ=async v=>{await p.evaluate(v=>{const i=document.querySelector('[data-cin]');i.focus();i.value=v;i.setSelectionRange(v.length,v.length);i.dispatchEvent(new Event('input',{bubbles:true}));},v);await W(700);};
await typ('사진 좋다 @ji');
let pop=await p.evaluate(()=>[...document.querySelectorAll('.mpop .mrow')].map(x=>x.textContent));
ok(pop.length>=1&&/지수/.test(pop[0])&&/@jisoo/.test(pop[0]),'@ji → 아이디로 지수를 찾음 '+JSON.stringify(pop));
ok(await p.evaluate(()=>/이 게시물을 볼 수 있는 친구/.test(document.querySelector('.mpop h6').textContent)),'카드 제목');
await typ('사진 좋다 @서');pop=await p.evaluate(()=>[...document.querySelectorAll('.mpop .mrow')].map(x=>x.textContent));
ok(pop.length===1&&/서연/.test(pop[0]),'@서 → 이름으로 서연 '+JSON.stringify(pop));
ok(!(await p.evaluate(()=>[...document.querySelectorAll('.mpop .mrow')].some(x=>/하린/.test(x.textContent)))),'게시물을 볼 수 없는 친구(비공개 하린)는 안 나옴');
await p.evaluate(()=>document.querySelector('.mpop .mrow').click());await W(300);
ok(await p.evaluate(()=>document.querySelector('[data-cin]').value==='사진 좋다 @서연 '&&!document.querySelector('.mpop')),'고르면 @서연 으로 바뀌고 카드 닫힘');
await typ('사진 좋다 @서연 진짜 @없는사람');ok(await p.evaluate(()=>!document.querySelector('.mpop')),'맞는 친구가 없으면 카드 없음');
await p.evaluate(()=>{const i=document.querySelector('[data-cin]');i.value='사진 좋다 @서연 진짜';document.querySelector('[data-cgo]').click();});await W(1200);
r=await rows();const m=r.find(x=>x.txt==='사진 좋다 @서연 진짜');ok(m&&!m.sub&&m.men.join()==='@서연','원래 댓글에 언급 저장·표시 '+JSON.stringify(m));
ok(await p.evaluate(async id=>{const d=(await sb.from('comments').select('*').eq('post_id',id)).data.find(c=>c.body==='사진 좋다 @서연 진짜');return JSON.stringify(d.mentions)===JSON.stringify([{id:'f4',n:'서연'}])},PID),'언급은 사용자 id 로 저장');
ok(await p.evaluate(()=>{const a=[...document.querySelectorAll('.cmen')].find(x=>x.textContent==='@서연');return a&&/f4/.test(a.getAttribute('href'))}),'언급을 누르면 그 친구 피드로');
// 키보드: 아래·Enter
await typ('@');const n0=await p.evaluate(()=>document.querySelectorAll('.mpop .mrow').length);
await p.keyboard.press('ArrowDown');await W(200);const nm=await p.evaluate(()=>document.querySelector('.mpop .mrow.on b').textContent);
await p.keyboard.press('Enter');await W(300);
ok(n0>1&&await p.evaluate(nm=>document.querySelector('[data-cin]').value==='@'+nm+' ',nm),'키보드 ↓·Enter 로도 고름 ('+nm+')');
// 3) 말풍선에는 원래 댓글만
ok(await p.evaluate(id=>{const l=CPEEK.get(id)||[];return l.length>0&&l.length<=5&&l.every(c=>!c.parent_id)},PID),'Candids 말풍선 목록엔 답글이 빠짐');
// 4) 답글 있는 댓글 삭제 확인
await p.evaluate(()=>{const r=[...document.querySelectorAll('[data-cl] .crow')].find(x=>!x.classList.contains('sub')&&/레전드/.test(x.textContent));r.querySelector('[data-cmore]').click();});await W(200);
const acts=await p.evaluate(()=>[...document.querySelectorAll('.cmenu [data-act]')].map(b=>b.dataset.act).join());
ok(acts==='report,block','남의 게시물의 남 댓글 ⋯ = 신고·차단 ('+acts+')');
await p.mouse.click(5,5);await W(200);ok(await p.evaluate(()=>!document.querySelector('.cmenu')),'메뉴 밖을 누르면 닫힘');
// 내 댓글에 답글이 있으면 삭제 확인에 '답글 n개도 함께'
await p.evaluate(async id=>{const c=(await sb.from('comments').select('id, body').eq('post_id',id)).data.find(c=>c.body==='사진 좋다 @서연 진짜');await sb.from('comments').insert({post_id:id,user_id:'f4',body:'고마워',parent_id:c.id});},PID);
await openC();
await p.evaluate(()=>[...document.querySelectorAll('[data-cl] .crow')].find(x=>/@서연 진짜/.test(x.textContent)).querySelector('[data-cmore]').click());await W(200);
await p.evaluate(()=>document.querySelector('.cmenu [data-act=del]').click());await W(400);
const askTxt=await p.evaluate(()=>document.querySelector('.askw')?.textContent||'');
ok(/답글 1개도 함께 삭제돼요/.test(askTxt),'답글 있는 내 댓글 삭제 확인 문구 '+askTxt.slice(0,40));
await p.evaluate(()=>document.querySelector('.askw [data-n]')?.click());await W(400);
// 5) 댓글 좋아요: ♡ 누르면 빨간 하트 + 1, 다시 누르면 취소
const lk=async()=>p.evaluate(()=>{const r=[...document.querySelectorAll('[data-cl] .crow')].find(x=>/레전드/.test(x.textContent));const b=r.querySelector('.clk');return {on:b.classList.contains('on'),n:b.querySelector('b').textContent}});
ok((await lk()).n==='','처음엔 좋아요 수 없음');
await p.evaluate(()=>[...document.querySelectorAll('[data-cl] .crow')].find(x=>/레전드/.test(x.textContent)).querySelector('.clk').click());await W(600);
let L=await lk();ok(L.on&&L.n==='1','♡ 누르면 빨간 하트 1 '+JSON.stringify(L));
await openC();L=await lk();ok(L.on&&L.n==='1','다시 열어도 유지(저장됨)');
await p.evaluate(()=>[...document.querySelectorAll('[data-cl] .crow')].find(x=>/레전드/.test(x.textContent)).querySelector('.clk').click());await W(600);
L=await lk();ok(!L.on&&L.n==='','다시 누르면 취소 '+JSON.stringify(L));
// 내 댓글 ⋯ = 수정·삭제
await p.evaluate(()=>[...document.querySelectorAll('[data-cl] .crow')].find(x=>/@서연 진짜/.test(x.textContent)).querySelector('[data-cmore]').click());await W(200);
ok(await p.evaluate(()=>[...document.querySelectorAll('.cmenu [data-act]')].map(b=>b.dataset.act).join())==='edit,del','내 댓글 ⋯ = 수정·삭제');
await p.evaluate(()=>document.querySelector('.cmenu [data-act=edit]').click());await W(200);
ok(await p.evaluate(()=>!!document.querySelector('.cedit input')&&!document.querySelector('.cmenu')),'수정을 누르면 그 자리에서 고치기');
await p.keyboard.press('Escape');await W(800);
ok(await p.evaluate(()=>!!document.querySelector('.sheet-wrap:not(.closing) [data-cl]')),'메뉴를 써도 댓글 창은 그대로');
// 6) Candids 위 댓글 창에서 친구 프로필 → 그 친구 피드(뒤의 Candids 보기도 닫힘)
await p.goto('http://localhost:3917/?home=1');await W(2800);
await p.evaluate(()=>document.querySelector('.orb[data-k^="u:"]').click());await W(1800);
await p.evaluate(async()=>{const c=curReel(document.getElementById('sreels'));await sb.from('comments').insert({post_id:c.dataset.id,user_id:'f1',body:'멋지다'});openComments(c.dataset.id,findAny(c.dataset.id)?.owner_id)});await W(1300);
const av=await p.evaluate(()=>{const a=[...document.querySelectorAll('[data-cl] .crow')].find(x=>/멋지다/.test(x.textContent)).querySelector('.c-av').getBoundingClientRect();return {x:a.left+a.width/2,y:a.top+a.height/2}});
await p.touchscreen.tap(av.x,av.y);await W(1500);
ok(await p.evaluate(()=>location.search==='?u=f1'&&!document.querySelector('.oreel')&&!document.querySelector('.sheet-wrap:not(.closing)')),'Candids 댓글 창에서 친구 프로필 → 친구 피드로 이동');
ok(errs.length===0,'자바스크립트 오류 없음'+(errs.length?': '+errs.join(' | '):''));
await b.close();console.log(fails?'\n실패 '+fails+'개':'\n모두 통과');})();
