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
