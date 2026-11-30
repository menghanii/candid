// App Store 1.2 대응: 익명·비로그인 보내기 없음 · 욕설 걸러내기 · 게시물 숨기기·신고하면 바로 사라짐 · 앱 안 문의 · 약관 동의 화면 · 정지 화면 (데모)
const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));
let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.setViewport({width:430,height:932,isMobile:true,hasTouch:true});
// 로그인 안 하면 보내기 → 로그인 창
await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();});
await p.goto('http://localhost:3917/?u=f1');await W(2500);
await p.evaluate(()=>openCompose());await W(800);
ok(await p.evaluate(()=>!document.querySelector('.composer')&&/로그인/.test(document.querySelector('.sheet-wrap:not(.closing)')?.textContent||'')),'로그인 안 하면 보내기 대신 로그인 창');
// 로그인: 글쓰기에 익명 선택 없음, 내 이름으로
await p.evaluate(()=>{sessionStorage.setItem('demo_login','1')});await p.goto('http://localhost:3917/?u=f1');await W(2500);
await p.evaluate(()=>composeTo(S.prof));await W(1200);
const cw=await p.evaluate(()=>({seg:!!document.querySelector('.cmp-seg, [data-who="anon"]'),anon:/익명/.test(document.querySelector('.composer').textContent),who:document.querySelector('#whoval')?.textContent||''}));
ok(!cw.seg&&!cw.anon,'글쓰기에 익명 선택이 없음 '+JSON.stringify(cw));
ok(/내 프로필 이름으로 보내요/.test(cw.who),'보내는 사람은 항상 내 프로필');
// 욕설 걸러내기(투표 질문으로 확인)
await p.evaluate(()=>{document.querySelector('[data-mode="poll"], [data-m="poll"]')?.click();});await W(300);
await p.evaluate(()=>{closeAllLayers?.()});await W(500);
// 받기 설정: 익명 받기·로그인한 사람만 없음
await p.evaluate(()=>{document.querySelector('.composer')?.remove()});
const hasRecv=await p.evaluate(()=>typeof openRecv==='function'||typeof openSendRules==='function');
// 게시물 숨기기: 메뉴에 있고, 누르면 바로 사라짐
await p.goto('http://localhost:3917/?home=1');await W(2800);
await p.evaluate(()=>document.querySelector('.orb[data-k="u:f1"]').click());await W(1800);
const id=await p.evaluate(()=>curReel(document.getElementById('sreels')).dataset.id);
const items=await p.evaluate(id=>{const d=document.createElement('div');d.innerHTML=postItems(id);return [...d.querySelectorAll('.menu-item')].map(x=>x.textContent)},id);
ok(items.includes('이 게시물 숨기기')&&items.includes('신고하기'),'남의 게시물 메뉴에 숨기기·신고 '+JSON.stringify(items));
const bi=await p.evaluate(()=>{const all=[...(HOME.posts||[]),...(CACHE.home?.posts||[])];const q=all.find(x=>x.author_id&&x.author_id!==me.id&&x.owner_id!==me.id&&(x.status||'approved')==='approved');if(!q)return null;const d=document.createElement('div');d.innerHTML=postItems(q.id);return {name:q.author_name,items:[...d.querySelectorAll('.menu-item')].map(x=>x.textContent)}});
ok(bi&&bi.items.includes(bi.name+'님 차단'),'보낸 사람이 있는 남의 게시물엔 "○○님 차단" '+JSON.stringify(bi));
await p.evaluate(id=>hideForMe(id),id);await W(800);
ok(await p.evaluate(id=>!document.querySelector(`.reel[data-id="${id}"]`)&&!HOME.posts?.some(x=>x.id===id),id),'숨기기를 누르면 바로 사라짐');
ok(await p.evaluate(async id=>(await sb.from('post_hides').select('*').eq('post_id',id)).data.length===1,id),'숨긴 기록 저장');
// 신고하면 바로 사라짐
const id2=await p.evaluate(()=>curReel(document.getElementById('sreels'))?.dataset.id);
if(id2){await p.evaluate(id=>reportContent('post',id),id2);await W(500);await p.evaluate(()=>document.querySelector('[data-r]').click());await W(900);
ok(await p.evaluate(id=>!document.querySelector(`.reel[data-id="${id}"]`),id2),'신고하면 바로 사라짐');
const rd=await p.evaluate(()=>{const w=document.querySelector('.sheet-wrap:not(.closing) .rdone');return w?{t:w.textContent,blk:!!w.querySelector('[data-blk]')}:null});
ok(rd&&/신고했어요/.test(rd.t)&&/이 게시물은 이제 내 화면에 보이지 않아요/.test(rd.t)&&/24시간/.test(rd.t),'신고 뒤 안내: 내 화면에서 안 보임·24시간 '+JSON.stringify(rd));
await p.evaluate(()=>closeSheet());await W(300);}
ok(await p.evaluate(()=>{const d=document.createElement('div');reportContent('post','x');const t=document.querySelector('.sheet-wrap:not(.closing)').textContent;closeSheet();return /24시간/.test(t)&&/contact@candid-feed.com/.test(t)}),'신고 창에 24시간·연락처');
// 댓글 욕설
await p.evaluate(()=>closeViewer());await W(600);
await p.evaluate(()=>openComments('f0',findAny('f0')?.owner_id));await W(1200);
const n0=await p.evaluate(async()=>(await sb.from('comments').select('id').eq('post_id','f0')).data.length);
await p.evaluate(()=>{const i=document.querySelector('[data-cin]');i.value='이 병 신 아';document.querySelector('[data-cgo]').click();});await W(800);
const n1=await p.evaluate(async()=>(await sb.from('comments').select('id').eq('post_id','f0')).data.length);
ok(n1===n0&&/부적절한 표현/.test(await p.evaluate(()=>document.getElementById('toast')?.textContent||'')),'욕설 댓글은 안 올라가고 안내');
await p.evaluate(()=>{const i=document.querySelector('[data-cin]');i.value='이거 보지 마 ㅋㅋ 칵테일 마시자';document.querySelector('[data-cgo]').click();});await W(1000);
ok(await p.evaluate(async()=>(await sb.from('comments').select('id').eq('post_id','f0')).data.length)===n0+1,'평범한 말은 올라감(보지 마·칵테일)');
await p.evaluate(()=>closeSheet());await W(400);
// 앱 안 문의
await p.evaluate(()=>openContact());await W(400);
ok(await p.evaluate(()=>/contact@candid-feed.com/.test(document.querySelector('.sheet-wrap:not(.closing)').textContent)),'문의·신고하기 창에 이메일');
await p.evaluate(()=>closeSheet());await W(300);
// 약관 동의 화면: 필수 두 개(또는 모두 동의)를 체크해야 버튼이 켜짐
await p.evaluate(()=>renderTermsGate());await W(300);
const tg=await p.evaluate(()=>({off:document.querySelector('#tggo').disabled,txt:document.querySelector('.tgate').textContent}));
ok(tg.off&&/무관용 원칙/.test(tg.txt)&&/24시간 이내/.test(tg.txt)&&/이용약관 동의/.test(tg.txt),'약관 화면: 무관용·24시간 조항, 처음엔 버튼 꺼짐');
await p.evaluate(()=>{const c=document.querySelector('#tgt');c.checked=true;c.dispatchEvent(new Event('change'))});
ok(await p.evaluate(()=>document.querySelector('#tggo').disabled&&!document.querySelector('#tgall').checked),'필수 하나만 체크하면 아직 꺼짐');
await p.evaluate(()=>{const c=document.querySelector('#tgp');c.checked=true;c.dispatchEvent(new Event('change'))});
ok(await p.evaluate(()=>!document.querySelector('#tggo').disabled&&document.querySelector('#tgall').checked),'필수 둘 다 체크하면 켜지고 "모두 동의"도 체크됨');
await p.evaluate(()=>{const c=document.querySelector('#tgall');c.checked=false;c.dispatchEvent(new Event('change'))});
ok(await p.evaluate(()=>document.querySelector('#tggo').disabled&&!document.querySelector('#tgt').checked),'모두 동의를 풀면 다 풀림');
const out=await p.evaluate(()=>{const b=document.querySelector('#tgout'),r=b.getBoundingClientRect(),cs=getComputedStyle(b);return {mid:Math.abs((r.left+r.right)/2-innerWidth/2)<4,bg:cs.backgroundColor}});
ok(out.mid&&/rgba\(0, 0, 0, 0\)|transparent/.test(out.bg),'로그아웃은 가운데, 배경 없음 '+JSON.stringify(out));
await p.evaluate(()=>renderBanned());await W(200);
ok(await p.evaluate(()=>/이용이 제한된/.test(document.body.textContent)&&!!document.querySelector('a[href^="mailto:contact@candid-feed.com"]')),'정지 화면에 안내·연락처');
// 예전 익명 게시물은 '이전에 보낸 친구'로
ok(await p.evaluate(()=>aname('익명의 친구')==='이전에 보낸 친구'),'예전 익명 이름은 "이전에 보낸 친구"로 보임');
ok(await p.evaluate(()=>!/익명/.test(document.body.innerText)),'화면 어디에도 "익명"이 안 보임');
ok(errs.length===0,'자바스크립트 오류 없음'+(errs.length?': '+errs.join(' | '):''));
await b.close();console.log(fails?'\n실패 '+fails+'개':'\n모두 통과');})();
