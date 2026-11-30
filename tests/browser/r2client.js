// 실제 모드(로컬 워커 8788, 로컬 R2)에서 앱의 uploadBlob·photoUrl·오류 문구 확인. 로그인 안 함, 실제 DB 에 쓰지 않음
const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));
let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
const PID=process.argv[2], OLD=process.argv[3];
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const reqs=[];p.on('request',r=>reqs.push(r.url()));
await p.setViewport({width:440,height:956,isMobile:true,hasTouch:true});
await p.goto('http://localhost:8788/');await W(2500);
ok(await p.evaluate(()=>!DEMO&&MEDIA_BASE==='http://localhost:8788'),'실제 모드 · 사진 주소는 워커(이 주소)');
ok(await p.evaluate(o=>photoUrl(o)==='https://media.candid-feed.com/'+o,OLD),'photoUrl 은 R2 전용 주소(워커 안 거침)');
const r=await p.evaluate(async(pid)=>{
  const c=document.createElement('canvas');c.width=64;c.height=48;const x=c.getContext('2d');x.fillStyle='#3b82f6';x.fillRect(0,0,64,48);
  const blob=await new Promise(res=>c.toBlob(res,'image/jpeg',0.8));
  const path=`${pid}/${crypto.randomUUID()}.${extOf(blob)}`;
  try{await uploadBlob(path,blob);}catch(e){return {err:e.message}}
  const img=document.createElement('img');document.body.appendChild(img);img.src=photoUrl(path);
  for(let k=0;k<60&&!(img.complete&&img.naturalWidth);k++)await new Promise(z=>setTimeout(z,100));
  const ld=await loadImg(photoUrl(path)).then(i=>i.naturalWidth).catch(()=>0);
  return {path,w:img.naturalWidth,h:img.naturalHeight,fb:img.dataset.mfb,src:img.src.slice(0,30),loadImg:ld};
},PID);
ok(!r.err&&r.w===64&&r.h===48,'앱 uploadBlob 으로 올리고 그 사진이 화면에 뜸 '+JSON.stringify(r));
const webp=await p.evaluate(async(pid)=>{const c=document.createElement('canvas');c.width=20;c.height=20;const blob=await new Promise(res=>c.toBlob(res,'image/webp',0.8));const path=`${pid}/${crypto.randomUUID()}.${extOf(blob)}`;try{await uploadBlob(path,blob);return path}catch(e){return 'ERR '+e.message}},PID);
ok(!/^ERR/.test(webp),'webp 썸네일도 올라감 ('+webp+')');
const e403=await p.evaluate(async()=>{const blob=new Blob([new Uint8Array([255,216,255,0])],{type:'image/jpeg'});try{await uploadBlob(`${crypto.randomUUID()}/${crypto.randomUUID()}.jpg`,blob);return 'no error'}catch(e){return kerr(e)===t('권한이 없어요')?'OK':kerr(e)}});
ok(e403==='OK','없는 폴더면 "권한이 없어요" ('+e403+')');
const old=await p.evaluate(async o=>{const img=new Image();img.src=photoUrl(o);await new Promise(res=>{img.onload=img.onerror=res});return img.naturalWidth},OLD);
ok(old>0,'예전(Supabase) 사진도 워커를 거쳐 뜸 ('+old+'px)');
ok(!reqs.some(u=>/supabase\.co\/storage/.test(u)),'브라우저가 Supabase 저장소에 직접 가지 않음');
ok(reqs.some(u=>u.startsWith('https://media.candid-feed.com/'+OLD)),'예전 사진은 전용 주소에서 받음');
ok(r.fb==='1'&&/localhost:8788\/p\//.test(r.src),'전용 주소에 아직 없는 새 사진(로컬 시험)은 워커 주소로 자동 대체되어 뜸');
ok(r.loadImg===64,'편집용 그림 불러오기(loadImg)도 워커 주소로 대체');
ok(errs.length===0,'자바스크립트 오류 없음'+(errs.length?': '+errs.join(' | '):''));
await b.close();console.log(fails?'\n실패 '+fails+'개':'\n모두 통과');})();
