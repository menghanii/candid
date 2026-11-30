// 실제 모드(로컬 워커 8788): 프로필 사진 주소 바꾸기·표시, 로그인 없이 올리기 거절. 실제 DB 에 쓰지 않음
const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));
let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
const OLD=process.argv[2];
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const reqs=[];p.on('request',r=>reqs.push(r.url()));
await p.setViewport({width:440,height:956,isMobile:true,hasTouch:true});
await p.goto('http://localhost:8788/');await W(2500);
const path=OLD.split('/avatars/')[1];
ok(await p.evaluate(o=>avSrc(o),OLD)==='https://media.candid-feed.com/avatars/'+path,'예전 Supabase 프로필 주소 → 전용 주소로 바뀜');
ok(await p.evaluate(()=>avSrc('https://candid-feed.com/a/x/y.jpg'))==='https://media.candid-feed.com/avatars/x/y.jpg','워커 프로필 주소도 전용 주소로');
ok(await p.evaluate(()=>avSrc('https://k.kakaocdn.net/x.jpg'))==='https://k.kakaocdn.net/x.jpg','카카오·구글 프로필 주소는 그대로');

ok(await p.evaluate(()=>avSrc(null)===null&&avSrc('')===''),'빈 주소는 그대로');
const html=await p.evaluate(o=>avatar({avatar_url:o}),OLD);ok(html.includes('/avatars/'+path)&&!html.includes('supabase.co'),'avatar() 가 바뀐 주소로 그림');
reqs.length=0;
const w=await p.evaluate(async o=>{const d=document.createElement('div');d.innerHTML=avatar({avatar_url:o});document.body.appendChild(d);const img=d.querySelector('img');await new Promise(r=>{if(img.complete)r();img.onload=img.onerror=r});return img.naturalWidth},OLD);
ok(w>0,'예전 프로필 사진이 전용 주소에서 뜸 ('+w+'px)');
ok(!reqs.some(u=>/supabase\.co\/storage/.test(u)),'브라우저가 Supabase 저장소에 직접 가지 않음');
const st=await p.evaluate(async()=>{const r=await fetch(`${MEDIA_BASE}/a/${crypto.randomUUID()}/${crypto.randomUUID()}.jpg`,{method:'PUT',body:new Uint8Array([255,216,255,0])});return r.status});
ok(st===401,'로그인 없이 프로필 사진 올리기 거절 ('+st+')');
ok(errs.length===0,'자바스크립트 오류 없음'+(errs.length?': '+errs.join(' | '):''));
await b.close();console.log(fails?'\n실패 '+fails+'개':'\n모두 통과');})();
