(()=>{
  const BASE=8192;
  const $=id=>document.getElementById(id);
  const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const LSK='primal-shiny-hunt',LSK_DATE='primal-shiny-hunt-date';

  function oddsPerAttempt(){
    let mult=1;
    if($('diffTrainers').checked)mult*=6;
    if($('useCharm').checked)mult*=Math.max(1,Number($('charmMult').value)||1);
    return mult/BASE;
  }
  const pAtLeast=(n,p)=>1-Math.pow(1-p,n);
  const attemptsFor=q=>Math.ceil(Math.log(1-q)/Math.log(1-oddsPerAttempt()));

  function renderOdds(){
    const p=oddsPerAttempt();
    const one=1/p;
    $('shinyOddsOut').textContent='1 / '+Math.round(one).toLocaleString('el-GR');
    // probability table
    const tbody=$('shinyProbTable').querySelector('tbody');
    const rows=[['50%',.5],['75%',.75],['90%',.9],['95%',.95],['99%',.99]];
    tbody.innerHTML=rows.map(([lbl,q])=>'<tr><td>'+lbl+'</td><td><b>'+attemptsFor(q).toLocaleString('el-GR')+'</b> προσπάθειες</td></tr>').join('');
    renderProbOut();
  }
  function renderProbOut(){
    const n=Math.max(0,Number($('attemptCount').value)||0);
    const p=oddsPerAttempt();
    $('shinyProbOut').textContent=(pAtLeast(n,p)*100).toLocaleString('el-GR',{maximumFractionDigits:1})+'%';
  }
  function renderTracker(){
    let total=0,found=0,lastDate=null;
    try{const saved=JSON.parse(localStorage.getItem(LSK)||'null');if(saved){total=Number(saved.total)||0;found=Number(saved.found)||0}}catch{}
    const tiles=$('shinyTrackerTiles'),note=$('shinyTrackerNote');
    const p=oddsPerAttempt();
    const remaining=Math.max(0,Number($('huntTotal')&&$('huntTotal').value)||0);
    tiles.innerHTML=
      '<div class="stat-tile"><b>'+total.toLocaleString('el-GR')+'</b><small>συνολικές προσπάθειες</small></div>'
      +'<div class="stat-tile"><b>'+found.toLocaleString('el-GR')+'</b><small>shiny βρεθέντα</small></div>'
      +'<div class="stat-tile"><b>'+(found?Math.round(total/found).toLocaleString('el-GR'):'—')+'</b><small>προσπάθειες/shiny</small></div>'
      +'<div class="stat-tile"><b>'+(pAtLeast(total,p)*100).toLocaleString('el-GR',{maximumFractionDigits:1})+'%</b><small>πιθανότητα να είχες ήδη</small></div>';
    note.textContent='Ο μετρητής «σύνολο» συγχρονίζεται με τον in-game counter. Ο δικός σου δεν κάνει reset στις 00:00.';
  }
  const loadHunt=()=>{try{return JSON.parse(localStorage.getItem(LSK)||'null')||{total:0,found:0}}catch{return{total:0,found:0}}};
  const persist=()=>{try{localStorage.setItem(LSK,JSON.stringify({total:Number($('huntTotal').value)||0,found:loadHunt().found}))}catch{}};
  // hatch buttons
  document.querySelectorAll('[data-hatch]').forEach(b=>b.addEventListener('click',()=>{
    const add=Number(b.dataset.hatch);
    const cur=Math.max(0,Number($('huntTotal').value)||0);
    $('huntTotal').value=cur+add;
    persist();renderTracker();
  }));
  $('huntTotal').addEventListener('input',()=>{persist();renderTracker()});
  $('huntReset').addEventListener('click',()=>{if(confirm('Μηδενισμός μετρητή; (θα ξεκινήσεις νέο hunt)')){$('huntTotal').value=0;try{localStorage.setItem(LSK,JSON.stringify({total:0,found:0}))}catch{}renderTracker()}});
  // found shiny: double-click total? keep simple: separate button
  const foundBtn=document.createElement('button');foundBtn.type='button';foundBtn.className='action-btn';foundBtn.textContent='✨ Βρήκα shiny!';
  foundBtn.addEventListener('click',()=>{
    const saved=loadHunt();saved.found=(Number(saved.found)||0)+1;saved.total=Number($('huntTotal').value)||0;
    try{localStorage.setItem(LSK,JSON.stringify(saved))}catch{}
    renderTracker();
  });
  $('huntReset').before(foundBtn);
  $('diffTrainers').addEventListener('change',renderOdds);
  $('useCharm').addEventListener('change',renderOdds);
  $('charmMult').addEventListener('input',renderOdds);
  $('attemptCount').addEventListener('input',renderProbOut);
  // restore total from storage on load
  try{const saved=loadHunt();if($('huntTotal'))$('huntTotal').value=Number(saved.total)||0}catch{}
  renderOdds();renderTracker();
})();
