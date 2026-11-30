// 사진 위 배너: AdMob 을 흉내 내서(호출 기록) 언제·어디에 띄우고 숨기는지 확인
const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.setViewport({width:430,height:932,isMobile:true,hasTouch:true});await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});
await p.goto('http://localhost:3917/?home=1');await W(2800);
await p.evaluate(()=>{window.__ad=[];const A={showBanner:async o=>{__ad.push(['show',o.margin,o.adSize,o.position])},removeBanner:async()=>{__ad.push(['remove'])}};window.Capacitor=window.Capacitor||{};window.Capacitor.Plugins={...(window.Capacitor.Plugins||{}),NativeAds:{bannerHeight:async()=>({height:63,width:innerWidth})},AdMob:A};
  PBAN.available=()=>true;Object.defineProperty(PBAN,'admob',{get:()=>({testing:()=>true,npa:true,inited:true})});ADS.cfg.banner={chance:1,minGapSec:0,dailyCap:99};ADS.cfg.admob={...(ADS.cfg.admob||{}),iosBanner:'test'};ADS.log=()=>{};});
const log=()=>p.evaluate(()=>__ad.splice(0).map(x=>x.join(':')).join(' | '));
await p.evaluate(()=>document.querySelector('.orb[data-k="u:f1"]').click());await W(1200);
const info=await p.evaluate(()=>{const R=document.getElementById('sreels'),c=curReel(R),pp=findAny(c.dataset.id),top=document.querySelector('.oreel > .rtop').getBoundingClientRect().bottom,w=c.querySelector('.rcar .carwrap')?.getBoundingClientRect();return {id:c.dataset.id,kind:pp.media_type,space:w?Math.round(w.top-top):null,top:Math.round(top)}});
const l1=await log();console.log('  첫 사진',JSON.stringify(info),'→',l1);
ok(info.space>=69?/show:-\d+:ADAPTIVE_BANNER:TOP_CENTER/.test(l1):!/show/.test(l1),'사진 위 빈 곳이 넉넉하면 화면 너비 배너를 띄움(아니면 안 띄움)');
if(/show/.test(l1)){const m=+l1.match(/show:(-?\d+)/)[1];ok(Math.abs(-m+63+2-(info.top+info.space))<1.5,'배너 아래쪽이 사진 위쪽에서 2px 위 (배너 '+(-m)+'~'+(-m+63)+', 사진 '+(info.top+info.space)+')');}
await p.evaluate(()=>{const R=document.getElementById('sreels');R.scrollTop+=R.clientHeight;});await W(80);
ok(/remove/.test(await log()),'넘기기 시작하면 바로 숨김');await W(500);await log();
// 영상·글 게시물에서는 안 띄움
const kinds=await p.evaluate(async()=>{const R=document.getElementById('sreels'),out=[];for(const r of R.querySelectorAll('.reel[data-id]')){R.scrollTop=r.offsetTop;await new Promise(z=>setTimeout(z,450));const pp=findAny(r.dataset.id);out.push([pp.media_type,isText(pp)?'text':(mediaOf(pp)[0]?.k),__ad.splice(0).filter(x=>x[0]==='show').length]);}return out;});
console.log('  칸별',JSON.stringify(kinds));
ok(kinds.every(([t,k,n])=>(k==='video'||k==='text')?n===0:true),'영상·투표·질문 게시물에는 배너 없음');
// 확률 0이면 안 띄움
await p.evaluate(()=>{ADS.cfg.banner.chance=0;PBAN.pick.clear();const R=document.getElementById('sreels');R.scrollTop=0;});await W(600);
ok(!/show/.test(await log()),'확률 0%면 안 띄움(확률적으로)');
await p.evaluate(()=>{ADS.cfg.banner.chance=1;PBAN.pick.clear();PBAN.lastAt=Date.now();ADS.cfg.banner.minGapSec=30;const R=document.getElementById('sreels');R.scrollTop=R.clientHeight;});await W(600);await p.evaluate(()=>{const R=document.getElementById('sreels');R.scrollTop=0;});await W(600);
ok(!/show/.test(await log()),'최소 간격(30초) 안에는 다시 안 띄움');
await p.evaluate(()=>{ADS.cfg.banner.minGapSec=0;PBAN.lastAt=0;PBAN.pick.clear();const R=document.getElementById('sreels');R.scrollTop=R.clientHeight;});await W(500);await p.evaluate(()=>{const R=document.getElementById('sreels');R.scrollTop=0;});await W(600);await log();
// 같은 게시물은 한 번 정한 결과 유지
const pk=await p.evaluate(()=>[...PBAN.pick.values()].length);ok(pk>0,'게시물마다 한 번 정한 결과를 기억');
// 창(⋯ 메뉴·댓글)을 열면 숨김, 닫으면 다시 고려
await p.evaluate(()=>{PBAN.on=true;});await p.evaluate(()=>curReel(document.getElementById('sreels')).querySelector('[data-cmt]').click());await W(500);
ok(/remove/.test(await log()),'댓글 창을 열면 배너 숨김');await p.evaluate(()=>closeSheet());await W(400);
// 보기를 닫으면 숨김
await p.evaluate(()=>{PBAN.on=true;document.querySelector('.oreel [data-x]').dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))});await W(500);
ok(/remove/.test(await log())&&await p.evaluate(()=>!document.querySelector('.oreel')),'보기를 닫으면 배너 숨김');
ok(errs.length===0,'JS 오류 없음 '+errs.join('|'));await b.close();console.log(fails?'실패 '+fails+'개':'모두 통과');})();
