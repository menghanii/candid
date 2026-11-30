const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));
let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.setViewport({width:440,height:956,isMobile:true,hasTouch:true});
await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});await p.goto('http://localhost:3917/?home=1');await W(2800);
await p.evaluate(()=>{const base=HOME.all?.[0]||[...document.querySelectorAll('.orb')].length&&null;const any=(CACHE.home?.posts||CACHE.home?.all||[]).find(x=>x.media_type==='image');
 const mk=(id,media)=>({...any,id,media,media_type:'image',text:null,status:'approved'});
 openReelViewer({list:[mk('v1',[{p:'vtest.mp4',k:'video'}]),mk('v2',[{p:'vtest.mp4',k:'video'},{p:any.image_path,k:'image'}]),any,mk('v3',[{p:any.image_path,k:'image'},{p:'vtest.mp4',k:'video'}])],title:'시험',face:'',link:'#'});});
await W(1500);
const st=()=>p.evaluate(()=>{const r=document.querySelector('#sreels .reel[data-id="v1"]');const v=r.querySelector('video');return {paused:v.paused,muted:v.muted,mark:!!r.querySelector('.rplay'),t:v.currentTime}});
const tap=async(id,n=1)=>{for(let i=0;i<n;i++){await p.evaluate(id=>document.querySelector(`#sreels .reel[data-id="${id}"] .rmedia`).click(),id);await W(n>1?120:0);}};
let s=await st();ok(!s.paused,'열면 영상 자동 재생');ok(s.muted,'처음엔 소리 꺼짐(기본)');
await tap('v1');await W(500);s=await st();ok(s.paused,'한 번 탭 → 멈춤');ok(s.mark,'멈추면 가운데 재생 표시');ok(s.muted,'탭해도 소리 상태는 그대로');
const t1=s.t;await W(600);s=await st();ok(Math.abs(s.t-t1)<0.05,'멈춘 동안 시간 안 흐름');
await tap('v1');await W(500);s=await st();ok(!s.paused,'다시 한 번 탭 → 재생');ok(!s.mark,'재생되면 재생 표시 사라짐');
await p.evaluate(()=>document.querySelector('#sreels .reel[data-id="v1"] .rmute').click());await W(300);s=await st();ok(!s.muted&&!s.paused,'오른쪽 위 버튼 → 소리 켜짐, 재생은 계속');
await p.evaluate(()=>document.querySelector('#sreels .reel[data-id="v1"] .rmute').click());await W(300);s=await st();ok(s.muted,'버튼 다시 → 소리 꺼짐');
const liked0=await p.evaluate(()=>document.querySelector('#sreels .reel[data-id="v1"] [data-like]')?.getAttribute('aria-pressed'));
await tap('v1',2);await W(600);s=await st();ok(!s.paused,'두 번 탭 → 멈추지 않음');
ok(await p.evaluate(()=>document.querySelector('#sreels .reel[data-id="v1"] .rburst').classList.contains('go')),'두 번 탭 → 하트(좋아요)');
// 멈춘 채로 다음 칸 갔다가 돌아오면 다시 자동 재생
await tap('v1');await W(500);
await p.evaluate(()=>{const $r=document.getElementById('sreels');$r.scrollTop=$r.querySelector('.reel[data-id="v2"]').offsetTop});await W(900);
ok(await p.evaluate(()=>!document.querySelector('#sreels .reel[data-id="v2"] video').paused),'다음 칸(여러 장 중 영상) 자동 재생');
// 소리 버튼은 지금 장이 영상일 때만
const mv=id=>p.evaluate(id=>{const b=document.querySelector(`#sreels .reel[data-id="${id}"] .rmute`);return b&&!b.hidden&&b.getBoundingClientRect().width>0},id);
const slide=async(id,i)=>{await p.evaluate((id,i)=>{const c=document.querySelector(`#sreels .reel[data-id="${id}"] [data-car]`);c.dispatchEvent(new Event('pointerdown'));c.scrollLeft=c.clientWidth*i;c.dispatchEvent(new Event('scroll'))},id,i);await W(400);};
ok(await mv('v2'),'영상 장에서는 소리 버튼이 보임');
await slide('v2',1);ok(!(await mv('v2')),'사진 장으로 넘기면 소리 버튼이 사라짐');
await slide('v2',0);ok(await mv('v2'),'다시 영상 장으로 오면 보임');

await tap('v2');await W(500);ok(await p.evaluate(()=>document.querySelector('#sreels .reel[data-id="v2"] video').paused),'여러 장 칸에서도 한 번 탭 → 멈춤');
await p.evaluate(()=>{const $r=document.getElementById('sreels');$r.scrollTop=0});await W(900);s=await st();ok(!s.paused&&!s.mark,'멈춘 영상 칸으로 돌아오면 다시 재생');
// 사진 칸 한 번 탭은 아무 일 없음
await p.evaluate(()=>{const $r=document.getElementById('sreels');const rs=$r.querySelectorAll('.reel[data-id]');$r.scrollTop=rs[2].offsetTop});await W(700);
await p.evaluate(()=>document.querySelectorAll('#sreels .reel[data-id]')[2].querySelector('.rmedia').click());await W(500);
ok(await p.evaluate(()=>!document.querySelectorAll('#sreels .reel[data-id]')[2].querySelector('.rplay')),'사진 칸 탭은 재생 표시 없음');
await p.evaluate(()=>{const R=document.getElementById('sreels');R.scrollTop=R.querySelector('.reel[data-id="v3"]').offsetTop});await W(800);
ok(!(await mv('v3')),'사진이 먼저인 게시물은 처음엔 소리 버튼 없음');
await slide('v3',1);ok(await mv('v3'),'영상 장으로 넘기면 나타남');
// 닫기
await p.evaluate(()=>document.querySelector('.oreel [data-x]').dispatchEvent(new PointerEvent('pointerup',{bubbles:true})));await W(700);
ok(await p.evaluate(()=>!document.querySelector('.oreel')),'뒤로 버튼으로 닫힘');
ok(errs.length===0,'자바스크립트 오류 없음'+(errs.length?': '+errs.join(' | '):''));
await b.close();console.log(fails?`\n실패 ${fails}개`:'\n모두 통과');})();
