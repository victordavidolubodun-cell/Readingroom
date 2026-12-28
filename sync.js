const sb=(()=>{try{return SUPA_URL&&SUPA_KEY?supabase.createClient(SUPA_URL.trim(),SUPA_KEY.trim()):null}catch(e){return null}})();let busy=false,later;
const status=t=>{if($('sync'))$('sync').textContent=t};
const soon=()=>{clearTimeout(later);later=setTimeout(sync,5000)};
const ok=r=>{if(r.error)throw r.error;return r.data};
async function sync(){if(!sb||!db||busy)return;const user=(await sb.auth.getSession()).data.session?.user;if(!user)return status('Sign in to sync');
 if(localStorage.owner&&localStorage.owner!==user.id)return status('This device holds another account’s books. Not synced.');
 if(!navigator.onLine)return status('Offline. Will sync later.');
 busy=true;status('Syncing…');let skipped=0;
 try{localStorage.owner=user.id;const rows=[];for(let i=0;;i+=1000){const d=ok(await sb.from('items').select('id,data,updated').order('id').range(i,i+999));rows.push(...d);if(d.length<1000)break}
  const far=new Map(rows.map(r=>[r.id,r])),up=[],open=id=>!$('reader').hidden&&cur?.id===id;
  for(const r of rows){if(r.id.startsWith('b:')){const id=r.id.slice(2),i=books.findIndex(b=>b.id===id),l=books[i];if(open(id)||(l&&(l.u||0)>=r.updated))continue;
     const b={...r.data,id,file:l&&!r.data.del?l.file:undefined};await tx('readwrite',s=>s.put(b));i<0?books.push(b):books[i]=b}
   else if(r.id.startsWith('w:')){const l=words.find(w=>w.w===r.data.w);if(!l)words.push(r.data);else if((r.data.u||0)>(l.u||0))Object.assign(l,r.data)}
   else if(r.id==='meta'){const m=r.data;Object.assign(days,m.days);for(const k in m.time)time[k]=Math.max(time[k]||0,m.time[k]);if((m.gu||0)>(+localStorage.gu||0)){goals=m.goals;localStorage.gu=m.gu}else goals={...m.goals,...goals}}}
  for(const b of books){if((b.u||0)>(far.get('b:'+b.id)?.updated??-1)){const {file,id,...data}=b;up.push({id:'b:'+id,data,updated:b.u||0})}}
  for(const w of words)if((w.u||0)>(far.get('w:'+w.w)?.updated??-1))up.push({id:'w:'+w.w,data:w,updated:w.u||0});
  up.push({id:'meta',data:{days,time,goals,gu:+localStorage.gu||0},updated:Date.now()});
  ok(await sb.from('items').upsert(up.map(x=>({...x,user_id:user.id}))));
  keep('days',days);keep('time',time);keep('words',words);keep('goals',goals);render();status(skipped?`Synced, but ${skipped} file(s) failed (too big or no space?)`:'✓ Synced')}
 catch(e){status('Sync failed. Will retry.')}finally{busy=false}}
window.bindAccount=()=>$('account').onclick=async()=>{if(!sb)return alert('config.js is empty or has a mistake. Check the two values, quotes and semicolons.');const s=(await sb.auth.getSession()).data.session;
 if(s)return show(s.user.email,[el('button','Sync now',sync),el('button','Sign out',async()=>{await sb.auth.signOut();status('Signed out');$('panel').close()})]);
 const em=Object.assign(el('input'),{type:'email',placeholder:'Email'}),pw=Object.assign(el('input'),{type:'password',placeholder:'Password (6+ characters)'}),msg=el('p','');
 const go=fn=>async()=>{const r=await sb.auth[fn]({email:em.value.trim(),password:pw.value});if(r.error)msg.textContent=r.error.message;else if(!r.data.session)msg.textContent='Check your email to confirm, then sign in.';else{$('panel').close();sync()}};
 show('Your account',[em,pw,el('button','Sign in',go('signInWithPassword')),el('button','Create account',go('signUp')),el('button','Forgot password?',async()=>{const m=em.value.trim();if(!m){msg.textContent='Type your email first.';return}const r=await sb.auth.resetPasswordForEmail(m,{redirectTo:location.origin+'/'});msg.textContent=r.error?r.error.message:'If that email has an account, a reset link is on its way.'}),msg])};
addEventListener('online',sync);document.addEventListener('visibilitychange',sync);setInterval(sync,60000);
window.adminStats=async()=>{if(!sb||!navigator.onLine)return null;try{const r=await sb.rpc('admin_stats');return r.error?null:r.data}catch(e){return null}};
sb?.auth.onAuthStateChange(ev=>setTimeout(()=>{if(ev==='SIGNED_IN')sync();if(ev!=='PASSWORD_RECOVERY')return;const i=Object.assign(el('input'),{type:'password',placeholder:'New password (6+ characters)'}),msg=el('p','');show('Set a new password',[i,el('button','Save password',async()=>{const r=await sb.auth.updateUser({password:i.value});msg.textContent=r.error?r.error.message:'Password changed.'}),msg])},500));
const track=async open=>{if(!sb||!navigator.onLine)return;try{const id=localStorage.device||(localStorage.device=crypto.randomUUID());await sb.rpc('track',{p_id:id,p_installed:matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,p_open:open})}catch(e){}};
track(true);addEventListener('appinstalled',async()=>{if(!sb)return;try{await sb.rpc('track',{p_id:localStorage.device,p_installed:true,p_open:false})}catch(e){}});sb?.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_IN')setTimeout(()=>track(false),800)});
