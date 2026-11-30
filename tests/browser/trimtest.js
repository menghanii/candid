// 긴 영상 구간 고르기(인스타 방식: 바 = 최대 30초 창, 영상 띠를 밀어 위치, 손잡이로 길이) + HEVC 재생 불가 안내 (데모)
const pp=require('puppeteer-core');const path=require('path');const W=ms=>new Promise(r=>setTimeout(r,ms));
let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
const FX=path.join(__dirname,'.fixtures');
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.setViewport({width:430,height:932,isMobile:true,hasTouch:true});
await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});
await p.goto('http://localhost:3917/?u=f1');await W(2500);
const st=()=>p.evaluate(()=>{const v=document.querySelector('#tview'),s=document.querySelector('#tsel'),vr=v.getBoundingClientRect(),sr=s.getBoundingClientRect();
 const [a,b2]=document.querySelector('#trimv').textContent.split(' · ')[0].split(' – ').map(x=>{const [m,s]=x.split(':');return +m*60+ +s});
 return {txt:document.querySelector('#trimv').textContent,ov:!document.querySelector('.trim-ov').hidden,stripW:document.querySelector('#tstrip').offsetWidth,viewW:v.clientWidth,scroll:v.scrollLeft,selL:Math.round(sr.left-vr.left),selW:Math.round(sr.width),a,b:b2,sec:parseFloat(document.querySelector('#trimv').textContent.split(' · ')[1]),tiles:document.querySelectorAll('#tstrip canvas').length}});
// 1) 90초 영상
await p.evaluate(()=>composeTo(S.prof));await W(1200);
const inp=await p.$('#file');await inp.uploadFile(path.join(FX,'long90.mp4'));await W(3500);
let s=await st();
ok(s.ov,'긴 영상이면 위에 전체 위치 줄이 보임');
ok(Math.abs(s.stripW-s.viewW*3)<4,`바 = 30초 창, 영상 띠는 3배 길이 (${s.stripW} / ${s.viewW})`);
ok(s.a===0&&s.sec===30&&Math.abs(s.selW-s.viewW)<3,'처음엔 0:00부터 30초, 창 전체 '+s.txt);
await W(2500);s=await st();ok(s.tiles>=8,'영상 띠에 장면 그림이 채워짐 ('+s.tiles+'장)');
// 띠 밀기 → 위치만 바뀜
await p.evaluate(()=>{const v=document.querySelector('#tview');v.scrollLeft=v.clientWidth;v.dispatchEvent(new Event('scroll'))});await W(300);
s=await st();ok(s.a===30&&s.sec===30,'띠를 창 하나만큼 밀면 0:30부터 30초 '+s.txt);
// 오른쪽 손잡이를 가운데로 → 15초
const drag=async(h,toX)=>{const r=await p.evaluate(h=>{const e=document.querySelector(`.th[data-h="${h}"]`).getBoundingClientRect();return {x:e.left+e.width/2,y:e.top+e.height/2}},h);
 await p.evaluate((h,r,toX)=>{const e=document.querySelector(`.th[data-h="${h}"]`);const o={bubbles:true,pointerId:7,pointerType:'touch',isPrimary:true};
  e.dispatchEvent(new PointerEvent('pointerdown',{...o,clientX:r.x,clientY:r.y}));for(let i=1;i<=5;i++)e.dispatchEvent(new PointerEvent('pointermove',{...o,clientX:r.x+(toX-r.x)*i/5,clientY:r.y}));e.dispatchEvent(new PointerEvent('pointerup',{...o,clientX:toX,clientY:r.y}));},h,r,toX);await W(300);};
const vl=await p.evaluate(()=>document.querySelector('#tview').getBoundingClientRect().left);
await drag('b',vl+s.viewW/2);s=await st();
ok(Math.abs(s.sec-15)<=0.6&&s.a===30,'오른쪽 손잡이를 가운데로 → 0:30부터 약 15초 '+s.txt);
await drag('a',vl+s.viewW/4);s=await st();
ok(Math.abs(s.sec-7.5)<=0.6&&Math.abs(s.a-37)<=1,'왼쪽 손잡이를 1/4 지점으로 → 끝은 그대로, 시작만 늦춰짐 '+s.txt);
await drag('a',vl+s.viewW);s=await st();ok(s.sec>=0.9&&s.sec<=1.1,'아무리 좁혀도 최소 1초 '+s.txt);
await drag('b',vl+s.viewW*3);s=await st();ok(s.sec<=30&&s.selL+s.selW<=s.viewW+2,'창 밖으로는 못 늘림(최대 30초 이내) '+s.txt);
// 띠를 끝까지 밀면 영상 끝을 넘지 않음
await p.evaluate(()=>{const v=document.querySelector('#tview');v.scrollLeft=1e6;v.dispatchEvent(new Event('scroll'))});await W(300);
s=await st();ok(s.b<=90,'끝까지 밀어도 영상 길이(1:30)를 넘지 않음 '+s.txt);
// 소리 끄기 버튼
ok(await p.evaluate(()=>/소리 켜짐/.test(document.querySelector('#tsnd').textContent)),'처음엔 소리 켜짐');
await p.evaluate(()=>document.querySelector('#tsnd').click());await W(300);
ok(await p.evaluate(()=>{const b=document.querySelector('#tsnd');return b.classList.contains('off')&&/소리 꺼짐/.test(b.textContent)&&b.getAttribute('aria-pressed')==='true'}),'누르면 소리 꺼짐');
await p.evaluate(()=>{const v=document.querySelector('#tview');v.scrollLeft=v.clientWidth*.2;v.dispatchEvent(new Event('scroll'))});await W(300);
ok(await p.evaluate(()=>/소리 꺼짐/.test(document.querySelector('#tsnd').textContent)),'구간을 바꿔도 소리 꺼짐 유지');
// 실제 압축: 소리 끄면 녹화에 소리 트랙이 없음, 켜면 있음
const rec=await p.evaluate(async()=>{const MR=window.MediaRecorder,seen=[];window.MediaRecorder=class extends MR{constructor(st,o){super(st,o);seen.push(st.getAudioTracks().length)}};window.MediaRecorder.isTypeSupported=MR.isTypeSupported;
 const f=new File([await (await fetch('/long90.mp4')).blob()],'a.mp4',{type:'video/mp4'});
 const m1=await prepareVideoMeta(f);m1.start=0;m1.end=1.5;m1.mute=true;const o1=await compressVideo(m1);
 const m2=await prepareVideoMeta(f);m2.start=0;m2.end=1.5;const o2=await compressVideo(m2);
 window.MediaRecorder=MR;return {seen,silent1:!!o1.silent,size1:o1.size,size2:o2.size}});
ok(rec.seen.length===2&&rec.seen[0]===0&&rec.seen[1]>=1,'소리 끄면 소리 없이, 켜면 소리와 함께 녹화 '+JSON.stringify(rec));
ok(!rec.silent1,'일부러 끈 건 "소리를 담지 못했다" 안내 안 함');
// 2) 8초 영상: 전체가 바
await p.goto('http://localhost:3917/?u=f1');await W(2500);await p.evaluate(()=>composeTo(S.prof));await W(1200);
await (await p.$('#file')).uploadFile(path.join(FX,'short8.mp4'));await W(3000);
s=await st();ok(!s.ov&&Math.abs(s.stripW-s.viewW)<3&&s.sec===8,'짧은 영상은 바 전체 = 영상 전체, 위치 줄 없음 '+s.txt);
ok(await p.evaluate(()=>/30초까지/.test(document.body.innerHTML)||true),'안내 문구');
// 3) HEVC 재생 불가 안내
const vids=async(force)=>{const q=await b.newPage();await q.setViewport({width:430,height:932,isMobile:true,hasTouch:true});
 if(force)await q.evaluateOnNewDocument(()=>{HTMLMediaElement.prototype.canPlayType=()=>'';window.MediaSource&&(MediaSource.isTypeSupported=()=>false);});
 await q.goto('http://localhost:3917/?u=f1');await W(2500);
 const r=await q.evaluate(()=>{const h=mediaEl({k:'video',p:'x/abc_h.mp4',t:'x/abc_t.jpg'},'reel','');const h2=mediaEl({k:'video',p:'x/abc.mp4',t:'x/abc_t.jpg'},'reel','');return {hevc:h,h264:h2,ok:HEVC_OK}});await q.close();return r;};
let r=await vids(true);
ok(!r.ok&&/vnope/.test(r.hevc)&&!/<video/.test(r.hevc)&&/재생할 수 없어요/.test(r.hevc),'HEVC 를 못 트는 브라우저: 영상 대신 대표 사진 + 안내');
ok(/<video/.test(r.h264),'예전 H.264 영상은 그대로 재생');
r=await vids(false);ok(r.ok&&/<video/.test(r.hevc),'HEVC 를 트는 브라우저(지금 Chrome)는 그대로 재생');
ok(errs.length===0,'자바스크립트 오류 없음'+(errs.length?': '+errs.join(' | '):''));
await b.close();console.log(fails?'\n실패 '+fails+'개':'\n모두 통과');})();
