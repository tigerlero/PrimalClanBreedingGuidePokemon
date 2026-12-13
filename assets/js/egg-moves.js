(()=>{
  const reference=window.POKEMON_REFERENCE;
  const select=document.getElementById('eggMovePokemon');
  const role=document.getElementById('eggMoveRole');
  const status=document.getElementById('eggMoveStatus');
  const results=document.getElementById('eggMoveResults');
  const goalsBox=document.getElementById('eggMoveGoals');
  const goalList=document.getElementById('eggMoveGoalList');
  const fatherBox=document.getElementById('eggMoveFathers');
  const pretty=s=>(s||'').split('-').map(x=>x==='mr'?'Mr.':x==='mime'?'Mime':x==='farfetchd'?"Farfetch'd":x.charAt(0).toUpperCase()+x.slice(1)).join(' ');
  const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const menuButton=document.getElementById('mobileMenuBtn'),sidebar=document.getElementById('sidebar'),backdrop=document.getElementById('mobileBackdrop');
  function setMenu(open){sidebar?.classList.toggle('open',open);backdrop?.classList.toggle('visible',open);document.body.classList.toggle('menu-open',open);menuButton?.setAttribute('aria-expanded',String(open));if(backdrop)backdrop.setAttribute('aria-hidden',String(!open));if(menuButton)menuButton.textContent=open?'×':'☰'}
  menuButton?.addEventListener('click',()=>setMenu(!sidebar?.classList.contains('open')));backdrop?.addEventListener('click',()=>setMenu(false));document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
  document.querySelectorAll('.side-nav a').forEach(a=>{if(a.dataset.page==='egg-moves'){a.classList.add('active');const group=a.closest('.nav-group');if(group)group.open=true}a.addEventListener('click',()=>setMenu(false))});

  const allSpecies=(reference?.pokemon||[]).map((p,i)=>({id:p.id,name:p.name,eggGroups:(reference.species?.[i]?.eggGroups)||p.eggGroups||[],genderRate:reference.species?.[i]?.genderRate??0}))
    .filter(s=>s.id<=493);
  const isBreedable=s=>!s.eggGroups.some(g=>['no-eggs','no-eggs-discovered','undiscovered'].includes(g));
  const fatherCapable=s=>s.genderRate!==-1&&s.genderRate!==8;
  const motherCapable=s=>s.genderRate!==-1&&s.genderRate!==0;
  const sharesGroup=(a,b)=>a.eggGroups.some(g=>b.eggGroups.includes(g));
  const byId=id=>allSpecies.find(s=>s.id===id);
  const learnEntry=(id,moveName)=>reference?.pokemon?.[id-1]?.moves?.find(m=>m.name===moveName)||null;
  function methodLabel(id,moveName){
    const entry=learnEntry(id,moveName);if(!entry)return '';
    const labels=[];
    if(entry.methods.includes('level-up'))labels.push(`Lv ${entry.level||'—'}`);
    if(entry.methods.includes('machine'))labels.push('TM/HM');
    if(entry.methods.includes('tutor'))labels.push('Tutor');
    if(entry.methods.includes('egg'))labels.push('Egg');
    return labels.join(' · ')||'—';
  }

  let currentId=null,currentMoves=[],currentTypes=[];
  const goalMoves=new Set();

  function roleTags(move,types){
    const tags=[];
    if(move.priority>0)tags.push('Προτεραιότητα');
    if(move.damageClass==='status')tags.push('Υποστήριξη / status');
    else if(move.power)tags.push(move.power>=80?'Δυνατή επίθεση':'Ζημιά');
    if(types.includes(move.type))tags.push('STAB');else if(move.damageClass!=='status')tags.push('Κάλυψη τύπου');
    return tags;
  }

  function render(){
    const filtered=currentMoves.filter(move=>role.value==='all'||(role.value==='priority'&&move.priority>0)||(role.value==='damage'&&move.damageClass!=='status')||(role.value==='utility'&&move.damageClass==='status'));
    if(!filtered.length){results.innerHTML='<div class="callout">Δεν βρέθηκαν Egg Moves για αυτό το φίλτρο.</div>';return}
    results.innerHTML=filtered.map(move=>{
      const goal=goalMoves.has(move.name);
      return `<article class="egg-move-card ${goal?'goal':''}"><div class="egg-move-card-head"><h3>${escapeHtml(pretty(move.name))}</h3><span class="tag">${escapeHtml(pretty(move.type))}</span><span class="tag">${escapeHtml(pretty(move.damageClass))}</span><label class="egg-goal-toggle"><input type="checkbox" data-goal="${escapeHtml(move.name)}" ${goal?'checked':''}> Στόχος</label></div><div class="egg-move-tags">${roleTags(move,currentTypes).map(tag=>`<span class="egg-example">${escapeHtml(tag)}</span>`).join('')}</div><p><b>Ισχύς:</b> ${move.power??'—'} · <b>Ακρίβεια:</b> ${move.accuracy??'—'} · <b>Priority:</b> ${move.priority>0?`+${move.priority}`:move.priority}</p><p class="muted"><b>ΕΛ:</b> ${escapeHtml(move.grShort||'Δεν υπάρχει ελληνική περιγραφή.')}${move.mmoNoteEl?` ${escapeHtml(move.mmoNoteEl)}`:''}<br><b>EN:</b> ${escapeHtml(move.short||'Description unavailable.')}${move.mmoNote?` ${escapeHtml(move.mmoNote)}`:''}</p></article>`;
    }).join('');
  }

  results.addEventListener('change',e=>{
    const box=e.target.closest('[data-goal]');if(!box)return;
    if(box.checked)goalMoves.add(box.dataset.goal);else goalMoves.delete(box.dataset.goal);
    render();renderPlan();
  });

  function directFathers(targetId,moveName){
    const target=byId(targetId);if(!target)return [];
    return allSpecies.filter(s=>s.id!==targetId&&isBreedable(s)&&fatherCapable(s)&&sharesGroup(target,s)&&learnEntry(s.id,moveName));
  }
  function chainFor(targetId,moveName,limit=4){
    const target=byId(targetId);if(!target||!motherCapable(target))return [];
    const mothers=allSpecies.filter(s=>s.id!==targetId&&s.id!==132&&isBreedable(s)&&motherCapable(s)&&sharesGroup(target,s));
    const chains=[];
    for(const mother of mothers){
      const grandfathers=allSpecies.filter(g=>g.id!==targetId&&g.id!==mother.id&&isBreedable(g)&&fatherCapable(g)&&sharesGroup(mother,g)&&learnEntry(g.id,moveName));
      if(grandfathers.length)chains.push({mother,grandfathers});
      if(chains.length>=limit)break;
    }
    return chains;
  }
  function renderPlan(){
    if(!goalsBox)return;
    if(!currentId){goalsBox.style.display='none';return}
    goalsBox.style.display='';
    if(!goalMoves.size){
      goalList.innerHTML='<p class="muted">Διάλεξε «Στόχος» στις κάρτες πιο πάνω για να βρεις ποιοι πατέρες περνάνε τις κινήσεις και πού χρειάζεται chain breeding.</p>';
      fatherBox.innerHTML='';return;
    }
    const goals=[...goalMoves];
    const target=byId(currentId);
    const targetGenderless=target.genderRate===-1;
    const coverage=goals.map(name=>({name,fathers:targetGenderless?[]:directFathers(currentId,name)}));
    const fatherMap=new Map();
    coverage.forEach(({name,fathers})=>fathers.forEach(f=>{
      if(!fatherMap.has(f.id))fatherMap.set(f.id,{species:f,moves:[]});
      fatherMap.get(f.id).moves.push(name);
    }));
    const ranked=[...fatherMap.values()].sort((a,b)=>b.moves.length-a.moves.length||a.species.id-b.species.id);
    goalList.innerHTML=`<p><b>${escapeHtml(pretty(target.name))}</b> · ${goals.length===1?'1 κίνηση-στόχος':`${goals.length} κινήσεις-στόχοι`} · <span class="egg-example">${targetGenderless?'Genderless — τα Egg Moves ΔΕΝ κληρονομούνται (μόνο Tutor ₽250.000)':'Ο πατέρας περνάει τις Egg Moves (Gen IV)'}</span></p>`
      +coverage.map(({name,fathers})=>{
        const chains=targetGenderless?[]:chainFor(currentId,name,2);
        const state=fathers.length?`<span class="tag">✓ ${fathers.length} απευθείας πατέρες</span>`:(chains.length?`<span class="tag">⛓ μόνο chain breeding</span>`:'<span class="tag">✗ κανένας δρόμος με breeding</span>');
        return `<div class="egg-plan-goal"><b>${escapeHtml(pretty(name))}</b> ${state}${fathers.length?`<small class="muted"> π.χ. ${fathers.slice(0,4).map(f=>`#${String(f.id).padStart(3,'0')} ${escapeHtml(pretty(f.name))} (${escapeHtml(methodLabel(f.id,name))})`).join(', ')}</small>`:''}</div>`;
      }).join('')
      +`<p class="muted">Η σύζευξη στο Project Empire καταναλώνει και τους δύο γονείς — για αυτό στόχευσε πατέρα που περνάει ταυτόχρονα όσες περισσότερες κινήσεις-στόχους. Αν το chain είναι πολύ ακριβό, ο Egg Move Tutor μαθαίνει την κίνηση για ₽250.000.</p>`;
    const full=ranked.filter(r=>r.moves.length===goals.length);
    fatherBox.innerHTML=(ranked.length?`<h3>Καλύτεροι πατέρες</h3><table><thead><tr><th>Πατέρας</th>${goals.map(g=>`<th>${escapeHtml(pretty(g))}</th>`).join('')}</tr></thead><tbody>`
      +ranked.slice(0,10).map(r=>`<tr><td><a href="breeding-lab.html?add=${r.species.id}&slot=0"><b>#${String(r.species.id).padStart(3,'0')} ${escapeHtml(pretty(r.species.name))}</b></a>${r.moves.length===goals.length&&goals.length>1?' <span class="tag">★ πλήρες πέρασμα</span>':''}<br><small class="muted">${escapeHtml(r.species.eggGroups.join(' · '))}</small></td>${goals.map(g=>`<td>${r.moves.includes(g)?`<span class="tag">${escapeHtml(methodLabel(r.species.id,g))}</span>`:'<span class="muted">—</span>'}</td>`).join('')}</tr>`).join('')
      +(ranked.length>10?`<tr><td colspan="${goals.length+1}" class="muted">+${ranked.length-10} ακόμα πατέρες</td></tr>`:'')
      +`</tbody></table><p class="muted">Κλικ στον πατέρα για να τον φορτώσεις στο Breeding Lab (Parent A). ${full.length?`${full.length} πατέρας/ες περνάνε και τις ${goals.length} κινήσεις μαζί.`:''}</p>`
      :'')
      +(coverage.some(c=>!c.fathers.length&&!targetGenderless)?`<h3>Chain breeding για κινήσεις χωρίς απευθείας πατέρα</h3>`+coverage.filter(c=>!c.fathers.length).map(({name})=>{
        const chains=chainFor(currentId,name,3);
        if(!chains.length)return `<div class="egg-plan-goal"><b>${escapeHtml(pretty(name))}</b> <span class="tag">βρες εναλλακτική στο in-game Dex ή χρησιμοποίησε Tutor</span></div>`;
        return chains.map(({mother,grandfathers})=>`<div class="egg-plan-goal"><b>${escapeHtml(pretty(name))}</b> · <a href="breeding-lab.html?add=${grandfathers[0].id}&slot=0">#${String(grandfathers[0].id).padStart(3,'0')} ${escapeHtml(pretty(grandfathers[0].name))}</a> (${escapeHtml(methodLabel(grandfathers[0].id,name))}) × <a href="breeding-lab.html?add=${mother.id}&slot=1">#${String(mother.id).padStart(3,'0')} ${escapeHtml(pretty(mother.name))}</a> → αρσενικό μωρό με την κίνηση → × <b>${escapeHtml(pretty(target.name))}</b> (θηλυκό)<small class="muted"> — 2 ζευγαρώματα, 4 γονείς συνολικά</small></div>`).join('');
      }).join(''):'');
  }

  role.addEventListener('change',render);
  select.addEventListener('change',()=>{
    const id=Number(select.value),pokemon=reference?.pokemon?.[id-1];if(!pokemon)return;
    currentId=id;currentTypes=pokemon.types;
    currentMoves=pokemon.moves.filter(entry=>entry.methods.includes('egg')).map(entry=>{
      const move=reference.moves[entry.name];return move?{name:entry.name,type:move.type,damageClass:move.damageClass,power:move.power,accuracy:move.accuracy,priority:move.priority||0,short:move.short,grShort:move.grShort,mmoNote:move.mmoNote||'',mmoNoteEl:move.mmoNoteEl||''}:null;
    }).filter(Boolean).sort((a,b)=>b.priority-a.priority||(b.power||0)-(a.power||0)||a.name.localeCompare(b.name));
    goalMoves.clear();
    status.textContent=`#${String(id).padStart(3,'0')} ${pretty(pokemon.name)} · ${currentMoves.length} Egg Move references από HeartGold/SoulSilver (Gen IV). Το MMO learnset επιβεβαιώνεται στο in-game Dex.`;
    render();renderPlan();
  });
  if(!reference?.pokemon?.length){status.textContent='Δεν φορτώθηκε το offline Pokémon reference.';return}
  const breedable=allSpecies.filter(isBreedable);
  select.innerHTML='<option value="">Επίλεξε Pokémon…</option>'+breedable.map(p=>`<option value="${p.id}">#${String(p.id).padStart(3,'0')} ${pretty(p.name)}</option>`).join('');
  status.textContent=`${breedable.length} breedable entries · National Dex 001–493 · offline HGSS reference.`;
  const requested=Number(new URLSearchParams(location.search).get('pokemon'));if(requested>=1&&requested<=493){select.value=String(requested);if(select.value)select.dispatchEvent(new Event('change'))}
})();
