const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.setViewport({width:430,height:932,isMobile:true,hasTouch:true});await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});
await p.goto('http://localhost:3917/?home=1');await W(2800);
await p.evaluate(()=>document.querySelector('.orb[data-k="u:f1"]').click());await W(1200);
const g=await p.evaluate(()=>{const c=curReel(document.getElementById('sreels'));const w=c.querySelector('.rcar .carwrap').getBoundingClientRect().top,hb=document.querySelector('.oreel > .rtop').getBoundingClientRect().bottom,bb=Math.max(...[...document.querySelectorAll('.oreel > .rtop .icon-btn')].map(x=>x.getBoundingClientRect().bottom));return {w,hb,bb}});
const H=Math.floor(g.w-g.hb)+2; // 줄 전체 기준이면 모자라지만 버튼 기준이면 들어가는 높이
console.log('  사진 위',Math.round(g.w),'줄 아래',Math.round(g.hb),'버튼 아래',Math.round(g.bb),'배너 높이',H);
await p.evaluate(H=>{window.__ad=[];window.__off=5;window.Capacitor=window.Capacitor||{};
  window.Capacitor.Plugins={...(window.Capacitor.Plugins||{}),NativeAds:{bannerHeight:async()=>({height:H}),bannerFrame:async()=>{const m=__ad[__ad.length-1];const top=-m+__off;return {found:true,top,bottom:top+H}}},AdMob:{showBanner:async o=>{__ad.push(o.margin);setTimeout(()=>PBAN.fit(),30)},removeBanner:async()=>{}}};
  PBAN.available=()=>true;Object.defineProperty(PBAN,'admob',{get:()=>({testing:()=>true,npa:true,inited:true})});ADS.cfg.banner={chance:1,minGapSec:0,dailyCap:99};ADS.cfg.admob={...(ADS.cfg.admob||{}),iosBanner:'test'};ADS.log=()=>{};PBAN.h=null;},H);
const before=await p.evaluate(()=>curReel(document.getElementById('sreels')).querySelector('.rcar .carwrap').getBoundingClientRect().top);
await p.evaluate(()=>PBAN.consider(document.getElementById('sreels')));await W(150);
await W(300);
const r=await p.evaluate(()=>({ad:__ad.slice(),dy:localStorage.getItem('candid_pban_dy'),top:curReel(document.getElementById('sreels')).querySelector('.rcar .carwrap').getBoundingClientRect().top}));
console.log('  ',JSON.stringify(r));
ok(r.ad.length>=1,'줄 전체 기준으로는 모자라도 버튼 아래부터 재면 배너를 띄움');
ok(Math.abs(r.top-before)<0.5,'사진은 움직이지 않음');
ok(r.ad.length===2&&r.ad[1]-r.ad[0]===5&&r.dy==='-5','실제 위치가 5px 어긋나면 보정해서 한 번 다시 띄우고 보정값을 기억');
// 다음 배너는 처음부터 보정된 위치로
await p.evaluate(()=>{window.__ad=[];PBAN.hide();PBAN.lastAt=0;PBAN.pick.clear();});await p.evaluate(()=>PBAN.consider(document.getElementById('sreels')));await W(300);
const r2=await p.evaluate(()=>__ad.slice());ok(r2.length===1&&r2[0]===r.ad[1],'다음부터는 처음부터 맞는 위치로(다시 띄우지 않음) '+JSON.stringify(r2));
ok(errs.length===0,'JS 오류 없음 '+errs.join('|'));await b.close();console.log(fails?'실패 '+fails+'개':'모두 통과');})();
