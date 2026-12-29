const $=id=>document.getElementById(id);
let tab='home',view='month',day=iso(new Date()),lastToday=day,month=null,draft='',method='card',D={},ready=false,stale=false;
const notes={};
function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function dt(s){return new Date(s+'T12:00')}
function add(s,n){const d=dt(s);d.setDate(d.getDate()+n);return iso(d)}
const lang=()=>D.settings?.lang||'en',L=(en,es)=>lang()==='es'?es:en,loc=()=>lang()==='es'?'es-CO':'en-US';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cop=n=>(n<0?'-':'')+'$'+Math.abs(Math.round(n)).toLocaleString('es-CO');
const fmt=s=>dt(s).toLocaleDateString(loc(),{weekday:'short',day:'numeric',month:'short'});
const uid=p=>p+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const get=(id,def)=>D[id]??def;
const list=p=>Object.entries(D).filter(([k])=>k.startsWith(p+'-')).map(([k,v])=>({...v,id:k}));
const num=v=>parseInt(String(v).replace(/\D/g,''),10)||0;
const S=()=>get('settings',{});
const setS=(k,v)=>put('settings',{...S(),[k]:v});
function say(t){$('status').textContent=t}

/* ---------- storage: IndexedDB, on this device only ---------- */
let db=null,queue=Promise.resolve();
const openDB=()=>new Promise((y,n)=>{const r=indexedDB.open('planner',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('data');r.result.createObjectStore('photos')};
  r.onsuccess=()=>{r.result.onclose=()=>{db=null};y(r.result)};r.onerror=()=>n(r.error)});
/* runs fn in one transaction; iOS can drop the connection in the background, so reconnect once */
async function tx(mode,fn){for(let again=0;;again++)try{
    if(!db)db=await openDB();
    return await new Promise((y,n)=>{const t=db.transaction(['data','photos'],mode),r=fn(t.objectStore('data'),t.objectStore('photos'));
      t.oncomplete=()=>y(r?.result);t.onabort=t.onerror=()=>n(t.error||new Error('storage'))});
  }catch(e){db=null;if(again)throw e}}
const write=fn=>{const p=queue.then(()=>tx('readwrite',fn));queue=p.catch(()=>{});return p};
const notSaved=()=>say(L('Could not save on this phone. Check that it has free space.','No se pudo guardar en este celular. Revisa que tenga espacio libre.'));
function put(id,val){ if(!ready){say(L('Still loading, try again in a moment.','Cargando, intenta en un momento.'));return false}
  if(val===null)delete D[id];else D[id]=val;
  const v=val&&JSON.parse(JSON.stringify(val));
  write(s=>{v===null?s.delete(id):s.put(v,id)}).catch(notSaved);
  return true}
async function readAll(store){const out={};
  await tx('readonly',(data,photos)=>{const r=(store==='photos'?photos:data).openCursor();r.onsuccess=()=>{const c=r.result;if(c){out[c.key]=c.value;c.continue()}}});return out}
async function boot(){
  try{D=await readAll('data');ready=true;navigator.storage?.persist?.().catch(()=>{});
    if(!D.settings&&!Object.keys(D).length)tab='setup';
    say(L('Saved on this phone only.','Guardado solo en este celular.'));render()}
  catch(e){say(L('This browser is not letting the planner save. Turn off private browsing and reopen it.','Este navegador no deja guardar. Desactiva la navegación privada y vuelve a abrir.'))}
}

/* ---------- habits and meals ---------- */
const goal=()=>S().goal||0;
const MEALS={b:['Breakfast','Desayuno'],s1:['Morning snack','Merienda de la mañana'],l:['Lunch','Almuerzo'],s2:['Afternoon snack','Merienda de la tarde'],d:['Dinner','Cena']};
const SPORTS=[['gym','Gym','Gimnasio'],['run','Running','Correr'],['bike','Bike','Bici'],['yoga','Yoga','Yoga'],['swim','Swimming','Natación'],['gymn','Gymnastics','Gimnasia'],['walk','Walk','Caminata']];
const AM=[['wake','Glass of water when I woke up','Vaso de agua al despertar'],['bed','Made my bed','Tendí la cama'],['phone','Phone-free morning','Mañana sin celular'],['skin','Skincare','Skincare'],['pills','Vitamins and pills','Vitaminas y pastillas'],['stretch','Stretch','Estirar']];
const PM=[['homework','Did homework','Hice tareas'],['outside','Went outside','Salí al aire libre'],['skin2','Night skincare','Skincare de noche'],['stretch2','Stretch','Estirar']];
const uniDay=s=>(S().uniDays||[]).includes(dt(s).getDay())&&(S().terms||[]).some(t=>t.a&&t.b&&s>=t.a&&s<=t.b);
const dd=s=>{const d=structuredClone(get('log-'+s,{}));d.h=d.h||{};d.m=d.m||{};d.ex=d.ex||{};d.top=d.top||['','',''];return d};
const save=(s,fn)=>{const d=dd(s);fn(d);return put('log-'+s,d)};
const hasMeal=(d,k)=>!!d.m[k]?.t?.trim();
const kcal=d=>Object.values(d.m).reduce((a,m)=>a+(m.t?.trim()?+m.k||0:0),0);
const main3=d=>['b','l','d'].filter(k=>hasMeal(d,k)).length;
const moved=d=>!!(d.ex.day||d.ex.am||d.ex.pm);
const sport=d=>[d.ex.day,d.ex.am,d.ex.pm].find(v=>v&&v!=='yes')||'';
function doneCount(d){return [...AM,...PM].filter(h=>d.h[h[0]]).length+Object.keys(MEALS).filter(k=>hasMeal(d,k)).length+(moved(d)?1:0)+d.top.filter((t,i)=>d.h['t'+i]).length+((d.water||0)>=6?1:0)+(d.h.happy?1:0)}
const good=s=>doneCount(dd(s))>=8;
/* consecutive days that pass, forgiving one miss in any 7 */
function streak(test){let n=0,miss=null,s=iso(new Date());if(!test(s))s=add(s,-1);
  for(let i=0;i<400;i++,s=add(s,-1)){if(test(s))n++;else{if(!n||(miss!==null&&i-miss<7))break;miss=i}}return n}
const mealStreak=()=>streak(s=>main3(dd(s))===3);
const monday=s=>add(s,-((dt(s).getDay()+6)%7));
const week=s=>[0,1,2,3,4,5,6].map(i=>add(monday(s),i));
const spentOn=s=>list('exp').filter(e=>e.date===s&&e.method!=='savings').reduce((a,e)=>a+e.amount,0);
const savings=()=>list('save').reduce((a,e)=>a+e.amount,0)-list('exp').filter(e=>e.method==='savings').reduce((a,e)=>a+e.amount,0);
const weekSum=(p,s)=>{const w=week(s);return list(p).filter(e=>w.includes(e.date)&&e.method!=='savings').reduce((a,e)=>a+e.amount,0)};

function nudge(s){
  const d=dd(s),n=main3(d),now=iso(new Date()),h=new Date().getHours(),g=goal();
  if(n===3)return g&&kcal(d)&&kcal(d)<g-400?L(`All three meals are in. You are still well under ${g}, so add a snack you enjoy.`,`Ya están las tres comidas. Aún estás muy por debajo de ${g}, agrega una merienda que te guste.`):L('All three meals are in. Your body has fuel. 🌿','Ya están las tres comidas. Tu cuerpo tiene energía. 🌿');
  if(s!==now)return L('Log what you remember. Every meal counts.','Anota lo que recuerdes. Cada comida cuenta.');
  if(!hasMeal(d,'b')&&h<11)return L('Start with breakfast. Fruit and yogurt is enough to begin.','Empieza con el desayuno. Fruta con yogur ya sirve.');
  if(!hasMeal(d,'b'))return L('Breakfast is still empty. Have something now, it is not too late.','Falta el desayuno. Come algo ahora, todavía estás a tiempo.');
  if(!hasMeal(d,'l')&&h>=12)return L('Lunch time. Take a real break for it.','Hora de almorzar. Date un descanso de verdad.');
  if(!hasMeal(d,'d')&&h>=19)return L('Dinner closes the day. Keep it simple, just have it.','La cena cierra el día. Algo sencillo, pero come.');
  return L('Good start. Think about what your next meal will be.','Buen comienzo. Piensa en tu próxima comida.');
}
function fuel(s){const d=dd(s),k=kcal(d),g=goal();return `<div class="card c-orange"><div class="row" style="margin-top:0"><h2 class="grow" style="margin:0">${L('Fuel today','Energía del día')}</h2><small>${L('meal streak','racha de comidas')}: ${mealStreak()} 🔥</small></div>
  <div class="big">${k.toLocaleString(loc())} <small>${g?'/ '+g+' ':''}kcal ${L('(estimate)','(estimado)')}</small></div><div class="bar"><i style="width:${g?Math.min(100,k/g*100):0}%"></i></div><div class="row">${nudge(s)}</div></div>`}

const photoKey=(s,k)=>s+'_'+k;
function mealRow(s,k){const m=dd(s).m[k]||{},id=m.p,note=notes[photoKey(s,k)];
  return `<div class="meal"><div class="row" style="margin:0"><b class="grow">${L(...MEALS[k])}</b><label class="pic">${id?`<img data-ph="${esc(id)}" alt="${esc(m.t||'')}">`:'📷'}<input type="file" accept="image/*" data-photo="${k}" aria-label="${L('Photo','Foto')} ${L(...MEALS[k])}"></label></div>
  <div class="row" style="margin-bottom:0"><input type="text" id="m_${k}" data-c="meal" data-k="${k}" value="${esc(m.t)}" placeholder="${L('What did you eat? Add portions','¿Qué comiste? Pon porciones')}"><input class="kcal" id="k_${k}" data-c="kcal" data-k="${k}" inputmode="numeric" aria-label="kcal" value="${esc(m.k||'')}" placeholder="kcal"></div><button class="calc" data-a="est" data-k="${k}">✨ ${L('Calculate calories','Calcular calorías')}</button>${note?` <small>${esc(note)}</small>`:''}</div>`}
/* fills in the calories from the built-in food list (foods.js) */
function estimate(s,k){const text=dd(s).m[k]?.t?.trim();if(!text)return say(L('Write what you ate first.','Escribe primero qué comiste.'));
  const r=estimateCalories(text),key=photoKey(s,k);
  if(!r){notes[key]=L('Not in my food list. Type the calories yourself.','No está en mi lista. Escribe tú las calorías.');return}
  notes[key]=L('Counted: ','Conté: ')+r.found.join(', ')+L('. Correct it if needed.','. Corrígelo si hace falta.');
  save(s,d=>{d.m[k].k=r.kcal;delete d.m[k].own})}

const pics=new Map();
async function fillPhotos(){for(const im of document.querySelectorAll('img[data-ph]')){const id=im.dataset.ph;let u=pics.get(id);
  if(!u){u=await tx('readonly',(d,p)=>p.get(id)).catch(()=>null);if(!u){im.replaceWith('📷');continue}if(pics.size>40)pics.clear();pics.set(id,u)}
  im.src=u}}
async function addPhoto(file,k){const s=day,url=URL.createObjectURL(file);
  try{say(L('Saving photo…','Guardando foto…'));const im=new Image();im.src=url;await im.decode();
    const r=Math.min(1,600/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(im.naturalWidth*r));c.height=Math.max(1,Math.round(im.naturalHeight*r));c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    const data=c.toDataURL('image/jpeg',.82),id=uid('photo'),old=dd(s).m[k]?.p;
    await write((d,p)=>{p.put(data,id);if(old)p.delete(old)});
    pics.set(id,data);save(s,d=>d.m[k]={...d.m[k],p:id});say(L('Photo saved on this phone.','Foto guardada en este celular.'));render()}
  catch(e){say(L('That photo could not be saved. Try a JPG or PNG.','No se pudo guardar la foto. Prueba con JPG o PNG.'))}
  URL.revokeObjectURL(url)}

const tick=(k,label,on)=>`<label class="item"><input type="checkbox" data-a="check" data-k="${k}" ${on?'checked':''}><span class="grow ${on?'done':''}">${label}</span></label>`;
const sportSelect=(id,k,v)=>`<select id="${id}" class="grow" data-c="ex" data-k="${k}" aria-label="${L('What did you do?','¿Qué hiciste?')}"><option value="">${L('What did you do?','¿Qué hiciste?')}</option>${SPORTS.map(x=>`<option value="${x[0]}" ${v===x[0]?'selected':''}>${L(x[1],x[2])}</option>`).join('')}</select>`;
function exCard(d){const two=d.ex.day2!==undefined;return `<div class="card c-blue"><h2>🏃 ${L('Exercise','Ejercicio')}</h2><div class="row"><input type="checkbox" data-a="ex" aria-label="${L('Exercised','Hice ejercicio')}" ${moved(d)?'checked':''}><span class="grow">${L('I exercised today','Hoy hice ejercicio')}</span>${sportSelect('sport','day',sport(d))}</div>
  ${two?`<div class="row">${sportSelect('sport2','day2',d.ex.day2)}<button data-a="ex2" data-n="0" aria-label="${L('Remove second exercise','Quitar segundo ejercicio')}">✕</button></div>`:`<div class="row"><button data-a="ex2" data-n="1">+ ${L('Add another','Agregar otro')}</button></div>`}</div>`}

/* ---------- home views ---------- */
function today(){const d=dd(day),w=week(day),happy=w.filter(s=>dd(s).h.happy).length;
  return `<div class="card"><div class="row" style="margin:0"><button data-a="move" data-n="-1" aria-label="${L('Previous day','Día anterior')}">‹</button><b class="grow" style="text-align:center">${fmt(day)}</b><button data-a="move" data-n="1" aria-label="${L('Next day','Día siguiente')}">›</button></div></div>
  ${fuel(day)}
  <div class="card c-yel"><h2>🌞 ${L('Morning','Mañana')}</h2>
  ${AM.map(h=>tick(h[0],L(h[1],h[2]),d.h[h[0]])).join('')}
  ${uniDay(day)?tick('packed',L('Packed a snack for university','Empaqué merienda para la U'),d.h.packed):''}
  ${mealRow(day,'b')}${mealRow(day,'s1')}
  <div class="meal"><b>${L('My 3 priorities','Mis 3 prioridades')}</b>${[0,1,2].map(i=>`<div class="row"><input type="checkbox" data-a="check" data-k="t${i}" aria-label="${L('Done','Hecho')} ${i+1}" ${d.h['t'+i]?'checked':''}><input type="text" class="grow" id="top${i}" data-c="top" data-i="${i}" value="${esc(d.top[i])}" placeholder="${L('Priority','Prioridad')} ${i+1}"></div>`).join('')}</div></div>
  ${exCard(d)}
  <div class="card c-lilac"><h2>🌙 ${L('Afternoon','Tarde')}</h2>
  ${mealRow(day,'l')}${mealRow(day,'s2')}${mealRow(day,'d')}
  <div class="item"><span class="grow">💧 ${L('Glasses of water','Vasos de agua')}</span><button data-a="water" data-n="-1" aria-label="${L('One less','Uno menos')}">−</button><b>${+d.water||0}</b><button data-a="water" data-n="1" aria-label="${L('One more','Uno más')}">+</button></div>
  ${PM.map(h=>tick(h[0],L(h[1],h[2]),d.h[h[0]])).join('')}
  ${tick('happy',`${L('Did something that makes me happy','Hice algo que me hace feliz')} <small>${happy}/2 ${L('this week','esta semana')}</small>`,d.h.happy)}
  ${d.h.happy?`<div class="row"><input type="text" class="grow" id="joy" data-c="joy" value="${esc(d.joy)}" placeholder="${L('What was it? Cooking…','¿Qué fue? Cocinar…')}"></div>`:''}</div>`}

function streaks(){const rows=[['🏃',L('Exercise','Ejercicio'),s=>moved(dd(s))],['💧',L('Water on waking','Agua al despertar'),s=>dd(s).h.wake],['🛏',L('Bed made','Cama tendida'),s=>dd(s).h.bed],['📵',L('Phone-free morning','Mañana sin celular'),s=>dd(s).h.phone],['🧴','Skincare',s=>dd(s).h.skin||dd(s).h.skin2],['💊',L('Vitamins','Vitaminas'),s=>dd(s).h.pills],['🧘',L('Stretch','Estirar'),s=>dd(s).h.stretch||dd(s).h.stretch2],['🍽',L('3 meals','3 comidas'),s=>main3(dd(s))===3]];
  return `<div class="card c-pink"><h2>${L('Streaks','Rachas')}</h2>${rows.map(r=>`<div class="item"><span>${r[0]}</span><span class="grow">${r[1]}</span><b>${streak(r[2])}</b></div>`).join('')}<small>${L('Days in a row. One missed day a week is forgiven.','Días seguidos. Se perdona un día por semana.')}</small></div>`}

function chart(color,title,info,days,vals,max,label){return `<div class="card c-${color}"><div class="row" style="margin-top:0"><h2 class="grow" style="margin:0">${title}</h2><small>${info}</small></div><div class="chart">${days.map((s,i)=>`<div><div class="col"><i style="height:${Math.min(100,vals[i]/max*100)}%"></i></div><small>${dt(s).toLocaleDateString(loc(),{weekday:'narrow'})}</small><small>${label(vals[i])}</small></div>`).join('')}</div></div>`}
function weekView(){const w=week(day),ds=w.map(dd),limit=S().weekLimit||0,spent=weekSum('exp',day),money=w.map(spentOn),ex=ds.filter(moved).length,cals=ds.map(kcal),g=goal();
  return `<div class="card"><div class="row" style="margin:0"><button data-a="move" data-n="-7" aria-label="${L('Previous week','Semana anterior')}">‹</button><b class="grow" style="text-align:center">${L('Week of','Semana del')} ${fmt(w[0])}</b><button data-a="move" data-n="7" aria-label="${L('Next week','Semana siguiente')}">›</button></div></div>
  ${chart('lilac',L('Habits','Hábitos'),`${w.filter(good).length} ${L('good days','días buenos')}`,w,ds.map(doneCount),14,v=>v)}
  ${chart('orange',L('Calories','Calorías'),g?`${L('goal','meta')} ${g}`:'',w,cals,g||Math.max(1,...cals),v=>v||'–')}
  ${chart('green',L('Main meals','Comidas principales'),`${ds.reduce((a,d)=>a+main3(d),0)}/21`,w,ds.map(main3),3,v=>v+'/3')}
  ${chart('blue',L('Exercise','Ejercicio'),`${ex}/3 ${L('days','días')}`,w,ds.map(d=>moved(d)?1:0),1,v=>v?'✓':'–')}
  ${chart('pink',L('Money spent','Plata gastada'),`${cop(spent)}${limit?' / '+cop(limit):''}`,w,money,Math.max(1,...money),v=>v?Math.round(v/1000)+'k':'–')}`}

function monthView(){const m=month||day.slice(0,7),first=m+'-01',lead=(dt(first).getDay()+6)%7,len=new Date(+m.slice(0,4),+m.slice(5),0).getDate();
  return `<div class="card c-green"><div class="row" style="margin-top:0"><button data-a="month" data-n="-1" aria-label="${L('Previous month','Mes anterior')}">‹</button><b class="grow" style="text-align:center">${dt(first).toLocaleDateString(loc(),{month:'long',year:'numeric'})}</b><button data-a="month" data-n="1" aria-label="${L('Next month','Mes siguiente')}">›</button></div>
  <div class="cal">${L('M T W T F S S','L M M J V S D').split(' ').map(x=>`<small>${x}</small>`).join('')}${'<span></span>'.repeat(lead)}${[...Array(len)].map((_,i)=>{const s=m+'-'+String(i+1).padStart(2,'0');return `<button data-a="pick" data-n="${s}" class="${s===iso(new Date())?'on':''}" aria-label="${fmt(s)}">${i+1}<i class="${good(s)?'g':moved(dd(s))?'p':''}"></i></button>`}).join('')}</div>
  <small><span style="color:var(--sage)">●</span> ${L('good day','buen día')} · <span style="color:var(--rose)">●</span> ${L('exercise','ejercicio')} · ${L('tap a day to open it','toca un día para abrirlo')}</small></div>
  ${fuel(iso(new Date()))}${streaks()}`}

function home(){return `<div class="seg">${[['today','Today','Hoy'],['week','Week','Semana'],['month','Calendar','Calendario']].map(v=>`<button data-a="view" data-n="${v[0]}" class="${view===v[0]?'on':''}">${L(v[1],v[2])}</button>`).join('')}</div>${view==='today'?today():view==='week'?weekView():monthView()}`}

/* ---------- money ---------- */
const CATS=[['materials','Materials','Materiales'],['parking','Parking','Parqueadero'],['food','Food','Comida'],['fun','Going out','Salidas'],['subs','Subscriptions','Suscripciones'],['car','Car tax','Impuesto carro'],['other','Other','Otros']];
/* debit balance = what was typed, plus later paydays, minus later debit spending and savings */
function debit(){const {debit:b,pay,payday}=S();if(!b)return null;const now=iso(new Date());let v=b.amount;
  if(pay&&payday)for(let y=+b.date.slice(0,4);y<=+now.slice(0,4);y++)for(let m=1;m<=12;m++){
    const p=y+'-'+String(m).padStart(2,'0')+'-'+String(Math.min(payday,new Date(y,m,0).getDate())).padStart(2,'0');if(p>b.date&&p<=now)v+=pay}
  for(const e of [...list('exp').filter(e=>e.method==='debit'),...list('save')])if((e.at||0)>b.at)v-=e.amount;for(const e of list('exp'))if(e.back&&(e.backAt||0)>b.at)v+=e.amount;return v}
const how=x=>x==='card'?L('credit','crédito'):x==='debit'?L('debit','débito'):'';
const fixedLine=f=>`<div class="item">${esc(f.when)}${f.when?' · ':''}${esc(f.what)} ${f.amount?cop(f.amount):''}${how(f.how)?` (${how(f.how)})`:''}</div>`;
function money(){
  const now=iso(new Date()),ex=list('exp').sort((a,b)=>b.date.localeCompare(a.date)||(b.at||0)-(a.at||0)),st=S(),limit=st.limit||0,weekLimit=st.weekLimit||0,fixed=(st.fixed||[]).filter(f=>f.what);
  const card=ex.filter(e=>e.method==='card'&&e.date.startsWith(now.slice(0,7))).reduce((a,e)=>a+e.amount,0),db=debit(),spent=weekSum('exp',now),saved=weekSum('save',now),total=savings(),month=now.slice(0,7),prevD=dt(month+'-01'),pending=ex.filter(e=>e.cat==='materials'&&!e.back);
  prevD.setDate(0);const prev=iso(prevD).slice(0,7),lastSaved=list('save').filter(e=>e.date.startsWith(prev)).reduce((a,e)=>a+e.amount,0),monthName=d=>dt(d+'-01').toLocaleDateString(loc(),{month:'long'});
  const entries=[...ex,...list('save')].filter(e=>e.date.startsWith(month)).sort((a,b)=>(b.at||0)-(a.at||0));
  return `<div style="height:10px"></div><div class="two"><div class="card c-pink"><small>${st.creditName?esc(st.creditName)+' · ':''}${L('credit left','cupo libre')}</small><div class="big" style="font-size:22px">${limit?cop(limit-card):'—'}</div><div class="bar"><i style="width:${limit?Math.min(100,card/limit*100):0}%;background:var(--rose)"></i></div>${limit?'':`<small>${L('Set your limit in ⚙︎','Pon tu cupo en ⚙︎')}</small>`}</div>
  <div class="card c-yel"><small>${st.debitName?esc(st.debitName)+' · ':''}${L('debit balance','saldo débito')}</small><div class="big" style="font-size:22px">${db===null?'—':cop(db)}</div><div class="row" style="margin:0"><input class="grow" id="bal" inputmode="numeric" style="width:60px" placeholder="${L('Balance','Saldo')}"><button data-a="bal">${L('Set','Fijar')}</button></div></div></div>
  <div class="card c-green"><div class="row" style="margin:0"><span class="grow">🐷 <b>${L('Savings account','Cuenta de ahorros')}</b></span><span class="big" style="font-size:22px">${cop(total)}</span></div></div>
  <div class="card"><h2>${L('Add an expense','Registrar gasto')}</h2><div class="row"><input id="amt" class="grow" inputmode="numeric" placeholder="${L('Amount in pesos','Valor en pesos')}" value="${esc(draft)}"></div>
  <div class="row">${['card','debit','savings'].map(x=>`<button data-a="method" data-n="${x}" class="${method===x?'on':''}">${x==='card'?L('Credit','Crédito'):x==='debit'?L('Debit','Débito'):L('Savings','Ahorros')}</button>`).join('')}<small>${L('then tap a category','y toca una categoría')}</small></div><div class="row">${CATS.map(c=>`<button data-a="exp" data-k="${c[0]}">${L(c[1],c[2])}</button>`).join('')}</div></div>
  <div class="card c-blue"><h2>${L('This week','Esta semana')}</h2><div class="big">${cop(spent)} <small>${weekLimit?L('of','de')+' '+cop(weekLimit):L('spent','gastado')}</small></div>${weekLimit?`<div class="bar"><i style="width:${Math.min(100,spent/weekLimit*100)}%;background:${spent>weekLimit?'var(--rose)':'var(--sage)'}"></i></div><div class="row">${spent>weekLimit?L('Over your limit by ','Te pasaste por ')+cop(spent-weekLimit):cop(weekLimit-spent)+' '+L('left this week','disponibles esta semana')}</div>`:''}
  <div class="row">${L('Weekly limit','Límite semanal')} <input class="grow" id="wl" data-c="weekLimit" inputmode="numeric" value="${esc(weekLimit||'')}" placeholder="0"></div></div>
  <div class="card c-green"><h2>${L('Saved this week','Ahorrado esta semana')}</h2><div class="big">${cop(saved)}</div><small>${L('Saved last month','Ahorrado el mes pasado')} (${monthName(prev)}): ${cop(lastSaved)}</small><div class="row"><input id="sav" class="grow" inputmode="numeric" placeholder="${L('Amount','Valor')}"><button data-a="save">${L('Add savings','Sumar ahorro')}</button></div></div>
  <div class="card c-orange"><h2>${L('Coming up','Fechas fijas')}</h2>${fixed.map(fixedLine).join('')||`<small>${L('Add your fixed payments in ⚙︎','Agrega tus pagos fijos en ⚙︎')}</small>`}</div>
  <div class="card c-lilac"><h2>${L('Materials waiting','Materiales por cobrar')}: ${cop(pending.reduce((a,e)=>a+e.amount,0))}</h2>${pending.map(e=>`<div class="item"><span class="grow">${fmt(e.date)} · ${cop(e.amount)}</span><button data-a="back" data-id="${esc(e.id)}">${L('Got it back','Ya me pagaron')}</button></div>`).join('')}</div>
  <div class="card"><h2>${L('Entries in','Registros de')} ${monthName(month)}</h2>${entries.map(e=>{const c=CATS.find(c=>c[0]===e.cat);return `<div class="item"><span class="grow">${fmt(e.date)} · ${c?L(c[1],c[2])+(e.method==='savings'?' ('+L('from savings','de ahorros')+')':''):L('Added to savings','Sumado a ahorros')} · <b>${cop(e.amount)}</b></span><button data-a="del" data-id="${esc(e.id)}" aria-label="${L('Delete','Borrar')}">✕</button></div>`}).join('')||`<small>${L('Nothing yet.','Nada aún.')}</small>`}</div>`}

/* ---------- my details, backup and restore ---------- */
const field=(k,label,type)=>`<label class="field"><span>${label}</span><input data-c="set" data-k="${k}" data-t="${type}" ${type==='num'?'inputmode="numeric"':'type="text" autocomplete="off"'} value="${esc(S()[k]||'')}"></label>`;
function setup(){const st=S(),wd=L('S M T W T F S','D L M M J V S').split(' '),n=[1,2,3,4,5,6,0];
  return `<div style="height:10px"></div>
  <div class="card c-pink"><h2>${L('My details','Mis datos')}</h2><small>${L('Everything here stays on this phone. Fill in what you want; the rest can stay empty.','Todo esto se queda en este celular. Llena lo que quieras; lo demás puede quedar vacío.')}</small>
  ${field('name',L('My name','Mi nombre'),'text')}${field('goal',L('Daily calories (kcal)','Calorías al día (kcal)'),'num')}</div>
  <div class="card c-yel"><h2>${L('Money','Plata')}</h2>${field('creditName',L('Credit card name','Nombre de la tarjeta de crédito'),'text')}${field('limit',L('Monthly credit limit','Cupo mensual de crédito'),'num')}${field('debitName',L('Debit account name','Nombre de la cuenta débito'),'text')}${field('pay',L('Monthly income','Ingreso mensual'),'num')}${field('payday',L('Day it arrives (1–31)','Día en que llega (1–31)'),'num')}</div>
  <div class="card c-orange"><h2>${L('Fixed payments','Pagos fijos')}</h2>${(st.fixed||[]).map((f,i)=>`<div class="meal"><div class="row" style="margin-top:0"><input data-c="fixed" data-i="${i}" data-k="when" style="width:84px" value="${esc(f.when)}" placeholder="${L('Day','Día')}" aria-label="${L('Day or month','Día o mes')}"><input class="grow" data-c="fixed" data-i="${i}" data-k="what" value="${esc(f.what)}" placeholder="${L('What for','Para qué')}" aria-label="${L('What for','Para qué')}"></div>
  <div class="row" style="margin-bottom:0"><input class="grow" data-c="fixed" data-i="${i}" data-k="amount" inputmode="numeric" value="${esc(f.amount||'')}" placeholder="${L('Amount','Valor')}" aria-label="${L('Amount','Valor')}"><select data-c="fixed" data-i="${i}" data-k="how" aria-label="${L('Paid with','Se paga con')}">${[['','–'],['card',L('Credit','Crédito')],['debit',L('Debit','Débito')]].map(o=>`<option value="${o[0]}" ${(f.how||'')===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select><button data-a="rowdel" data-k="fixed" data-n="${i}" aria-label="${L('Remove','Quitar')}">✕</button></div></div>`).join('')}<div class="row"><button data-a="rowadd" data-k="fixed">+ ${L('Add payment','Agregar pago')}</button></div></div>
  <div class="card c-blue"><h2>${L('University','Universidad')}</h2><small>${L('Shows "Packed a snack" on class days.','Muestra "Empaqué merienda" los días de clase.')}</small><div class="row">${n.map(x=>`<button data-a="uday" data-n="${x}" class="${(st.uniDays||[]).includes(x)?'on':''}" aria-pressed="${(st.uniDays||[]).includes(x)}" aria-label="${new Date(2027,7,1+x).toLocaleDateString(loc(),{weekday:'long'})}">${wd[x]}</button>`).join('')}</div>
  ${(st.terms||[]).map((t,i)=>`<div class="row"><input class="grow" type="date" data-c="terms" data-i="${i}" data-k="a" value="${esc(t.a)}" aria-label="${L('From','Desde')}"><input class="grow" type="date" data-c="terms" data-i="${i}" data-k="b" value="${esc(t.b)}" aria-label="${L('To','Hasta')}"><button data-a="rowdel" data-k="terms" data-n="${i}" aria-label="${L('Remove','Quitar')}">✕</button></div>`).join('')}<div class="row"><button data-a="rowadd" data-k="terms">+ ${L('Add class dates','Agregar fechas de clase')}</button></div></div>
  <div class="card c-green"><h2>${L('Backup','Copia de seguridad')}</h2><small>${L('Your data lives only on this phone, so save a copy often: in Files, iCloud Drive or an email to yourself. The copy includes your photos and is not locked, so keep it private.','Tus datos viven solo en este celular, así que guarda una copia seguido: en Archivos, iCloud Drive o un correo para ti. La copia incluye tus fotos y no tiene clave, así que mantenla privada.')}</small>
  <div class="row"><button data-a="backup">${L('Save a backup','Guardar copia')}</button><label class="file">${L('Restore a backup','Restaurar copia')}<input type="file" data-restore accept=".json,application/json" aria-label="${L('Restore a backup','Restaurar copia')}"></label></div><small>${L('Last backup','Última copia')}: ${st.lastBackup?fmt(st.lastBackup):L('never','nunca')}</small></div>`}

let prepared=null;
async function backup(){
  try{if(!prepared){say(L('Preparing your backup…','Preparando tu copia…'));await queue;const photos=await readAll('photos');
      /* built in pieces so many photos do not need one giant string */
      const parts=['{"app":"planner","version":1,"data":'+JSON.stringify(D)+',"photos":{'];Object.entries(photos).forEach(([k,v],i)=>parts.push((i?',':'')+JSON.stringify(k)+':'+JSON.stringify(v)));parts.push('}}');
      prepared=new File(parts,'planner-backup-'+iso(new Date())+'.json',{type:'application/json'})}
    const f=prepared,phone=/iPhone|iPad|Android/.test(navigator.userAgent);
    if(phone&&navigator.canShare?.({files:[f]}))await navigator.share({files:[f]});
    else{const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
    prepared=null;setS('lastBackup',iso(new Date()));render();say(L('Backup created. Check that the file is where you saved it.','Copia creada. Revisa que el archivo esté donde lo guardaste.'))}
  catch(e){if(e.name==='NotAllowedError')return say(L('Your backup is ready. Tap "Save a backup" once more.','Tu copia está lista. Toca "Guardar copia" otra vez.'));
    prepared=null;say(e.name==='AbortError'?L('Backup cancelled.','Copia cancelada.'):L('Could not create the backup. Try again.','No se pudo crear la copia. Intenta de nuevo.'))}}
const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v),isDate=s=>/^\d{4}-\d\d-\d\d$/.test(s);
/* keeps only entries that look like planner data */
function cleanBackup(b){if(b?.app!=='planner'||!isObj(b.data))return null;const data={},photos={};
  for(const [k,v] of Object.entries(b.data)){if(!isObj(v))continue;
    if(k==='settings'||/^log-\d{4}-\d\d-\d\d$/.test(k)||(/^(exp|save)-[\w-]+$/.test(k)&&Number.isFinite(v.amount)&&isDate(v.date)))data[k]=v}
  for(const [k,v] of Object.entries(b.photos||{}))if(/^[\w-]+$/.test(k)&&/^data:image\/(jpeg|png|webp);base64,/.test(v))photos[k]=v;
  return {data,photos}}
async function restore(file){
  let b;try{b=cleanBackup(JSON.parse(await file.text()))}catch(e){}
  if(!b)return say(L('That is not a planner backup file.','Ese archivo no es una copia del planner.'));
  if(Object.keys(D).length&&!confirm(L('Replace everything in this planner with the backup?','¿Reemplazar todo en este planner con la copia?')))return;
  try{await write((d,p)=>{d.clear();p.clear();for(const [k,v] of Object.entries(b.data))d.put(v,k);for(const [k,v] of Object.entries(b.photos))p.put(v,k)});
    D=b.data;pics.clear();prepared=null;tab='home';scrollTo(0,0);render();say(L('Backup restored.','Copia restaurada.'))}
  catch(e){notSaved()}}

/* Safari and the Home Screen app keep separate data on iPhone, so say so before anything is typed */
const inSafari=()=>/iPhone|iPad/.test(navigator.userAgent)&&!navigator.standalone;
const installCard=()=>inSafari()?`<div style="height:10px"></div><div class="card c-lilac"><h2>${L('Install me first','Instálame primero')}</h2>${L('Tap Share, then "Add to Home Screen". Then always open the planner from its Home Screen icon: what you type here in Safari does not move there.','Toca Compartir y luego "Agregar a inicio". Después abre siempre el planner desde su ícono en la pantalla de inicio: lo que escribas aquí en Safari no se pasa allá.')}</div>`:'';

function render(){stale=false;
  document.documentElement.lang=lang();const name=S().name;
  $('head').innerHTML=`<h1>${L('Hi','Hola')}${name?', '+esc(name):''}</h1><button data-a="tab" data-n="setup" class="${tab==='setup'?'on':''}" aria-label="${L('My details and backup','Mis datos y copia')}">⚙︎</button><button data-a="lang">${lang()==='en'?'ES':'EN'}</button>`;
  $('nav').innerHTML=`<div class="seg">${[['home','Home','Inicio'],['money','Money','Plata']].map(t=>`<button data-a="tab" data-n="${t[0]}" class="${tab===t[0]?'on':''}">${L(t[1],t[2])}</button>`).join('')}</div>`;
  $('main').innerHTML=installCard()+(tab==='money'?money():tab==='setup'?setup():home());fillPhotos();
}
/* redraw soon, but never while a field is being typed in */
const typing=()=>{const a=document.activeElement;return !!a&&/^(INPUT|SELECT)$/.test(a.tagName)&&!/checkbox|file/.test(a.type)};
const soft=()=>setTimeout(()=>{if(typing())stale=true;else render()},250);
document.addEventListener('focusout',()=>setTimeout(()=>{if(stale&&!typing())render()},250));

document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b)return;const {a,k,n,id}=b.dataset;
  if(typing())document.activeElement.blur(); /* saves the field being typed in */
  if(a==='tab'){if(tab!==n)scrollTo(0,0);tab=n;history.replaceState(null,'','#'+n)}
  else if(a==='view'){view=n;if(n==='today')day=iso(new Date());month=null}
  else if(a==='move')day=add(day,+n);
  else if(a==='pick'){day=n;view='today'}
  else if(a==='month'){const x=dt((month||day.slice(0,7))+'-01');x.setMonth(x.getMonth()+ +n);month=iso(x).slice(0,7)}
  else if(a==='method')method=n;
  else if(a==='lang')setS('lang',lang()==='en'?'es':'en');
  else if(a==='check')save(day,d=>d.h[k]=b.checked);
  else if(a==='ex')save(day,d=>{d.ex=b.checked?{...d.ex,day:$('sport').value||'yes'}:{}});
  else if(a==='ex2')save(day,d=>{if(+n){d.ex.day=sport(d)||'yes';d.ex.day2=''}else delete d.ex.day2});
  else if(a==='water')save(day,d=>d.water=Math.max(0,(+d.water||0)+ +n));
  else if(a==='est')estimate(day,k);
  else if(a==='del')put(id,null);
  else if(a==='back')put(id,{...D[id],back:true,backAt:Date.now()});
  else if(a==='bal'){const v=$('bal').value.trim();if(v)setS('debit',{amount:num(v),date:iso(new Date()),at:Date.now()})}
  else if(a==='exp'){const v=num($('amt').value);if(!v)return say(L('Type the amount first.','Escribe primero el valor.'));
    if(method==='savings'&&v>savings())return say(L('Your savings only have ','Tus ahorros solo tienen ')+cop(savings()));
    if(put('exp-'+uid('e'),{amount:v,cat:k,method,date:iso(new Date()),at:Date.now()})){draft='';say(L('Saved ','Guardado ')+cop(v))}}
  else if(a==='save'){const v=num($('sav').value);if(v)put('save-'+uid('s'),{amount:v,date:iso(new Date()),at:Date.now()})}
  else if(a==='rowadd')setS(k,[...(S()[k]||[]),{}]);
  else if(a==='rowdel')setS(k,(S()[k]||[]).filter((_,i)=>i!==+n));
  else if(a==='uday'){const u=S().uniDays||[];setS('uniDays',u.includes(+n)?u.filter(x=>x!==+n):[...u,+n])}
  else if(a==='backup'){backup();return}
  render();
});
document.addEventListener('input',e=>{if(e.target.id==='amt')draft=e.target.value});
/* text fields save without redrawing, so the next tap is never lost */
document.addEventListener('change',e=>{const f=e.target,{c,k,i}=f.dataset;
  if(f.dataset.photo!==undefined){if(f.files[0]&&ready)addPhoto(f.files[0],f.dataset.photo);return}
  if(f.dataset.restore!==undefined){if(f.files[0]&&ready)restore(f.files[0]);f.value='';return}
  if(!c)return;const s=day;
  if(c==='meal'){const t=f.value;if(dd(s).m[k]?.t===t)return;delete notes[photoKey(s,k)];
    /* calories typed by hand are kept; otherwise work them out from the new text */
    save(s,d=>{const m=d.m[k]||{};d.m[k]={...m,t,k:m.own?m.k:0}});
    if(t.trim()&&!dd(s).m[k].own){estimate(s,k);const box=$('k_'+k);if(box&&box!==document.activeElement)box.value=dd(s).m[k].k||''}
    soft()}
  else if(c==='kcal'){const v=num(f.value);delete notes[photoKey(s,k)];save(s,d=>d.m[k]={...d.m[k],k:v,own:v>0});soft()}
  else if(c==='top')save(s,d=>d.top[+i]=f.value);
  else if(c==='joy')save(s,d=>d.joy=f.value);
  else if(c==='ex'){save(s,d=>{if(k==='day2'){d.ex.day2=f.value;if(f.value&&!d.ex.day)d.ex.day='yes'}else if(f.value)d.ex.day=f.value;else if(d.ex.day2!==undefined)d.ex.day='yes';else d.ex={}});setTimeout(render,0)}
  else if(c==='weekLimit'){setS('weekLimit',num(f.value));soft()}
  else if(c==='set'){const v=f.dataset.t==='num'?num(f.value):f.value.trim(),st={...S()};
    /* a new income only counts from today, so past paydays keep the old amount */
    if((k==='pay'||k==='payday')&&st.debit)st.debit={amount:debit(),date:iso(new Date()),at:Date.now()};
    st[k]=k==='payday'?Math.min(31,v):v;put('settings',st);soft()}
  else if(c==='fixed'||c==='terms'){const rows=structuredClone(S()[c]||[]);if(!rows[+i])return;rows[+i][k]=k==='amount'?num(f.value):f.value;setS(c,rows)}
});
/* leaving the app saves the field being typed in; coming back on a new day moves to today */
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(typing())document.activeElement.blur();return}
  const now=iso(new Date());if(now!==lastToday){if(day===lastToday)day=now;lastToday=now;render()}});
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(h==='money'||h==='home'){tab=h;render()}});
if(location.hash==='#money')tab='money';
render();boot();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
