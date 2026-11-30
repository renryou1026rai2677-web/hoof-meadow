(function racebook(){
  'use strict';
  const M=window.Meadow,P=window.MeadowProgram,H=window.RaceHistory;
  const defaults=scope=>({scope,q:'',year:'current',area:'',venue:'',month:'',age:'',surface:'',dist:'',grade:'',sex:'',fit:false,ready:false,page:0});
  let f=defaults('upcoming'),owner=null;const size=18;
  const selectedYear=s=>f.year==='current'?H.yearOf(s):Number(f.year)||null;
  const years=s=>selectedYear(s)?[selectedYear(s)]:s.era?Array.from({length:5},(_,i)=>s.era+i):[2025];
  const pool=s=>years(s).flatMap(year=>H.idsFor(s,year));
  const pageSize=n=>n.toLocaleString('ja-JP');
  const html=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ctl=(verb,label,val,style='sub-button',dis=false)=>`<button type="button" data-do="${verb}" data-value="${html(val)}" class="${style}" ${dis?'disabled':''}>${label}</button>`;
  const venues=['札幌','函館','福島','新潟','東京','中山','中京','京都','阪神','小倉','大井','船橋','シャンティイ','パリロンシャン','メイダン','シャティン'];
  const bands={'短距離（〜1,400m）':[0,1400],'マイル（1,401〜1,800m）':[1401,1800],'中距離（1,801〜2,400m）':[1801,2400],'長距離（2,401m〜）':[2401,9999]};
  function provenConditions(s){
    return s.outcomes.filter(r=>!r.skipped&&!r.legacy&&r.rank<=3).map(r=>M.courses[r.race]);
  }
  function placedAtSimilarDistance(r,starts){
    return starts.some(p=>r.surface===p.surface&&Math.abs(r.distance-p.distance)<=200);
  }
  const checks=(r,s,cs,terms,starts)=>{
    if(f.area&&(r.area||'中央')!==f.area)return false;
    if(f.venue&&r.venue!==f.venue||f.month&&Math.floor(r.md/100)!==+f.month||f.age&&!P.ageOK(r,+f.age)||f.surface&&r.surface!==f.surface||f.sex&&r.sex!=='牝')return false;
    if(f.dist&&(r.distance<bands[f.dist][0]||r.distance>bands[f.dist][1]))return false;
    if(f.grade&&(f.grade==='重賞'? !P.isGraded(r.grade):P.gradeBand(r.grade)!==f.grade))return false;
    if(f.fit&&!placedAtSimilarDistance(r,starts))return false;
    if(!terms.every(t=>r.search.includes(t)))return false;
    if(f.ready&&M.entryReason(s,r.id,cs))return false;
    return f.scope==='all'||M.nextMeeting(s,r.id)>=0;
  };
  function matches(s,starts=provenConditions(s)){
    const cs=M.careerStats(s),terms=f.q.trim().split(/[\s　]+/).filter(Boolean).map(P.normalize);
    return pool(s).filter(id=>checks(M.courses[id],s,cs,terms,starts));
  }
  function select(k,label,values){
    return `<label class="book-field"><span>${label}</span><select data-filter="${k}"><option value="">すべて</option>${values.map(v=>{const [value,name]=Array.isArray(v)?v:[v,v];return `<option value="${html(value)}" ${String(value)===f[k]?'selected':''}>${html(name)}</option>`;}).join('')}</select></label>`;
  }
  function results(s){
    const starts=provenConditions(s),ids=matches(s,starts),cs=M.careerStats(s),count=ids.length,pages=Math.ceil(count/size);
    f.page=Math.min(Math.max(0,f.page),Math.max(0,pages-1));
    const lo=f.page*size,active=M.at(s).optionSet;
    const rows=ids.slice(lo,lo+size).map(id=>{
      const r=M.courses[id],now=active.has(id)&&s.phase!=='end',reason=M.entryReason(s,id,cs);
      const age=r.maxAge===r.minAge?r.minAge+'歳':r.minAge+'歳以上';
      const upcoming=M.nextMeeting(s,id);
      const label=s.phase==='end'?'引退済み':now?reason:upcoming>=0?(M.dated(s)?'あと'+upcoming+'日':`${M.ageAt(upcoming)}歳・${M.calendar(upcoming,s).label}`):M.dated(s)&&r.date>=s.day?(reason||'対象条件外'):'開催終了';
      return `<article class="book-run"><div class="book-when"><b>${r.day}</b><span>${r.venue}${r.raceNo?' '+r.raceNo+'R':''}</span></div><div class="book-race"><small>${html(r.grade)}　${age}${r.sex?'・'+html(r.sex):''}${r.region?'・'+html(r.region):''}</small><h3>${html(r.name)}</h3><div class="book-tags"><span class="surface-${r.surface==='芝'?'turf':r.surface==='ダート'?'dirt':'jump'}">${html(window.RaceConditions.surfaceLabel(r))} ${pageSize(r.distance)}m</span><span>${html(window.RaceConditions.direction(r))}</span><span>${r.fieldSize}頭立て</span><span>1着 ${window.RacePrizes.money(window.RacePrizes.table(r).amounts[0])}${window.RacePrizes.table(r).basis==='reference'?'（参考）':''}</span>${placedAtSimilarDistance(r,starts)?'<span>近い条件で3着以内</span>':''}${s.target===id?'<b>出走目標</b>':''}${s.wish?.id===id?'<b>手帳の目標</b>':''}</div></div><div class="book-choose">${now&&!reason?ctl('raceprep',s.target===id?'出走準備へ':'このレースを選ぶ',id):`<small>${html(label)}</small>${!now&&upcoming>=0&&s.wish?.id!==id?ctl('plan','この開催を目標にする',id):''}${!now&&upcoming>=0&&reason?`<small class="entry-condition">現在の戦績では：${html(reason)}</small>`:''}`}<a href="${html(r.url)}" target="_blank" rel="noopener">成績表・出典 ↗</a></div></article>`;
    }).join('');
    const pager=pages>1?`<div class="book-pager">${ctl('bookpage','‹ 前の18件',f.page-1,'sub-button',f.page===0)}<span>${pageSize(f.page+1)} / ${pageSize(pages)}</span>${ctl('bookpage','次の18件 ›',f.page+1,'sub-button',f.page+1>=pages)}</div>`:'';
    return `<div id="race-hits" class="book-hit" tabindex="-1" aria-live="polite"><strong>${pageSize(count)}件</strong><span>${count?`${pageSize(lo+1)}〜${pageSize(Math.min(count,lo+size))}件を表示`:''}</span></div>${rows||`<p class="empty-note">条件に合う収録レースがありません。距離・開催月・開催年を広げて探せます。長距離向きの馬でも、少し短い距離なら持久力を生かせます。</p>${ctl('bookclear','絞り込みを解除','')}`}${pager}`;
  }
  function coverageNote(s){
    const selected=years(s);
    return selected.some(y=>H.coverage(y).majorOnly)?'1970〜1985年は確認済みの主要競走のみ収録。一般戦は未収録で、条件に合う主要競走に招待枠で参加できます。':'新馬・未勝利・条件戦を含む中央競馬の番組を収録しています。旧馬齢は現在の数え方で表示。2017年以降には一部の海外・地方競走も含みます。それ以前の海外・地方は未収録です。';
  }
  function timeline(s){
    const current=selectedYear(s),choices=s.era?Array.from({length:5},(_,i)=>s.era+i):[2025];
    return `<div class="book-year-line"><label class="book-field"><span>開催年</span><select data-filter="year"><option value="" ${!current?'selected':''}>入厩から引退まで</option>${choices.map(y=>`<option value="${y}" ${y===current?'selected':''}>${y}年${s.era?' · '+(y-s.era+2)+'歳':''}</option>`).join('')}</select></label><span>育成日を進めずに予定を探せます</span></div><div class="book-months" aria-label="開催月を選ぶ">${[['','すべての月'],...Array.from({length:12},(_,i)=>[String(i+1),(i+1)+'月'])].map(([v,label])=>`<button type="button" data-do="bookmonth" data-value="${v}" class="age-tab" aria-pressed="${f.month===v}">${label}</button>`).join('')}</div>`;
  }
  function panel(s){
    const identity=s.era+':'+s.lot+':'+s.type;if(owner!==identity){reset('upcoming');owner=identity;}
    if(s.phase==='end')f.scope='all';
    return `<section class="panel list-panel book-panel"><div class="book-intro"><div><small class="k-label">年間レース番組</small><h2>レースを探す</h2></div><span class="book-total">収録 ${pageSize(pool(s).length)}競走</span></div><div class="book-scopes">${[['upcoming','これからの番組'],['all','過去も含めて見る']].map(([v,label])=>`<button type="button" data-do="bookscope" data-value="${v}" class="age-tab" aria-pressed="${f.scope===v}" ${v==='upcoming'&&s.phase==='end'?'disabled':''}>${label}</button>`).join('')}</div><p class="footnote">先の開催も一覧から目標にできます。開催日の7日前から出走準備へ進めます。ダートの長距離戦は少なめです。得意距離だけに絞らず、1800〜2100mも候補にしてみましょう。海外は「詳しい条件」の開催地域から探せます。</p><div id="book-timeline">${timeline(s)}</div><label class="book-field book-query"><span>レース名・競馬場・出走馬で検索</span><input type="search" placeholder="例：日本ダービー、イクイノックス" data-filter="q" value="${html(f.q)}"></label><div class="book-fields book-primary">${select('surface','コース',['芝','ダート','障害'])}${select('grade','クラス',['新馬','未勝利','1勝','2勝','3勝','OP','L','重賞','GⅢ','GⅡ','GⅠ'])}</div><details class="book-more"><summary>詳しい条件で絞り込む</summary><div class="book-fields">${select('area','開催地域',['中央','地方','海外'])}${select('venue','競馬場',venues)}${select('age','出走できる年齢',[2,3,4,5,6].map(v=>[v,v+'歳']))}${select('dist','距離',Object.keys(bands))}${select('sex','牝馬限定戦',[['only','牝馬限定のみ']])}</div><label><input type="checkbox" data-filter="fit" ${f.fit?'checked':''}> 3着以内の経験がある条件（同じ馬場・距離差200m以内）</label></details><div class="book-tools"><label><input type="checkbox" data-filter="ready" ${f.ready?'checked':''}> 現在の戦績で出走可能な条件</label>${ctl('bookclear','条件をリセット','')}</div><div id="book-results">${results(s)}</div><p class="coverage-note" id="book-coverage">${coverageNote(s)}</p></section>`;
  }
  function update(s){const host=document.querySelector('#book-results');if(host)host.innerHTML=results(s);}
  function input(el,s){
    const key=el.dataset.filter;if(!key||!Object.hasOwn(f,key))return;
    f[key]=el.type==='checkbox'?el.checked:el.value;f.page=0;update(s);
    const note=document.querySelector('#book-coverage');if(note)note.textContent=coverageNote(s);
    const total=document.querySelector('.book-total');if(total)total.textContent='収録 '+pageSize(pool(s).length)+'競走';
  }
  function page(n,s){f.page=Number(n)||0;update(s);document.querySelector('#race-hits')?.focus();}
  function reset(scope=f.scope){f=defaults(scope);}
  function scope(value){f.scope=value==='all'?'all':'upcoming';f.page=0;}
  function month(value){f.month=/^(?:[1-9]|1[0-2])$/.test(value)?value:'';f.page=0;}
  window.RaceBook={panel,input,page,reset,matches,scope,month};
})();
