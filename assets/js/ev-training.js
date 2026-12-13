(()=>{
  const data=window.EV_YIELDS?.pokemon||[];
  const statNames=window.EV_YIELDS?.statOrder||['HP','Atk','Def','SpA','SpD','Spe'];
  const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const $=id=>document.getElementById(id);

  // Mobile menu + active nav item (same pattern as the other standalone pages).
  const menuButton=$('mobileMenuBtn'),sidebar=$('sidebar'),backdrop=$('mobileBackdrop');
  function setMenu(open){sidebar?.classList.toggle('open',open);backdrop?.classList.toggle('visible',open);document.body.classList.toggle('menu-open',open);menuButton?.setAttribute('aria-expanded',String(open));if(backdrop)backdrop.setAttribute('aria-hidden',String(!open));if(menuButton)menuButton.textContent=open?'×':'☰'}
  menuButton?.addEventListener('click',()=>setMenu(!sidebar?.classList.contains('open')));
  backdrop?.addEventListener('click',()=>setMenu(false));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
  document.querySelectorAll('.side-nav a').forEach(a=>{if(a.dataset.page==='ev'){a.classList.add('active');const group=a.closest('.nav-group');if(group)group.open=true}a.addEventListener('click',()=>setMenu(false))});

  const dex=id=>`#${String(id).padStart(3,'0')}`;

  /* ---- EV yield database (all 493) ---- */
  const dbList=$('evDbList'),dbSearch=$('evDbSearch'),dbStat=$('evDbStat'),dbSort=$('evDbSort'),dbCount=$('evDbCount');
  const normalize=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('el').trim();
  function renderDb(){
    const q=normalize(dbSearch.value),stat=Number(dbStat.value),sort=dbSort.value;
    let rows=data.filter(p=>!stat||p.ev[stat-1]>0);
    if(q)rows=rows.filter(p=>normalize(p.n).includes(q)||String(p.id)===q||dex(p.id).includes(q));
    if(sort==='yield')rows=rows.slice().sort((a,b)=>(b.ev[stat-1]||Math.max(...b.ev))-(a.ev[stat-1]||Math.max(...a.ev))||a.id-b.id);
    else rows=rows.slice().sort((a,b)=>a.id-b.id);
    dbCount.textContent=`${rows.length} Pokémon`;
    dbList.innerHTML=rows.map(p=>{
      const chips=p.ev.map((v,i)=>v?`<span class="ev-yield">+${v} ${statNames[i]}</span>`:'').join('');
      return `<a class="ev-chip" href="egg-moves.html?pokemon=${p.id}" title="Δες Egg Moves"><span>${dex(p.id)}</span><b>${escapeHtml(p.n)}</b><span class="ev-chip-yields">${chips}</span></a>`;
    }).join('')||'<div class="muted">Δεν βρέθηκε Pokémon.</div>';
  }
  dbSearch?.addEventListener('input',renderDb);
  dbStat?.addEventListener('change',renderDb);
  dbSort?.addEventListener('change',renderDb);

  /* ---- EV calculator & tracker ---- */
  const storeKey='primal-ev-tracker';
  const state=statNames.map(()=>({vitamins:0,battles:0,base:1,macho:false,pokerus:false,power:false}));
  try{const saved=JSON.parse(sessionStorage.getItem(storeKey)||'null');if(Array.isArray(saved))saved.slice(0,6).forEach((row,i)=>{if(row)Object.assign(state[i],row)})}catch{}
  const save=()=>{try{sessionStorage.setItem(storeKey,JSON.stringify(state))}catch{}};
  const root=$('evCalcRows');
  root.innerHTML=state.map((row,i)=>`<div class="ev-stat-row" data-stat="${i}">
    <div class="ev-stat-name">${statNames[i]}</div>
    <label>Βιταμίνες (×10 EV, έως 100)<input type="number" min="0" max="10" step="1" data-vit="${i}" value="${row.vitamins}"></label>
    <label>Base EV ανά νίκη<select data-base="${i}">${[1,2,3].map(v=>`<option value="${v}" ${row.base===v?'selected':''}>${v} EV</option>`).join('')}</select></label>
    <label>Μάχες<input type="number" min="0" step="1" data-battles="${i}" value="${row.battles}"></label>
    <label><input type="checkbox" data-macho="${i}" ${row.macho?'checked':''}> Macho Brace ×2</label>
    <label><input type="checkbox" data-pokerus="${i}" ${row.pokerus?'checked':''}> Pokérus ×2</label>
    <label><input type="checkbox" data-power="${i}" ${row.power?'checked':''}> Power item +4</label>
    <div class="ev-stat-out"><span class="ev-ev">0</span><div class="ev-bar"><div class="ev-fill"></div></div><small class="ev-note muted"></small></div>
  </div>`).join('');
  function evFor(row){
    const perKO=(row.base+(row.power?4:0))*(row.macho?2:1)*(row.pokerus?2:1);
    return Math.min(Math.min(row.vitamins,10)*10+row.battles*perKO,255);
  }
  function refresh(){
    let total=0;
    state.forEach((row,i)=>{
      const ev=evFor(row);total+=ev;
      const box=root.querySelector(`[data-stat="${i}"]`);
      box.querySelector('.ev-ev').textContent=`${ev} EV`;
      const fill=box.querySelector('.ev-fill');fill.style.width=`${Math.min(100,ev/255*100)}%`;
      fill.classList.toggle('full',ev>=252);
      const over=Math.max(0,ev-252);
      box.querySelector('.ev-note').textContent=ev>=252?(over?`${over} EV πάνω από το χρήσιμο 252 — σπαταλημένα`:'Στόχος 252 επιτεύχθηκε'):`απομένουν ${252-ev} EV για 252`;
    });
    const left=Math.max(0,510-total);
    $('evTotal').innerHTML=`<div><b>${total}</b>συνολικά EV (max 510)</div><div><b>${left===0?'✓':left}</b>${left===0?'όλα μοιρασμένα':'EV που απομένουν'}</div>`;
    save();
  }
  root.addEventListener('input',e=>{
    const t=e.target,i=Number(t.dataset.vit??t.dataset.battles??t.dataset.base??t.dataset.macho??t.dataset.pokerus??t.dataset.power);
    if(Number.isNaN(i)||!state[i])return;
    const row=state[i];
    if(t.dataset.vit!==undefined)row.vitamins=Math.max(0,Math.min(10,Math.round(Number(t.value)||0)));
    if(t.dataset.battles!==undefined)row.battles=Math.max(0,Math.round(Number(t.value)||0));
    if(t.dataset.base!==undefined)row.base=Number(t.value)||1;
    if(t.dataset.macho!==undefined)row.macho=t.checked;
    if(t.dataset.pokerus!==undefined)row.pokerus=t.checked;
    if(t.dataset.power!==undefined)row.power=t.checked;
    if(t.dataset.vit!==undefined)t.value=row.vitamins;
    if(t.dataset.battles!==undefined)t.value=row.battles;
    refresh();
  });
  $('evReset')?.addEventListener('click',()=>{
    state.forEach(row=>{row.vitamins=0;row.battles=0;row.base=1;row.macho=false;row.pokerus=false;row.power=false});
    root.querySelectorAll('[data-vit]').forEach(el=>el.value=0);
    root.querySelectorAll('[data-battles]').forEach(el=>el.value=0);
    root.querySelectorAll('[data-base]').forEach(el=>el.value='1');
    root.querySelectorAll('[type=checkbox]').forEach(el=>el.checked=false);
    refresh();
  });
  refresh();
  if(dbSearch)renderDb();
})();
