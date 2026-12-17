/* Shared widgets — install PWA, event reminders, desktop banner, profile backup.
   Loaded by EVERY page (twin pages + standalone shells). app.js skips its own
   copies when this file is present (window.__SHARED_WIDGETS guard). */
if(!window.__SHARED_WIDGETS){
window.__SHARED_WIDGETS=true;
const $=id=>document.getElementById(id);

let installPromptEvent=null;

function initInstallApp(){
  const btn=$('installAppBtn');if(!btn)return;
  const standalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  if(standalone||localStorage.getItem('primal-install-dismissed')==='1'){btn.hidden=true;return}
  const show=()=>{btn.hidden=false};
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPromptEvent=e;show()});
  window.addEventListener('appinstalled',()=>{btn.hidden=true;installPromptEvent=null});
  // No beforeinstallprompt (iOS/Firefox): still offer manual instructions after a moment.
  setTimeout(show,2500);
  btn.addEventListener('click',async()=>{
    if(installPromptEvent){installPromptEvent.prompt();const {outcome}=await installPromptEvent.userChoice.catch(()=>({outcome:'dismissed'}));if(outcome==='accepted')btn.hidden=true;return}
    const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    openInstallModal(isIOS);
  });
}

function openInstallModal(isIOS){
  document.getElementById('installModal')?.remove();
  const m=document.createElement('div');m.id='installModal';m.className='install-modal-backdrop';
  m.innerHTML=`<div class="install-modal" role="dialog" aria-label="Εγκατάσταση εφαρμογής">
    <button type="button" class="install-close" aria-label="Κλείσιμο">×</button>
    <h3>📲 Εγκατάσταση ως εφαρμογή</h3>
    <p>Το Breeding Compendium γίνεται app στο κινητό σου — πλήρης οθόνη, offline δεδομένα, εικονίδιο στην οθόνη αρχικής.</p>
    ${isIOS?`<ol><li>Πάτα το κουμπί <b>Κοινοποίηση</b> ⎋ (τετραγωνάκι με βέλος) της Safari</li><li>Σκρόλαρε και διάλεξε <b>«Προσθήκη στην Οθόνη Αρχικής»</b></li><li>Πάτα <b>Προσθήκη</b> — τέλος!</li></ol>`:`<ol><li>Άνοιξε το μενού του browser (⋮ ή ☰)</li><li>Διάλεξε <b>«Εγκατάσταση εφαρμογής»</b> ή <b>«Προσθήκη στην Οθόνη Αρχικής»</b></li><li>Επιβεβαίωσε — τέλος!</li></ol>`}
    <p class="muted">Tip: μετά την εγκατάσταση ανοίγει κατευθείαν σαν app — ιδανικό για τα Route Boss και τα events.</p>
  </div>`;
  m.addEventListener('click',e=>{if(e.target===m||e.target.classList.contains('install-close'))m.remove()});
  document.body.append(m);
}

function showInstallInstructions(){openInstallModal(false)}

const EVENT_LABELS={boss:'Route Boss',dexp:'Διπλό EXP',bug:'Διαγωνισμός Εντόμων',fish:'Διαγωνισμός Ψαρέματος',lms:'Last Man Standing',kop:'Ο Βασιλιάς του Plateau',rare:'Πιάσε τα Starters!',tour:'Τουρνουά PvP',ctf:'Capture the Flag (Σημαία)',duo:'Τουρνουά 2v2'};

function scheduleDay(S,dow){
  const matches=S.days.filter(x=>x.dow===dow);
  if(matches.length<=1)return matches[0];
  // two-week rotation (LMS week vs 2v2 week) anchored at S.ref = Monday of rotation week A
  const now=new Date();
  const monday=new Date(now);monday.setHours(0,0,0,0);monday.setDate(monday.getDate()-((monday.getDay()+6)%7));
  let parity=0;
  if(Array.isArray(S.ref)&&S.ref.length===3){
    const ref=new Date(S.ref[0],S.ref[1]-1,S.ref[2]);
    parity=Math.round((monday-ref)/6048e5);
    parity=((parity%2)+2)%2;
  }
  return matches[Math.min(parity,matches.length-1)];
}
function todaysEvents(){
  const S=window.EVENT_SCHEDULE;if(!S)return[];
  const now=new Date();const dow=now.getDay();
  const day=scheduleDay(S,dow);if(!day)return[];
  const mm=now.getHours()*60+now.getMinutes();
  const toMin=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
  return day.ev.map(e=>({...e,start:toMin(e.s),end:e.e?toMin(e.e):null})).filter(e=>e.start>=mm&&e.start-mm<=240)
    .sort((a,b)=>a.start-b.start);
}

function hhmm(min){return String(Math.floor(min/60)%24).padStart(2,'0')+':'+String(min%60).padStart(2,'0')}

function showEventToast(title,body){
  const wrap=document.getElementById('eventToasts')||(()=>{const w=document.createElement('div');w.id='eventToasts';w.className='event-toast-wrap';document.body.append(w);return w})();
  const el=document.createElement('div');el.className='event-toast';
  el.innerHTML='<b>'+poolEsc(title)+'</b><span>'+poolEsc(body)+'</span>';
  el.addEventListener('click',()=>{location.href='empire-trainers.html#event-schedule';el.remove()});
  wrap.append(el);
  setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),400)},14000);
  while(wrap.children.length>3)wrap.firstChild.remove();
}

function fireEventAlert(ev,minutesLeft){
  const when=minutesLeft===0?'Ξεκινά ΤΩΡΑ ('+ev.s+')':'σε '+minutesLeft+' λεπτά ('+ev.s+')';
  const body=(ev.name&&EVENT_LABELS[ev.k]!==ev.name?ev.name+' · ':'')+when+(ev.where?' · '+ev.where:'');
  showEventToast('⏰ '+ev.label,body);
  try{if('Notification'in window&&Notification.permission==='granted')new Notification('⏰ '+ev.label+' — Project Empire',{body,tag:'pe-'+ev.k+'-'+ev.s+'-'+minutesLeft})}catch{}
}

function checkEventAlerts(){
  const now=new Date();const key=now.toISOString().slice(0,13); // hour bucket
  const fired=JSON.parse(sessionStorage.getItem('pe-fired-alerts')||'{}');
  for(const ev of todaysEvents()){
    const mm=now.getHours()*60+now.getMinutes();
    const left=ev.start-mm;
    for(const m of [15,0]){
      if(left!==m)continue;
      const k=key+'|'+ev.k+'|'+ev.s+'|'+m;
      if(!fired[k]){fired[k]=1;sessionStorage.setItem('pe-fired-alerts',JSON.stringify(fired));fireEventAlert(ev,m)}
    }
  }
  // update bell label with next event
  const bell=$('notifBellBtn');
  if(bell&&window.EVENT_SCHEDULE){
    const evs=todaysEvents();
    const mm=now.getHours()*60+now.getMinutes();
    const next=evs.find(e=>e.start>=mm);
    const perm='Notification'in window?Notification.permission:'unsupported';
    bell.hidden=false;
    bell.textContent=next?('🔔 Επόμενο: '+next.label+' '+hhmm(next.start)):'🔔 Κανένα event σύντομα';
    bell.title=perm==='granted'?'Οι ειδοποιήσεις browser είναι ενεργές':'Κλικ για άδεια ειδοποιήσεων browser';
  }
}

function initEventReminders(){
  if(!window.EVENT_SCHEDULE)return;
  const bell=$('notifBellBtn');
  if(bell)bell.addEventListener('click',async()=>{
    if(!('Notification'in window)){showEventToast('🔔 Ειδοποιήσεις','Ο browser σου δεν υποστηρίζει Notifications — τα in-page pop-ups δουλεύουν κανονικά.');return}
    let perm=Notification.permission;
    if(perm==='default')perm=await Notification.requestPermission();
    showEventToast(perm==='granted'?'✅ Ειδοποιήσεις ενεργές':'🔔 Άδεια: '+perm,perm==='granted'?'Θα χτυπούν 15 λεπτά πριν από κάθε event και στην ώρα του.':'Δεν δόθηκε άδεια — τα in-page pop-ups συνεχίζουν.');
    checkEventAlerts();
  });
  checkEventAlerts();
  setInterval(checkEventAlerts,20000);
  // Try live schedule refresh (works only if the official site adds CORS headers; bundled data is the fallback)
  setTimeout(()=>{
    const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),4000);
    fetch('https://empiretrainers.com/wiki/data/daily.json',{signal:ctl.signal}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{
      if(!d||!Array.isArray(d.base))return;
      const tx=d.tx||{},t=i=>(tx[String(i)]||{}).el||'?';
      const KL={boss:'Route Boss',dexp:'Διπλό EXP',bug:'Διαγωνισμός Εντόμων',fish:'Διαγωνισμός Ψαρέματος',lms:'Last Man Standing',kop:'Ο Βασιλιάς του Plateau',rare:'Πιάσε τα Starters!',tour:'Τουρνουά PvP'};
      window.EVENT_SCHEDULE={tz:'Ελλάδα',note:(d.note||{}).el||'',days:d.base.map(day=>({dow:day.dow,ev:(day.ev||[]).map(ev=>({k:ev.k,label:KL[ev.k]||ev.k,s:ev.s,e:ev.e||'',name:t(ev.n),where:t(ev.w),reg:ev.reg||''}))}))};
      if($('todayNextEvents'))renderTodayNextEvents();
      checkEventAlerts();
    }).catch(()=>{}).finally(()=>clearTimeout(to));
  },2500);
}

function initDesktopBanner(){
  const DISMISS='primal-desktop-banner-dismissed';
  const show=()=>{
    if(localStorage.getItem(DISMISS)&&Date.now()-Number(localStorage.getItem(DISMISS))<7*864e5)return;
    if(document.getElementById('desktopBanner'))return;
    const b=document.createElement('div');b.id='desktopBanner';b.className='desktop-banner';
    b.innerHTML='<div><b>📲 Εγκατάστασέ το σαν εφαρμογή στο PC</b><span>Πλήρης οθόνη, offline δεδομένα, εικονίδιο στο taskbar</span></div>';
    const install=document.createElement('button');install.type='button';install.className='action-btn';install.textContent='Εγκατάσταση';
    const close=document.createElement('button');close.type='button';close.className='desktop-banner-close';close.textContent='×';close.setAttribute('aria-label','Κλείσιμο');
    install.addEventListener('click',()=>{
      if(installPromptEvent){installPromptEvent.prompt();installPromptEvent.userChoice.then(()=>{b.remove()}).catch(()=>{})}
      else showInstallInstructions();
    });
    close.addEventListener('click',()=>{try{localStorage.setItem(DISMISS,String(Date.now()))}catch{}b.remove()});
    b.append(install,close);document.body.append(b);
  };
  window.addEventListener('beforeinstallprompt',()=>setTimeout(show,4000));
  // fallback: show after 20s on desktop for browsers without the event (manual path)
  setTimeout(()=>{if(!document.getElementById('desktopBanner')&&window.matchMedia('(min-width: 901px)').matches&&!window.matchMedia('(display-mode: standalone)').matches&&!navigator.standalone)show()},20000);
}

function BACKUP_KEYS(){return ['primal-breeding-plan-steps','primal-breeding-plan-parents','primal-clan-journal','primal-pvp-team','primal-my-trainer','primal-seen-version','primal-ev-tracker']}

function initProfileBackup(){
  const ex=$('backupExportBtn'),im=$('backupImportBtn'),file=$('backupFileInput');
  if(!ex||!im||!file)return;
  const hasData=BACKUP_KEYS().some(k=>{try{return localStorage.getItem(k)||sessionStorage.getItem(k)}catch{return null}});
  if(hasData)im.hidden=false;
  ex.addEventListener('click',()=>{
    const data={app:'primal-order-breeding-compendium',version:1,exported:new Date().toISOString(),data:{}};
    for(const k of BACKUP_KEYS()){
      let v=null;
      try{v=localStorage.getItem(k)||sessionStorage.getItem(k)}catch{}
      if(v!==null)data.data[k]=v;
    }
    if(!Object.keys(data.data).length){showEventToast('💾 Backup','Δεν υπάρχουν αποθηκευμένα δεδομένα ακόμα.');return}
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);
    a.download='primal-order-backup-'+new Date().toISOString().slice(0,10)+'.json';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    showEventToast('💾 Backup','Κατέβηκε το αρχείο backup — φύλαξέ το ή στείλε το στον νέο σου συσκευή.');
  });
  im.addEventListener('click',()=>file.click());
  file.addEventListener('change',()=>{
    const f=file.files[0];if(!f)return;
    const reader=new FileReader();
    reader.onload=()=>{
      try{
        const parsed=JSON.parse(reader.result);
        if(parsed.app!=='primal-order-breeding-compendium'||!parsed.data)throw new Error('μη αναγνωρίσιμο αρχείο');
        let applied=0;
        for(const [k,v] of Object.entries(parsed.data)){
          if(!BACKUP_KEYS().includes(k))continue;
          try{localStorage.setItem(k,v);applied++}catch{}
        }
        if(!applied)throw new Error('κανένα έγκυρο δεδομένο');
        if(confirm('Επαναφέρθηκαν '+applied+' κατηγορίες δεδομένων.\n\nOK: Φόρτωση ξανά της σελίδας για να ενεργοποιηθούν\nCancel: Άκυρο'))location.reload();
      }catch(e){showEventToast('↩️ Επαναφορά','Σφάλμα: '+e.message)}
      file.value='';
    };
    reader.readAsText(f);
  });
}

initInstallApp();
initEventReminders();
initDesktopBanner();
initProfileBackup();
}