const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));
let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.setViewport({width:440,height:956,isMobile:true,hasTouch:true});
await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});
await p.goto('http://localhost:3917/?home=1');await W(2800);
// ---- (3) 넘기기 안내 ----
const k=await p.evaluate(()=>{const o=[...document.querySelectorAll('.orb')].find(o=>+(o.querySelector('.on')?.textContent||0)>=3)||document.querySelector('.orb.new');o.click();return o.dataset.k});await W(1200);
const innerW=440;const st=()=>p.evaluate(()=>{const n=document.querySelector('.oreel .rnext');if(!n)return null;const r=n.getBoundingClientRect();const cs=getComputedStyle(n);return {txt:n.textContent.trim(),vis:+cs.opacity>0.5&&cs.pointerEvents!=='none'&&r.width>0,bottom:innerHeight-r.bottom,cx:r.left+r.width/2,cy:r.top+r.height/2,r:{t:r.top,b:r.bottom,l:r.left,rt:r.right}}});
const n=await p.evaluate(()=>document.querySelectorAll('#sreels .reel[data-id]').length);
let s=await st();ok(n>1&&s&&s.vis,`여러 장(${n}장)이면 아래에 넘기기 안내가 보임`);
ok(await p.evaluate(()=>!!document.querySelector('.oreel .rnext svg')),'안내는 블루닷 캐릭터');
ok(s&&s.bottom>=0&&s.bottom<60&&Math.abs(s.cx-innerW/2)<4,'안내는 화면 아래 가운데');
const overlap=await p.evaluate(()=>{const n=document.querySelector('.oreel .rnext').getBoundingClientRect();const R=document.getElementById('sreels'),mid=R.scrollTop+R.clientHeight/2;const cur=[...R.querySelectorAll('.reel[data-id]')].find(x=>x.offsetTop<=mid&&x.offsetTop+x.offsetHeight>mid);const hit=[...cur.querySelectorAll('.rinfo, .rside')].some(e=>{const r=e.getBoundingClientRect();return r.width&&!(r.bottom<=n.top||r.top>=n.bottom||r.right<=n.left||r.left>=n.right)});return hit});
ok(!overlap,'안내가 글(from·메시지)·오른쪽 버튼과 겹치지 않음');
// 누르면 다음 장
const top0=await p.evaluate(()=>document.getElementById('sreels').scrollTop);
await p.mouse.click(s.cx,s.cy);await W(1100);
const top1=await p.evaluate(()=>document.getElementById('sreels').scrollTop);ok(top1>top0+100,'안내를 누르면 다음 장으로 넘어감');
s=await st();ok(s&&s.vis||n===2,'넘긴 뒤에도 남은 게 있으면 그대로 보임');
// 마지막 장에서는 사라짐
await p.evaluate(()=>{const R=document.getElementById('sreels');const rs=R.querySelectorAll('.reel[data-id]');R.scrollTop=rs[rs.length-1].offsetTop});await W(700);
s=await st();ok(s&&s.vis,'마지막 게시물에서도 안내가 보임(아래에 끝 카드가 있음)');
await p.evaluate(()=>{const R=document.getElementById('sreels');R.scrollTop=R.querySelector('.rend').offsetTop});await W(700);
s=await st();ok(s&&!s.vis,'끝 카드에서는 안내가 사라짐');
// 닫기 그대로
await p.evaluate(()=>document.querySelector('.oreel [data-x]').dispatchEvent(new PointerEvent('pointerup',{bubbles:true})));await W(700);
ok(await p.evaluate(()=>!document.querySelector('.oreel')),'안내가 있어도 뒤로 버튼으로 닫힘');
// 한 장만이면 안내 없음
await p.evaluate(()=>{const any=(CACHE.home?.posts||[]).find(x=>x.media_type==='image');openReelViewer({list:[any],title:'t',face:'',link:'#'})});await W(900);
ok(await p.evaluate(()=>!document.querySelector('.oreel .rnext')),'한 장만이면 안내 없음');
await p.goBack();await W(700);
// ---- (2) 길게 눌러 선택 막기 ----
const us=sel=>p.evaluate(sel=>{const e=document.querySelector(sel);if(!e)return null;const c=getComputedStyle(e);return (c.webkitUserSelect||c.userSelect)+'|'+(c.webkitTouchCallout||'')},sel);
await p.goto('http://localhost:3917/?u=f1');await W(2500);
const bodyUS=await us('#app')||await us('body');ok(/none/.test(bodyUS),'일반 화면 글자는 길게 눌러도 선택 안 됨 ('+bodyUS+')');
ok(/none/.test(await us('.grid img')||'none'),'사진도 선택·메뉴 없음');
const cmPrev=await p.evaluate(()=>{const e=document.querySelector('.grid button')||document.body;const ev=new MouseEvent('contextmenu',{bubbles:true,cancelable:true});e.dispatchEvent(ev);return ev.defaultPrevented});
ok(cmPrev,'사진·버튼을 길게 누르면 시스템 메뉴가 안 뜸');
await p.evaluate(()=>openSearch());await W(900);
const inUS=await us('.sheet-wrap input, input');ok(/text/.test(inUS||''),'입력칸은 길게 눌러 선택 가능 ('+inUS+')');
const cmIn=await p.evaluate(()=>{const e=document.querySelector('.sheet-wrap input, input');const ev=new MouseEvent('contextmenu',{bubbles:true,cancelable:true});e.dispatchEvent(ev);return ev.defaultPrevented});
ok(!cmIn,'입력칸에서는 붙여넣기 등 시스템 메뉴가 뜸');
ok(errs.length===0,'자바스크립트 오류 없음'+(errs.length?': '+errs.join(' | '):''));
await b.close();console.log(fails?'\n실패 '+fails+'개':'\n모두 통과');})();
