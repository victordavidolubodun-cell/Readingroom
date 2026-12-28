const $=i=>document.getElementById(i);
const load=(k,d)=>{try{return JSON.parse(localStorage[k])}catch(e){return d}},keep=(k,v)=>localStorage[k]=JSON.stringify(v);
let time=load('time',{}),words=load('words',[]),sel=null,talk=false,touched=Date.now(),days=load('days',{}),tab='home',find='',goals=load('goals',{2027:50}),set=load('set2',{size:100,font:'serif',bright:100}),books=[],db,cur,book,rend,pdf,turns=0;
const day=(d=new Date())=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const tx=(mode,fn)=>new Promise((ok,no)=>{const t=db.transaction('b',mode),r=fn(t.objectStore('b'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)});
const save=b=>(b.u=Date.now(),soon(),tx('readwrite',s=>s.put(b)).catch(()=>alert('Could not save. Your phone storage may be full.')));
const uid=()=>Date.now()+'-'+Math.random().toString(36).slice(2,7);
let drawing=Promise.resolve();
const MODES={big:'Big text',page:'Full page',two:'2 pages'},mode=()=>set.layout||'big';
async function sheet(n){const p=await pdf.getPage(n),box=$('page'),base=p.getViewport({scale:1}),tc=await p.getTextContent(),two=mode()==='two';
 let s=Math.min((box.clientWidth/(two?2:1)-8)/base.width,(box.clientHeight-8)/base.height),left=0;
 if(mode()==='big'){const it=tc.items.filter(i=>i.str.trim()),x0=it.length?Math.max(0,Math.min(...it.map(i=>i.transform[4]))-12):0,x1=it.length?Math.min(base.width,Math.max(...it.map(i=>i.transform[4]+i.width))+12):base.width,w=Math.max(x1-x0,base.width*.5);s=Math.min(box.clientWidth,1100)/w;left=(x0+w/2)*s}
 s*=set.size/100;const dpr=Math.min(devicePixelRatio||1,2),v=p.getViewport({scale:s*dpr}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;c.style.cssText=`display:block;width:${v.width/dpr}px;filter:${set.night?'invert(.9) hue-rotate(180deg)':''}`;
 await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
 const wrap=document.createElement('div'),tl=document.createElement('div');wrap.className='pw';wrap.dataset.p=n;wrap.style.width=v.width/dpr+'px';wrap.style.margin=two?'0':'auto';tl.className='tl';tl.style.setProperty('--scale-factor',s);wrap.append(c,tl);
 return {wrap,left,text:()=>pdfjsLib.renderTextLayer({textContentSource:tc,container:tl,viewport:p.getViewport({scale:s}),textDivs:[]}).promise}}
function draw(){drawing=drawing.then(async()=>{if(!pdf)return;const nums=[cur.pos];if(mode()==='two'&&cur.pos<pdf.numPages)nums.push(cur.pos+1);const sheets=[];for(const n of nums)sheets.push(await sheet(n));
 const box=$('page');box.style.display=mode()==='two'?'flex':'block';box.style.justifyContent='safe center';box.style.alignItems='flex-start';box.replaceChildren(...sheets.map(x=>x.wrap));animate();box.scrollTop=0;box.scrollLeft=mode()==='big'?Math.max(0,sheets[0].left-box.clientWidth/2):0;
 for(const x of sheets)await x.text();paint();progress()}).catch(()=>{})}
const COLORS=['#ffd000','#2ecc71','#2b7bff','#ff5fa2','#e53935','#111111'];
const mark=h=>{if(rend&&h.cfi)rend.annotations.add('highlight',h.cfi,{},null,'hl',{fill:h.color,'fill-opacity':'0.35'})};
function paint(){if(doc){doc.querySelectorAll('mark').forEach(m=>m.replaceWith(...m.childNodes));doc.normalize();(cur.hl||[]).forEach(h=>{const w=document.createTreeWalker(doc,4),hit=[];let n,at=0;while(n=w.nextNode()){const s=Math.max(0,h.start-at),e=Math.min(n.length,h.end-at);if(e>s)hit.push([n,s,e]);at+=n.length}hit.forEach(([n,s,e])=>{const r=document.createRange();r.setStart(n,s);r.setEnd(n,e);const m=el('mark');m.style.background=h.color+'66';r.surroundContents(m)})});return}document.querySelectorAll('.pw').forEach(w=>{w.querySelectorAll('.hl').forEach(x=>x.remove());(cur.hl||[]).filter(h=>h.page===+w.dataset.p).forEach(h=>h.rects.forEach(r=>{const d=document.createElement('div');d.className='hl';d.style.cssText=`background:${h.color};left:${r[0]*100}%;top:${r[1]*100}%;width:${r[2]*100}%;height:${r[3]*100}%`;w.append(d)}))})}
document.addEventListener('selectionchange',()=>{if(doc){const s=getSelection();if(!String(s)||!doc.contains(s.anchorNode))return;const g=s.getRangeAt(0),p=document.createRange();p.selectNodeContents(doc);p.setEnd(g.startContainer,g.startOffset);const start=String(p).length;return select({start,end:start+String(g).length,pos:cur.pos,text:String(s).trim()})}const s=getSelection(),w=s.anchorNode?.parentElement?.closest('.pw');if(!pdf||!w||!String(s).trim())return;const g=s.getRangeAt(0),b=w.getBoundingClientRect();select({page:+w.dataset.p,text:String(s).trim(),rects:[...g.getClientRects()].map(r=>[(r.left-b.left)/b.width,(r.top-b.top)/b.height,r.width/b.width,r.height/b.height])})});
COLORS.forEach(c=>{const b=document.createElement('button');b.setAttribute('aria-label','Highlight '+c);b.innerHTML=`<svg width="26" height="44" viewBox="0 0 26 44"><path d="M13 0 21 14H5Z" fill="#e8b98a"/><path d="M13 0 16 5H10Z" fill="${c}"/><rect x="5" y="14" width="16" height="26" fill="${c}"/><rect x="8" y="14" width="4" height="26" fill="#fff" opacity=".35"/><rect x="17" y="14" width="4" height="26" fill="#000" opacity=".3"/><rect x="5" y="40" width="16" height="4" rx="2" fill="#aab"/></svg>`;
 b.onclick=()=>{if(!sel)return alert('Press and hold text to select it, then tap a pencil.');const h={...sel,color:c};(cur.hl=cur.hl||[]).push(h);save(cur);if(rend){mark(h);rend.getContents()[0]?.window.getSelection().removeAllRanges()}else{getSelection().removeAllRanges();paint()}select(null)};$('pens').prepend(b)});
function hush(){talk=false;speechSynthesis.cancel();$('speak').classList.remove('on')}
async function pageText(){if(doc)return doc.textContent.slice(Math.floor((cur.pos-1)/999*doc.textContent.length));if(pdf){const t=await(await pdf.getPage(cur.pos)).getTextContent();return t.items.map(i=>i.str).join(' ')}
 const l=rend.currentLocation(),c=rend.getContents()[0],a=c.range(l.start.cfi),z=c.range(l.end.cfi);a.setEnd(z.endContainer,z.endOffset);return String(a)}
async function read(){let t='';try{t=await pageText()}catch(e){}if(!talk)return;const parts=t.match(/[^.!?]+[.!?]*/g);if(!parts||!t.trim())return hush();
 parts.forEach((s,i)=>{const u=new SpeechSynthesisUtterance(s);if(i===parts.length-1)u.onend=()=>{if(!talk)return;if(doc)return hush();const before=String(cur.pos);turn(1);setTimeout(()=>String(cur.pos)===before?hush():read(),1200)};speechSynthesis.speak(u)})}
addEventListener('pointerdown',()=>touched=Date.now());
setInterval(()=>{if($('reader').hidden||document.hidden||(!talk&&Date.now()-touched>18e4))return;time[day()]=(time[day()]||0)+15;keep('time',time)},15000);
const reminders=()=>show('Daily reminders',[el('p','Tap a time, then Save in Google Calendar. Check that the event has a notification.'),...[7,13,18,21].map(h=>el('button',h+':00',()=>{const d=day().replace(/-/g,''),p=String(h).padStart(2,'0');open('https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent('📚 Time to read')+`&dates=${d}T${p}0000/${d}T${p}1500&recur=RRULE:FREQ%3DDAILY&details=`+encodeURIComponent('Open Reading Room: '+location.href))}))]);
const P={book:'M4 4h6a3 3 0 0 1 2 2 3 3 0 0 1 2-2h6v15h-6a3 3 0 0 0-2 1 3 3 0 0 0-2-1H4zM12 6v14',lib:'M5 4v16M10 4v16M14 5l5 15',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',check:'M2 13l5 5L17 7M12 17l1 1L23 7',menu:'M4 7h16M4 12h16M4 17h16',star:'M12 3l3 6 6 1-4.500 4.500 1 6.500-5.500-3-5.500 3 1-6.500L3 10l6-1z',dots:'M12 5h.01M12 12h.01M12 19h.01',back:'M20 12H4M10 6l-6 6 6 6',sound:'M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6',mark:'M6 3h12v18l-6-4-6 4z',quote:'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3',gear:'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4'};
const I=n=>`<svg class="i" viewBox="0 0 24 24"><path d="${P[n]}"/></svg>`;
function btn(icon,label,fn,cls){const b=el('button','',e=>{e.stopPropagation();fn(e)});b.className=cls||'ic';b.innerHTML=I(icon);b.setAttribute('aria-label',label);return b}
function show(title,items){$('body').replaceChildren(el('h3',title),...items);if(!$('panel').open)$('panel').showModal()}
const el=(tag,text,click)=>Object.assign(document.createElement(tag),{textContent:text||'',onclick:click||null});
$('shut').onclick=()=>$('panel').close();
function ask(title,value,done){const t=el('textarea');t.value=value||'';show(title,[t,el('button','Save',()=>{$('panel').close();done(t.value.trim())})])}
const change=async(b,o)=>{Object.assign(b,o);await save(b);render()};
const CATS={Growth:['🌱','#16a34a'],History:['🏛','#b45309'],Finance:['💰','#0d9488'],Psychology:['🧠','#9333ea'],Philosophy:['🦉','#4f46e5'],Biography:['👤','#db2777'],Nigerian:['🇳🇬','#15803d'],Other:['📦','#64748b']};
let cat='',filt='',doc=null;
const stat=b=>b.done?'Finished':b.last?'Reading':'Planned';
[['home','book','Home'],['now','clock','Reading'],['add','star','＋ Add'],['more','menu','More']].forEach(([id,icon,name])=>{const b=el('button','',()=>{if(id==='add')return addBooks();tab=id;render();scrollTo(0,0)});b.innerHTML=I(icon)+name;b.dataset.t=id;$('nav').append(b)});
const year=()=>set.year||'2027';
function header(){const d=new Date();let n=0;if(!days[day(d)])d.setDate(d.getDate()-1);while(days[day(d)]){n++;d.setDate(d.getDate()-1)}$('streak').textContent=`🔥 ${n}`;return n}
function addBooks(){const t=el('textarea'),c=el('select');t.placeholder='One book title per line';c.append(...Object.keys(CATS).map(x=>new Option(x)));
 show('Add books',[t,c,el('button','Add to '+year(),async()=>{for(const l of t.value.split('\n').map(x=>x.trim()).filter(Boolean)){const b={...fresh(l),category:c.value,year:year()};books.push(b);await save(b)}$('panel').close();tab='home';render()}),el('button','⇪ Import PDF, EPUB, Word or text',()=>{$('panel').close();pick(null)})])}
function edit(b){const sel=(v,list)=>{const s=el('select');s.append(...list.map(x=>new Option(x)));s.value=v;return s};const t=el('input');t.value=b.title;const c=sel(b.category||'Other',Object.keys(CATS)),y=sel(b.year,['2026','2027','2028']),st=sel(stat(b),['Planned','Reading','Finished']),p=el('input');p.type='date';p.value=b.planned||'';
 show('Edit book',[t,c,y,st,el('p','Planned start'),p,el('button','Save',()=>{$('panel').close();change(b,{title:t.value.trim()||b.title,category:c.value,year:y.value,planned:p.value,done:st.value==='Finished',last:st.value==='Planned'?0:b.last||Date.now()})})])}
function home(all){const y=year(),shelf=all.filter(b=>b.year===y),mine=shelf.filter(b=>!b.skip),done=mine.filter(b=>b.done).length,goal=goals[y]||(y==='2027'?50:mine.length||1),n=header(),m=day().slice(0,7);
 const month=all.filter(b=>!b.done&&!b.skip&&(b.last||(b.planned||'').startsWith(m))).sort((a,b)=>(b.last||0)-(a.last||0));
 const hero=el('div');hero.className='hero';
 const box=(cls,...kids)=>{const d=el('div');d.className=cls;d.append(...kids);return d};
 const ring=box('ring',box('',el('b',String(done)),el('small','of '+goal)));ring.style.setProperty('--p',Math.min(100,done/goal*100));
 const stats=box('stats',...[['🔥',n,'day streak'],['📖',mine.filter(b=>!b.done&&b.last).length,'reading'],['⏱',Math.round((time[day()]||0)/60),'min today']].map(([ic,v,l])=>box('stat',el('b',ic+' '+v),el('small',l))));
 const today=el('button',days[day()]?'✓ Read today':'I read today',()=>{log();render()});today.className='y';
 hero.append(box('htop',ring,box('grow',el('b',y+' reading goal'),el('small',mine.length+' books on your list'),today)),stats);
 const cover=b=>{const c=el(b.cover?'img':'div',b.cover?'':nice(b.title));c.className='cv';if(b.cover)c.src=b.cover;return c};
 const open=b=>b.file?openBook(b):about(b),now=month[0];
 let focus;if(now){const bar=box('line',el('b'));bar.firstChild.style.width=(now.pct||0)+'%';const go=el('button',now.last?'Continue reading ›':'Start reading ›');go.className='y';
  focus=box('focus',cover(now),box('grow',el('span','TODAY’S READ'),el('b',nice(now.title)),bar,el('small',(now.pct||0)+'% done'),go));focus.onclick=()=>open(now)}
 else focus=box('focus',box('grow',el('b','Pick today’s book'),el('small','Tap ＋ Add or Start on any book.')));
 const shelfRow=box('shelfrow',...month.slice(0,12).map(b=>{const bar=box('line',el('b'));bar.firstChild.style.width=(b.pct||0)+'%';const d=box('mini',cover(b),bar,el('small',nice(b.title)));d.onclick=()=>open(b);return d}));
 const extra=[focus];if(month.length)extra.push(el('h3','This month · '+month.length),shelfRow);
 const row=()=>{const r=el('div');r.className='scroll';return r};const cats=row();
 Object.entries(CATS).forEach(([k,[e,col]])=>{const b=el('button',`${e} ${k} · ${mine.filter(x=>(x.category||'Other')===k).length}`,()=>{cat=cat===k?'':k;render()});b.className='tile'+(cat===k?' on':'');b.style.setProperty('--c',col);cats.append(b)});
 const chips=row();['','Planned','Reading','Finished'].forEach(v=>{const b=el('button',v||'All',()=>{filt=v;render()});if(filt===v)b.className='on';chips.append(b)});
 const tools=row(),ys=el('select');ys.append(...['2026','2027','2028'].map(x=>new Option(x)));ys.value=y;ys.onchange=()=>{set.year=ys.value;keep('set2',set);render()};
 const g=el('button','🎯 Goal',()=>ask('How many books in '+y+'?',String(goal),v=>{goals[y]=+v||goal;keep('goals',goals);localStorage.gu=Date.now();soon();render()}));
 const views={cards:'▤ Cards',lines:'☰ Lines',grid:'▦ Grid'},keys=Object.keys(views),v=set.view||'cards';
 tools.append(ys,g,el('button',views[v],()=>{set.view=keys[(keys.indexOf(v)+1)%3];keep('set2',set);render()}));
 $('home').replaceChildren(hero,...extra,cats,chips,tools);
 return shelf.filter(b=>(!cat||(b.category||'Other')===cat)&&(!filt||stat(b)===filt))}
function card(b,i){const c=el('div','',()=>b.file?openBook(b):about(b));c.className='card';c.style.animationDelay=Math.min(i,8)*50+'ms';
 const cv=el(b.cover?'img':'div',b.cover?'':nice(b.title));cv.className='cv';if(b.cover)cv.src=b.cover;else cv.style.background=`linear-gradient(150deg,${(CATS[b.category]||CATS.Other)[1]},#0b1a44)`;
 const info=el('div');info.className='in';const line=el('div');line.className='line';const bar=el('b');bar.style.width=(b.done?100:b.pct||0)+'%';line.append(bar);
 const go=el('button',b.done?'✓ Finished':!b.file?'＋ Attach file':b.last?'Continue':'Start',e=>{e.stopPropagation();if(b.done)return about(b);b.file?openBook(b):pick(b)});go.className='go y';
 const acts=el('div');acts.className='acts';acts.append(btn('star','Favourite',()=>change(b,{fav:!b.fav}),b.fav?'ic on':'ic'),btn('check','Have read',()=>change(b,{done:!b.done}),b.done?'ic on':'ic'),btn('gear','Edit',()=>edit(b)),btn('dots','About',()=>about(b)));
 info.append(el('div',nice(b.title)),el('small',`${b.skip?'Not counted · ':''}${b.category||'Other'} · ${stat(b)}${b.type?' · '+b.type.toUpperCase():''}`),go,line,acts);c.append(cv,info);return c}
function render(){header();[...$('nav').children].forEach(b=>b.classList.toggle('on',b.dataset.t===tab));
 $('home').replaceChildren();document.querySelector('main').className=tab==='more'?'':set.view||'';
 if(tab==='more')return more();const all=books.filter(b=>!b.del);
 const list=tab==='home'?home(all):all.filter(b=>b.last&&!b.done).sort((a,b)=>b.last-a.last);
 const box=el('div');box.id='books';box.append(...list.map(card));$('list').replaceChildren(box);if(!list.length)$('list').append(el('p','No books here yet. Tap ＋ Add.'));covers()}
let covering=false;async function covers(){if(covering)return;covering=true;
 for(const b of books.filter(b=>b.file&&!b.del&&b.cover===undefined&&(b.type==='pdf'||b.type==='epub'))){b.cover='';try{const data=await b.file.arrayBuffer();if(b.type==='pdf'){worker();const d=await pdfjsLib.getDocument({data,isEvalSupported:false}).promise,p=await d.getPage(1),v=p.getViewport({scale:200/p.getViewport({scale:1}).width}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;b.cover=c.toDataURL('image/jpeg',.7);d.destroy()}else{const e=ePub(data),u=await e.coverUrl();if(u){const im=new Image();im.src=u;await im.decode();const c=document.createElement('canvas');c.width=200;c.height=290;c.getContext('2d').drawImage(im,0,0,200,290);b.cover=c.toDataURL('image/jpeg',.7)}e.destroy()}}catch(e){}await tx('readwrite',s=>s.put(b));covering=false;render();return covers()}covering=false}
const worker=()=>pdfjsLib.GlobalWorkerOptions.workerSrc=window.WORKER||'pdf.worker.min.js';
function more(){const g=el('input');g.type='number';g.placeholder='2027 goal (50)';g.value=goals[2027]||'';g.onchange=()=>{goals[2027]=+g.value;keep('goals',goals);localStorage.gu=Date.now();soon();header()};
 const row=(t,f)=>{const b=el('button',t,f);b.className='box';b.style.cssText='display:block;width:100%;text-align:left';return b};
 const acc=$('account')||Object.assign(row('👤 Account and sync'),{id:'account'}),st=$('sync')||Object.assign(el('small'),{id:'sync'});
 $('list').replaceChildren(g,row('📖 My words',myWords),row('⏰ Daily reminders',reminders),acc,st,row('🌓 Dark / light',()=>{set.light=!set.light;style()}),row('⇪ Restore a backup',()=>pick(null)),row('⇩ Back up list',backup),row('✨ What’s new',whatsNew),row('💬 Help & support',help),row('📤 Share the app',shareApp));window.bindAccount?.()}
function backup(){const o={};books.filter(b=>!b.del).forEach(({file,id,up,fv,...b})=>o[id]=b);const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({books:o,days,goals,time,words})]));a.download='reading-backup.json';a.click()}
function about(b){const note=(t,f)=>{const d=el('div',t,f);d.className='box';return d};
 const go=p=>{$('panel').close();openBook(b,p)};
 show(b.title,[el('p',`${b.pct||0}% read${b.last?' · '+new Date(b.last).toLocaleString():''}`),note(b.lesson||'✍ Add a review or lesson',()=>ask('What did you learn?',b.lesson,t=>change(b,{lesson:t}))),
 el('h4','Bookmarks'),...(b.marks||[]).map(m=>note('🔖 '+m.label,()=>go(m.pos))),el('h4','Quotes'),
 ...(b.hl||[]).flatMap(h=>{const q=note('“'+h.text+'”'+(h.note?'\n— '+h.note:''),()=>go(h.page||h.cfi||h.pos));q.style.cssText=`border-left:5px solid ${h.color};white-space:pre-line`;return [q,el('button','Add note',()=>ask('Your note',h.note,async t=>{h.note=t;await change(b,{});about(b)})),el('button','Remove',async()=>{b.hl=b.hl.filter(x=>x!==h);await change(b,{});if(cur===b&&!$('reader').hidden)paint();about(b)})]}),
 el('button',b.skip?'➕ Count as a book':'🚫 Not a book: don’t count',async()=>{await change(b,{skip:!b.skip});about(b)}),el('button','✏️ Edit details',()=>edit(b)),el('button','Delete book',e=>{if(e.target.textContent!=='Tap again to delete')return e.target.textContent='Tap again to delete';$('panel').close();b.del=true;delete b.file;change(b,{})})])}
const fresh=title=>({id:uid(),title,year:String(Math.max(2027,new Date().getFullYear())),done:false,lesson:'',marks:[],hl:[]});
let target=null;function pick(b){target=b;$('files').click()}
$('files').onchange=async e=>{try{for(const f of e.target.files){const ext=f.name.split('.').pop().toLowerCase();
 if(ext==='json'){const j=JSON.parse(await f.text());for(const [id,o] of Object.entries(j.books||{})){if(books.some(b=>b.id===id))continue;const b={...o,id,done:o.done??o.status==='Finished',marks:o.marks||[],hl:o.hl||[]};books.push(b);await save(b)}Object.assign(days,j.days);Object.assign(goals,j.goals);Object.assign(time,j.time);keep('days',days);keep('goals',goals);keep('time',time);continue}
 if(!['pdf','epub','docx','txt'].includes(ext))continue;const b=target||fresh(f.name.replace(/\.(pdf|epub|docx|txt)$/i,''));if(!target&&(ext==='docx'||ext==='txt'))b.skip=true;if(b.type&&b.type!==ext){delete b.pos;b.hl=[];b.marks=[]}Object.assign(b,{file:f,fv:Date.now(),type:ext,marks:b.marks||[],hl:b.hl||[]});if(!b.cover)delete b.cover;if(!target)books.push(b);target=null;await save(b)}}
 catch(x){alert('That file could not be imported.')}e.target.value='';navigator.storage?.persist?.();tab='home';render()};
function log(){days[day()]=true;keep('days',days);header()}
function style(){if(doc){doc.className='doc'+(set.night?' night':'');doc.style.fontSize=set.size+'%';doc.style.fontFamily=set.font}document.documentElement.classList.toggle('light',!!set.light);keep('set2',set);$('page').style.filter=`brightness(${set.bright}%)`;if(rend){rend.themes.override('color',set.night?'#cfd8dc':'#111',true);rend.themes.override('background',set.night?'#101416':'#fff',true);rend.themes.font(set.font);rend.themes.fontSize(set.size+'%')}$('reader').style.background=set.night?'#101416':'#fff'}
function progress(){if(!cur)return;if(doc){const pct=Math.round((cur.pos-1)/9.99);$('slider').max=1000;$('slider').value=cur.pos;$('num').textContent=pct+'%';if(pct!==cur.pct){cur.pct=pct;finish(pct);save(cur)}return}let n=cur.pos,max=pdf?.numPages;if(rend){max=book.locations.length();if(!max){$('num').textContent='Counting pages…';return}n=book.locations.locationFromCfi(cur.pos)+1}
 $('slider').max=max;$('slider').value=n;$('num').textContent=`${n} of ${max}`;const pct=Math.round(n/max*100);if(pct!==cur.pct){cur.pct=pct;finish(pct);save(cur)}}
function scrolled(){if(!doc)return;const p=$('page'),m=p.scrollHeight-p.clientHeight;cur.pos=1+Math.round(m>0?p.scrollTop/m*999:999);progress()}
let st;$('page').addEventListener('scroll',()=>{clearTimeout(st);st=setTimeout(scrolled,400)});
function select(s){sel=s;$('pens').hidden=!s}
async function openBook(b,at){cur=b;turns=0;select(null);b.last=Date.now();save(b);$('reader').hidden=false;$('page').replaceChildren();$('rtitle').textContent=b.title;$('num').textContent='Opening…';
 try{const data=await b.file.arrayBuffer();if(at)b.pos=at;$('slider').hidden=false;
 if(b.type==='docx'||b.type==='txt'){doc=el('div');if(b.type==='txt'){doc.textContent=await b.file.text();doc.style.whiteSpace='pre-wrap'}else{doc.innerHTML=(await mammoth.convertToHtml({arrayBuffer:data})).value;doc.querySelectorAll('a').forEach(x=>x.removeAttribute('href'))}
  $('page').append(doc);style();paint();$('page').scrollTop=((b.pos||1)-1)/999*($('page').scrollHeight-$('page').clientHeight);scrolled();return}
 if(b.type==='pdf'){worker();pdf=await pdfjsLib.getDocument({data,isEvalSupported:false}).promise;b.pos=b.pos||1;style();draw()}
 else{book=ePub(data);rend=book.renderTo('page',{width:'100%',height:'100%',flow:'paginated',spread:'none'});rend.on('relocated',l=>{b.pos=l.start.cfi;save(b);progress()});rend.on('selected',(cfi,c)=>select({cfi,text:c.window.getSelection().toString().trim()}));rend.on('touchstart',start);rend.on('touchend',end);rend.on('click',tap);rend.on('keyup',keys);rend.hooks.content.register(c=>{nozoom(c.document);c.addStylesheetRules({body:{'touch-action':'pan-x pan-y'}})});rend.spread(mode()==='two'?'always':'none',0);await rend.display(b.pos);style();(b.hl||[]).forEach(mark);const bk=book;bk.ready.then(()=>bk.locations.generate(1600)).then(()=>{if(book===bk)progress()})}
 }catch(x){alert('This book could not be opened. It may be damaged or protected.')}}
function turn(n){select(null);touched=Date.now();if(doc){$('page').scrollBy({top:n*$('page').clientHeight*.9,behavior:'smooth'});if(n>0&&++turns===3)log();return}if(pdf){const p=Math.min(pdf.numPages,Math.max(1,cur.pos+n*(mode()==='two'?2:1)));if(p===cur.pos)return;cur.pos=p;save(cur);draw()}else if(rend)n>0?rend.next():rend.prev();else return;
 flip=n;if(!pdf)animate();if(n>0&&++turns===3)log()}
let x0,y0;function start(e){x0=e.changedTouches[0].screenX;y0=e.changedTouches[0].screenY}
const picked=()=>String(getSelection())||String(rend?.getContents()[0]?.window.getSelection()||'');
function end(e){const dx=e.changedTouches[0].screenX-x0,dy=e.changedTouches[0].screenY-y0;if(!picked()&&Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy)&&!(pdf&&set.size>100))turn(dx<0?1:-1)}
function tap(){if(picked())return;select(null);$('rtop').hidden=$('rbot').hidden=!$('rtop').hidden;if(pdf)draw();else rend?.resize()}
$('page').addEventListener('touchstart',start,{passive:true});$('page').addEventListener('touchend',end);$('page').addEventListener('click',tap);
$('slider').onchange=e=>{const n=+e.target.value;if(doc){$('page').scrollTop=(n-1)/999*($('page').scrollHeight-$('page').clientHeight)}else if(pdf){cur.pos=n;save(cur);draw()}else rend.display(book.locations.cfiFromLocation(n-1))};
function close_(){hush();select(null);book?.destroy();pdf?.destroy();book=rend=pdf=doc=null;$('reader').hidden=true;$('rtop').hidden=$('rbot').hidden=false;$('page').replaceChildren();render()}
async function contents(){if(doc){const hs=[...doc.querySelectorAll('h1,h2,h3')];return show('Contents',hs.length?hs.map(x=>el('button',x.textContent,()=>{$('panel').close();x.scrollIntoView()})):[el('p','No headings in this file.')])}const toc=pdf?(await pdf.getOutline())||[]:(await book.loaded.navigation).toc;
 show('Contents',toc.length?toc.map(t=>el('button',(t.title||t.label).trim(),async()=>{$('panel').close();if(rend)return rend.display(t.href);const d=typeof t.dest==='string'?await pdf.getDestination(t.dest):t.dest;cur.pos=await pdf.getPageIndex(d[0])+1;draw()})):[el('p','This book has no contents list.')])}
function settings(){const size=n=>{set.size=Math.min(220,Math.max(70,set.size+n));style();if(pdf)draw()};
 const br=el('input');br.type='range';br.min=30;br.max=100;br.value=set.bright;br.oninput=()=>{set.bright=+br.value;style()};
 show('Reading settings',[el('p','Brightness'),br,el('p'),el('button','A−',()=>size(-10)),el('button','A+',()=>size(10)),...(pdf?[]:['serif','sans-serif','monospace'].map(f=>el('button',f,()=>{set.font=f;style()}))),el('button','Night page',()=>{set.night=!set.night;style();if(pdf)draw()})])}
function keys(e){if($('reader').hidden||$('panel').open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const k=e.key;if(k==='ArrowRight'||k==='PageDown')turn(1);else if(k==='ArrowLeft'||k==='PageUp')turn(-1);else if(k==='ArrowDown'||k==='ArrowUp')$('page').scrollBy({top:k==='ArrowDown'?120:-120});else if(k==='Escape')close_();else return;e.preventDefault()}
addEventListener('keydown',keys);let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(pdf&&!$('reader').hidden)draw()},300)});
const redraw=()=>{style();if(pdf)draw()};
const zoom=n=>{set.size=Math.min(250,Math.max(60,set.size+n));redraw()};
const lay=el('button',MODES[mode()],()=>{const k=Object.keys(MODES);set.layout=k[(k.indexOf(mode())+1)%k.length];set.size=100;lay.textContent=MODES[mode()];rend?.spread(mode()==='two'?'always':'none',0);redraw()});
const spk=btn('sound','Read aloud',()=>$('speak').onclick());spk.id='speak';
$('tools').append(btn('back','Back',close_),spk,btn('menu','Contents',contents),btn('quote','Quotes',()=>about(cur)),btn('mark','Bookmark',()=>{if(!cur.pos)return;cur.marks.push({pos:cur.pos,label:pdf?'Page '+cur.pos:'Bookmark '+(cur.marks.length+1)});save(cur);alert('Page bookmarked')}),btn('gear','Settings',settings));
const zr=el('div');zr.className='top';zr.style.justifyContent='center';zr.append(el('button','A−',()=>zoom(-10)),lay,el('button','A+',()=>zoom(10)));$('rtop').append(zr);
spk.onclick=()=>{if(!('speechSynthesis' in window))return alert('Read aloud is not supported here.');if(talk)return hush();talk=true;spk.classList.add('on');read()};
$('pens').append(el('button','📘 Define',async()=>{const w=(sel?.text||'').split(/\s+/)[0].replace(/[^\p{L}'-]/gu,'').toLowerCase();if(!w)return;let m='';
 try{const d=window.DICT||await(await fetch('d-'+w[0]+'.json')).json(),k=[w,w.replace(/ies$/,'y'),w.replace(/s$/,''),w.replace(/es$/,''),w.replace(/ed$/,''),w.replace(/d$/,''),w.replace(/ing$/,''),w.replace(/ing$/,'e')].find(x=>Object.hasOwn(d,x));if(k)m=d[k].join('\n')}catch(e){}
 const p=el('p',m||'No meaning found.');p.style.whiteSpace='pre-line';show(w,[p,el('button','＋ Add to my words',()=>{words=words.filter(x=>x.w!==w);words.push({w,m,u:Date.now()});keep('words',words);soon();$('panel').close()})])}));
function myWords(){const l=words.filter(x=>!x.del);show('My words',l.length?l.flatMap(x=>{const p=el('p',x.w+'\n'+x.m);p.style.whiteSpace='pre-line';return [p,el('button','Remove',()=>{x.del=true;x.u=Date.now();keep('words',words);soon();myWords()})]}):[el('p','No words yet.')])}
const req=indexedDB.open('reading',1);req.onupgradeneeded=()=>req.result.createObjectStore('b',{keyPath:'id'});
req.onsuccess=async()=>{db=req.result;books=await tx('readonly',s=>s.getAll());
 if(window.DEMO&&!books.some(b=>b.id==='demo')){const b={...fresh('The Small Page (demo)'),id:'demo',type:'pdf',last:Date.now(),file:new Blob([Uint8Array.from(atob(DEMO),c=>c.charCodeAt(0))],{type:'application/pdf'})};books.push(b);await save(b)}
 style();render();window.sync?.()};
req.onerror=()=>alert('Storage is blocked. Do not use private browsing.');
if(!window.DEMO&&'serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
const nrow=el('div');nrow.className='top';nrow.style.justifyContent='center';
const arrow=(t,n,label)=>{const b=el('button',t,()=>turn(n));b.style.cssText='padding:2px 22px;font-size:22px;background:#ffffff22;color:#fff';b.setAttribute('aria-label',label);return b};
$('rbot').prepend(nrow);nrow.append(arrow('‹',-1,'Previous page'),$('num'),arrow('›',1,'Next page'));
$('num').style.minWidth='110px';
let flip=0;function animate(){if(!flip)return;const p=$('page'),c=p.classList;c.remove('fn','fp');void p.offsetWidth;c.add(flip>0?'fn':'fp');flip=0}
function finish(pct){if(pct>=98&&!cur.done&&!cur.auto&&!cur.skip&&turns){cur.done=cur.auto=true}}
const nozoom=d=>d.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});nozoom(document);
function nice(t){return t.replace(/_?OceanofPDF\.com_?/i,'').replace(/\(\s*PDFDrive[^)]*\)(-\d+)?/i,'').replace(/_+/g,' ').replace(/\s+/g,' ').replace(/\s*--\s*/g,' · ').trim()||t}
const NEWS=[['28 December 2026',['Share the app with your friends.','New link preview.','Updated privacy note.']],['27 December 2026',['Sign in with Google.','Forgot password option.','Book files now stay on your own device. Lists, progress, highlights and lessons still sync.','Attaching a file keeps your place and highlights.','New Help & support and What’s new pages.','Install reminder.','New Today’s Read card, goal ring and monthly shelf.','Better reading on laptops and phones: layouts, arrows and text size.']],['26 December 2026',['First version: book list, reader, highlights, dictionary, streaks and sync.']]];
function whatsNew(){show('What’s new',NEWS.flatMap(([d,l])=>[el('small',d),...l.map(x=>el('p','• '+x))]))}
const link=(text,href)=>{const x=el('a',text);x.href=href;x.target='_blank';x.rel='noopener';x.style.color='#4f8cff';return x};
function help(){const line=(...k)=>{const p=el('p');p.append(...k);return p};
 show('Help & support',[line('Reading Room was created by Victor Olubodun of ',link('Dovtech Agency','https://dovtech.vercel.app'),'.'),line('Need help? Reach out to him.'),line('✉️ ',link('thevictorolubodun@gmail.com','mailto:thevictorolubodun@gmail.com')),line('🟢 ',link('WhatsApp 09070572150','https://wa.me/2349070572150')),el('h4','Your privacy'),line('Book files stay on your device. We collect app opens, installs and a random device ID. If you sign in, we also store your email, book list, covers, progress, highlights, notes, saved words and reading time. We use this to sync your account and to run and improve Reading Room.')])}
async function adminRow(){const d=await window.adminStats?.();if(!d||tab!=='more')return;const b=el('button','📊 Admin',()=>show('Admin',[['People signed up',d.users],['New this week',d.new_week],['Active this week',d.active_week],['Total reading hours',d.hours],['Books listed',d.books]].map(([k,v])=>{const p=el('p',k+': '+v);p.className='box';return p})));b.className='box';b.style.cssText='display:block;width:100%;text-align:left';$('list').append(b)}
(()=>{if(window.DEMO||matchMedia('(display-mode: standalone)').matches||navigator.standalone)return;let ev=null;
 const bar=el('div');bar.style.cssText='position:fixed;left:8px;right:8px;bottom:calc(66px + env(safe-area-inset-bottom));z-index:6;background:#ffc933;color:#0b1a44;border-radius:14px;padding:10px 12px;display:flex;gap:10px;align-items:center;box-shadow:0 6px 20px #0006';
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent),text=el('div','📲 Install Reading Room on this device');text.style.flex=1;
 const go=el('button','Install',async()=>{if(ev){ev.prompt();await ev.userChoice;ev=null}else show('How to install',[el('p',ios?'1. Open this page in Safari and tap Share. 2. Tap “Add to Home Screen”.':'Open your browser menu, then tap “Install app” or “Add to Home screen”.'),el('p','Already installed? Open it from your home screen.')])});
 go.style.cssText='background:#0b2a8f;color:#fff;font-weight:700';bar.append(text,go);document.body.append(bar);document.querySelector('main').style.paddingBottom='160px';
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e});addEventListener('appinstalled',()=>bar.remove())})();
const SHARE='I’ve been using TVO Reading Room to plan my books and keep my reading streak 📚🔥 Come read with me:',URL_='https://tvoreadingroom.vercel.app/';
async function shareApp(){if(navigator.share){try{await navigator.share({title:'TVO Reading Room',text:SHARE,url:URL_})}catch(e){}return}
 const x=el('a','Share on WhatsApp');x.href='https://wa.me/?text='+encodeURIComponent(SHARE+' '+URL_);x.target='_blank';x.rel='noopener';x.style.color='#4f8cff';show('Share the app',[el('p',SHARE+' '+URL_),x])}
function nudge(){if(window.DEMO||!(matchMedia('(display-mode: standalone)').matches||navigator.standalone))return;const now=Date.now(),week=6048e5;if(!localStorage.since)localStorage.since=now;
 if(now-localStorage.since<week||now-(+localStorage.nudged||0)<week||Object.keys(days).length<3||!$('reader').hidden||$('panel').open)return;localStorage.nudged=now;
 const c=el('div');c.style.cssText='position:fixed;left:8px;right:8px;bottom:calc(66px + env(safe-area-inset-bottom));z-index:6;background:var(--card);border-left:5px solid var(--y);border-radius:14px;padding:12px;box-shadow:0 6px 20px #0006';
 const yes=el('button','Share',()=>{c.remove();shareApp()});yes.style.cssText='background:#ffc933;color:#0b1a44;font-weight:700';
 c.append(el('p','Enjoying your reading? Invite a friend to read with you 📚'),yes,' ',el('button','Not now',()=>c.remove()));document.body.append(c)}
setTimeout(nudge,4000);
