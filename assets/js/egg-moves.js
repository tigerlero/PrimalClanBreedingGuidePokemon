(()=>{
  const reference=window.POKEMON_REFERENCE;
  const select=document.getElementById('eggMovePokemon');
  const role=document.getElementById('eggMoveRole');
  const status=document.getElementById('eggMoveStatus');
  const results=document.getElementById('eggMoveResults');
  const pretty=s=>(s||'').split('-').map(x=>x==='mr'?'Mr.':x==='mime'?'Mime':x==='farfetchd'?"Farfetch'd":x.charAt(0).toUpperCase()+x.slice(1)).join(' ');
  const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const menuButton=document.getElementById('mobileMenuBtn'),sidebar=document.getElementById('sidebar'),backdrop=document.getElementById('mobileBackdrop');
  function setMenu(open){sidebar?.classList.toggle('open',open);backdrop?.classList.toggle('visible',open);document.body.classList.toggle('menu-open',open);menuButton?.setAttribute('aria-expanded',String(open));if(backdrop)backdrop.setAttribute('aria-hidden',String(!open));if(menuButton)menuButton.textContent=open?'×':'☰'}
  menuButton?.addEventListener('click',()=>setMenu(!sidebar?.classList.contains('open')));backdrop?.addEventListener('click',()=>setMenu(false));document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
  document.querySelectorAll('.side-nav a').forEach(a=>{if(a.dataset.page==='egg-moves'){a.classList.add('active');const group=a.closest('.nav-group');if(group)group.open=true}a.addEventListener('click',()=>setMenu(false))});
  function roleTags(move,types){
    const tags=[];
    if(move.priority>0)tags.push('Προτεραιότητα');
    if(move.damageClass==='status')tags.push('Υποστήριξη / status');
    else if(move.power)tags.push(move.power>=80?'Δυνατή επίθεση':'Ζημιά');
    if(types.includes(move.type))tags.push('STAB');else if(move.damageClass!=='status')tags.push('Κάλυψη τύπου');
    return tags;
  }
  function render(moves,types){
    const filtered=moves.filter(move=>role.value==='all'||(role.value==='priority'&&move.priority>0)||(role.value==='damage'&&move.damageClass!=='status')||(role.value==='utility'&&move.damageClass==='status'));
    if(!filtered.length){results.innerHTML='<div class="callout">Δεν βρέθηκαν Egg Moves για αυτό το φίλτρο.</div>';return}
    results.innerHTML=filtered.map(move=>`<article class="egg-move-card"><div class="egg-move-card-head"><h3>${escapeHtml(pretty(move.name))}</h3><span class="tag">${escapeHtml(pretty(move.type))}</span><span class="tag">${escapeHtml(pretty(move.damageClass))}</span></div><div class="egg-move-tags">${roleTags(move,types).map(tag=>`<span class="egg-example">${escapeHtml(tag)}</span>`).join('')}</div><p><b>Ισχύς:</b> ${move.power??'—'} · <b>Ακρίβεια:</b> ${move.accuracy??'—'} · <b>Priority:</b> ${move.priority>0?`+${move.priority}`:move.priority}</p><p class="muted"><b>ΕΛ:</b> ${escapeHtml(move.grShort||'Δεν υπάρχει ελληνική περιγραφή.')}${move.mmoNoteEl?` ${escapeHtml(move.mmoNoteEl)}`:''}<br><b>EN:</b> ${escapeHtml(move.short||'Description unavailable.')}${move.mmoNote?` ${escapeHtml(move.mmoNote)}`:''}</p></article>`).join('');
  }
  let currentMoves=[],currentTypes=[];
  role.addEventListener('change',()=>render(currentMoves,currentTypes));
  select.addEventListener('change',()=>{
    const id=Number(select.value),pokemon=reference?.pokemon?.[id-1];if(!pokemon)return;
    currentTypes=pokemon.types;
    currentMoves=pokemon.moves.filter(entry=>entry.methods.includes('egg')).map(entry=>{
      const move=reference.moves[entry.name];return move?{name:entry.name,type:move.type,damageClass:move.damageClass,power:move.power,accuracy:move.accuracy,priority:move.priority||0,short:move.short,grShort:move.grShort,mmoNote:move.mmoNote||'',mmoNoteEl:move.mmoNoteEl||''}:null;
    }).filter(Boolean).sort((a,b)=>b.priority-a.priority||(b.power||0)-(a.power||0)||a.name.localeCompare(b.name));
    status.textContent=`#${String(id).padStart(3,'0')} ${pretty(pokemon.name)} · ${currentMoves.length} Egg Move references από HeartGold/SoulSilver (Gen IV). Το MMO learnset επιβεβαιώνεται στο in-game Dex.`;
    render(currentMoves,currentTypes);
  });
  if(!reference?.pokemon?.length){status.textContent='Δεν φορτώθηκε το offline Pokémon reference.';return}
  const breedable=reference.pokemon.filter(p=>p.id<=493&&!p.eggGroups.some(group=>['no-eggs','no-eggs-discovered','undiscovered'].includes(group)));
  select.innerHTML='<option value="">Επίλεξε Pokémon…</option>'+breedable.map(p=>`<option value="${p.id}">#${String(p.id).padStart(3,'0')} ${pretty(p.name)}</option>`).join('');
  status.textContent=`${breedable.length} breedable entries · National Dex 001–493 · offline HGSS reference.`;
  const requested=Number(new URLSearchParams(location.search).get('pokemon'));if(requested>=1&&requested<=493){select.value=String(requested);if(select.value)select.dispatchEvent(new Event('change'))}
})();
