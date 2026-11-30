(() => {
  'use strict';

  const keys = ['speed', 'stamina', 'power', 'bond', 'energy'];
  const stats = {
    speed: { name: 'スピード', icon: 'bolt', color: '#d99a38' },
    stamina: { name: 'スタミナ', icon: 'heart', color: '#d07863' },
    power: { name: 'パワー', icon: 'power', color: '#648fa0' },
    bond: { name: '信頼度', icon: 'flower', color: '#b783a8' },
    sharpness: { name: '仕上がり', icon: 'sun', color: '#cb9e43' },
    energy: { name: '体力', icon: 'leaf', color: '#629565' }
  };
  Object.assign(stats,{gate:{name:'発馬',icon:'flag',color:'#68958b'},jump:{name:'飛越',icon:'hill',color:'#988556'},fatigue:{name:'疲労',icon:'leaf',color:'#ab776c'}});
  Object.assign(stats,{composure:{name:'折り合い',icon:'horse',color:'#9083ad'},balance:{name:'コーナリング',icon:'shoe',color:'#609783'},burst:{name:'瞬発力',icon:'bolt',color:'#cc9d54'}});
  const actions=window.MeadowLessons;
  const loads={light:{name:'軽め',growth:.72,energy:.65,fatigue:.5,sharpness:.7},normal:{name:'通常',growth:1,energy:1,fatigue:1,sharpness:1},hard:{name:'強め',growth:1.42,energy:1.35,fatigue:1.45,sharpness:1.2}};
  const strategies = {
    front: { name: '逃げ', hint: '自分で先頭の流れを作る。競り合いでは消耗に注意。', stat: 'speed' },
    steady: { name: '先行', hint: '前の馬の近くで折り合い、好位から抜け出す。', stat: 'stamina' },
    late: { name: '差し', hint: '中団で脚をため、直線の加速で前をとらえる。', stat: 'power' },
    deep: { name: '追込', hint: '後方で折り合い、直線の末脚にかける。', stat: 'speed' }
  };
  const {courses,stageFor} = window.MeadowProgram;
  const blocksPerYear=4, weeksPerBlock=3, lastStage=19,D=window.CareerClock;
  const legacyNames = ['春風トライアル','若葉マイル','朝凪牧場杯'];
  const H=window.MeadowHorses,P=window.MeadowProgram,{horse,inspect,types:profiles}=H,abilities=[...H.abilities,'gate','jump','composure','balance','burst'];
  const round=n=>Math.round((n+Number.EPSILON)*10)/10,bondBonus=s=>(s.bond-32)*.035;
  const statKeys = ['speed','stamina','power'];
  const bound = (n,lo=0,hi=100) => Math.max(lo,Math.min(hi,n));
  const number = n => n.toLocaleString('ja-JP');
  const range = p => (p.range||horse(p).range).map(number).join('〜')+'m';
  const dated=s=>!!D?.active(s);
  const stage=s=>dated(s)?D.season(s):Math.floor((s.turn-1)/weeksPerBlock);
  const week=s=>(s.turn-1)%weeksPerBlock+1;
  const ageAt=i=>2+Math.floor(i/blocksPerYear);
  const calendar=(i,s)=>s?.era?window.RaceHistory.calendar(s,i):stageFor(ageAt(i),i%blocksPerYear);
  const at=s=>{if(!dated(s))return calendar(stage(s),s);const options=s.phase==='end'?[]:D.options(s,courses,window.RaceHistory);return {label:D.short(s.day),options,optionSet:new Set(options)};};
  const currentAge=s=>dated(s)?D.age(s):ageAt(stage(s));
  const currentDate=s=>dated(s)?D.label(s.day):date(s.turn);
  const resultDate=(s,r)=>r.date?D.label(r.date):`${ageAt(r.stage)}歳・${calendar(r.stage,s).label}`;
  const entryDate=e=>e.oldDate||(e.date?D.label(e.date):date(e.turn));
  const trainingDays=s=>dated(s)?D.interval(s,courses):7;
  const date=turn=>{
    const i=stage({turn});
    return `${ageAt(i)}歳・${calendar(i).label} ${week({turn})}週`;
  };
  const remaining=s=>s.phase==='train'?weeksPerBlock-week(s)+1:0;
  const chartFor=(s)=>horse(s);
  const curveState=(s)=>{
    if(window.HorseDevelopment)return window.HorseDevelopment.phase(s).state;
    const age=ageAt(stage(s)),first=horse(s).curve==='早熟',late=horse(s).curve==='晩成';
    return (first?['成長期','充実期','円熟期','円熟期','ベテラン']:late?['成長前','成長期','成長期','充実期','円熟期']:['成長期','成長期','充実期','充実期','円熟期'])[age-2];
  };
  function careerStats(s) {
    const starts=s.outcomes.filter(r=>!r.skipped);
    const wins=starts.filter(r=>r.rank===1);
    const graded=wins.filter(r=>!r.legacy&&P.isGraded(courses[r.race].grade));
    const g1=graded.filter(r=>P.gradeBand(courses[r.race].grade)==='GⅠ');
    const classic=['皐月賞','東京優駿','菊花賞'].every(name=>graded.some(r=>courses[r.race].name.includes(name)));
    const jumpWins=wins.filter(r=>!r.legacy&&courses[r.race]?.surface==='障害').length;
    const prizes=window.RacePrizes.ledger(s);
    return {starts:starts.length,wins:wins.length,jumpWins,flatWins:wins.length-jumpWins,graded:graded.length,g1:g1.length,classic,g1Ready:prizes.flat>0,prizes};
  }
  const seed = () => Math.floor(Math.random()*0x7fffffff);
  function fit(s,r){
    const h=horse(s),surface=h.surfaces[r.surface],distance=window.MeadowScouting.distanceGrade(h,r.distance);
    const distanceBonus=r.surface==='障害'?0:({A:5,B:1,C:-3,D:-7})[distance];
    return {surface,distance,bonus:distanceBonus+({A:3,B:0,C:-3,D:-6})[surface]};
  }
  function refreshGeneration(s){
    // Only an untouched welcome draft may adopt the expanded generation pool.
    if(s?.version===3&&!s.registered&&s.turn===1&&Number.isSafeInteger(s.lot)&&s.outcomes?.length===0&&s.journal?.length===0&&s.generationVersion!==window.RaceHistory.generationVersion){
      const era=window.RaceHistory.eraFor(s.lot);
      return {...s,era,...(dated(s)?{day:era+'-06-01'}:{}),generationVersion:window.RaceHistory.generationVersion};
    }
    return s;
  }
  function upgrade(s){
    s=refreshGeneration(s);
    if(!s||s.version!==3||!Object.hasOwn(profiles,s.type)||!Number.isSafeInteger(s.lot))return s;
    const h=horse(s);let v={sharpness:48,...Object.fromEntries(abilities.map(k=>[k,h.initial[k]])),...s};
    if(D&&Array.isArray(v.outcomes)&&Array.isArray(v.journal))v=D.migrate(v,courses);
    if(v.target&&!at(v).optionSet.has(v.target)){
      const pending=courses[v.target];
      if(dated(v)&&v.phase!=='end'&&!v.wish&&pending?.date>=v.day&&pending.date<=D.end(v))v.wish={id:pending.id,date:pending.date};
      v.target=null;
    }
    if(v.wish&&(dated(v)?!courses[v.wish.id]||v.wish.date!==courses[v.wish.id].date||v.wish.date<v.day:!courses[v.wish.id]||!Number.isInteger(v.wish.index)||v.wish.index<stage(v)||v.wish.index>lastStage||!calendar(v.wish.index,v).optionSet.has(v.wish.id)))delete v.wish;
    return v;
  }
  function create({farm='朝凪牧場',horse='コハク',type='sprint',lot=seed(),registered=false,genes=3,era=window.RaceHistory.eraFor(lot)}={}){
    const {initial}=inspect(type,lot,false,genes);
    return {version:3,generationVersion:window.RaceHistory.generationVersion,genes,era,...(D?{schedule:1,day:era+'-06-01'}:{}),registered,farm,horse,type,lot,turn:1,phase:'train',...initial,bond:32,energy:84,sharpness:48,fatigue:0,target:null,outcomes:[],journal:[]};
  }
  const isWelcomeDraft=s=>s?.version===3&&s.registered===false&&s.turn===1&&s.phase==='train'&&Number.isSafeInteger(s.lot)&&Array.isArray(s.outcomes)&&s.outcomes.length===0&&Array.isArray(s.journal)&&s.journal.length===0;
  function reopenWelcome(s){
    if(!isWelcomeDraft(s))return refreshGeneration(s);
    const lot=seed();
    return create({farm:s.farm,horse:s.horse,type:s.type,lot,era:window.RaceHistory.eraFor(lot,s.era)});
  }
  function resultName(r){return r.legacy?legacyNames[r.stage]:(courses[r.race].raceNo&&!P.isGraded(courses[r.race].grade)?courses[r.race].venue+courses[r.race].raceNo+'R・':'')+courses[r.race].name;}
  function validFinish(result){
    const runners=result.runners;
    if(!Array.isArray(runners)||!Number.isInteger(result.rank))return false;
    const count=runners.length;
    const oldRace=result.fieldSize===undefined;
    if(oldRace ? count!==4 : count!==result.fieldSize||count!==courses[result.race]?.fieldSize)return false;
    if(result.rank<1||result.rank>count||runners[result.rank-1]?.id!==0)return false;
    if(new Set(runners.map(n=>n?.id)).size!==count)return false;
    return runners.every(n=>n&&typeof n.name==='string'&&Number.isFinite(n.time)&&
      Number.isInteger(n.id)&&n.id>=0&&n.id<count);
  }
  function recordedMeeting(s,result,index){
    if(calendar(index,s).optionSet.has(result.race))return true;
    const r=courses[result.race];
    // Eligibility corrections must not erase races already completed in an older save.
    return !!(s.era&&r?.historical&&r.year===s.era+Math.floor(index/4)&&P.partOf(r,ageAt(index))===index%4);
  }
  function valid(s){
    if(!s||s.era!==undefined&&!window.RaceHistory.eras.includes(s.era)||s.version!==3||typeof s.registered!=='boolean'||!Object.hasOwn(profiles,s.type)||!Number.isSafeInteger(s.lot))return false;
    if(![s.farm,s.horse].every(v=>typeof v==='string'&&v.trim()&&v.length<=48))return false;
    if(!Number.isInteger(s.turn)||s.turn<1||s.turn>(dated(s)?2000:60)||!['train','race','end'].includes(s.phase))return false;
    if(dated(s)){
      if(!D.valid(s.day)||s.day<D.start(s)||s.day>D.end(s)||s.phase==='race')return false;
      if(![...keys,...abilities,'fatigue','sharpness'].every(k=>Number.isFinite(s[k])&&s[k]>=0&&s[k]<=100))return false;
      if(s.target!==null&&!at(s).optionSet.has(s.target))return false;
      if(!Array.isArray(s.outcomes)||!Array.isArray(s.journal)||s.outcomes.length>2000||s.journal.length>2000)return false;
      if(!s.outcomes.every((r,i)=>r&&r.stage===i&&D.valid(r.date)&&r.date<=s.day&&(r.skipped===true||(r.legacy||courses[r.race]?.date===r.date)&&Object.hasOwn(strategies,r.strategy)&&validFinish(r))))return false;
      const raced=s.outcomes.filter(r=>!r.skipped&&!r.legacy);if(new Set(raced.map(r=>r.date)).size!==raced.length)return false;
      return s.journal.every(e=>e&&Number.isInteger(e.turn)&&e.turn>=1&&e.turn<=s.turn&&D.valid(e.date)&&(e.type==='action'?Object.hasOwn(actions,e.key):['race','skip'].includes(e.type)&&s.outcomes[e.outcomeIndex]));
    }
    if(s.phase==='race'&&week(s)!==3)return false;
    if(![...keys,...abilities,'fatigue','sharpness'].every(k=>Number.isFinite(s[k])&&s[k]>=0&&s[k]<=100))return false;
    if(s.target!==null&&!at(s).optionSet.has(s.target))return false;
    if(!Array.isArray(s.outcomes)||(s.phase==='end' ? s.outcomes.length>stage(s)+1 : s.outcomes.length!==stage(s))||!Array.isArray(s.journal))return false;
    if(!s.outcomes.every((r,i)=>r&&r.stage===i&&(r.skipped===true||(r.legacy===true||recordedMeeting(s,r,i)||Object.hasOwn(window.RacingCalendar.courses,r.race))&&Object.hasOwn(strategies,r.strategy)&&validFinish(r))))return false;
    return s.journal.every(e=>e&&Number.isInteger(e.turn)&&e.turn>=1&&e.turn<=60&&(e.type==='action'?Object.hasOwn(actions,e.key):['race','skip'].includes(e.type)&&s.outcomes[stage(e)]));
  }
  function migrate(old){
    if(!old||old.version!==1||!Array.isArray(old.results)||!Array.isArray(old.journal))return null;
    const s=create({horse:old.horse,type:'mile',registered:old.journal.length>0||old.horse!=='コハク'});
    delete s.era;delete s.genes;Object.assign(s,{gate:30,jump:18});Object.assign(s,Object.fromEntries([...keys,'turn','phase'].map(k=>[k,old[k]])));
    s.turn=Math.min(9,Math.floor((old.turn-1)/4)*3+Math.min(3,(old.turn-1)%4+1));
    s.outcomes=old.results.map(r=>({...r,stage:r.index,legacy:true}));
    s.journal=old.journal.map(e=>({...e,turn:Math.floor((e.turn-1)/4)*3+Math.min(3,(e.turn-1)%4+1),oldDate:`${4+Math.floor((e.turn-1)/4)}月${(e.turn-1)%4+1}週`}));
    return valid(s)?s:null;
  }
  function entryReason(s,id,c=careerStats(s)){
    const r=courses[id],h=horse(s);
    if(!r)return '番組外';
    if(r.region==='アラブ系限定')return 'アラブ系限定';
    if(dated(s)&&(r.date<s.day||r.date>D.end(s)))return '開催日が過ぎています';
    if(dated(s)){
      const last=s.outcomes.findLast(e=>!e.skipped&&e.date);
      if(last&&D.diff(last.date,r.date)<6)return '前走から6日以上の間隔が必要';
    }
    if(!P.ageOK(r,dated(s)?D.age(s,r.date):ageAt(stage(s))))return '対象年齢外';
    if(r.sex&&!r.sex.includes(h.sex))return r.sex+'限定';
    if(r.region&&/九州/.test(r.region)&&!['熊本','鹿児島'].includes(h.birth))return '九州産馬限定';
    // A historical invitation slot lets the player race in major-only eras,
    // whose missing maiden races must not be invented as historical fixtures.
    if(r.majorOnly)return '';
    const j=r.surface==='障害',wins=j?c.jumpWins:c.flatWins,g=P.gradeBand(r.grade);
    const funds=c.prizes||window.RacePrizes.ledger(s),earned=j?funds.jump:funds.flat,limit=window.RacePrizes.entryAmount(r);
    if(g==='新馬'&&c.starts)return '未出走馬限定';
    if(g==='未勝利'&&(wins||earned))return j?'障害未勝利馬限定':'平地未勝利馬限定';
    if(limit!==null&&earned>limit)return `収得賞金${window.RacePrizes.money(limit)}以下（現在${window.RacePrizes.money(earned)}）`;
    if((j&&g!=='未勝利'||r.requiresWin||g==='GⅠ')&&!earned)return j?'障害の収得賞金が必要':'平地の収得賞金が必要（初勝利または重賞2着以内）';
    if((P.isGraded(r.grade)||g==='L'||g==='OP')&&!c.starts)return 'デビュー後に出走可';
    const selection=window.RacePrizes.selection(s,r);
    return selection.status==='excluded'?selection.reason:'';
  }
  function nextMeeting(s,id){
    if(s.phase==='end'||!courses[id])return -1;
    if(dated(s)){
      const r=courses[id],h=horse(s);
      if(!P.ageOK(r,D.age(s,r.date))||r.sex&&!r.sex.includes(h.sex)||r.region==='アラブ系限定'||r.region&&/九州/.test(r.region)&&!['熊本','鹿児島'].includes(h.birth))return -1;
      return r.date>=s.day&&r.date<=D.end(s)?D.diff(s.day,r.date):-1;
    }
    for(let i=stage(s);i<=lastStage;i++)if(calendar(i,s).optionSet.has(id))return i;
    return -1;
  }
  function plan(s,id){const index=nextMeeting(s,id);if(index<0||!s.registered)return false;s.wish=dated(s)?{id,date:courses[id].date}:{id,index};if(dated(s)&&s.target!==id)s.target=null;return true;}
  function choose(s,id){
    if(!s.registered||s.phase==='end'||!at(s).optionSet.has(id)||entryReason(s,id))return false;
    s.target=id;return true;
  }
  function growth(s){
    if(window.HorseDevelopment)return window.HorseDevelopment.phase(s).growth;
    const age=ageAt(stage(s));
    const phases={早熟:[1.22,1.10,.91,.77,.68],持続:[.97,1.09,1.14,1.02,.88],晩成:[.78,.94,1.13,1.26,1.06]};
    return phases[horse(s).curve][age-2];
  }

  function lessonLoad(k,load){return actions[k]?.fixedLoad?'normal':Object.hasOwn(loads,load)?load:'normal';}
  function connection(s,k){
    const prev=s.journal.at(-1);
    const raced=s.outcomes.findLast(e=>!e.skipped&&e.date);
    if(dated(s)&&raced&&D.diff(raced.date,s.day)<=28&&raced.preRace?.energy>=70&&raced.preRace?.fatigue<=25&&s.fatigue<=25){
      const sameGround={turf:'芝',sand:'ダート',jumpwork:'障害'}[k];
      const applicable=sameGround?sameGround===courses[raced.race]?.surface:['wood','hill','paired','rhythm','bends','finishwork','gates','interval','longhill'].includes(k);
      if(applicable)return {growth:1.5,note:'前走で覚えた動きを、稽古で定着させます。体調が整っている間は調教の伸びが増えます。'};
    }
    if(!prev||prev.type!=='action'||prev.turn!==s.turn-1||(dated(s)?D.diff(prev.date,s.day)>7:stage(prev)!==stage(s)))return null;
    if(k==='finishwork'&&['rhythm','paired'].includes(prev.key))return {stat:'burst',gain:1.2,note:'前週の合図を生かして加速。瞬発力の練習がつながります。'};
    if(k==='turf'&&['wood','interval'].includes(prev.key))return {stat:'speed',gain:1.15,note:'長く乗った下地から、今週は速い動きへ。'};
    if(k==='canter'&&(prev.load==='hard'||['longhill','interval','hill','turf'].includes(prev.key)))return {sharpness:8,note:'強い調教のあとは軽く整える。疲労を抜きながら仕上がりを高めます。'};
    return null;
  }
  function effects(s,k,load='normal'){
    load=lessonLoad(k,load);
    const l=loads[load],{caps,initial}=horse(s),link=connection(s,k);
    const recent=s.journal.filter(e=>e.type==='action').slice(-5);
    const used=recent.filter(e=>e.key===k).length,repeat=Math.max(.68,1-used*.11);
    const gains={...actions[k].gains};
    if(link?.sharpness)gains.sharpness=(gains.sharpness||0)+link.sharpness;
    return Object.entries(gains).map(([key,amount])=>{
      if(abilities.includes(key)){
        const phaseLimit=window.HorseDevelopment?.trainingLimit(s,key)??caps[key];
        const room=Math.max(0,phaseLimit-s[key]),rate=Math.min(1,room/Math.max(1,phaseLimit-initial[key]));
        const tired=load==='hard'&&s.fatigue>45?Math.max(.45,1-(s.fatigue-45)*.012):1;
        // Low technical skills catch up quickly; developed abilities still taper toward their own ceiling.
        const foundation=statKeys.includes(key)?1:1+Math.max(0,45-s[key])/80;
        const gain=amount*growth(s)*foundation*rate**.9*(1-.35*s.fatigue/100)*repeat*l.growth*tired*(link?.stat===key?link.gain:1)*(link?.growth||1)*window.HorseTraits.trainingGain(s,k)*(dated(s)?.27*trainingDays(s)/7:1);
        return {key,delta:round(Math.min(room,gain))};
      }
      if(key==='bond')amount*=Math.pow(Math.min(1,(100-s.bond)/68),.85);
      if(key==='energy'&&amount<0)amount*=l.energy;
      if(key==='fatigue'&&amount>=0)amount=amount*l.fatigue+(load==='hard'?3:0);
      if(key==='sharpness'&&amount>0)amount*=l.sharpness;
      if(dated(s))amount*=trainingDays(s)/7*(key==='bond'?.4:1);
      return {key,delta:round(bound(s[key]+amount)-s[key])};
    });
  }
  const canTrain=(s,k,load='normal')=>s.registered&&s.phase==='train'&&trainingDays(s)>0&&Object.hasOwn(actions,k)&&s.energy+Math.min(0,actions[k].gains.energy)*loads[lessonLoad(k,load)].energy*(dated(s)?trainingDays(s)/7:1)>=0;
  function train(s,k,load='normal'){
    load=lessonLoad(k,load);
    if(!canTrain(s,k,load))return false;
    const change=effects(s,k,load),link=connection(s,k);
    const observations=window.HorseObservations?.training(s,k,change,load);
    const note=observations?observations.map(n=>n.text).join(' '):[window.MeadowScouting.training(s,k),link?.note,window.HorseTraits.trainingNote(s,k)].filter(Boolean).join(' ');
    const days=trainingDays(s);
    const surfaceTrial=window.SurfaceObservations?.trial(s,window.SurfaceObservations.kinds[k],days);
    s.journal.push({type:'action',key:k,load,turn:s.turn,change,note,...(observations?{observations}:{}),...(surfaceTrial?{surfaceTrial}:{}),...(dated(s)?{date:s.day,days}:{})});
    change.forEach(({key,delta})=>s[key]=round(s[key]+delta));
    if(dated(s)){advance(s,days);s.turn++;}else if(week(s)===weeksPerBlock)s.phase='race';else s.turn++;
    return true;
  }
  function trainingAdvice(s){
    const r=courses[s.target||s.wish?.id],tips=[];
    if(dated(s)&&r?.date===s.day)tips.push('今日は目標の開催日です。調教や休養をする場合は、この目標を外して次の出走に備えましょう。');
    else if(s.energy<50||s.fatigue>=35)tips.push('疲れを抜く週を挟みたい状態です。「放牧・休養」や「軽めのキャンター」で、次走へ余力を残しましょう。');
    else if(week(s)===3&&connection(s,'canter'))tips.push('前週に十分な負荷をかけました。軽めのキャンターで仕上げる選択もできます。');
    else if(dated(s))tips.push(r?`目標まで${Math.max(0,D.diff(s.day,r.date))}日。間隔を空けて乗り込み、開催日が近づいたら動きを整えましょう。`:'1回の育成で7日進みます。目標を決めると、その開催日の手前で調整を止められます。');
    else if(week(s)===1)tips.push('今期の1週目。乗り込みで下地を作り、2週目に課題を磨き、最後に動きを整える組み立てもできます。');
    else if(s.sharpness<50)tips.push('レースに向けた反応はこれから。追い切りや終い重点で仕上がりを高められます。');
    if(r){
      if(r.surface==='障害')tips.push('目標は障害戦。飛越と折り合いを整え、着地後も脚を残したいところ。');
      else if(r.distance>=2400)tips.push('目標は長距離。スタミナだけでなく、折り合いで前半の消耗を抑えましょう。');
      else if(r.distance<=1400)tips.push('目標は短距離。発馬と瞬発力が、最初の位置と最後のひと伸びに響きます。');
      else tips.push(RaceConditions.straight(r)<360?'小回りの目標。コーナー練習で曲がるロスを抑える組み立てが合います。':'直線の長い目標。終い重点と折り合いを組み合わせ、最後に脚を残しましょう。');
    }else tips.push('目標レースを決めると、距離やコースに合わせた調整のヒントが出ます。');
    return tips;
  }
  function finishStage(s,result){
    if(dated(s)){
      result.stage=s.outcomes.length;result.date=result.date||courses[result.race]?.date||s.day;
      s.outcomes.push(result);s.journal.push({type:result.skipped?'skip':'race',turn:s.turn,date:result.date,outcomeIndex:result.stage});
      s.target=null;
      if(!result.skipped)s.day=result.date;
      advance(s,result.skipped?result.days:1);s.turn++;
      return result;
    }
    if(s.wish?.index<=result.stage)delete s.wish;
    s.outcomes.push(result);
    s.journal.push({type:result.skipped?'skip':'race',turn:s.turn});
    s.target=null;
    if(result.stage===lastStage)s.phase='end';else{s.turn=(result.stage+1)*weeksPerBlock+1;s.phase='train';}
    return result;
  }
  function advance(s,days){
    const next=D.add(s.day,days);s.day=next>D.end(s)?D.end(s):next;
    if(next>D.end(s)){s.phase='end';s.target=null;delete s.wish;return;}
    if(s.target&&courses[s.target]?.date<s.day)s.target=null;
    if(s.wish?.date<s.day)delete s.wish;
  }
  function skip(s,requested=7){
    if(!s.registered||s.phase==='end')return;
    requested=[7,14,28].includes(requested)?requested:7;
    if(dated(s)){
      const days=D.interval(s,courses,[7,14,28].includes(requested)?requested:7);
      // Passing today's target is an explicit decision to withdraw and rest.
      const duration=days||Math.min(requested,D.diff(s.day,D.end(s))+1);
      const recovery=round(Math.min(duration*2.8,100-s.energy));s.energy=round(s.energy+recovery);s.fatigue=round(bound(s.fatigue-duration*3));s.sharpness=round(bound(s.sharpness-duration*.65));
      return finishStage(s,{skipped:true,recovery,days:duration,date:s.day});
    }
    const recovery=Math.min(26,100-s.energy);s.energy+=recovery;s.fatigue=bound(s.fatigue-28);s.sharpness=bound(s.sharpness-14);
    return finishStage(s,{stage:stage(s),skipped:true,recovery});
  }
  const nameStarts=['アオバ','ホシノ','ミナト','コムギ','ナナイロ','ツキノ','キタノ','アサヒ','モリノ','ユキノ','アカネ','ハヤテ','ハルノ','ソヨカゼ','カナデ','シロガネ','ナギサ','ワカバ','カスミ','アマノ'];
  const nameEnds=['ツバメ','ミサキ','ベル','ヒカリ','スバル','カノン','ノゾミ','アラシ','コダマ','ワルツ','ホタル','カゲロウ','オト','ルーチェ','リズム','トモシビ','ステラ'];
  function bracketFor(number,count){
    const brackets=Math.min(8,count),small=Math.floor(count/brackets);
    const smallerBrackets=brackets-count%brackets,cutoff=smallerBrackets*small;
    if(number<=cutoff)return Math.ceil(number/small);
    return smallerBrackets+Math.ceil((number-cutoff)/(small+1));
  }
  function raceField(s,race){
    if(race.historical)return window.RaceHistory.field(s,race);
    let seed=s.lot ^ Math.imul(stage(s)+1,2654435761);
    for(const ch of race.id)seed=Math.imul(seed^ch.charCodeAt(0),16777619);
    const draw=limit=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return Math.floor(seed/4294967296*limit);
    };
    const size=race.fieldSize,ownNumber=draw(size)+1;
    const firstName=draw(nameStarts.length*nameEnds.length);
    let nextName=firstName,rivalId=0;
    function rivalName(){
      let name;
      do {
        const index=nextName%(nameStarts.length*nameEnds.length);
        name=nameStarts[index%nameStarts.length]+nameEnds[Math.floor(index/nameStarts.length)];
        nextName+=37;
      }while(name===s.horse);
      return name;
    }
    return Array.from({length:size},(_,i)=>{
      const number=i+1,own=number===ownNumber;
      const name=own?s.horse:rivalName(),rating=draw(1501)/100-9;
      const style=['front','steady','steady','steady','late','late','late','deep'][draw(8)];
      const age=own?currentAge(s):race.maxAge||race.minAge+draw(4);
      const experience=P.gradeBand(race.grade)==='新馬'?0:P.gradeBand(race.grade)==='未勝利'?2:5;
      return {id:own?0:++rivalId,number,bracket:bracketFor(number,size),
        name,rating,style,age,quality:race.level+rating,
        skills:own?null:P.rivalSkills(race,age,race.level+rating,experience,style)};
    });
  }
  function raceWeights(r){
    // Race demands, rather than an all-round total, choose the useful ability.
    // Strength matters on dirt / testing turf; endurance grows with distance.
    const powerWeight=r.surface==='ダート'?.40:r.surface==='障害'?.23:/重|不良/.test(r.going)&&!r.going.includes('稍')?.38:r.distance<=1800?.24:.21;
    const endurance=bound(.14+(r.distance-1200)/2200*.60,.10,Math.min(.74,1-powerWeight-.08));
    return [1-endurance-powerWeight,endurance,powerWeight];
  }
  function raceScore(s,r,strategy){
    const weights=raceWeights(r);
    const developed=racingSkills(s),skill=statKeys.reduce((total,k,i)=>total+developed[k]*weights[i],0);
    const styleBonus=({A:0,B:-1,C:-2.5,D:-5})[horse(s).styles[strategy]];
    const aptitude=fit(s,r);
    // A stayer can learn to win over the shorter distances available to young
    // maidens. Full distance specialization returns after the first victory.
    const foundation=['新馬','未勝利'].includes(P.gradeBand(r.grade))&&r.surface!=='障害'&&r.distance<horse(s).range[0];
    const distance=r.surface==='障害'?0:({A:0,B:-1,C:-2.8,D:-6})[aptitude.distance]*(foundation?.25:1);
    const surface=({A:0,B:-1,C:-4,D:-8})[aptitude.surface];
    const condition=bound((s.energy-90)*.06+bondBonus(s)-1.33-s.fatigue*.07+(s.sharpness-75)*.06,-18,3);
    // Best-suited conditions are the reference, not extra physical ability.
    // Gate, bend, jump and kick skills act in the sectionals, only once.
    return skill+styleBonus+distance+surface+bound(window.RaceConditions.fit(s,r)*.18,-.85,.85)+condition;
  }
  function racingSkills(s){return window.HorseDevelopment?.racingSkills(s)||Object.fromEntries(abilities.map(k=>[k,s[k]]));}
  function raceState(s,r){
    if(!dated(s))return s;
    const days=Math.max(0,D.diff(s.day,r.date));
    return {...s,day:r.date,energy:bound(s.energy+days*1.4),fatigue:bound(s.fatigue-days*1.4),sharpness:bound(s.sharpness-days*.35)};
  }
  function raceLearning(s,r){
    const last=s.outcomes.findLast(e=>!e.skipped),days=last?.date&&r.date?D.diff(last.date,r.date):42;
    // Competition teaches skills; short turnarounds and exhaustion reduce
    // learning. Placing and hidden race scores never change these gains.
    const recovery=Math.min(1,days/28)*bound((s.energy-s.fatigue)/80,0,1);
    const starts=s.outcomes.filter(e=>!e.skipped).length;
    const novelty=(starts<6?1.3:1)/(1+starts/6);
    const gains={gate:1.6,composure:1.6,balance:1.3,burst:1.2,...(r.surface==='障害'?{jump:1.8}:{})};
    return Object.entries(gains).map(([key,base])=>{
      const limit=window.HorseDevelopment.trainingLimit(s,key),room=Math.max(0,limit-s[key]);
      return {key,delta:round(Math.min(room,base*recovery*novelty*Math.min(1,Math.sqrt(room/25))))};
    }).filter(e=>e.delta>0);
  }
  function run(s,strategy,random=Math.random){
    if(!s.registered||s.phase==='end'||!at(s).optionSet.has(s.target)||entryReason(s,s.target)||!Object.hasOwn(strategies,strategy))return;
    const id=s.target,r=courses[id],ready=raceState(s,r);
    const odds=window.RaceOdds?.estimate(ready,r,strategy);
    if(dated(s))Object.assign(s,{day:ready.day,energy:round(ready.energy),fatigue:round(ready.fatigue),sharpness:round(ready.sharpness)});
    const score=raceScore(s,r,strategy)+(random()-.5)*.8;
    const developed=racingSkills(s);
    const {runners,marks,moments,traitNote}=window.MeadowRacing.simulate(r,raceField(s,r),
      {traits:window.HorseTraits.profile(s),energy:s.energy,fatigue:s.fatigue,sharpness:s.sharpness,...developed,style:strategy,score,bond:s.bond,distanceExcess:Math.max(0,r.distance-horse(s).range[1]),nature:horse(s).preferences.nature},random);
    const rank=runners.findIndex(n=>n.id===0)+1;
    const observations=window.HorseObservations?.race(s,r,strategy,{runners,marks,traitNote});
    const note=observations?observations.map(n=>n.text).join(' '):window.MeadowRacing.runningNote(marks,runners)+' '+window.MeadowScouting.afterRace(s,r,strategy)+' '+window.RaceConditions.observe(s,r)+(traitNote?' '+traitNote:'');
    const surfaceTrial=window.SurfaceObservations?.trial(s,r.surface,7,'race');
    const preRace=Object.fromEntries(['energy','fatigue','sharpness','bond',...abilities].map(k=>[k,s[k]]));
    const learning=raceLearning(s,r);
    learning.forEach(({key,delta})=>s[key]=round(s[key]+delta));
    s.energy=bound(s.energy-(r.area==='海外'?20:12)); s.sharpness=bound(s.sharpness-18);
    s.fatigue=bound(s.fatigue+(r.distance>=2400?20:15)+(r.area==='海外'?8:0));
    return finishStage(s,{stage:stage(s),race:id,strategy,rank,runners,marks,moments,odds,preRace,learning,prize:window.RacePrizes.award(r,rank),fieldSize:r.fieldSize,note,...(observations?{observations}:{}),...(surfaceTrial?{surfaceTrial}:{}),bondBonus:round(bondBonus(s))});
  }
  function retire(s){if(!s.registered||s.phase==='end')return false;s.phase='end';s.target=null;delete s.wish;return true;}
  window.Meadow={raceWeights,raceLearning,raceNoise:.8,dated,currentAge,currentDate,resultDate,entryDate,trainingDays,racingSkills,raceScore,raceState,keys,stats,actions,strategies,courses,profiles,statKeys,abilities,range,stage,week,date,remaining,ageAt,at,calendar,lastStage,curveState,careerStats,chartFor,seed,horse,inspect,round,upgrade,refreshGeneration,isWelcomeDraft,reopenWelcome,bondBonus,fit,create,resultName,valid,migrate,entryReason,nextMeeting,plan,choose,loads,lessonLoad,connection,trainingAdvice,effects,canTrain,train,skip,run,retire,raceField};
})();
