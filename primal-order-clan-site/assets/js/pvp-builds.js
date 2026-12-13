(()=>{
  const moveCache=new Map();
  const version='heartgold-soulsilver';
  const supportNames=new Set(['swords-dance','dragon-dance','calm-mind','bulk-up','curse','agility','amnesia','recover','soft-boiled','wish','rest','milk-drink','synthesis','moonlight','morning-sun','roost','toxic','will-o-wisp','thunder-wave','hypnosis','sleep-powder','spore','substitute','protect','rapid-spin','spikes','reflect','light-screen','roar','haze','encore','leech-seed','aromatherapy','heal-bell','sleep-talk','belly-drum','fake-out','destiny-bond','taunt']);
  const coreMoveNames=new Set(['earthquake','thunderbolt','ice-beam','flamethrower','surf','psychic','shadow-ball','rock-slide','sludge-bomb','return','body-slam','brick-break','aerial-ace','hidden-power','fire-blast','hydro-pump','thunder','blizzard','megahorn','crunch','cross-chop','focus-punch','meteor-mash','extreme-speed','waterfall','dragon-claw','iron-tail','calm-mind','swords-dance','dragon-dance','bulk-up','substitute','protect','rest','sleep-talk','toxic','thunder-wave','will-o-wisp','rapid-spin','spikes','recover','roar','haze','encore']);
  const labels={physical:'physical attacker',special:'special attacker',speed:'fast attacker',wall:'defensive wall',support:'team support'};
  const pretty=s=>(s||'').split('-').map(x=>x==='mr'?'Mr.':x==='mime'?'Mime':x==='farfetchd'?"Farfetch'd":x.charAt(0).toUpperCase()+x.slice(1)).join(' ');
  const capitalize=s=>pretty(s);
  async function getMove(url){if(!moveCache.has(url)){const name=url.split('/').filter(Boolean).at(-1),local=window.POKEMON_REFERENCE?.moves?.[name];moveCache.set(url,local?Promise.resolve({name,type:{name:local.type},damage_class:{name:local.damageClass},power:local.power,accuracy:local.accuracy,priority:local.priority,effect_chance:local.effectChance,mmo_note:local.mmoNoteEl||local.mmoNote||'',mmo_note_en:local.mmoNote||'',effect_entries:[{language:{name:'en'},short_effect:local.short||''},{language:{name:'el'},short_effect:local.grShort||''}]}):fetch(url).then(r=>{if(!r.ok)throw new Error(`HTTP ${r.status}`);return r.json()}))}return moveCache.get(url)}
  function sourceLabel(name){return ({'level-up':'Level-up','machine':'TM/HM','egg':'Egg Move','tutor':'Tutor','reminder':'Relearner'})[name]||capitalize(name)}
  function moveCandidates(pk){
    const learnsetVersion=pk.versionGroup||version;
    const all=pk.moves.map(entry=>{
      const details=entry.version_group_details.filter(d=>d.version_group.name===learnsetVersion);
      if(!details.length)return null;
      return {entry,details,methods:[...new Set(details.map(d=>d.move_learn_method.name))],level:Math.max(...details.map(d=>d.level_learned_at||0))};
    }).filter(Boolean);
    const chosen=new Map();
    const add=x=>{if(x)chosen.set(x.entry.move.name,x)};
    all.filter(x=>x.methods.includes('egg')||supportNames.has(x.entry.move.name)||coreMoveNames.has(x.entry.move.name)).forEach(add);
    all.filter(x=>x.methods.includes('level-up')).sort((a,b)=>b.level-a.level).slice(0,12).forEach(add);
    all.filter(x=>x.methods.includes('machine')).slice(0,10).forEach(add);
    all.slice(0,32).forEach(add);
    return [...chosen.values()].slice(0,34);
  }
  function effectiveness(attackType,defenderTypes,chart){
    const row=chart?.[attackType];if(!row)return 1;
    return defenderTypes.reduce((result,type)=>result*(row.none.includes(type)?0:row.double.includes(type)?2:row.half.includes(type)?0.5:1),1);
  }
  function rolesFor(p){
    const s=p.stats,roles=[];
    if(s.speed>=100)roles.push('speed');
    if(s.attack>=s['special-attack']+18)roles.push('physical');
    if(s['special-attack']>=s.attack+18)roles.push('special');
    if(s.hp+s.defense+s['special-defense']>=245)roles.push('wall');
    if(p.abilities.some(a=>['intimidate','natural-cure','levitate','water-absorb','volt-absorb','flash-fire','synchronize','serene-grace','trace'].includes(a)))roles.push('support');
    return roles;
  }
  function teamStateFor(anchorId){
    if(!window.pvpTeamState||window.pvpTeamState.anchorId!==anchorId)window.pvpTeamState={anchorId,overrides:[null,null,null,null,null]};
    return window.pvpTeamState;
  }
  function chooseTeam(anchorId,anchorOverride=null){
    const ref=window.PVP_REFERENCE,anchor=anchorOverride||ref.roster.find(p=>p.id===anchorId);if(!anchor)return null;
    const state=teamStateFor(anchorId),chart=ref.typeChart;
    const weaknesses=Object.keys(chart).filter(type=>effectiveness(type,anchor.types,chart)>1);
    const picked=[anchor],covered=new Set(rolesFor(anchor));
    const partners=[];
    for(let slot=0;slot<5;slot++){
      const forcedId=state.overrides[slot];let candidate=forcedId?ref.roster.find(p=>p.id===forcedId):null;
      if(candidate&&picked.some(p=>p.id===candidate.id))candidate=null;
      if(!candidate){
        const reserved=new Set(state.overrides.filter((id,i)=>i!==slot&&id));
        const remaining=ref.roster.filter(p=>!picked.some(x=>x.id===p.id)&&!reserved.has(p.id));
        let bestScore=-Infinity;
        for(const p of remaining){
          const resist=weaknesses.filter(w=>!partners.some(x=>x.covered.includes(w))&&effectiveness(w,p.types,chart)<1);
          const novelRoles=rolesFor(p).filter(r=>!covered.has(r));
          const newTypes=p.types.filter(t=>!picked.some(x=>x.types.includes(t)));
          const bst=Object.values(p.stats).reduce((a,b)=>a+b,0);
          const score=resist.length*11+novelRoles.length*5+newTypes.length*2+bst/180-p.types.filter(t=>picked.some(x=>x.types.includes(t))).length*2;
          if(score>bestScore){bestScore=score;candidate=p}
        }
      }
      if(!candidate)continue;
      const role=rolesFor(candidate).find(r=>!covered.has(r))||rolesFor(candidate)[0]||'support';
      const coveredNow=weaknesses.filter(w=>effectiveness(w,candidate.types,chart)<1);
      const newTypeNames=candidate.types.filter(t=>!picked.some(p=>p.types.includes(t)));
      const reason=coveredNow.length?`Αντιστέκεται σε ${coveredNow.map(capitalize).join(', ')}, αδυναμία του ${pretty(anchor.name)}.`:covered.has(role)?`Προσθέτει ${newTypeNames.map(capitalize).join(' / ')||capitalize(candidate.types[0])} και βοηθά να μη συγκεντρωθούν οι αδυναμίες στην ίδια ομάδα.`:`Καλύπτει τον ρόλο ${labels[role]||role} και προσθέτει ${newTypeNames.map(capitalize).join(' / ')||capitalize(candidate.types[0])}.`;
      partners.push({pokemon:candidate,role,reason,covered:coveredNow});picked.push(candidate);rolesFor(candidate).forEach(r=>covered.add(r));
    }
    return {anchor,weaknesses,partners,state};
  }
  function drawTeam(root,anchorId,anchorOverride=null){
    const team=chooseTeam(anchorId,anchorOverride);if(!team)return;
    const list=root.querySelector('.pvp-team-list');list.replaceChildren();
    team.partners.forEach((item,index)=>{
      const card=document.createElement('article');card.className='pvp-teammate';
      const head=document.createElement('div');head.className='pvp-teammate-head';
      const name=document.createElement('b');name.textContent=`#${String(item.pokemon.id).padStart(3,'0')} ${pretty(item.pokemon.name)}`;
      const role=document.createElement('span');role.className='tag';role.textContent=labels[item.role]||'balanced';
      const types=document.createElement('span');types.className='pvp-team-types';types.textContent=item.pokemon.types.map(capitalize).join(' / ');
      const reason=document.createElement('p');reason.textContent=item.reason;
      head.append(name,role);card.append(head,types,reason);list.append(card);
    });
    const note=root.querySelector('.pvp-team-note');note.textContent=`Η ομάδα έχει ${team.partners.length+1} Pokémon συνολικά. Καλύπτονται ${new Set(team.partners.flatMap(p=>p.covered)).size}/${team.weaknesses.length} αδυναμίες τύπου του ${pretty(team.anchor.name)}.`;
  }
  function moveScore(move,sources,pk,types){
    const atk=pk.stats.find(x=>x.stat.name==='attack')?.base_stat||0,spa=pk.stats.find(x=>x.stat.name==='special-attack')?.base_stat||0;
    const preferred=atk>=spa?'physical':'special',className=move.damage_class.name,isStab=types.includes(move.type.name);
    if(className==='status')return (supportNames.has(move.name)?65:15)+(move.name==='toxic'||move.name==='will-o-wisp'||move.name==='thunder-wave'?12:0)+(sources.includes('egg')?4:0);
    let score=(move.power||0)*0.45+(move.accuracy||85)*0.12;
    if(className===preferred)score+=28;
    if(isStab)score+=25;else score+=9;
    if(move.priority>0)score+=32;
    if(sources.includes('egg'))score+=4;
    return score;
  }
  async function renderMoves(root,s,pk){
    const area=root.querySelector('.pvp-moves-list');area.textContent='Ανάλυση διαθέσιμων κινήσεων Gen IV…';
    try{
      const pokemonTypes=pk.types.map(entry=>entry.type.name);
      const options=moveCandidates(pk),details=[];
      for(let i=0;i<options.length;i+=6){
        const batch=await Promise.all(options.slice(i,i+6).map(async x=>{
          try{const move=await getMove(x.entry.move.url);return {move,sources:x.methods,score:moveScore(move,x.methods,pk,pokemonTypes)}}catch{return null}
        }));details.push(...batch.filter(Boolean));
      }
      const stabPreferred=details.filter(x=>pokemonTypes.includes(x.move.type.name)&&x.move.damage_class.name!=='status').sort((a,b)=>b.score-a.score);
      const coverage=details.filter(x=>!pokemonTypes.includes(x.move.type.name)&&x.move.damage_class.name!=='status').sort((a,b)=>b.score-a.score);
      const utility=details.filter(x=>x.move.damage_class.name==='status').sort((a,b)=>b.score-a.score);
      const chosen=[];const add=x=>{if(x&&!chosen.some(c=>c.move.name===x.move.name))chosen.push(x)};
      add(stabPreferred[0]);add(coverage[0]);add(utility[0]);
      details.sort((a,b)=>b.score-a.score).forEach(add);
      const moves=chosen.slice(0,4);area.replaceChildren();
      if(!moves.length){area.textContent='Δεν βρέθηκαν κινήσεις του FireRed/LeafGreen learnset. Έλεγξε τον Egg Move Tutor μέσα στο MMO.';return}
      moves.forEach(({move,sources})=>{
        const card=document.createElement('article');card.className='pvp-move-card';
        const title=document.createElement('h4');title.textContent=pretty(move.name);
        const tags=document.createElement('div');tags.className='pvp-move-tags';
        [capitalize(move.type.name),capitalize(move.damage_class.name),...sources.map(sourceLabel)].forEach(text=>{const tag=document.createElement('span');tag.className='tag';tag.textContent=text;tags.append(tag)});
        const values=document.createElement('p');values.textContent=`Ισχύς ${move.power??'—'} · Ακρίβεια ${move.accuracy??'—'} · Priority ${move.priority>0?`+${move.priority}`:move.priority}`;
        const effect=document.createElement('p');effect.className='muted';const greek=move.effect_entries.find(e=>e.language.name==='el')?.short_effect?.replaceAll('$effect_chance',String(move.effect_chance??''))||'Δεν υπάρχει ελληνική περιγραφή.';const english=move.effect_entries.find(e=>e.language.name==='en')?.short_effect?.replaceAll('$effect_chance',String(move.effect_chance??''))||'No description available.';const grLine=document.createElement('span');grLine.textContent=`ΕΛ · ${greek}${move.mmo_note?` ${move.mmo_note}`:''}`;const enLine=document.createElement('span');enLine.textContent=`EN · ${english}${move.mmo_note_en?` ${move.mmo_note_en}`:''}`;effect.append(grLine,document.createElement('br'),enLine);
        card.append(title,tags,values,effect);area.append(card);
      });
      const note=root.querySelector('.pvp-move-note');note.textContent=`Οι προτάσεις βασίζονται σε Gen IV learnset (HeartGold/SoulSilver) και στα επιβεβαιωμένα MMO move overrides. ${moves.some(x=>x.sources.includes('egg'))?'Περιλαμβάνονται και Egg Moves· ο MMO Egg Move Tutor χρεώνει ₽250.000 ανά κίνηση.':''} Ο in-game Dex παραμένει η τελική πηγή για τη διαθεσιμότητα κάθε species.`;
    }catch(error){area.textContent=`Δεν ήταν δυνατή η ανάλυση του moveset (${error.message}).`}
  }
  window.buildPvpAdvicePanel=function(species,pk){
    const ref=window.PVP_REFERENCE;
    const panel=document.createElement('section');panel.className='pvp-build-panel';panel.innerHTML='<h3>Competitive build &amp; ομάδα</h3><p class="pvp-build-intro">Οι προτάσεις προσαρμόζονται στα Gen IV stats, στους τύπους και στο offline learnset για #001–493.</p><h4>Προτεινόμενες κινήσεις</h4><div class="pvp-moves-list"></div><p class="pvp-move-note muted"></p><h4>Συνεργάτες για ομάδα 6</h4><p class="pvp-team-note muted"></p><div class="pvp-team-list"></div><div class="pvp-team-controls"><label for="pvpTeamSlot">Άλλαξε θέση</label><select class="pvp-team-slot" id="pvpTeamSlot"><option value="0">Συνεργάτης 1</option><option value="1">Συνεργάτης 2</option><option value="2">Συνεργάτης 3</option><option value="3">Συνεργάτης 4</option><option value="4">Συνεργάτης 5</option></select><label for="pvpTeamPokemon">Διάλεξε Pokémon</label><select class="pvp-team-pokemon" id="pvpTeamPokemon"></select><button type="button" class="action-btn pvp-team-swap">Αντικατάσταση</button><button type="button" class="action-btn pvp-team-reset">Επαναφορά πρότασης</button><p class="pvp-team-feedback" aria-live="polite"></p></div><details class="pvp-team-guide"><summary>Πώς αλλάζω την ομάδα και γιατί;</summary><ol><li>Κράτησε το Pokémon που διάλεξες ως άξονα και κοίτα πρώτα τις αδυναμίες τύπου του.</li><li>Διάλεξε συνεργάτες που αντιστέκονται σε αυτές τις επιθέσεις ή έχουν ανοσία, ώστε να μπορείς να αλλάζεις Pokémon με ασφάλεια.</li><li>Συμπλήρωσε physical και special damage, έναν γρήγορο attacker και ένα ανθεκτικό ή υποστηρικτικό μέλος.</li><li>Άλλαξε θέση από τα πεδία παραπάνω. Η εξήγηση ανανεώνεται και δείχνει τι κάλυψη ή ρόλο προσθέτει η επιλογή σου.</li><li>Προσαρμόσου στο format: αν συναντάς πολλά συγκεκριμένα threats, βάλε move ή teammate που τα αντιμετωπίζει και αφαίρεσε το λιγότερο χρήσιμο μέλος.</li></ol><p>Η κατάταξη παραμένει heuristic, όχι live Ranked usage/tier list. Οι επίσημοι κανόνες του MMO βασίζονται στη Gen IV· επιβεβαίωσε κάθε custom λεπτομέρεια στο in-game Dex.</p></details>';
    const roster=ref?.roster||[];const baseAnchor=roster.find(p=>p.id===species.id);
    const anchor=baseAnchor?{...baseAnchor,types:pk.types.map(type=>type.type.name),stats:Object.fromEntries(pk.stats.map(stat=>[stat.stat.name,stat.base_stat])),abilities:pk.abilities.map(slot=>slot.ability.name)}:null;
    if(anchor){const select=panel.querySelector('.pvp-team-pokemon');select.innerHTML=roster.filter(p=>p.id!==anchor.id).map(p=>`<option value="${p.id}">#${String(p.id).padStart(3,'0')} ${pretty(p.name)}</option>`).join('');
      const draw=()=>drawTeam(panel,anchor.id,anchor);draw();
      panel.querySelector('.pvp-team-swap').addEventListener('click',()=>{const state=teamStateFor(anchor.id),slot=Number(panel.querySelector('.pvp-team-slot').value),id=Number(select.value),current=chooseTeam(anchor.id,anchor);if(id===anchor.id||state.overrides.some((x,i)=>i!==slot&&x===id)||current.partners.some((x,i)=>i!==slot&&x.pokemon.id===id)){panel.querySelector('.pvp-team-feedback').textContent='Το Pokémon υπάρχει ήδη στη σύνθεση. Διάλεξε άλλο για να κρατήσεις έξι διαφορετικά μέλη.';return}state.overrides[slot]=id;panel.querySelector('.pvp-team-feedback').textContent='Η σύνθεση ανανεώθηκε με τη δική σου επιλογή.';draw()});
      panel.querySelector('.pvp-team-reset').addEventListener('click',()=>{teamStateFor(anchor.id).overrides=[null,null,null,null,null];panel.querySelector('.pvp-team-feedback').textContent='Εμφανίζονται ξανά οι αρχικές προτάσεις.';draw()});
    }else{panel.querySelector('.pvp-team-list').textContent='Δεν υπάρχει τοπικό team reference για αυτό το Pokémon.'}
    renderMoves(panel,species,pk);
    return panel;
  };
})();
