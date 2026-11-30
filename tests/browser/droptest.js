// PC 끌어다 놓기 업로드: 글쓰기·프로필 사진 칸에 놓으면 고른 것과 같게, 올릴 칸이 없거나 맞지 않는 파일이면 안내 (데모)
const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));
let fails=0;const ok=(c,m)=>{console.log((c?'✅':'❌')+' '+m);if(!c)fails++;};
(async()=>{const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.setViewport({width:1280,height:860});
await p.goto('http://localhost:3917/');await p.evaluate(()=>{sessionStorage.clear();localStorage.clear();sessionStorage.setItem('demo_login','1')});
await p.goto('http://localhost:3917/?u=f1');await W(2500);
await p.evaluateOnNewDocument(()=>{window.__mk=async(kinds)=>{const dt=new DataTransfer();let n=0;for(const k of kinds){n++;if(k==='img'){const c=document.createElement('canvas');c.width=800;c.height=1000;const x=c.getContext('2d');x.fillStyle=['#e33','#3a3','#33e'][n%3];x.fillRect(0,0,800,1000);const bl=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));dt.items.add(new File([bl],'p'+n+'.jpg',{type:'image/jpeg'}));}
 else if(k==='vid')dt.items.add(new File([new Uint8Array(10)],'v.mp4',{type:'video/mp4'}));else dt.items.add(new File(['hello'],'a.txt',{type:'text/plain'}));}return dt;};
 window.__drag=async(type,kinds)=>{const dt=await __mk(kinds);document.body.dispatchEvent(new DragEvent(type,{dataTransfer:dt,bubbles:true,cancelable:true}));};
 window.__toast=()=>[...document.querySelectorAll('.toast')].map(x=>x.textContent).join('|');});
await p.reload();await W(2500);
// 1) 올릴 칸이 없는 화면
const url0=p.url();await p.evaluate(()=>__drag('drop',['img']));await W(500);
ok((await p.evaluate(()=>__toast())).includes('사진을 올릴 화면을 먼저 열어 주세요')&&p.url()===url0,'올릴 칸이 없으면 안내만(페이지가 바뀌지 않음)');
// 2) 글쓰기: 끌어오면 칸 표시, 놓으면 사진만 골라 미리보기
await p.evaluate(()=>composeTo(S.prof));await W(1200);
await p.evaluate(()=>__drag('dragenter',['img']));await W(100);
ok(await p.evaluate(()=>document.querySelector('#pick')?.classList.contains('droptgt')),'끌어오는 동안 사진 칸에 점선 표시');
await p.evaluate(()=>__drag('dragleave',['img']));await W(100);
ok(await p.evaluate(()=>!document.querySelector('.droptgt')),'밖으로 나가면 표시 사라짐');
await p.evaluate(()=>__drag('drop',['img','img','txt']));await W(2500);
const st=await p.evaluate(()=>({n:document.querySelector('#file').files.length,has:document.querySelector('#pick').classList.contains('has'),busy:document.querySelector('#pick').classList.contains('busy'),send:!document.querySelector('#send').disabled,mark:!!document.querySelector('.droptgt')}));
ok(st.n===2&&!st.mark,'사진 2장만 들어감(글 파일은 뺌) '+JSON.stringify(st));
ok(st.has&&!st.busy,'눌러서 고른 것처럼 미리보기가 뜸');
await p.evaluate(()=>__drag('drop',['txt']));await W(500);
ok((await p.evaluate(()=>__toast())).includes('사진이나 영상만 올릴 수 있어요'),'사진·영상이 없으면 안내');
// 3) 프로필 사진(사진 한 장만)
await p.goto('http://localhost:3917/?home=1');await W(2500);
await p.evaluate(()=>renderSetup(false));await W(800);
await p.evaluate(()=>__drag('drop',['vid']));await W(500);
ok((await p.evaluate(()=>__toast())).includes('사진만 고를 수 있어요'),'프로필 사진 칸에 영상을 놓으면 안내');
await p.evaluate(()=>__drag('drop',['img','img']));await W(1200);
const av=await p.evaluate(()=>({n:document.querySelector('#avfile').files.length,thumb:!!document.querySelector('#customThumb img, #customThumb[style*="background"]')||document.querySelector('#customThumb')?.innerHTML.length>0}));
ok(av.n===1&&av.thumb,'프로필 사진 칸엔 한 장만 들어가고 미리보기 '+JSON.stringify(av));
ok(errs.length===0,'자바스크립트 오류 없음'+(errs.length?': '+errs.join(' | '):''));
await b.close();console.log(fails?'\n실패 '+fails+'개':'\n모두 통과');})();
