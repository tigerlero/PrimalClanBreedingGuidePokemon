(()=>{
  const search=document.getElementById('updateSearch');
  const list=document.getElementById('updateFaq');
  const meta=document.getElementById('historyMeta');
  const menuButton=document.getElementById('mobileMenuBtn');
  const sideBar=document.getElementById('sidebar');
  const backdrop=document.getElementById('mobileBackdrop');
  function setMenu(open){
    sideBar?.classList.toggle('open',open);backdrop?.classList.toggle('visible',open);
    document.body.classList.toggle('menu-open',open);menuButton?.setAttribute('aria-expanded',String(open));
    if(backdrop)backdrop.setAttribute('aria-hidden',String(!open));
    if(menuButton)menuButton.textContent=open?'×':'☰';
  }
  menuButton?.addEventListener('click',()=>setMenu(!sideBar?.classList.contains('open')));
  backdrop?.addEventListener('click',()=>setMenu(false));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
  document.querySelectorAll('.side-nav a[data-page="rules"]').forEach(a=>{a.classList.add('active');const group=a.closest('.nav-group');if(group)group.open=true;});
  document.querySelectorAll('.side-nav a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
  const norm=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('el');
  function renderArchive(data){
      const versions=data.versions||[];
      const cmpVersion=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);for(let i=0;i<Math.max(pa.length,pb.length);i++){if((pa[i]||0)!==(pb[i]||0))return (pa[i]||0)-(pb[i]||0)}return 0};
      let seenVersion=null;try{seenVersion=localStorage.getItem('primal-seen-version')}catch{}
      const freshCount=seenVersion?versions.filter(v=>cmpVersion(v.v,seenVersion)>0).length:0;
      function render(){
        const q=norm(search.value),fragment=document.createDocumentFragment();let matches=0;
        versions.forEach(release=>{
          const notes=release.gr?.length?release.gr:(release.en||[]);
          const filtered=notes.map((answer,index)=>({answer,index})).filter(x=>!q||norm(`${release.v} ${release.d} ${x.answer}`).includes(q));
          if(!filtered.length)return;
          matches+=filtered.length;
          const group=document.createElement('details');group.className='release-group';
          if(q)group.open=true;
          const summary=document.createElement('summary');summary.textContent=`Έκδοση ${release.v}${release.d?` · ${release.d}`:''} · ${filtered.length} αλλαγές${seenVersion&&cmpVersion(release.v,seenVersion)>0?' · 🆕':''}`;
          group.append(summary);
          filtered.forEach(({answer,index})=>{
            const qa=document.createElement('details');qa.className='update-qa';
            const question=document.createElement('summary');question.textContent=`Ερώτηση: Τι άλλαξε στην έκδοση ${release.v} (σημείωση ${index+1});`;
            const reply=document.createElement('p');reply.className='update-answer';
            const label=document.createElement('b');label.textContent='Απάντηση: ';
            reply.append(label,document.createTextNode(answer));qa.append(question,reply);group.append(qa);
          });
          fragment.append(group);
        });
        list.replaceChildren(fragment);
        meta.textContent=`Τελευταία επίσημη έκδοση: ${data.latest} · ${versions.length} εκδόσεις · ${matches} σημειώσεις${q?' που ταιριάζουν':''}. Τοπικό αντίγραφο ενημερώσεων: ${data.retrieved}.${seenVersion&&freshCount?` 🆕 ${freshCount} νέ${freshCount===1?'η έκδοση':'ες εκδόσεις'} από την τελευταία επίσκεψή σου (${seenVersion}).`:''}`;
        try{localStorage.setItem('primal-seen-version',data.latest)}catch{}
      }
      search.addEventListener('input',render);render();
  }
  if(window.EMPIRE_TRAINERS_UPDATES)renderArchive(window.EMPIRE_TRAINERS_UPDATES);
  else fetch('data/empire-trainers-updates.json')
    .then(r=>{if(!r.ok)throw new Error(`HTTP ${r.status}`);return r.json()})
    .then(renderArchive)
    .catch(error=>{meta.textContent=`Δεν φορτώθηκε το τοπικό αρχείο ενημερώσεων: ${error.message}.`;});
})();

(()=>{
  const LABELS={boss:'Route Boss',dexp:'Διπλό EXP',bug:'Διαγωνισμός Εντόμων',fish:'Διαγωνισμός Ψαρέματος',lms:'Last Man Standing',kop:'Ο Βασιλιάς του Plateau',rare:'Πιάσε τα Starters!',tour:'Τουρνουά PvP',ctf:'Capture the Flag (Σημαία)',duo:'Τουρνουά 2v2'};
  const scheduleDay=(S,dow)=>{const m=S.days.filter(x=>x.dow===dow);if(m.length<=1)return m[0];const now=new Date();const mo=new Date(now);mo.setHours(0,0,0,0);mo.setDate(mo.getDate()-((mo.getDay()+6)%7));let p=0;if(Array.isArray(S.ref)&&S.ref.length===3){const r=new Date(S.ref[0],S.ref[1]-1,S.ref[2]);p=((Math.round((mo-r)/6048e5)%2)+2)%2}return m[Math.min(p,m.length-1)]};
  const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const toMin=t=>{const[a,b]=t.split(':').map(Number);return a*60+b};
  const hhmm=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  const root=document.getElementById('todayNextEvents');
  const S=window.EVENT_SCHEDULE;
  if(!root||!S)return;
  const now=new Date(),dow=now.getDay();
  const mm=now.getHours()*60+now.getMinutes();
  const fmtDate=off=>{const d=new Date(now);d.setDate(d.getDate()+off);return d.toLocaleDateString('el-GR',{weekday:'short',day:'2-digit',month:'2-digit'})};
  const day=scheduleDay(S,dow);
  const today=day?day.ev.slice().sort((a,b)=>toMin(a.s)-toMin(b.s)):[];
  const next5=[];let idx=dow,off=0;
  while(next5.length<5&&off<8){
    const d2=scheduleDay(S,idx);
    if(d2)for(const ev of d2.ev.slice().sort((a,b)=>toMin(a.s)-toMin(b.s))){
      if(off===0&&toMin(ev.s)<=mm)continue;
      if(next5.length>=5)break;
      next5.push({...ev,when:fmtDate(off)+' '+ev.s});
    }
    idx=(idx+1)%7;off++;
  }
  const li=ev=>'<li><b>'+hhmm(toMin(ev.s))+(ev.e?'–'+hhmm(toMin(ev.e)):'')+'</b> '+esc(ev.label)+(ev.name&&LABELS[ev.k]!==ev.name?' <small class="muted">('+esc(ev.name)+')</small>':'')+'</li>';
  const todayHtml=today.length?'<h4>📅 Σήμερα ('+fmtDate(0)+')</h4><ul class="today-ev-list">'+today.map(ev=>{
    const st=toMin(ev.s),en=ev.e?toMin(ev.e):st+30;
    const cls=mm>=en?' class="past"':mm>=st?' class="live"':'';
    return '<li'+cls+'>'+li(ev).slice(4).replace('</li>','')+(mm>=st&&mm<en?' <span class="tag">ΤΩΡΑ</span>':'')+'</li>';
  }).join('')+'</ul>':'<p class="muted">Σήμερα δεν υπάρχει προγραμματισμένο event.</p>';
  const nextHtml=next5.length?'<h4>⏭️ Επόμενα 5</h4><ul class="today-ev-list">'+next5.map(li).join('')+'</ul>':'';
  const up=window.EMPIRE_TRAINERS_UPDATES;
  const upHtml=up?'<h4>🆕 Τελευταίες εκδόσεις <small class="muted">(έλεγχος '+up.retrieved+')</small></h4><ul class="today-ev-list">'+up.versions.slice(0,3).map(v=>'<li><b>v'+v.v+'</b> <small class="muted">'+(v.d||'')+'</small><br><small class="muted">'+esc((v.gr&&v.gr[0]||'').slice(0,110))+'</small></li>').join('')+'</ul><p class="muted"><small>Το πλήρες αρχείο είναι πιο κάτω — και νέες εκδόσεις τσεκάρονται αυτόματα από το watchdog κάθε 6 ώρες.</small></p>':'';
  root.innerHTML=todayHtml+nextHtml+upHtml;
})();
