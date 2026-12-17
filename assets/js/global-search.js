/* Global Search (Ctrl+K) — Primal Order Clan */
(()=>{
  if(window.__gsInit)return;window.__gsInit=true;
  const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('el').trim();
  const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const pretty=n=>n.replace(/(^|-)([a-z])/g,(m,a,b)=>a+b.toUpperCase()).replace(/-/g,' ').replace(/\bMr Mime\b/,"Mr. Mime").replace(/\bFarfetchd\b/,"Farfetch'd").replace(/\bNidoran F\b/,'Nidoran ♀').replace(/\bNidoran M\b/,'Nidoran ♂').replace(/\bHo Oh\b/,'Ho-Oh').replace(/\bPorygon Z\b/,'Porygon-Z').replace(/\bWormadam\b/,'Wormadam').replace(/\bMime Jr\b/,'Mime Jr.');

  // ---------- static index ----------
  const PAGES=[
    {t:'Αρχική',href:'index.html',k:'home αρχική dashboard clan',ic:'⌂',g:'Σελίδα'},
    {t:'Pokédex 001–493',href:'pokedex.html',k:'pokedex dex pokemon λίστα parents egg groups αναζήτηση',ic:'⌕',g:'Σελίδα'},
    {t:'Pokédex · Αναζήτηση & συμβατοί parents',href:'pokedex.html#dex',k:'parents συμβατοί ζευγάρωμα egg group τύπος bst',ic:'⌕',g:'Pokédex'},
    {t:'EV Training · Βασικοί κανόνες',href:'ev-training.html#rules',k:'ev Effort Points 510 252 vitamins reset wrapper μάθηση',ic:'⚡',g:'EV'},
    {t:'EV Training · Πού τρέφεσαι FireRed/LeafGreen',href:'ev-training.html#spots-frlg',k:'ev spots σημεία τρέφουμε snorlax geodude goldeen magikarp zubat tentacool',ic:'⚡',g:'EV'},
    {t:'EV Training · HeartGold/SoulSilver σημεία',href:'ev-training.html#spots-hgss',k:'ev hgss soulsilver heartgold wooper ho-oh vs seeker power items',ic:'⚡',g:'EV'},
    {t:'EV Training · Βάση EV yields 001–493',href:'ev-training.html#yields',k:'ev yields βάση δεδομένων hp attack defense speed',ic:'⚡',g:'EV'},
    {t:'Shiny Hunting · Υπολογιστής πιθανοτήτων',href:'shiny-hunting.html#shiny-odds',k:'shiny γυαλιστερό υπολογιστής πιθανότητα 6x different trainers odds',ic:'🌟',g:'Shiny'},
    {t:'Shiny Hunting · Πότε θα δω shiny (πίνακας)',href:'shiny-hunting.html#shiny-probability',k:'shiny πιθανότητα 50% 90% προσπάθειες αυγά',ic:'🌟',g:'Shiny'},
    {t:'Shiny Hunting · Tracker hunt',href:'shiny-hunting.html#shiny-tracker',k:'shiny tracker μετρητής counter hunt',ic:'🌟',g:'Shiny'},
    {t:'Shiny Hunting · Οδηγός κανόνων',href:'shiny-hunting.html#shiny-guide',k:'shiny charm chain ορδές hordes legends θρυλικά κανόνες',ic:'🌟',g:'Shiny'},
    {t:'Breeding Lab · Εργαστήριο IV',href:'breeding-lab.html',k:'breeding lab εργαστήριο iv 31 τετράβιες ανάπτυξη πλάνο υπολογιστής',ic:'⚗',g:'Breeding'},
    {t:'Breeding Lab · Συνδυασμός γονέων (Planner)',href:'breeding-lab.html#planner',k:'planner συνδυασμός γονέων autoplan auto αυτόματο πλάνο breeding αλυσίδα',ic:'⚗',g:'Breeding'},
    {t:'Clan Parent Registry (κωδικοί & QR γονέων)',href:'breeding-lab.html#registry',k:'registry μητρώο γονέων clan κωδικός ppool qr δανεισμός lending',ic:'⚗',g:'Breeding'},
    {t:'PvP Team Builder',href:'breeding-lab.html#pvp-team',k:'pvp team builder ομάδα coverage τύποι defensive hotspots',ic:'⚗',g:'Breeding'},
    {t:'Οδηγός · Βασικοί κανόνες breeding',href:'guide.html#basics',k:'guide breeding βασικά κανόνες αυγό egg group φύλο gender nature ditto',ic:'◈',g:'Οδηγός'},
    {t:'Οδηγός · Ομάδες αυγών',href:'guide.html#groups',k:'egg groups ομάδες αυγών monster water fairy mineral',ic:'◈',g:'Οδηγός'},
    {t:'Οδηγός · Κληρονόμηση IV',href:'guide.html#ivs',k:'iv κληρονόμηση 3 inherited power item average μέση τιμή 0.37.17',ic:'◈',g:'Οδηγός'},
    {t:'Οδηγός · Αντικείμενα αναπαραγωγής & τιμές',href:'guide.html#items',k:'everstone power item bright powder destiny knot τιμή κόστος 15000 40000',ic:'◈',g:'Οδηγός'},
    {t:'Οδηγός · Κινήσεις αυγών',href:'guide.html#moves',k:'egg moves κινήσεις αυγών level up chain breeding',ic:'◈',g:'Οδηγός'},
    {t:'Κινήσεις Αυγών PvP (493 learnsets)',href:'egg-moves.html',k:'egg moves pvp learnset competitiveness competitiv конкурент competitive κινήσεις',ic:'◈',g:'Οδηγός'},
    {t:'Κανόνες MMO',href:'empire-trainers.html',k:'mmo κανόνες empire trainers ενημερώσεις updates events',ic:'⚔',g:'MMO'},
    {t:'Κανόνες MMO · Events & πρόγραμμα εβδομάδας',href:'empire-trainers.html#events',k:'events εκδηλώσεις πρόγραμμα route boss kop plateau lms last man standing διπλό exp τουρνουά contests διαγωνισμοί starters sieges πολιορκίες',ic:'⚔',g:'MMO'},
    {t:'Κανόνες MMO · Route Boss rotation',href:'empire-trainers.html#boss-rotation',k:'route boss rotation εβδομαδιαία 18 bosses kanto',ic:'⚔',g:'MMO'},
    {t:'Κανόνες MMO · Τιμές & κόστος',href:'empire-trainers.html#costs',k:'τιμές κόστος shop κατάστημα fee 15000 tutor 250000',ic:'⚔',g:'MMO'},
    {t:'Κανόνες MMO · Ιστορικό εκδόσεων (updates)',href:'empire-trainers.html#updates',k:'updates εκδόσεις ιστορικό changelog παλιές εκδόσεις αναζήτηση',ic:'⚔',g:'MMO'},
    {t:'MMO Tools · Στρατηγική',href:'mmo-tools.html#strategy',k:'mmo στρατηγική tips money farming χρηματο δώρα',ic:'⚔',g:'MMO'},
    {t:'MMO Tools · Υπολογισμός κόστους',href:'mmo-tools.html#mmo-costs',k:'mmo κόστος υπολογισμός expenses',ic:'⚔',g:'MMO'},
  ];
  const ITEMS=[
    {t:'Everstone — ₽15.000',s:'Περνάει το Nature του γονέα · Breeding',href:'guide.html#items',k:'everstone nature πετραδι αμετάβλητο 15000 αντικείμενο',ic:'💎',g:'Αντικείμενο'},
    {t:'Power Items (Bracer/Lens/Belt/Weight/Anklet/Band) — ₽40.000',s:'Το Power item περνάει πάντα το IV του γονέα (0.37.17) · EV +8',href:'guide.html#items',k:'power bracer lens belt weight anklet band 40000 iv ev αντικείμενο',ic:'💎',g:'Αντικείμενο'},
    {t:'Shiny Charm',s:'Πιθανότητα shiny +1 ώρα (έως 2) · Κατάστημα PvP · clan perk',href:'shiny-hunting.html#shiny-guide',k:'shiny charm γυαλιστερό φυλαχτο pvp shop',ic:'💎',g:'Αντικείμενο'},
    {t:'Rare Candy',s:'Κατάστημα PvP · Level up',href:'empire-trainers.html#costs',k:'rare candy καραμέλα level',ic:'💎',g:'Αντικείμενο'},
    {t:'Ability Capsule',s:'Αλλαγή ικανότητας · Κατάστημα PvP',href:'empire-trainers.html#costs',k:'ability capsule ικανότητα',ic:'💎',g:'Αντικείμενο'},
    {t:'Chain Charm',s:'Shiny item · (0.37.46: καθαρότερα κείμενα)',href:'empire-trainers.html#updates',k:'chain charm shiny',ic:'💎',g:'Αντικείμενο'},
    {t:'Dusk Ball / Quick Ball / Oval Stone / Razor Claw',s:'Σφαιρίδια & πέτρες εξέλιξης',href:'empire-trainers.html#costs',k:'dusk quick ball oval stone razor claw εξέλιξη',ic:'💎',g:'Αντικείμενο'},
    {t:'Leftovers / Choice (Band/Scarf/Specs)',s:'Held items · Κατάστημα PvP',href:'empire-trainers.html#costs',k:'leftovers choice band scarf specs held',ic:'💎',g:'Αντικείμενο'},
    {t:'Breeding fee — ₽15.000 ανά αυγό',s:'Κόστος εκκόλαψης στο Day Care',href:'guide.html#items',k:'breeding fee αυγό κόστος 15000 day care',ic:'₽',g:'Κόστος'},
    {t:'Gender fee — 12k-60k ανά ratio',s:'50/50: 12k · 75/25: 20/35k · 87.5/12.5: 25/60k (σπάνιο ακριβότερο)',href:'guide.html#items',k:'gender fee φύλο 12000 35000 60000 αρσενικό θηλυκό',ic:'₽',g:'Κόστος'},
    {t:'Move Tutor — ₽250.000',s:'Ειδικές κινήσεις',href:'guide.html#moves',k:'tutor 250000 κίνηση δάσκαλος',ic:'₽',g:'Κόστος'},
    {t:'Togepi αυγό δώρου',s:'Κανονικές shiny πιθανότητες (0.30.79)',href:'shiny-hunting.html#shiny-guide',k:'togepi αυγό δώρο gift',ic:'🥚',g:'Δώρα'},
    {t:'EV berries / χυμοί',s:'Μείωση EV (κατηγορίες)',href:'ev-training.html#rules',k:'ev berry μούρα μειωση hondew kelpsy qualot grepa tamato pauk',ic:'⚡',g:'EV'},
    {t:'Bottle Caps',s:'IV επεξεργασία (Breeding Lab)',href:'breeding-lab.html',k:'bottle cap hyper training καπάκι',ic:'💎',g:'Αντικείμενο'},
    {t:'Legend Pass / Ticket — 1.000 💎 + 300.000₽',s:'Legendary island events · δεν είναι ποτέ shiny',href:'empire-trainers.html',k:'legend pass ticket θρυλικά island 1000 300000',ic:'🎫',g:'Δώρα'},
    {t:'VS Seeker',s:'Επανάμαχη εκπαιδευτών (HGSS)',href:'ev-training.html#spots-hgss',k:'vs seeker rematch seeker',ic:'⚡',g:'Αντικείμενο'},
  ];
  // events from schedule
  const EVENTS=[];
  try{
    const sch=window.EVENT_SCHEDULE,dows=['Κυρ','Δευ','Τρί','Τετ','Πέμ','Παρ','Σάβ'];
    const seen=new Set();
    if(sch&&Array.isArray(sch.days))for(const d of sch.days)for(const e of d.ev||[]){
      const key=e.label+'|'+(e.name||'')+'|'+e.s;if(seen.has(key))continue;seen.add(key);
      EVENTS.push({t:(e.name&&e.name!==e.label?e.name+' — '+e.label:e.label),s:dows[d.dow]+' '+e.s+(e.where?' · '+e.where:''),href:'empire-trainers.html#events',k:norm(e.label+' '+(e.name||'')+' '+(e.where||'')+' event εκδήλωση'),ic:'🗓',g:'Event'});
    }
  }catch{}

  // ---------- pokemon ----------
  const DEX=[];
  try{
    const P=window.POKEMON_REFERENCE&&window.POKEMON_REFERENCE.pokemon;
    if(Array.isArray(P))for(const p of P)DEX.push({id:p.id,name:p.name});
  }catch{}

  // ---------- palette UI ----------
  let backdrop,panel,input,list,res=[],sel=0;
  function build(){
    backdrop=document.createElement('div');backdrop.className='gs-backdrop';backdrop.hidden=true;
    panel=document.createElement('div');panel.className='gs-panel';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Γενική αναζήτηση');
    panel.innerHTML='<div class="gs-head"><span class="gs-icon">🔎</span><input id="gsInput" type="text" placeholder="Ψάξε Pokémon, αντικείμενα, σελίδες, events…" autocomplete="off" spellcheck="false"><kbd>ESC</kbd></div><div class="gs-results" id="gsList"></div><div class="gs-foot">↑↓ πλοήγηση · Enter άνοιγμα · <b>Ctrl K</b> εναλλαγή</div>';
    backdrop.appendChild(panel);document.body.appendChild(backdrop);
    input=panel.querySelector('#gsInput');list=panel.querySelector('#gsList');
    backdrop.addEventListener('mousedown',e=>{if(e.target===backdrop)close()});
    input.addEventListener('input',()=>search(input.value));
    input.addEventListener('keydown',e=>{
      if(e.key==='ArrowDown'){e.preventDefault();move(1)}
      else if(e.key==='ArrowUp'){e.preventDefault();move(-1)}
      else if(e.key==='Enter'){e.preventDefault();if(res[sel])go(res[sel])}
    });
  }
  function open(){if(!backdrop)build();backdrop.hidden=false;document.body.style.overflow='hidden';input.value='';search('');setTimeout(()=>input.focus(),0)}
  function close(){backdrop.hidden=true;document.body.style.overflow=''}
  function all(){return PAGES.concat(ITEMS,EVENTS)}
  function search(q){
    q=norm(q);
    const pool=all();
    if(!q){ // quick links: most useful pages
      res=PAGES.slice(0,8);
    }else{
      const scored=[];
      // dex hits first for numeric queries
      const num=q.replace(/^#/,'');
      const isNum=/^\d{1,3}$/.test(num);
      for(const d of DEX){
        const hay=num+' '+d.name;
        if(isNum?String(d.id)===num||String(d.id).padStart(3,'0')===num:d.name.includes(q)||String(d.id)===num){
          scored.push({t:'#'+String(d.id).padStart(3,'0')+' '+pretty(d.name),s:'Pokédex · συμβατοί parents',href:'pokedex.html#q='+encodeURIComponent(d.name),ic:'⌕',g:'Pokémon',w:isNum?0:(d.name.startsWith(q)?1:2)});
          if(isNum)break;
        }
      }
      for(const it of pool){
        const hay=norm(it.t+' '+(it.k||'')+' '+(it.s||''));
        const idx=hay.indexOf(q);
        if(idx>=0)scored.push({...it,w:idx===0||hay.startsWith(q)?1:2+idx/100});
      }
      scored.sort((a,b)=>a.w-b.w);
      // dedupe by title
      const seen=new Set();res=[];
      for(const r of scored){if(seen.has(r.t))continue;seen.add(r.t);res.push(r);if(res.length>=14)break}
    }
    sel=0;render();
  }
  function render(){
    if(!res.length){list.innerHTML='<div class="gs-empty">Δεν βρέθηκε τίποτα — δοκίμασε π.χ. «gyarados», «everstone», «power item», «route boss».</div>';return}
    list.innerHTML=res.map((r,i)=>'<button class="gs-item'+(i===sel?' active':'')+'" data-i="'+i+'"><span class="gs-item-ic">'+r.ic+'</span><span class="gs-item-tx"><b>'+esc(r.t)+'</b><small>'+esc(r.s||'')+'</small></span><span class="gs-item-g">'+esc(r.g)+'</span></button>').join('');
    list.querySelectorAll('.gs-item').forEach(b=>b.addEventListener('click',()=>go(res[Number(b.dataset.i)])));
    const act=list.querySelector('.active');if(act)act.scrollIntoView({block:'nearest'});
  }
  function move(d){if(!res.length)return;sel=(sel+d+res.length)%res.length;render()}
  function go(r){
    if(/^pokedex\.html#q=/.test(r.href)){sessionStorage.setItem('gs-dex-query',decodeURIComponent(r.href.split('q=')[1]))}
    if(/^pokedex\.html$/.test(r.href)&&!location.pathname.includes('pokedex')){}
    close();location.href=r.href;
  }
  // keyboard shortcut
  addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();backdrop&&backdrop.hidden?open():(!backdrop?open():close())}
    else if(e.key==='Escape'&&backdrop&&!backdrop.hidden)close();
  });
  // sidebar button (works on every page)
  addEventListener('DOMContentLoaded',()=>{
    const nav=document.querySelector('.side-nav');
    if(nav&&!document.getElementById('gsBtn')){
      const b=document.createElement('button');b.type='button';b.className='gs-open-btn';b.id='gsBtn';
      b.innerHTML='<span class="nav-icon">🔎</span><span>Αναζήτηση…</span><kbd>Ctrl K</kbd>';
      b.addEventListener('click',open);
      nav.prepend(b);
    }
  });
  if(document.readyState!=='loading'){const nav=document.querySelector('.side-nav');if(nav&&!document.getElementById('gsBtn')){const b=document.createElement('button');b.type='button';b.className='gs-open-btn';b.id='gsBtn';b.innerHTML='<span class="nav-icon">🔎</span><span>Αναζήτηση…</span><kbd>Ctrl K</kbd>';b.addEventListener('click',open);nav.prepend(b)}}
  // consume sessionStorage dex query on pokedex page
  addEventListener('DOMContentLoaded',()=>{
    const q=sessionStorage.getItem('gs-dex-query');
    if(q&&/pokedex\.html?$/.test(location.pathname)){
      sessionStorage.removeItem('gs-dex-query');
      const waitFor=()=>{const inp=document.getElementById('dexSearch');if(inp){inp.value=q;inp.dispatchEvent(new Event('input'));const card=document.querySelector('#dexList [data-id]');if(card)card.click()}else setTimeout(waitFor,150)};
      waitFor();
    }
  });
})();
