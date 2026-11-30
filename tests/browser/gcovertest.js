const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.setViewport({width:430,height:932,isMobile:true,hasTouch:true});
await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});
await p.goto('http://localhost:3917/?g=jisoo_bday');await W(2500);
for (const [mt,txt] of [['poll','뭐 먹을까'],['question','몇 시에 만나?']]) await p.evaluate(async (mt,txt)=>{await sb.from('posts').insert({id:crypto.randomUUID(),group_id:'g1',author_id:'demo',author_name:'민수',status:'approved',media_type:mt,mission:mt==='poll'?'투표':'질문',text:txt,poll_options:mt==='poll'?['피자','치킨']:null,image_path:null,thumb_path:null});},mt,txt);
await p.goto('http://localhost:3917/?g=jisoo_bday');await W(2500);
const r=await p.evaluate(()=>{const g=document.querySelector('.ghead .gav');const imgs=[...g.querySelectorAll('img')];const w=g.closest('.avwrap'),gr=g.getBoundingClientRect(),wr=w.getBoundingClientRect(),cs=getComputedStyle(w);return {n:imgs.length,broken:imgs.filter(i=>!i.naturalWidth).length,nulls:imgs.filter(i=>/null$/.test(i.getAttribute('src'))).length,inset:Math.round((wr.width-gr.width)*10)/10,border:cs.borderTopWidth,gap:getComputedStyle(g).columnGap,th:(GTHUMBS.get('g1')||[]).filter(x=>!x).length}});
ok(r.n===4&&r.broken===0&&r.nulls===0&&r.th===0,'투표·질문이 최근에 있어도 그룹 사진 4칸이 모두 사진 '+JSON.stringify(r));
ok(Math.abs(r.inset-2*parseFloat(r.border))<0.6,'사진이 테두리 안쪽까지 꽉(테두리 선만큼만 차이)');ok(r.gap==='0.5px','사진 사이 틈 0.5px');
// 사진 게시물이 하나도 없는 그룹: 첫 글자
await p.evaluate(()=>{GTHUMBS.set('gX',[null,null]);});ok(await p.evaluate(()=>/gav-def/.test(gAv({id:'gX',name:'테스트'},'xs'))),'사진 없는 그룹은 깨진 그림 대신 첫 글자');
ok(errs.length===0,'JS 오류 없음 '+errs.join('|'));await b.close();console.log(fails?'실패 '+fails+'개':'모두 통과');})();
