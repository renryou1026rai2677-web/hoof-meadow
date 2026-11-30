(async function game() {
  'use strict';
  const M = window.Meadow,scout=window.MeadowScouting,R=window.MeadowRacing,H=window.RaceHistory,C=window.RaceConditions,F=window.RacePrizes;
  const slot = 'hoof-meadow.career.v3';
  const albumSlot = 'hoof-meadow.retired.v1';
  let album=[];
  let browseAge=2,lessonGroup='コース調教',trainingLoad='normal';
  const B=window.RaceBook,P=window.MeadowProgram;
  let selectedCandidate='sprint';
  const welcomeDraft={};
  const soundSlot = 'hoof-meadow.sound';
  const main = document.querySelector('#main');
  const dialog = document.querySelector('#dialog');
  const notice = document.querySelector('#notice');
  let persisted = true;
  let sound = false;
  let state = M.create();
  let audioContext;
  let noticeTimer;
  let animation;
  let animationResult;
  let dialogOpener;
  let lastTab;
  let welcoming=false;

  let startupCandidate,stored=null,savedAlbum=[];
  try{stored=JSON.parse(localStorage.getItem(slot));savedAlbum=JSON.parse(localStorage.getItem(albumSlot))||[];}catch{}
  await window.RacingArchiveScreen.run(async progress=>{
    startupCandidate||=stored?.version===3&&Number.isSafeInteger(stored.lot)&&H.eras.includes(stored.era)?M.reopenWelcome(stored):state;
    await window.RacingArchive.prepare(startupCandidate,Array.isArray(savedAlbum)?savedAlbum:[],progress);
  },main);
  const readSave=raw=>JSON.parse(raw,(_key,v)=>v&&v.version===3&&Array.isArray(v.outcomes)?M.upgrade(v):v);
  try {
    const saved = readSave(localStorage.getItem(slot));
    if(stored?.registered&&stored.phase!=='end'&&!stored.schedule&&M.dated(saved)&&M.valid(saved)){
      try{if(!localStorage.getItem('hoof-meadow.career.before-dates.v1'))localStorage.setItem('hoof-meadow.career.before-dates.v1',JSON.stringify(stored));}catch{}
    }
    if(M.isWelcomeDraft(stored)&&M.isWelcomeDraft(saved)&&saved.lot===stored.lot&&M.valid(startupCandidate))state=startupCandidate;
    else if (M.valid(saved)) state = saved;
    else state = M.migrate(JSON.parse(localStorage.getItem('hoof-meadow.spring.v1'))) || state;
    const savedAlbum=readSave(localStorage.getItem(albumSlot));
    if(Array.isArray(savedAlbum)) album=savedAlbum.filter(v=>M.valid(v)&&v.phase==='end');
    sound = localStorage.getItem(soundSlot) === 'on';
  } catch { persisted = false; }

  if(!state.registered&&!state.era)state=M.create({farm:state.farm,horse:state.horse,type:state.type,lot:state.lot});
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon = (key, cls = '') => `<canvas class="${cls}" data-pixel="${key}" aria-hidden="true"></canvas>`;
  const paint = root => PixelArt.paintAll(root);
  const tab = () => ['races','journal','career'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'farm';
  const signed = n => n < 0 ? `−${Math.abs(n)}` : `+${n}`;
  const tag = (text,kind='') => `<span class="tag ${kind}">${text}</span>`;
  const deltaTag = ({key,delta}) => tag(`${M.stats[key].name} ${signed(delta)}`, (key==='fatigue'?delta>0:delta<0) ? 'down' : '');
  const button = (cmd,label,style='primary',value='') => `<button type="button" class="${style}" data-do="${cmd}" data-value="${value}">${label}</button>`;
  const raceMeta = race => `${race.day} · ${race.venue}${race.raceNo?' '+race.raceNo+'R':''} · ${C.courseLabel(race)} ${race.distance.toLocaleString('ja-JP')}m · ${race.grade} · ${race.minAge}歳${race.maxAge===race.minAge?'':'以上'} · ${race.fieldSize}頭立て`;
  const career = () => M.careerStats(state);
  const phaseName = () => M.at(state).label;
  const currentAge = () => M.currentAge(state);
  

  function soundEffect(kind='select') {
    if (!sound) return;
    try {
      audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === 'suspended') audioContext.resume().catch(()=>{});
      const tones = kind === 'result' ? [392,494,587,784] : kind === 'train' ? [440,587,659] : [523,659];
      const t = audioContext.currentTime;
      tones.forEach((hz,i)=>{
        const osc = audioContext.createOscillator(), gain = audioContext.createGain();
        osc.type = 'triangle'; osc.frequency.value = hz;
        gain.gain.setValueAtTime(.0001,t+i*.075);
        gain.gain.exponentialRampToValueAtTime(.055,t+i*.075+.008);
        gain.gain.exponentialRampToValueAtTime(.0001,t+i*.075+.15);
        osc.connect(gain); gain.connect(audioContext.destination);
        osc.start(t+i*.075); osc.stop(t+i*.075+.17);
      });
    } catch { /* The game also works on devices without audio. */ }
  }
  function toast(copy) {
    clearTimeout(noticeTimer); notice.textContent = copy; notice.classList.add('show');
    noticeTimer = setTimeout(()=>notice.classList.remove('show'),3300);
  }
  function save() {
    try { localStorage.setItem(slot,JSON.stringify(state)); persisted = true; }
    catch { persisted = false; }
  }
  function updateSound() {
    const el = document.querySelector('#sound');
    const label = sound ? '効果音をオフにする' : '効果音をオンにする';
    el.title = label; el.setAttribute('aria-label',label); el.setAttribute('aria-pressed', String(sound));
    el.innerHTML = icon(sound?'sound':'mute'); paint(el);
  }
  function title(name) {
    return `<div class="page-title"><h1>${name}</h1><div class="calendar">${icon('calendar')}<span class="season">${M.horse(state).sex}${currentAge()}歳</span><b>${state.era?H.yearOf(state)+'年・':''}${state.phase==='end'?'引退':esc(phaseName())}</b></div></div>`;
  }
  function heading(name,addon='') {
    return `<div class="section-heading"><div class="heading-left"><i class="section-anchor" aria-hidden="true"></i><h2>${name}</h2></div>${addon}</div>`;
  }
  function modal(name,body,wide=false) {
    if (!dialog.open) dialogOpener = document.activeElement;
    cancelAnimationFrame(animation);
    dialog.className = wide ? 'wide' : '';
    dialog.innerHTML = `<div class="modal-head"><h2 id="dialog-title">${name}</h2><button type="button" class="close" aria-label="閉じる" data-do="close">×</button></div><div class="modal-body">${body}</div>`;
    paint(dialog);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function closeDialog() {
    if (dialog.open) dialog.close();
  }
  function meter(key) {
    const info = M.stats[key];
    const v = state[key];
    const energy = key === 'energy';
    return `<div class="${energy?'energy-box':'attribute'}"><div class="${energy?'stat-head':'stat-line'}"><span class="label">${icon(info.icon)}${info.name}</span><span class="stat-value">${v}${energy?'<small> / 100</small>':''}</span></div><div class="meter" role="meter" aria-label="${info.name}" aria-valuenow="${v}" aria-valuemin="0" aria-valuemax="100"><i style="--width:${v}%;--fill:${info.color}"></i></div></div>`;
  }
  function commentList(items){
    return `<dl class="observation-list">${items.map(n=>`<div><dt>${esc(n.topic)}</dt><dd>${esc(n.text)}</dd></div>`).join('')}</dl>`;
  }
  function horseComment(){return esc(HorseObservations.caption(state));}
  const coats=[
    ['栗毛','./assets/paddock.png','赤みのある毛並み'],['芦毛','./assets/paddock-grey.png','灰色の毛並み'],['黒鹿毛','./assets/paddock-bay.png','濃い色の毛並み'],
    ['栗毛','./assets/horse-copper-blaze.webp','幅広い白斑と四肢の白い靴下'],['青毛','./assets/horse-midnight.webp','青紫に光る黒い馬体'],['鹿毛','./assets/horse-bay-star.webp','額の小さな白斑と黒いたてがみ'],
    ['栗毛','./assets/horse-flaxen.webp','淡い色の長いたてがみ'],['芦毛','./assets/horse-fleabitten.webp','白銀の馬体に細かな斑点'],['青鹿毛','./assets/horse-seal-stripe.webp','鼻筋の白い線と黒いたてがみ']
  ];
  const candidate=slot=>M.horse({...state,type:slot});
  function portrait(p){const [coat,img,mark]=coats[p.portrait];return `<img src="${img}" alt="${coat}のサラブレッド。${mark}">`;}
  function candidateFacts(type,lot) {
    const h=M.horse({...state,type,lot}),[coat,,mark]=coats[h.portrait];
    return `<div class="bloodline"><strong>${h.nickname}</strong> ${tag(h.sex+'・2歳')}<p>${coat} · ${mark}　│　${h.birth}産</p><p>${scout.firstLook(h)}</p></div><div class="genes">${M.statKeys.map(k=>`<div><small>${M.stats[k].name} · 現在</small><b>${h.initial[k]}</b></div>`).join('')}</div>`;
  }
  function routePreview(type){
    return `<strong>放牧地での様子</strong><p>${scout.company(candidate(type))}</p>`;
  }
  function notesFor(s){
    const notes=[];
    for(const entry of [...s.journal].reverse()){
      const source=entry.type==='race'?s.outcomes[entry.outcomeIndex??M.stage(entry)]:entry;
      const note=source?.note;
      if(note&&!notes.some(item=>item.note===note))notes.push({note,observations:source.observations,date:M.entryDate(entry)});
      if(notes.length===4)break;
    }
    return notes;
  }
  function stableReport(s){
    const p=M.horse(s),notes=notesFor(s);
    return `<h3 class="record-head">厩舎の観察手帳</h3><div class="field-notes">${notes.map(n=>`<div><small>${esc(n.date)}</small>${n.observations?.length?commentList(n.observations):`<p>${esc(n.note)}</p>`}</div>`).join('')}<div><small>入厩時の見立て</small><p>${scout.firstLook(p)} ${scout.company(p)}</p></div></div>`;
  }
  function surfaceNotebook(s){
    if(s.phase==='end')return '';
    return `<section class="panel surface-notebook"><h2>芝・ダート・障害の見立て</h2><p class="surface-intro">調教と実戦の動きから、少しずつ見極めます。</p><div class="surface-cards">${['芝','ダート','障害'].map(kind=>{const v=SurfaceObservations.view(s,kind);return `<article><div class="surface-heading"><h3>${kind}</h3><strong>${esc(v.label)}</strong></div><p>${esc(v.text)}</p><small>${v.work||v.races?`見極めに使えた記録：調教 ${v.work}回・実戦 ${v.races}戦`:'体調を整えて、まずは練習から'}</small></article>`;}).join('')}</div><p class="surface-footnote">疲れや仕上がりに左右された日は判断を保留します。飛越の技術と、障害への向き不向きは別々に見ます。</p></section>`;
  }
  function fanCard(s,context='active'){
    const mail=FanMail.collect(s);
    return `<section class="fan-card" aria-label="ファンからの便り"><span class="letter-seal" aria-hidden="true">便り</span><div><h2>ファンからの便り${mail.unread?`<span class="mail-unread">未読 ${mail.unread}通</span>`:''}</h2><p>${esc(mail.label)}</p><small>${mail.letters.length?`届いた便り ${mail.letters.length}通 · 最新「${esc(mail.letters[0].title)}」`:'活躍を重ねると、牧場に手紙が届きます。'}</small></div>${button('letters','手紙箱を開く','sub-button',context)}</section>`;
  }
  const letterHorse=context=>context==='active'?state:/^\d+$/.test(context)?album[Number(context)]:null;
  function mailbox(context='active'){
    const s=letterHorse(context);if(!s)return;
    const mail=FanMail.collect(s);
    modal('ファンからの便り',`<p class="mail-intro">${esc(s.horse)}を応援する人たちから、牧場へ。</p><p>${esc(mail.label)}</p><div class="letter-list">${mail.letters.length?mail.letters.map(l=>button('letter',`<span><small>${esc(l.when)}の歩みに寄せて${l.read?'':' · 未読'}</small><strong>${esc(l.title)}</strong><small>${esc(l.sender)}</small></span><span>読む</span>`,'letter-row',context+':'+l.id)).join(''):'<p class="empty-note">手紙箱はまだ空です。勝利や惜しい走りを重ねるうちに、応援してくれる人が増えていきます。</p>'}</div><p class="mail-note">手紙は引退後も「歴代の愛馬」から読み返せます。</p>`);
  }
  function readLetter(value){
    const [context,id]=value.split(':'),s=letterHorse(context);if(!s)return;
    const letter=FanMail.collect(s).letters.find(l=>l.id===id);if(!letter)return;
    FanMail.read(s,id);
    if(context==='active')save();else{try{localStorage.setItem(albumSlot,JSON.stringify(album));}catch{toast('既読の保存ができませんでした。手紙はまた読み返せます。');}}
    render();
    modal('牧場に届いた手紙',`<article class="fan-letter"><small>${esc(letter.when)}の歩みに寄せて</small><h3>${esc(letter.title)}</h3><p class="letter-to">${esc(letter.horse)}と牧場のみなさんへ</p><p class="letter-body">${esc(letter.body)}</p><p class="letter-from">${esc(letter.sender)}</p></article><div class="modal-actions">${button('letters','手紙箱に戻る','sub-button',context)}</div>`);
  }
function generationPanel(s){
    if(!s.era)return '';
    const names=H.contemporaries(s);
    return `<section class="generation-card"><div><small>${s.era-2}年生まれの世代</small><strong>${s.era}年に入厩</strong></div><p>同じ年に生まれたライバル</p>${!s.registered?'<small class="era-coverage">1970〜2021年の入厩世代から抽選。番組の少ない1985年以前は出にくくなっています。育成開始前は、ページを開き直すたびに世代と若馬を再抽選します。育成開始後は同じ世代で続けられます。</small>':''}${H.coverage(s.era).majorOnly?'<small class="era-coverage">この年代は確認済みの主要競走を収録。一般戦は未収録です。</small>':''}<div class="rival-links">${names.map(key=>button('rival',esc(H.name(key)),'sub-button',key)).join('')}</div></section>`;
  }
  function aptitudeTable(groups,estimate=false){
    return `<div class="aptitude-groups">${groups.map(group=>`<div class="aptitude-group"><h4>${group.name}</h4><div>${group.items.map(item=>`<span class="aptitude-chip"><span>${item.label}</span><b class="aptitude-grade grade-${item.grade||'unknown'}">${item.grade||'—'}</b>${estimate?`<small>${item.count?item.count+'戦':'未判定'}</small>`:''}</span>`).join('')}</div></div>`).join('')}</div>`;
  }
  function retiredAptitudes(s){
    if(s.phase!=='end')return '';
    const h=M.horse(s);
    return `<section class="revealed-aptitudes"><h3>引退後の適性記録</h3><p>得意距離 ${h.range[0].toLocaleString()}〜${h.range[1].toLocaleString()}m · 成長型 ${h.curve}</p>${aptitudeTable(HorseAptitudes.retired(s))}<p class="footnote">A〜Dで表示。競走生活を終えた愛馬の適性を公開しています。</p><h3>この馬の癖と好き嫌い</h3><dl class="retired-habits">${HorseTraits.retired(s).map(([label,text])=>`<div><dt>${esc(label)}</dt><dd>${esc(text)}</dd></div>`).join('')}</dl></section>`;
  }
  function rivalPhoto(key){
    const photo=(window.MeadowPhotos||[]).find(p=>p.name===H.name(key)&&p.born===H.born(key));
    if(!photo)return '';
    return `<figure class="rival-photo"><img src="${photo.file}" alt="${esc(photo.caption)}" width="${photo.width}" height="${photo.height}"><figcaption>${esc(photo.caption)}<small>写真：${esc(photo.creator)} · <a href="${photo.sourceUrl}" target="_blank" rel="noopener">原写真</a> · <a href="${photo.licenseUrl}" target="_blank" rel="noopener">${photo.license}</a><br>${photo.changes}</small></figcaption></figure>`;
  }
  function historicalTraits(key,cutoff){
    const source=H.memorial(key),records=H.recordsBefore(key,{date:cutoff}).filter(e=>e.place>0),placed=records.filter(e=>e.place<=3);
    const conditions=[];
    for(const surface of ['芝','ダート','障害']){
      const distances=placed.filter(e=>e.r.surface===surface).map(e=>e.r.distance);
      if(distances.length){const lo=Math.min(...distances),hi=Math.max(...distances);conditions.push(`${surface} ${lo.toLocaleString()}${hi===lo?'':'〜'+hi.toLocaleString()}m`);}
    }
    const style=({front:'前で流れを作る逃げ',steady:'好位で運ぶ先行',late:'中団から追い上げる差し',deep:'後方で脚をためる追込'})[H.styleOf(key,cutoff)];
    const venues=[...new Set(placed.map(e=>e.r.venue))].map(venue=>({venue,count:placed.filter(e=>e.r.venue===venue).length})).sort((a,b)=>b.count-a.count);
    return `<section class="rival-evidence"><h3>記録から見るこの時期の走り</h3>${records.length?`<p>${records.some(e=>e.passing>0)?style+'が近走の中心です。':'脚質を判断できる通過記録はまだありません。'}${conditions.length?'3着以内の記録がある距離は '+esc(conditions.join(' ／ '))+'。':''}${venues[0]?.count>=3?esc(venues[0].venue)+'での好走を重ねています。':''}</p>`:'<p>この時期の走りを判断できる記録はまだありません。</p>'}<p class="footnote">好走した距離や脚質は、ここまでの出走記録からの見立てです。成長や条件によって走りは変わります。</p>${source?`<a href="https://jra-van.jp/fun/memorial/${source.id}.html" target="_blank" rel="noopener">JRA-VAN 名馬メモリアルでこの馬を見る</a>`:''}</section>`;
  }
  function rivalProfile(key,returnTo=''){
    const races=H.starts(key),year=H.yearOf(state),part=M.stage(state)%4;
    const cutoff=state.day||year+['-01-01','-07-01','-09-01','-11-25'][part];
    const past=races.filter(e=>M.courses[e.race].date<cutoff),upcoming=races.filter(e=>M.courses[e.race].date>=cutoff&&M.courses[e.race].year<=state.era+4);
    const wins=past.filter(e=>e.place===1),graded=wins.filter(e=>P.isGraded(M.courses[e.race].grade));
    const row=(e,future)=>{
      const r=M.courses[e.race],idx=M.nextMeeting(state,r.id),active=M.at(state).optionSet.has(r.id),reason=M.entryReason(state,r.id);
      const target=state.registered&&future&&idx>=0?(active&&!reason?button('raceprep','一緒に出走','sub-button',r.id):button('plan','目標にする','sub-button',r.id)):'';
      return `<div class="rival-start"><div><small>${r.day} · ${r.venue} ${r.surface}${r.distance}m</small><b>${esc(r.name)}</b></div><span>${future?'出走予定':e.place?e.place+'着':'競走中止'}</span>${target}</div>`;
    };
    modal(esc(H.name(key)),`${rivalPhoto(key)}<p>${H.born(key)}年生まれ · ${H.age(key,year)}歳 · ${races.some(e=>M.courses[e.race].majorOnly)?'収録競走では':'ここまで'}${past.length}戦${wins.length}勝${graded.length?'・重賞'+graded.length+'勝':''}</p>${historicalTraits(key,cutoff)}${past.length?`<h3>これまでの史実の出走</h3>${past.slice(-10).map(e=>row(e,false)).join('')}`:'<p>この時期にはまだ出走記録がありません。</p>'}${upcoming.length?`<h3>今後の史実の出走</h3>${upcoming.slice(0,12).map(e=>row(e,true)).join('')}`:'<p>収録期間内の今後の出走記録はありません。</p>'}<div class="modal-actions">${returnTo?button('raceprep','出馬表へ戻る','sub-button',returnTo):button('close','閉じる','sub-button')}</div>`,true);
  }
  function starter() {
    const type=selectedCandidate;
    return `<div class="page-title"><h1>愛馬を迎える</h1>${button('goCareer','愛馬の歩みを見る','sub-button')}</div><div class="welcome">
    <div class="panel welcome-art"><div class="landscape" id="candidate-art">${portrait(candidate(type))}<div class="horse-info"><h2>デビュー前の放牧地</h2><div class="identity">${state.era||H.eraFor(state.lot)}年・2歳の夏</div></div></div><p class="scene-caption"><i class="speech"></i>この一頭と、新馬戦から引退まで。</p><div id="route-preview" class="route-preview">${routePreview(type)}</div>${generationPanel({...state,era:state.era||H.eraFor(state.lot)})}</div>
    <form class="panel registration" id="register-form"><h2>${icon('barn')} 牧場登録</h2>
    <label for="farm-name">牧場名</label><input id="farm-name" maxlength="16" required value="${esc(welcomeDraft.farm??state.farm)}" autocomplete="off">
    <fieldset><legend>迎える若馬 · この世代の4頭</legend><div class="foal-picks">${Object.keys(M.profiles).map(key=>[key,candidate(key)]).map(([key,p])=>`<label><input type="radio" name="foal" value="${key}" ${key===type?'checked':''}><span>${icon('horse')}${p.nickname}<small>${p.sex} · ${coats[p.portrait][0]}</small></span></label>`).join('')}</div></fieldset>
    <div id="foal-facts">${candidateFacts(type,state.lot)}</div>
    <label for="horse-name">愛馬の名前</label><input id="horse-name" maxlength="12" required value="${esc(welcomeDraft.horse??(state.horse!=='コハク'?state.horse:M.profiles[type].nickname))}" autocomplete="off">
    <button class="primary start-career" type="submit">この馬と育成を始める　›</button></form></div>`;
  }
  function prizeSummary(s){
    const f=F.ledger(s);
    return `<section class="prize-summary" aria-label="愛馬の賞金"><div><small>獲得賞金</small><strong>${F.money(f.cash)}</strong></div><div><small>平地収得賞金 · ${F.className(f.flat)}</small><strong>${F.money(f.flat)}</strong></div><div><small>障害収得賞金 · ${F.className(f.jump,true)}</small><strong>${F.money(f.jump)}</strong></div><p>収得賞金は出走クラスを決めるための額です。${f.reference?'一部の獲得賞金はゲーム参考額で集計しています。':''}</p></section>`;
  }
  function racePrize(r){
    const p=F.table(r),limit=F.entryAmount(r),choice=F.selection(state,r);
    const source=p.basis==='official'?'公式本賞金':p.basis==='recorded'?'成績記録の賞金（付加賞を含む場合あり・収得賞金は本賞相当額で概算）':'ゲーム参考額';
    const selection=choice.status==='priority'?`${choice.via}の成績により優先出走`:choice.status==='qualified'?`賞金順で出走可 · 出走馬決定賞金 ${F.money(choice.amount)}`:choice.status==='lottery-pass'?'賞金同額の抽選で出走可':r.majorOnly?'主要競走の招待枠':limit!==null?`収得賞金 ${F.money(limit)}以下`:'年齢・性別などの出走条件を満たしています';
    return `<details class="race-prize" open><summary>賞金と出走条件</summary><div class="prize-places">${p.amounts.map((amount,i)=>`<span><small>${i+1}着</small><b>${F.money(amount)}</b></span>`).join('')}</div><p>1着の収得賞金加算 ${F.money(F.award(r,1).earned)}${F.award(r,2).earned?` · 2着 ${F.money(F.award(r,2).earned)}`:''}</p><p>${esc(selection)}</p><small>${source}。収得賞金の算入方法・クラス区分は全年代共通です。</small></details>`;
  }
  function profile() {
    const p=M.horse(state);
    return `<div class="overview"><figure class="panel pasture"><div class="landscape">${portrait(M.horse(state))}<div class="scene-top"><button class="location change-farm" data-do="rename" title="牧場名と馬名を変更">${icon('pin')}${esc(state.farm)}　✎</button><span class="weather">${icon('sun')}放牧地</span></div>
    <div class="horse-info"><div class="horse-title"><h2>${esc(state.horse)}</h2><button class="edit-name" data-do="rename" aria-label="牧場名と馬名を変更"><i class="pencil"></i></button></div><div class="identity"><span>${M.horse(state).sex}${currentAge()}歳</span><i></i><span>${coats[p.portrait][0]}</span><i></i><span>${p.birth}産</span></div></div></div>
    <figcaption class="scene-caption"><i class="speech"></i><span>${horseComment()}</span></figcaption></figure>
    <section class="panel status"><h2 class="panel-title">${icon('chart')}愛馬のステータス</h2>${meter('energy')}<div class="attributes">${M.keys.filter(k=>k!=='energy').map(meter).join('')}</div><details class="technique-status"><summary>走りの技術</summary><div class="attributes">${['gate','jump','composure','balance','burst'].map(meter).join('')}</div></details><details class="ability-help"><summary>能力は何に効く？</summary><p>スピードは追走の速さ、スタミナは長い距離の持続力、パワーは砂や重い馬場での推進力です。レースによって、それぞれの比重が変わります。</p><p>発馬は出遅れを減らし、折り合いは道中の消耗を抑えます。コーナリングは曲がる動作と内への収まり、瞬発力は終盤の加速、飛越は障害での減速を改善します。外を通る距離の損と、曲がる技術の不足は別に記録します。</p><p>出走でも能力が育ちます。十分な間隔と体調を確保すると学びやすく、連闘や疲れが残る状態では伸びが小さくなります。好調で走った後の4週間は、回復してから関連する稽古をすると学びを定着させやすくなります。成長型が晩成でも、若いうちから実戦を重ねられます。</p></details><div class="condition-row"><span>仕上がり <b>${state.sharpness}</b></span><span>疲労 <b>${state.fatigue}</b>/100</span></div><div class="stable-apt"><h3>厩舎の観察</h3>${commentList(HorseObservations.stable(state))}</div></section></div>`;
  }
  function actionCard([key,a]) {
    const gains = M.effects(state,key,trainingLoad);
    const allowed = M.canTrain(state,key,trainingLoad);
    const abilities=gains.filter(x=>M.abilities.includes(x.key)||x.key==='bond');
    const condition=gains.filter(x=>['energy','fatigue','sharpness'].includes(x.key));
    return `<button class="action-card ${a.color}" type="button" data-do="action" data-value="${key}" ${allowed?'':'disabled'}><span class="action-top"><span class="item-tile">${icon(a.icon)}</span><span class="card-arrow" aria-hidden="true">›</span></span><strong>${a.name}</strong><span class="short">${allowed ? a.summary : M.trainingDays(state)===0?'今日は目標の開催日です':'体力が足りません'}</span><span class="lesson-effects"><small>能力・信頼の伸び</small><span class="tags">${abilities.filter(x=>x.delta>0).map(deltaTag).join('')||'<span class="footnote">能力の変化なし</span>'}</span><small>体調と仕上がり</small><span class="tags">${condition.filter(x=>x.delta!==0).map(deltaTag).join('')}</span></span>${M.connection(state,key)?'<small class="lesson-link">前の経験とつながる</small>':''}</button>`;
  }
  function ticket() {
    const r=M.courses[state.target],cs=career(),openCount=M.at(state).options.filter(id=>!M.entryReason(state,id,cs)).length;
    return `<section class="next-section"><div class="next-race"><div class="race-ticket-icon">${icon('flag')}</div><div class="upcoming-copy"><small>${phaseName()} · ${r?'目標レース':'出走先を選べます'}</small><strong>${r?r.name:'出走プラン'}</strong></div><span class="race-detail">${r?raceMeta(r):'出走可 '+openCount+' 戦'}</span>${button('picker',r?'選択・出走　›':'レースを選ぶ　›','race-link')}</div></section>`;
  }
  function savedPlan(){
    const w=state.wish;if(!w||state.phase==='end'||!M.courses[w.id])return '';
    const r=M.courses[w.id],now=M.at(state).optionSet.has(w.id),reason=now?M.entryReason(state,w.id):'';
    const when=M.dated(state)?`あと${Math.max(0,CareerClock.diff(state.day,r.date))}日`:`${M.ageAt(w.index)}歳・${M.calendar(w.index,state).label}`;
    return `<section class="wish-strip"><div><small>手帳の目標 · ${when}</small><strong>${esc(r.name)}</strong><span>${raceMeta(r)}${now?'　／　'+(reason||'出走できます'):''}</span></div>${now&&!reason?button('raceprep','出走準備へ','primary',w.id):''}${button('unplan','目標から外す','sub-button')}</section>`;
  }
  function stageBox() {
    if(state.phase==='end')return `<section class="feature-box">${icon('trophy')}<div class="feature-text"><h2>${esc(state.horse)}は引退しました</h2><p>通算${career().starts}戦${career().wins}勝。競走生活の記録を振り返れます。</p></div>${button('season','引退アルバムへ')}</section>`;
    return `<section class="feature-box">${icon('flag')}<div class="feature-text"><h2>${esc(phaseName())}の調整が終わりました</h2><p>出走先を選ぶか、今期は休養して次の時期に進めます。</p></div>${button('picker','出走・休養を選ぶ　›')}</section>`;
  }
  function farm() {
    return title('牧場ホーム')+prizeSummary(state)+fanCard(state)+profile()+surfaceNotebook(state)+savedPlan()+(M.dated(state)&&M.trainingDays(state)===0?`<section class="due-race"><b>今日は目標レースの開催日です</b><p>出走するか、目標を外して次の予定へ進みましょう。</p>${button('raceprep','出走準備へ','primary',state.target||state.wish?.id)}${button('unplan','目標を外す','sub-button')}</section>`:'')+(state.phase==='train'?`<section class="actions-region">${heading('今週の育成',`<span class="week-count">${M.dated(state)?M.trainingDays(state)+'日間の調整':'調整 '+M.week(state)+' / 3 週'}</span>`)}<aside class="training-advice"><b>今週の組み立て</b>${M.trainingAdvice(state).map(note=>`<p>${esc(note)}</p>`).join('')}</aside><div class="training-loads"><span>調教の負荷</span>${Object.entries(M.loads).map(([key,l])=>`<button type="button" class="age-tab" data-do="load" data-value="${key}" aria-pressed="${key===trainingLoad}">${l.name}</button>`).join('')}<small>${trainingLoad==='hard'?'伸びを狙う分、体力と疲労の負担が大きくなります。':trainingLoad==='light'?'伸びは控えめ。体力を残して次週につなぎます。':'基本の負荷。メニューの役割を生かします。'}</small></div><div class="lesson-tabs">${[...new Set(Object.values(M.actions).map(a=>a.group))].map(g=>`<button class="age-tab" type="button" data-do="lesson" data-value="${g}" aria-pressed="${g===lessonGroup}">${g}</button>`).join('')}</div><div class="action-grid">${Object.entries(M.actions).filter(([,a])=>a.group===lessonGroup).map(actionCard).join('')}</div></section>`+ticket()+`<div class="farm-rest">${button('skipcheck','期間を決めて休養','sub-button')}</div>`:stageBox());
  }
  function racePage(){return title('レース番組')+savedPlan()+B.panel(state);}
  function picker(){if(state.target&&M.at(state).optionSet.has(state.target)&&!M.entryReason(state,state.target)){prepareRace(state.target);return;}go('races');}
  function journalPage() {
    const log=[...state.journal].reverse().map(e=>{
      const d=esc(e.oldDate||M.entryDate(e));
      if(e.type==='action'){
        const a=M.actions[e.key],change=Array.isArray(e.change)?e.change.filter(x=>x&&Object.hasOwn(M.stats,x.key)&&Number.isFinite(x.delta)).map(deltaTag).join(''):'';
        return `<article class="log-entry">${icon(a.icon)}<div><small>${d}</small><strong>${a.name}${e.load&&e.load!=='normal'?' · '+M.loads[e.load].name:''}</strong>${e.observations?.length?commentList(e.observations):`<p>${esc(e.note||a.after)}</p>`}<div class="tags">${change}</div></div></article>`;
      }
      const r=state.outcomes[e.outcomeIndex??M.stage(e)];
      if(!r)return '';
      const detail=r.skipped?`<p>出走を見送り、体力が${r.recovery}回復しました。</p>`:`<p>${esc(r.runners.find(n=>n.id===0).name)}は「${M.strategies[r.strategy].name}」で出走しました。</p>${r.observations?.length?commentList(r.observations):r.note?`<p>${esc(r.note)}</p>`:''}`;
      return `<article class="log-entry">${icon(r.skipped?'pasture':'flag')}<div><small>${d}</small><strong>${r.skipped?'休養で英気を養う':`${M.resultName(r)} · ${r.rank}着`}</strong>${detail}</div></article>`;
    }).join('');
    return title('育成日誌')+fanCard(state)+`<section class="panel list-panel"><h2 class="panel-title">${icon('book')}${esc(state.horse)}の記録</h2>${log||'<p class="empty-note">最初の育成を終えると、ここに一週目の記録が残ります。</p>'}</section>`;
  }
  function recordCard(s){
    const c=M.careerStats(s),p=M.horse(s);
    const title=c.classic?'クラシック三冠馬':c.g1?`GⅠ ${c.g1}勝の優勝馬`:c.graded?'重賞ウイナー':c.wins?'勝利をつかんだ競走馬':c.starts?'ターフを駆けた競走馬':'牧場で過ごした若馬';
    const ranks=s.outcomes.filter(r=>!r.skipped);
    const scores=ranks.map(r=>r.rank);
    const best=Math.min(...scores);
    const highlights=[];
    if(ranks.length)highlights.push(['初出走',ranks[0]]);
    const firstWin=ranks.find(r=>r.rank===1);
    if(firstWin)highlights.push(['初勝利',firstWin]);
    const firstG1=ranks.find(r=>!r.legacy&&r.rank===1&&P.gradeBand(M.courses[r.race].grade)==='GⅠ');
    if(firstG1)highlights.push(['GⅠ初制覇',firstG1]);
    const milestones=highlights.map(([label,r])=>`<div class="placing"><span>${label}</span><strong>${M.resultName(r)}</strong><time>${M.resultDate(s,r)}</time></div>`).join('');
    return `<div class="result-lead"><div class="album-face">${portrait(p)}</div><div><small>${esc(s.farm)} · ${p.sex} · ${coats[p.portrait][0]}</small><strong>${esc(s.horse)}</strong><span>${title}</span></div></div><div class="career-counts"><div><small>通算戦績</small><b>${c.starts}戦${c.wins}勝</b></div><div><small>GⅠ勝利</small><b>${c.g1}勝</b></div><div><small>最高着順</small><b>${scores.length?best+'着':'未出走'}</b></div></div>${prizeSummary(s)}${milestones}${retiredAptitudes(s)}`;
  }

  function pastHorses(){
    return `<section class="panel list-panel"><h2 class="panel-title">${icon('book')}歴代の愛馬</h2>${album.length?album.map((v,i)=>`<div class="placing"><strong>${esc(v.horse)}</strong><span>${v.era?v.era+'年入厩 · ':''}${M.careerStats(v).starts}戦${M.careerStats(v).wins}勝</span>${button('past','記録を見る','sub-button',i)}</div>`).join(''):'<p class="empty-note">まだ引退した愛馬はいません。育てた馬の戦績・観察手帳・適性は、次の若馬を迎えたあともここに残ります。</p>'}</section>`;
  }
  function archivePage(){
    return `<div class="page-title"><h1>愛馬の歩み</h1>${button('goFarm','愛馬を迎える画面へ','sub-button')}</div><p class="archive-intro">${esc(state.farm)}で、ともに歩んだ競走生活。新しい愛馬を迎える前にも、これまでの記録を読み返せます。</p>`+pastHorses();
  }
  function careerPage(){
    const s=state;
    const rows=s.outcomes.map((r,i)=>`<div class="placing"><small>${M.resultDate(s,r)}</small><strong>${r.skipped?`${r.days||''}日間の休養`:M.resultName(r)}</strong>${r.skipped?'':button('result',`${r.rank}着`,'sub-button',i)}</div>`).reverse().join('');
    return title('愛馬の歩み')+generationPanel(s)+fanCard(s)+surfaceNotebook(s)+`<section class="panel list-panel">${recordCard(s)}<p class="g1-license">${s.phase==='end'?'引退済み':H.coverage(H.yearOf(s)).majorOnly?'主要競走の招待枠で出走できます':'現在は'+F.className(F.ledger(s).flat)+'。目標レースの条件・賞金順は各番組で確認できます'}</p>${stableReport(s)}<h3 class="record-head">現在の能力</h3><div class="genes">${M.abilities.map(k=>`<div><small>${M.stats[k].name}</small><b>${s[k]}</b></div>`).join('')}</div><h3 class="record-head">出走と休養の記録</h3>${rows||'<p class="footnote">デビュー前です。</p>'}<div class="modal-actions">${s.phase==='end'?button('season','引退アルバムへ'):button('retirecheck','引退を検討する','sub-button')}</div></section>${album.length?pastHorses():''}`;
  }
  function render() {
    const draft=main.querySelector('#register-form');
    if(draft){welcomeDraft.farm=draft.querySelector('#farm-name').value;welcomeDraft.horse=draft.querySelector('#horse-name').value;}
    const current=!state.registered&&tab()!=='career'?'farm':tab();
    main.innerHTML=!state.registered?(current==='career'?archivePage():starter()):current==='races'?racePage():current==='journal'?journalPage():current==='career'?careerPage():farm();
    document.querySelector('nav').hidden=false;
    document.querySelectorAll('[data-tab]').forEach(a=>{
      a.hidden=!state.registered&&!['farm','career'].includes(a.dataset.tab);
      if(a.dataset.tab==='farm')a.lastChild.textContent=state.registered?'牧場ホーム':'愛馬を迎える';
      if(a.dataset.tab===current) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    document.querySelector('#save-state').innerHTML=persisted?'<i class="save-dot"></i>オートセーブ':'このブラウザでは保存できません';
    paint(main);
    if (lastTab && lastTab !== current) window.scrollTo(0,0);
    lastTab = current;
  }
  function restDialog(){
    const today=M.dated(state)?state.day:null;
    const target=M.courses[state.target||state.wish?.id];
    const blocks=[7,14,28].map(days=>{
      const duration=today?(CareerClock.interval(state,M.courses,days)||Math.min(days,CareerClock.diff(today,CareerClock.end(state))+1)):days;
      const finish=today?[CareerClock.add(today,duration),CareerClock.end(state)].sort()[0]:'';
      return `<div class="rest-choice"><b>${days/7}週間の休養</b><p>${today?CareerClock.label(finish)+'まで · '+duration+'日間':''}</p><small>体力 +${M.round(Math.min(100-state.energy,duration*2.8))} · 疲労 −${M.round(Math.min(state.fatigue,duration*3))} · 仕上がり −${M.round(Math.min(state.sharpness,duration*.65))}</small>${button('skipstage','この期間休ませる','sub-button',days)}</div>`;
    }).join('');
    modal('次走へ向けて休養',`<p>体力と疲労を回復しながら日付を進めます。目標が先にある場合は開催日で止まります。${target?.date===today?'今日は目標の開催日です。この休養では出走を見送ります。':''}</p><div class="rest-choices">${blocks}</div><div class="modal-actions">${button('close','戻る','sub-button')}</div>`);
  }
  function confirmAction(key) {
    if (!M.canTrain(state,key,trainingLoad)) return;
    const a=M.actions[key];
    const changes=M.effects(state,key,trainingLoad).map(({key:k,delta})=>{
      const stat=M.stats[k];
      return `<div class="effect-row"><span>${icon(stat.icon)}${stat.name}</span><b>${state[k]} → ${M.round(state[k]+delta)} <span class="${delta<0?'change-down':'change-up'}">(${signed(delta)})</span></b></div>`;
    }).join('');
    const days=M.trainingDays(state),note=M.dated(state)?`${days}日間調整し、${CareerClock.label([CareerClock.add(state.day,days),CareerClock.end(state)].sort()[0])}へ進みます。${CareerClock.add(state.day,days)>CareerClock.end(state)?'6歳の年末となり、この調整で引退します。':''}${days<7?'目標日に合わせた短めの調整です。成長と消耗も日数に合わせています。':''}`:'この育成で1週間進みます。';
    modal(a.name,`${icon(a.icon,'intro-icon')}<p>${a.scene}</p><p class="footnote">${a.fixedLoad?'負荷は固定':M.loads[trainingLoad].name+'の負荷で調教'}${M.connection(state,key)?' · '+M.connection(state,key).note:''}</p><div class="effect-list">${changes}</div><p class="footnote">${note}</p><div class="modal-actions">${button('close','戻る','sub-button')}${button('train','今週はこれにする', 'primary', key)}</div>`);
  }
  const bib=n=>`<span class="horse-number frame-${n.bracket||1}" aria-label="${n.bracket?`${n.bracket}枠`:n.gate?`ゲート${n.gate}番・`:''}${n.number||n.id+1}番">${n.number||n.id+1}</span>`;
  const raceWeather=r=>!r.going?'記録なし':r.going.includes('・')?'芝'+r.going.split('・')[0]+'／ダート'+r.going.split('・')[1]:r.going;
  const raceClock=seconds=>{
    const t=Math.round(seconds*10);
    return Math.floor(t/600)+':'+String(Math.floor(t/10)%60).padStart(2,'0')+'.'+t%10;
  };
  function paceCopy(field,style){
    const prediction=R.forecast(field,style);
    return `<b>展開予想　${prediction.label}</b><span>${prediction.detail}</span>`;
  }
  function entries(field,odds=[]){
    return `<details class="entry-list" open><summary>出馬表と推定単勝（${field.length}頭）</summary><p class="footnote">ゲーム内の推定オッズです。史実の実オッズではありません。公開された近走・事前人気・仕上がりから評価します。選んだ作戦や隠れた適性は予想に使いません。</p><ol>${field.map(n=>{const prediction=odds.find(o=>o.id===n.id);return `<li class="${n.id===0?'is-own':''}">${bib(n)}<span>${n.historical!=null?`<button class="rival-name" data-do="rival" data-value="${n.historical}">${esc(n.name)}</button>`:esc(n.name)}${n.age?`<small>${n.age}歳</small>`:''}</span><span class="entry-odds" data-odds-id="${n.id}">${prediction?`<b>${prediction.odds.toFixed(1)}倍</b><small>${prediction.popularity}番人気</small>`:''}</span></li>`;}).join('')}</ol></details>`;
  }
  function updateOdds(style){
    const r=M.courses[state.target];if(!r)return;
    const memo=dialog.querySelector('#entry-observations');if(memo)memo.innerHTML=commentList(HorseObservations.preview(state,r,style));
    const guidance=dialog.querySelector('#strategy-observations');if(guidance)guidance.innerHTML=commentList(HorseObservations.preparation(state,r,style));
    // Public odds are independent of the privately chosen racing strategy.
  }
  function prepareRace(id) {
    if(!M.choose(state,id))return;
    save();render();
    const r=M.courses[id],style=state.outcomes.findLast(n=>n.strategy)?.strategy||'steady';
    const ready=M.raceState(state,r),field=M.raceField(state,r),own=field.find(n=>n.id===0),odds=RaceOdds.estimate(state,r,style),ownOdds=odds.find(o=>o.id===0);
    const choices=Object.entries(M.strategies).map(([k,v])=>`<label class="choice"><input type="radio" name="strategy" value="${k}" ${k===style?'checked':''}><b>${v.name}</b><span>${v.hint}</span></label>`).join('');
    const note=M.dated(state)?`開催日は${r.day}。${CareerClock.diff(state.day,r.date)>0?'出走を決めると、開催日までは軽く休ませて進みます。調教したい場合は牧場へ戻れます。':'今日は開催日です。出走するか、目標を外して次へ進めます。'}`:'調整を続けるか、出走を決めましょう。';
    modal(r.name,`<p><b>${raceMeta(r)}</b></p><div class="own-entry">${bib(own)}<strong>${esc(own.name)}</strong><span>愛馬 · ${own.bracket?own.bracket+'枠':'ゲート'+own.gate+'番・'}${own.number}番</span><span class="entry-odds" data-odds-id="0"><b>${ownOdds.odds.toFixed(1)}倍</b><small>${ownOdds.popularity}番人気</small></span></div>${entries(field,odds)}${racePrize(r)}<p>出走日の見込み：体力 ${M.round(ready.energy)} / 100 ・ 疲労 ${M.round(ready.fatigue)} / 100 ・ 仕上がり ${M.round(ready.sharpness)} / 100</p><p>${r.weather?r.weather+' · ':''}馬場 ${raceWeather(r)} · ${R.courseLabel(r)}</p><p class="course-description">${C.venueNote(r)}</p>${r.majorOnly?'<p class="coverage-note">この年代は主要競走への招待枠で参加できます。未収録の一般戦の勝利は必要ありません。</p>':''}${r.historical?'<p class="footnote">史実の出走表の1枠に愛馬が入ります。実在馬の名前を押すと戦績と次走を見られます。</p>':''}${r.area==='海外'?'<p class="travel-note">海外遠征では移動による消耗が加わり、出走後の体力と疲労に響きます。</p>':''}<fieldset class="strategies"><legend>${esc(state.horse)}の作戦</legend>${choices}</fieldset><section class="strategy-guidance" aria-label="作戦と体調の手がかり"><h3>作戦を決める手がかり</h3><div id="strategy-observations" aria-live="polite">${commentList(HorseObservations.preparation(state,r,style))}</div></section><div class="pace-note" id="pace-note" aria-live="polite">${paceCopy(field,style)}</div><details class="entry-observations"><summary>厩舎の出走前メモ</summary><div id="entry-observations">${commentList(HorseObservations.preview(state,r,style))}</div></details><p class="footnote">${note}</p><div class="modal-actions">${button('goFarm',state.phase==='train'?'この目標で育成へ':'牧場に戻る','sub-button')}${button('rechoose','別のレースを探す','sub-button')}${button('start','このレースに出走')}</div>`,true);
  }
  function resultPanel(res) {
    if(!res||res.skipped)return;
    const name=M.resultName(res),rank=res.rank;
    const own=res.runners.find(n=>n.id===0);
    const r=M.courses[res.race],marks=res.marks;
    const detail=Array.isArray(marks)&&res.runners.every(n=>Array.isArray(n.path)&&n.path.length===marks.length);
    const jump=r?.surface==='障害',metric=jump?'平均1F':'上がり3F';
    const rows=res.runners.map((n,i)=>`<tr class="${n.id===0?'is-own':''}"><td>${i+1}</td><td>${n.number?bib(n):n.id+1}</td><th scope="row">${esc(n.name)}${n.id===0?' <small>愛馬</small>':''}</th><td>${raceClock(n.time)}</td>${detail?`<td>${i?R.margin(marks,res.runners[i-1],n):'—'}</td><td>${R.closingTime(r,marks,n).toFixed(1)}</td>`:''}</tr>`).join('');
    const trips=res.runners.map((n,i)=>{const o=res.odds?.find(o=>o.id===n.id);return `<li><strong>${i+1}着 ${esc(n.name)}</strong>${o?`<small>${o.popularity}番人気 · ${o.odds.toFixed(1)}倍</small>`:''}<p>${esc(HorseObservations.runnerReview(res,n,r))}</p></li>`;}).join('');
    const tripPanel=`<details class="race-trips"><summary>全馬のレース後コメント${res.odds?'・出走時オッズ':''}</summary><ol>${trips}</ol><p class="footnote">位置取り・区間の時計・記録された不利や消耗から、各馬の走りを振り返っています。</p></details>`;
    const standings=`<div class="finish-scroll" tabindex="0" aria-label="全${res.runners.length}頭の着順"><table class="finish-table"><thead><tr><th scope="col">着順</th><th scope="col">馬番</th><th scope="col">馬名</th><th scope="col">タイム</th>${detail?`<th scope="col">着差</th><th scope="col">${metric}</th>`:''}</tr></thead><tbody>${rows}</tbody></table></div>`;
    let analysis='';
    if(detail){
      const splits=R.sectionals(marks,res.runners);
      const calls=(own.pacing?[['序盤',Math.min(1,marks.length-1)],['中盤',Math.max(0,Math.floor(marks.length/2)-1)],['残り600m',marks.length-4],['残り200m',marks.length-2]]:[['残り600m',marks.length-4],['残り400m',marks.length-3],['残り200m',marks.length-2]]).filter((n,i,a)=>n[1]>=0&&a.findIndex(v=>v[1]===n[1])===i);
      const order=calls.map(([where,i])=>`<div><small>${where}</small><b>${R.rankAt(res.runners,i)}番手</b></div>`).join('');
      const cells=marks.map((m,i)=>`<li><small>${m}m</small><b>${splits[i].toFixed(1)}</b></li>`).join('');
      analysis=`<div class="trip-order">${order}</div><details class="race-laps"><summary>レースラップを見る</summary><p>先頭馬の区間タイム（秒）</p><ol>${cells}</ol></details>`;
    }
    const starts=state.outcomes.slice(0,res.stage).filter(r=>!r.skipped);
    let words=rank===1?'先頭でゴール！':rank===2?'あと一歩の力走。':'ゴールまで駆け抜けた。';
    if(rank===1&&!starts.some(r=>r.rank===1))words='うれしい初勝利！';
    else if(!res.legacy&&rank===1&&P.gradeBand(M.courses[res.race].grade)==='GⅠ'&&!starts.some(r=>!r.legacy&&r.rank===1&&P.gradeBand(M.courses[r.race].grade)==='GⅠ'))words='初めてのGⅠ制覇！';
    const next=M.dated(state)?`出走日：${CareerClock.label(res.date)}。次走は疲労と日程を見ながら選べます。`:res.stage<M.lastStage?`次は${M.ageAt(res.stage+1)}歳・${M.calendar(res.stage+1,state).label}。`:'これで現役生活の最終戦です。';
    modal(`${name}・結果`,`<div class="result-lead">${icon(rank===1?'trophy':'flag')}<div><small>${esc(own.name)} · ${own.number?own.number+'番 · ':''}${res.runners.length}頭立て · 作戦「${M.strategies[res.strategy].name}」</small><strong>${rank}着　${words}</strong></div></div>${F.resultAward(res)?`<div class="result-prize"><strong>今回の獲得賞金 ${F.money(F.resultAward(res).cash)}</strong><span>${F.resultAward(res).category==='jump'?'障害':'平地'}収得賞金 +${F.money(F.resultAward(res).earned)}</span></div>`:''}${res.preRace?`<section class="race-start-state"><h3>このレースの出走時</h3><p>体力 ${esc(res.preRace.energy)} / 100 ・ 疲労 ${esc(res.preRace.fatigue)} / 100 ・ 仕上がり ${esc(res.preRace.sharpness)} / 100</p><details><summary>出走時の能力を見る</summary><div class="genes">${M.abilities.map(k=>`<div><small>${M.stats[k].name}</small><b>${esc(res.preRace[k])}</b></div>`).join('')}</div></details><p class="footnote">レース後の消耗を反映する前の記録です。</p></section>`:''}${res.learning?.length?`<section class="race-learning"><h3>実戦で身についたこと</h3><div class="tags">${res.learning.map(deltaTag).join('')}</div><p class="footnote">出走時の能力とは別に、今回の経験で伸びた分です。着順にかかわらず学び、疲労や短い出走間隔では伸びが減ります。</p></section>`:''}${analysis}${standings}${FanMail.collect(state).unread?fanCard(state):''}${res.observations?.length?`<section class="own-race-report"><h3>愛馬のレース後メモ</h3>${commentList(res.observations)}</section>`:''}${tripPanel}<p class="footnote">${!res.observations?.length&&res.note?esc(res.note)+' ':''}${next}</p><div class="modal-actions">${detail?button('replay','もう一度観戦','sub-button',res.stage):''}${state.phase==='end'?button('season','引退アルバムへ'):button('goFarm','牧場へ戻る')}</div>`,true);
  }
function animateRace(res) {
    animationResult=res;
    const r=M.courses[res.race],own=res.runners[res.rank-1],count=res.runners.length;
    const marks=res.marks,home=R.straight(r),jump=r.surface==='障害',obstacles=C.fences(r);
    const horses=[...res.runners].sort((a,b)=>(a.gate||a.number)-(b.gate||b.number));
    const coats=[0,2,1,1,3,3,0,2,3];
    const symbols=horses.map(n=>`<span class="field-runner ${n.id===0?'own-runner':''}" aria-hidden="true"><canvas data-pixel="racehorse" data-coat="${n.id===0?coats[M.horse(state).portrait]:n.number%4}" data-silk="${n.id===0?3:n.number}" data-cap="${n.bracket||((n.gate||n.number)-1)%8+1}"></canvas>${bib(n)}</span>`).join('');
    const footing=r.surface==='ダート'?'dirt':jump?'jump':'turf';
    const weather=/雪/.test(r.weather)?'snow':/雨/.test(r.weather)?'rain':'';
    const sky=/曇|雨|雪/.test(r.weather)?'overcast':'';
    const wet=/稍|重|不良/.test(r.going)?'wet':'';
    modal(r.name,`<div class="race-strip"><span>${r.venue}${r.raceNo?' '+r.raceNo+'R':''} · ${R.courseLabel(r)} ${r.distance.toLocaleString('ja-JP')}m · ${r.weather||''} ${raceWeather(r)}</span><strong>${bib(own)}${esc(own.name)}</strong></div><div class="race-viewport"><div class="field-track curved-track ${footing} ${sky} ${wet}" role="img" aria-label="${count}頭のレース。愛馬は${own.number}番"><svg class="course-scene" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true"></svg><div class="field-horses">${symbols}</div>${weather?`<div class="race-weather ${weather} ${r.weather.startsWith('小')?'light':''}" aria-hidden="true"></div>`:''}<div class="race-clock"><span>走破時計</span><b>0:00.0</b></div><span class="course-stage" id="course-stage">スタート</span></div><div class="course-meter" aria-hidden="true"><i></i></div><div class="course-map-wrap"><svg class="course-map" viewBox="0 0 240 100" aria-label="コース内の現在位置。金色が愛馬"></svg><div><b>${C.direction(r)}</b><span>金色の点が愛馬</span><small>コース模式図</small></div></div></div><div class="race-live"><b id="live-position">発走</b><strong id="race-distance">スタート</strong><span id="race-call" role="status">ゲートが開きました！</span></div><div class="modal-actions"><button class="sub-button" id="camera-race" type="button" aria-pressed="false">全体を見る</button><button class="sub-button" id="pause-race" type="button" aria-pressed="false">一時停止</button>${button('skip','結果を見る','sub-button')}</div>`,true);
    dialog.classList.add('race-dialog');
    const track=dialog.querySelector('.field-track'),view=RaceCourse.create(track,r,horses,obstacles);
    track.dataset.camera='close';
    dialog.querySelector('#camera-race').onclick=e=>{
      const wide=track.dataset.camera!=='wide';track.dataset.camera=wide?'wide':'close';view.setMode(wide?'wide':'close');
      e.currentTarget.textContent=wide?'愛馬に寄る':'全体を見る';e.currentTarget.setAttribute('aria-pressed',String(wide));
    };
    const clock=track.querySelector('.race-clock b'),progress=dialog.querySelector('.course-meter i'),stage=dialog.querySelector('#course-stage');
    const nodes=[...track.querySelectorAll('.field-runner')],live=dialog.querySelector('#live-position');
    const distance=dialog.querySelector('#race-distance'),call=dialog.querySelector('#race-call');
    const effort=document.createElement('span');effort.className='race-effort';
    if(own.pacing)dialog.querySelector('.race-live').insertBefore(effort,call);
    const racers=horses.map((n,i)=>({n,node:nodes[i],sprite:nodes[i].querySelector('canvas'),pos:0,lane:i/(count-1)}));
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const started=performance.now(),end=res.runners.at(-1).time+.25;
    const duration=reduced?700:jump?Math.min(42000,18000+r.distance*5):Math.min(30000,17000+r.distance*3);
    let lastFrame=-1,lastCall='',oldRank=0,lastUpdate=-100,paused=false,pauseStart=0,pauseTotal=0,lastMovement=-3000,momentIndex=0;
    const moments=(res.moments||[]).filter(v=>Number.isFinite(v.m)&&typeof v.text==='string').slice().sort((a,b)=>a.m-b.m);
    dialog.querySelector('#pause-race').onclick=e=>{
      paused=!paused;track.classList.toggle('is-paused',paused);
      if(paused)pauseStart=performance.now();else pauseTotal+=performance.now()-pauseStart;
      e.currentTarget.textContent=paused?'再生を続ける':'一時停止';e.currentTarget.setAttribute('aria-pressed',String(paused));
    };
    function step(now){
      if(!dialog.open)return;
      const elapsed=(paused?pauseStart:now)-started-pauseTotal,t=Math.min(1,elapsed/duration),seconds=t*end;
      const frame=Math.floor(elapsed/105);
      racers.forEach(h=>{h.pos=R.positionAt(marks,h.n,seconds);});
      const order=[...racers].sort((a,b)=>b.pos-a.pos||a.n.number-b.n.number);
      const lead=order[0],rear=order.at(-1),remaining=Math.max(0,r.distance-lead.pos);
      const project=view.frame(racers,lead.pos,rear.pos);
      for(const h of order){
        h.lane=R.laneAt(marks,h.n,h.pos);
        const position=project(h.pos,3+29*h.lane);
        h.node.style.left=position.x/10+'%';h.node.style.top=position.y/5+'%';
        h.node.style.zIndex=String(1+Math.round(position.y));
        const hurdle=obstacles.find(f=>Math.abs(h.pos-f.m)<20);
        const lift=hurdle?Math.sin(Math.PI*(h.pos-hurdle.m+20)/40)*(hurdle.kind.startsWith('大')?28:21):0;
        h.node.style.transform=`translate(-97%,calc(-70% - ${lift.toFixed(1)}px)) rotate(${position.angle.toFixed(1)}deg)`;
        if(frame!==lastFrame&&!reduced)PixelArt.draw(h.sprite,'racehorse',frame+h.n.number);
      }
      lastFrame=frame;
      if(now-lastUpdate>95||t===1){
        const finished=seconds>=res.runners[0].time;
        const rank=seconds>=own.time?res.rank:order.findIndex(h=>h.n.id===0)+1;
        live.textContent=`愛馬 ${rank}番手 / ${count}頭`;
        distance.textContent=finished?'ゴール':`残り${(Math.ceil(remaining/50)*50).toLocaleString('ja-JP')}m`;
        clock.textContent=raceClock(Math.min(seconds,res.runners[0].time));
        progress.style.width=(100*(1-remaining/r.distance))+'%';
        const section=view.course.section(view.focusDistance);stage.textContent=section;track.dataset.section=section;
        const nextFence=obstacles.find(f=>f.m>=lead.pos-6&&f.m-lead.pos<65);
        const phase=finished?'finish':remaining<=200?'drive':section==='最後の直線'?'straight':section==='最終コーナー'?'bend':section==='コーナー'?'corner':section==='向正面'?'back':lead.pos>90?'break':'gate';
        if(phase!==lastCall){
          const name=lead.n.name,second=order[1].n.name;
          if(phase==='gate')call.textContent='ゲートが開きました！';
          if(phase==='break')call.textContent=`先手を取ったのは${name}。${second}が続きます。`;
          if(phase==='corner')call.textContent=`コーナーへ。${name}を先頭に、各馬が内外の位置を整えます。`;
          if(phase==='back')call.textContent='向正面へ。各馬の位置取りと、仕掛けるタイミングに注目です。';
          if(phase==='bend')call.textContent=`最終コーナー、${name}が先頭。ここから直線の追い比べへ。`;
          if(phase==='straight')call.textContent=`最終コーナーを抜けて${r.venue}の直線へ。先頭は${name}！`;
          if(phase==='drive')call.textContent=oldRank>rank?`${own.name}が伸びる、${rank}番手まで上がった！`:`残り200m、先頭は${name}！　${second}が追います。`;
          if(phase==='finish')call.textContent=`${res.runners[0].name}が先頭でゴール！`;
          lastCall=phase;
        }
        if(nextFence&&lastCall!=='finish')call.textContent=`${lead.n.name}、${nextFence.kind}へ。各馬が踏切を合わせます。`;
        const ownPosition=racers.find(h=>h.n.id===0).pos;
        if(own.pacing)effort.textContent=`作戦「${M.strategies[own.style||res.strategy].name}」 · ${seconds>=own.time?'ゴール':R.effortLabel(own,ownPosition)}`;
        if(!finished&&elapsed-lastMovement>1800){
          if(momentIndex<moments.length&&ownPosition>=moments[momentIndex].m){
            const event=moments[momentIndex++];call.textContent=(event.type==='incident'?'':own.name+'、')+event.text;lastMovement=elapsed;
          }else if(oldRank&&rank<oldRank&&ownPosition>250){
            call.textContent=rank===1?own.name+'がかわして先頭へ！':own.name+'が前をかわし、'+rank+'番手へ上がります。';lastMovement=elapsed;
          }else if(oldRank&&rank>oldRank&&ownPosition>r.distance*.6){
            call.textContent=own.name+'は'+rank+'番手。後続が迫ってきます。';lastMovement=elapsed;
          }
        }
        oldRank=rank;lastUpdate=now;
      }
      if(t<1)animation=requestAnimationFrame(step);
      else{soundEffect('result');resultPanel(res);}
    }
    animation=requestAnimationFrame(step);
  }
  function season() {
    if(state.phase!=='end')return;
    modal('引退アルバム',`${recordCard(state)}<p class="footnote">${esc(state.horse)}は${currentAge()}歳で競走生活を終え、${esc(state.farm)}へ帰ってきました。</p><div class="modal-actions">${button('goCareer','戦績を振り返る','sub-button')}${button('newhorse','次の若馬を迎える')}</div>`,true);
  }
  function rename() {
    modal('牧場名と愛馬の名前',`<form id="name-form"><label class="rename-label" for="edit-farm">牧場名（16文字まで）</label><input id="edit-farm" maxlength="16" required autocomplete="off" value="${esc(state.farm)}"><label class="rename-label second-label" for="edit-horse">愛馬の名前（12文字まで）</label><input id="edit-horse" maxlength="12" required autocomplete="off" value="${esc(state.horse)}"><div class="modal-actions">${button('close','戻る','sub-button')}<button class="primary" type="submit">名前を保存</button></div></form>`);
  }
  function help() {
    modal('遊び方',`<h3>ひとつの牧場、一頭の競走生活</h3><p>若馬を選んで牧場と愛馬に名前をつけ、2歳のデビューから最長6歳の年末まで育てます。馬には距離・馬場・脚質の向き不向きがあります。放牧地の歩き方、調教の手応え、実戦での折り合いを観察手帳に残します。逃げ・先行・差し・追込を試し、その馬に合う走り方を探せます。生まれ持った得意な動きがあり、まれに特別な持ち味を備える馬もいます。繰り返しの調教や条件が合った実戦で、観察文と走りに表れます。疲れていると持ち味も生かしにくくなります。</p><h3>目標を決めて調整する</h3><p>実際の日付で競走生活が進みます。育成1回で原則7日進み、目標レースの開催日が近い場合はその日までの短い調整になります。成長と消耗は日数に応じます。レースは開催日に行われ、翌日から次走を選べます。ゲームでは前走から6日以上空ければ、次走を組めます。連闘もできますが、疲労は残ります。検索では年間番組を一覧で見られます。育成日を進めずに開催年・月を選び、先の開催を目標にできます。開催日の7日前から出走準備へ進めます。コース調教、実戦練習、ケア・回復の17種類から選べます。調教は軽め・通常・強めを選べ、ケア系は負荷固定です。強めは伸びと消耗が増え、疲れが溜まると効果が落ちます。折り合いは前半の消耗、コーナリングは曲がるロス、瞬発力は直線の加速に効きます。「長め→芝」「折り合い・併せ馬→終い重点」「強い調教→軽めキャンター」は連続した週で効果がつながります。発馬は特に短距離で、飛越は障害戦で走力に効きます。専門練習はその技術を大きく伸ばし、コース調教でも関連する技術が少し育ちます。まだ低い発馬・飛越・折り合い・コーナリング・瞬発力は基礎を覚えやすく、能力が育つほど伸びは穏やかになります。メニュー一覧には同時に上がる能力と体調の変化を表示します。疲労が多い週や同じメニューを続けた週、個体の上限に近づいた能力は伸び幅が小さくなります。調教はレースに向けた仕上がりも高めます。能力が上限に達した古馬でも、休養明けの仕上げは大切です。連戦の疲労は走りに響きます。</p><h3>年齢と成長</h3><p>成長の早い馬、長く充実する馬、遅れて力をつける馬がいます。若い時期は伸ばせる範囲に個体差があり、年齢とともに少しずつ広がります。全盛期を過ぎると伸びは落ち着き、走りへの年齢の影響も表れます。鍛えた能力の記録は残り、レースで発揮できる力が変わります。厩舎の観察で今の様子を確かめましょう。成長型は引退後の記録で分かります。相手も出走時の年齢と経験に応じた力で走ります。2歳の新馬・未勝利戦、3歳限定戦、古馬が加わる競走では力の水準が異なり、同じ2歳戦でも夏から冬へ少しずつ上がります。ライバルは古馬の重賞も含め、その競走の着差と、それ以前の近走・条件実績から評価します。後年のピーク成績を若い時期に持ち込まず、競走中止だけで能力を低く評価することもありません。2歳の新馬からGⅠまで、それぞれのクラスに合う力の段階があります。素質と調整が合う馬は、その年の2歳GⅠも目標にできます。実際に大差で勝った馬は、同じクラスでも手強い相手になります。若馬の発馬・折り合い・コーナリング・末脚にも未熟さがあり、実績を積んだ有力馬は同世代の中でも力を発揮します。</p><h3>得意な条件で勝ち上がる</h3><p>新馬・未勝利では、長距離向きの馬が短めの番組でも初勝利を目指せるよう、短い距離への不得手の影響を和らげています。条件戦は1勝・2勝・3勝、さらにオープン・重賞と段階的に相手が強くなります。能力を均等に伸ばす方法も、得意分野に集中する方法も選べます。短い芝では速さ、長い距離では持久力、ダートや重い芝では力強さが生きます。得意な能力を生かせる条件を選びましょう。特化した馬は合わない条件で苦戦しやすく、作戦・仕上がり・展開も着順を左右します。</p><h3>牧場に届くファンレター</h3><p>初勝利や重賞での活躍、惜しい走りを重ねると、応援の声が増えて手紙が届きます。復帰や引退に寄せた便りもあります。牧場ホームの手紙箱で読み、引退後も歴代の愛馬から読み返せます。</p><h3>ダートと障害を見極める</h3><p>牧場ホームの見立て欄に、ダート調教・飛越練習と実戦の手応えがまとまります。砂を踏んで進む動きと、障害を越えて走りにつなぐ動きを、別々に観察します。疲れが少なく体力がある日に経験を重ねると、向き不向きの兆しが見えてきます。飛越が上達することと、障害に向いていることは別です。</p><h3>コメントを手がかりにする</h3><p>厩舎の観察は体調・成長・調整のヒントに分かれます。調教の手応えには、その時の技術、伸びが小さい理由、前の稽古とのつながりも残ります。出走前メモは作戦を変えると見立ても変わります。レース後は実際の位置取りや最後の脚、不利の記録と、条件への見立てを分けて振り返れます。観察文は育成日誌や愛馬の歩みに残り、後から読み返せます。</p><h3>信頼度の効果</h3><p>信頼度が高いほど、愛馬はレースで騎手の合図に応えやすくなります。ブラッシングや併せ馬、ゲート練習などで信頼を深められます。</p><h3>休ませるのも作戦</h3><p>放牧で今週の体力を回復できます。休養は1・2・4週間から選べ、目標日が近いときはその日で止まります。当日の目標を見送って休むこともできます。体力と疲労は回復しますが、仕上がりは少しずつ下がります。</p><h3>競走生活の記録</h3><p>獲得賞金は着順に応じて増えます。収得賞金は出走クラスを決める別の額で、平地と障害を分けて集計します。新馬・未勝利1着で400万円、1勝クラス1着で500万円、2勝で600万円、3勝で900万円を加算し、重賞は2着も加算対象です。出走上限は1勝クラス500万円、2勝1,000万円、3勝1,600万円。上限を超えなければ格上への挑戦もできます。GⅠは収得賞金が必要で、満員の中央GⅠは収録された出走馬の賞金順と比較し、同額の場合は抽選します。抽選結果は開き直しや作戦変更では変わりません。主な前哨戦の好走による優先出走もあります。収得賞金の算入と優先出走は現行規則を基に全年代を共通化しています。古馬GⅠの選考は通算収得賞金に過去1年の加算と過去2年のGⅠ加算を加え、春の3歳GⅠは芝の1勝クラス以上の実績を使うゲーム内の簡略計算です。史実の除外馬、ファン投票、レーティング優先枠は未再現で、海外・地方と記録の少ない年代は招待枠を維持します。獲得賞金は成績記録・公式本賞金から採用し、未確認の競走は参考額と表示します。旧セーブと引退馬も過去の戦績から集計します。「愛馬の歩み」から戦績と厩舎の観察手帳を読み返し、任意の時期に引退できます。次の馬を迎えても、以前の愛馬の戦績は引退アルバムに残ります。引退後は回り方・直線・馬場・遠征の好み、気性、得意な動きと特別な持ち味も分かります。</p><h3>番組について</h3><p>新しい愛馬には1970〜2021年の開始年を抽選します。5年間に収録できた競走数を基準に、記録の少ない古い年代ほど抽選確率を低くしています。1970〜1985年はJRA公式の歴代主要競走アーカイブ掲載分、1986〜2025年は新馬・未勝利・条件戦を含む中央競馬の番組を収録しています。1986〜2018年の競走数はJRAの年次集計と照合しています。旧馬齢は現在の数え方に合わせ、旧賞金条件は現在のクラス区分に換算し、収得賞金のルールは全年代共通です。アラブ系限定戦への出走はできません。1970〜1985年の一般戦は未収録で、愛馬は年齢・性別の条件を満たす主要競走に招待枠で出走できます。2歳戦など該当競走がない時期は、調教と休養で次の開催を待ちます。2017年以降は東京大賞典・帝王賞・ダイオライト記念・ジャパンダートダービー（2024年以降はジャパンダートクラシック）、凱旋門賞・ドバイシーマクラシック・ドバイワールドカップ・香港カップも収録し、年齢に合わせて開催年が進みます。中止された競走は収録しません。それ以前の海外・地方競走は未収録です。実在馬の出走日・馬番を史実に合わせ、愛馬は1頭分の枠に参加します。史実の着順・走破時計・重賞実績と年齢ごとの成績からライバルの強さを見積もり、ゲームの展開を計算します。一般馬のクラス水準と、各馬がその時点で示した走りを分けて評価します。GⅠの通算勝利数による能力加算はありません。僅差の惜敗と大敗、得意距離や馬場、近走の調子、逃げて粘る走りと後方から伸びる走りの違いを反映します。条件戦に戻ってきた実績馬にも注意が必要です。距離実績はライバルの持久力や末脚にも反映します。接戦も大きな着差もあり、着順は育成や作戦、消耗によって変わります。前詰まり、出遅れ、先行争いなど、走りに影響した出来事は全馬のレース後コメントで確認できます。推定単勝オッズは公開された近走・史実の事前人気と、愛馬の仕上がりから計算します。選んだ作戦・隠れた適性・潜在能力は使いません。これから走る史実の着順は予想に使いません。現在のJRA単勝80%の払戻率を参考にした全年代共通の推定モデルで、史実の実オッズや実際の賭けではありません。開催地域と開催年、馬名でも検索できます。左右回り・コーナー・最後の直線を観戦画面に反映しています。コース図は模式図で、引き込み線、当時の改修前の詳細形状、障害物の配置は簡略化しています。史実の写真には撮影年と出典を表示しています。旧版から育成中の愛馬は、その競走生活を終えた後に世代の抽選に進めます。</p><p class="footnote">1986〜2018年データ：takamotoki「JRA日本中央競馬会 Horse Racing Dataset v1」（CC BY 4.0）を使用。馬齢・条件の補正、取消除外、年代別分割、ゲーム用の加工をしています。</p><ul class="sources"><li><a href="https://jra-van.jp/fun/memorial/" target="_blank" rel="noopener">JRA-VAN 名馬メモリアル（掲載馬と戦績の照合）</a></li><li><a href="https://www.jra.go.jp/keiba/program/2025/pdf/bangumi_ippan.pdf" target="_blank" rel="noopener">JRA 収得賞金・出走馬決定の規則</a></li><li><a href="https://www.jra.go.jp/faq/pop03/1_17.html" target="_blank" rel="noopener">JRA 払戻の計算方法</a></li><li><a href="https://www.jra.go.jp/gallery/dendo/horse27/" target="_blank" rel="noopener">JRA テイエムオペラオーの全出走成績</a></li><li><a href="https://www.kaggle.com/datasets/takamotoki/jra-horse-racing-dataset/versions/1" target="_blank" rel="noopener">takamotoki 公開データセット v1</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></li><li><a href="https://www.jra.go.jp/company/about/outline/growth/kyoso/index.html" target="_blank" rel="noopener">JRA 競走回数の年次推移</a></li><li><a href="https://www.jra.go.jp/datafile/seiseki/replay/g1.html" target="_blank" rel="noopener">JRA 歴代主要競走の成績</a></li><li><a href="https://www.jra.go.jp/datafile/seiseki/report/2025.html" target="_blank" rel="noopener">JRA公式レース成績</a></li><li><a href="https://www.jra.go.jp/facilities/farm/hidaka/guide/" target="_blank" rel="noopener">JRA 日高育成牧場の調教施設</a></li><li><a href="https://www.gamecity.ne.jp/manual/WP102026/jp/7100.html" target="_blank" rel="noopener">Winning Post の競走馬データ</a></li><li><a href="https://www.gameaddict.co.jp/derbystallion/faq.html" target="_blank" rel="noopener">ダービースタリオン公式FAQ</a></li><li><a href="https://umamusume.jp/contents/game/system/" target="_blank" rel="noopener">ウマ娘 公式ゲームシステム</a></li><li><a href="https://github.com/keibamar/keiba_ai_ver2.0" target="_blank" rel="noopener">年別出走記録の照合元</a></li><li><a href="https://www.jra.go.jp/keiba/overseas/racelist/2025.html" target="_blank" rel="noopener">JRA海外競馬の成績</a></li><li><a href="https://www.keiba.go.jp/KeibaWeb/DataRoom/JyusyoRaceWinhorse?k_babaCode=20&amp;k_raceNo=2650" target="_blank" rel="noopener">東京大賞典の歴代成績</a></li></ul>`,true);
  }
  function go(page){closeDialog();if(page==='races')browseAge=currentAge();location.hash=page;render();}
  function refreshCareer(){save();browseAge=currentAge();render();}
  function nameValue(field,label){
    const val=field.value.trim();
    if(!val){field.setCustomValidity(label+'を入力してください。');field.reportValidity();return null;}
    return val;
  }
  document.addEventListener('submit',event=>{
    const form=event.target;
    if(form.id!=='register-form'&&form.id!=='name-form')return;
    event.preventDefault();
    const fields=form.querySelectorAll('input:not([type="radio"])');
    const farmName=nameValue(fields[0],'牧場名'),horse=nameValue(fields[1],'馬名');
    if(!farmName||!horse)return;
    if(form.id==='register-form'){
      state=M.create({farm:farmName,horse,type:selectedCandidate,lot:state.lot,era:state.era,genes:state.genes||1,registered:true});
      refreshCareer();go('farm');toast(`${farmName}に${horse}を迎えました。`);
    }else{
      state.farm=farmName;state.horse=horse;save();closeDialog();render();toast('牧場名と馬名を保存しました。');
    }
  });
  document.addEventListener('input',event=>{event.target.setCustomValidity?.('');if(event.target.dataset.filter==='q')B.input(event.target,state);});
  document.addEventListener('change',event=>{
    if(event.target.dataset.filter&&event.target.dataset.filter!=='q'){B.input(event.target,state);return;}
    if(event.target.name==='strategy'&&dialog.open&&state.target){
      updateOdds(event.target.value);
      dialog.querySelector('#pace-note').innerHTML=paceCopy(M.raceField(state,M.courses[state.target]),event.target.value);
      return;
    }
    if(event.target.name!=='foal'||!Object.hasOwn(M.profiles,event.target.value))return;
    const before=selectedCandidate;
    selectedCandidate=event.target.value;
    const name=main.querySelector('#horse-name');
    if(!name.value.trim()||name.value===M.profiles[before].nickname)name.value=M.profiles[selectedCandidate].nickname;
    main.querySelector('#foal-facts').innerHTML=candidateFacts(selectedCandidate,state.lot);
    main.querySelector('#route-preview').innerHTML=routePreview(selectedCandidate);
    main.querySelector('#candidate-art img').outerHTML=portrait(candidate(selectedCandidate));
  });
  dialog.addEventListener('close',()=>{
    cancelAnimationFrame(animation);
    if(dialogOpener?.isConnected) dialogOpener.focus({preventScroll:true});
    else main.querySelector('button,a')?.focus({preventScroll:true});
  });
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog) return;
    const b=dialog.getBoundingClientRect();
    if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom) closeDialog();
  });
  document.querySelector('#sound').addEventListener('click',()=>{
    sound=!sound;
    try {localStorage.setItem(soundSlot,sound?'on':'off');} catch {}
    updateSound(); soundEffect(); toast(`効果音を${sound?'オン':'オフ'}にしました。`);
  });
  document.addEventListener('click',async event=>{
    const el=event.target.closest('[data-do]');
    if(!el||el.disabled) return;
    const k=el.dataset.value;
    switch(el.dataset.do){
      case 'close': closeDialog(); break;
      case 'help': help(); break;
      case 'letters': mailbox(k||'active'); break;
      case 'letter': readLetter(k); break;
      case 'rename': rename(); break;
      case 'action': soundEffect(); confirmAction(k); break;
      case 'train': {
        const label=M.currentDate(state);
        if(!M.train(state,k,trainingLoad)) return;
        save(); closeDialog(); render(); soundEffect('train');
        toast(`${label}の${M.actions[k].name}を終えました。${state.phase==='race'?'今期の出走・休養を選べます。':''}`); break;
      }
      case 'picker': picker(); break;
      case 'rechoose':go('races');break;
      case 'load':if(Object.hasOwn(M.loads,k)){trainingLoad=k;render();}break;
      case 'lesson':lessonGroup=k;render();main.querySelector('[data-do="lesson"][aria-pressed="true"]')?.focus({preventScroll:true});break;
      case 'plan':if(M.plan(state,k)){save();render();toast(M.courses[k].name+'を手帳の目標にしました。');}break;
      case 'unplan':delete state.wish;state.target=null;save();render();toast('手帳の目標を外しました。');break;
      case 'bookscope':B.scope(k);render();break;
      case 'bookmonth':B.month(k);render();break;
      case 'bookclear':B.reset();render();break;
      case 'bookpage':B.page(k,state);break;
      case 'year': browseAge=Number(k);render();break;
      case 'schedule':go('races');break;
      case 'goFarm':go('farm');break;
      case 'goCareer':go('career');break;
      case 'target':if(M.choose(state,k)){save();go('farm');toast(M.courses[k].name+'を目標にしました。');}break;
      case 'raceprep': prepareRace(k||state.target); break;
      case 'rival':rivalProfile(Number(k),dialog.querySelector('.entry-list')?state.target:'');break;
      case 'skipcheck': restDialog();break;
      case 'skipstage':if(M.skip(state,Number(k)||7)){refreshCareer();go('farm');if(state.phase==='end')season();else toast('休養を終え、'+phaseName()+'を迎えました。');}break;
      case 'retirecheck':modal('引退を検討する',`<p>${esc(state.horse)}の現役生活をここで終え、戦績を引退アルバムに残します。</p><div class="modal-actions">${button('close','現役を続ける','sub-button')}${button('retire','引退を決める')}</div>`);break;
      case 'retire':if(M.retire(state)){refreshCareer();go('career');season();}break;
      case 'past':{const past=album[Number(k)];if(past){const pastRows=past.outcomes.filter(r=>!r.skipped).map(r=>`<div class="placing"><small>${M.resultDate(past,r)}</small><strong>${M.resultName(r)}</strong><time>${r.rank}着</time></div>`).join('');modal('歴代の愛馬',recordCard(past)+fanCard(past,k)+stableReport(past)+pastRows,true);}break;}
      case 'start': {
        const choice=dialog.querySelector('input[name=strategy]:checked')?.value;
        const res=M.run(state,choice);
        if(!res) return;
        refreshCareer(); soundEffect(); animateRace(res); break;
      }
      case 'skip': resultPanel(animationResult); break;
      case 'replay': {const race=state.outcomes[Number(k)];if(race?.marks)animateRace(race);break;}
      case 'result': resultPanel(state.outcomes[Number(k)]); break;
      case 'season': season(); break;
      case 'newhorse': {
        if(state.phase!=='end'||welcoming)break;
        welcoming=true;el.disabled=true;
        const next=M.create({farm:state.farm});
        try{
          await window.RacingArchive?.prepare(next,[],(done,total)=>{if(total)el.textContent='番組を準備中 '+done+' / '+total;});
        }catch{welcoming=false;el.disabled=false;el.textContent='次の若馬を迎える';toast('番組を読み込めませんでした。通信を確認して、もう一度お試しください。');break;}
        try{const previous=readSave(localStorage.getItem(albumSlot))||[];album=previous.filter(v=>M.valid(v)&&v.lot!==state.lot);album.unshift(state);localStorage.setItem(albumSlot,JSON.stringify(album));}
        catch{welcoming=false;el.disabled=false;el.textContent='次の若馬を迎える';toast('アルバムを保存できません。現在の記録を保持します。');break;}
        welcoming=false;state=next;selectedCandidate='sprint';delete welcomeDraft.farm;delete welcomeDraft.horse;refreshCareer();go('farm');break;
      }
    }
  });
  window.addEventListener('hashchange',()=>{ closeDialog(); render(); });
  window.addEventListener('storage',async event=>{
    if(event.key===slot && event.newValue){
      try {
        await window.RacingArchive?.prepare(M.refreshGeneration(JSON.parse(event.newValue)));
        if(localStorage.getItem(slot)!==event.newValue)return;
        const incoming=readSave(event.newValue);
        if(M.valid(incoming)) {state=incoming;browseAge=currentAge();closeDialog();render();}
      } catch {}
    }
    if(event.key===albumSlot){try{const all=JSON.parse(event.newValue)||[];await window.RacingArchive?.prepare(state,Array.isArray(all)?all:[]);if(localStorage.getItem(albumSlot)!==event.newValue)return;album=(readSave(event.newValue)||[]).filter(v=>M.valid(v)&&v.phase==='end');render();}catch{}}
    if(event.key===soundSlot){sound=event.newValue==='on';updateSound();}
  });
  browseAge=currentAge();
  save(); render(); updateSound(); paint(document.querySelector('.masthead'));
})();
