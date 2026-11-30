(function prizes(){
  'use strict';
  const P=window.MeadowProgram,cache=new Map();
  const fallback={'新馬':750,'未勝利':560,'1勝':800,'2勝':1140,'3勝':1840,OP:2200,L:2800,'GⅢ':4000,'GⅡ':6000,'GⅠ':15000};
  const band=r=>P.gradeBand(r.grade),round=n=>Math.round(n*10)/10;
  const money=n=>`${Number(n||0).toLocaleString('ja-JP',{maximumFractionDigits:1})}万円`;
  function table(r){
    const extra=window.HistoricalSupplement?.prizes[r.id];
    if(extra)return {amounts:extra,base:extra[0],basis:'official'};
    const data=window.RacePrizeData,venue=data?.venues.indexOf(r.venue),day=r.date||`2025-${String(Math.floor(r.md/100)).padStart(2,'0')}-${String(r.md%100).padStart(2,'0')}`;
    const key=day.replaceAll('-','')+String(venue).padStart(2,'0')+String(r.raceNo).padStart(2,'0');
    const found=venue>=0?data.plans[data.rows[key]]:null;
    if(found)return {amounts:found[0],base:found[1],basis:found[2]};
    const base=r.surface==='障害'&&band(r)==='未勝利'?790:fallback[band(r)]||4000;
    return {amounts:[1,.4,.25,.15,.1].map(rate=>round(base*rate)),base,basis:'reference'};
  }
  function award(r,rank){
    const p=table(r),g=band(r),graded=P.isGraded(r.grade),jump=r.surface==='障害';let earned=0;
    if(rank===1||graded&&rank===2){
      if(graded){
        const nominal=rank===1?p.base:p.basis==='official'?p.amounts[1]:p.base*.4;
        earned=r.maxAge===2&&g==='GⅢ'&&r.area!=='海外'&&r.area!=='地方'?(rank===1?1600:600):Math.floor(nominal*.5/10)*10;
      }else if(rank===1){
        earned=({'新馬':400,'未勝利':400,'1勝':500,'2勝':600,'3勝':900})[g]??(jump?(/障害.*(オープン|OP)/.test(r.name)?600:750):r.maxAge===2?(r.region?.includes('九州')?500:g==='L'?800:600):r.maxAge===3?(g==='L'?1200:1000):g==='L'?1400:1200);
      }
    }
    return {version:1,cash:round(p.amounts[rank-1]||0),earned,category:jump?'jump':'flat',basis:p.basis};
  }
  function resultAward(result){
    if(result.skipped)return null;
    const r=P.courses[result.race];if(!r)return null;
    return result.prize?.version===1?result.prize:award(r,result.rank);
  }
  function ledger(s){
    let cash=0,flat=0,jump=0,reference=0;
    for(const result of s.outcomes){const a=resultAward(result);if(!a)continue;cash+=a.cash;if(a.category==='jump')jump+=a.earned;else flat+=a.earned;reference+=a.basis==='reference';}
    return {cash:round(cash),flat,jump,reference};
  }
  const className=(amount,jump=false)=>jump?(amount?'障害オープン':'障害未勝利'):amount===0?'未勝利':amount<=500?'1勝クラス':amount<=1000?'2勝クラス':amount<=1600?'3勝クラス':'オープン';
  function entryAmount(r){return ({'1勝':500,'2勝':1000,'3勝':1600})[band(r)]??null;}
  function priority(s,r){
    if(band(r)!=='GⅠ')return '';
    const trials=[
      ['桜花賞',[['チューリップ',3],['フィリーズレビュー',3],['アネモネ',2]]],
      ['皐月賞',[['弥生賞',3],['スプリングステークス',3],['若葉',2]]],
      ['優駿牝馬',[['桜花賞',5],['フローラ',2],['スイートピー',1]]],
      ['東京優駿',[['皐月賞',5],['青葉賞',2],['プリンシパル',1]]],
      ['NHKマイル',[['ニュージーランド',3],['アーリントン',3],['チャーチルダウンズ',3]]],
      ['秋華賞',[['紫苑',3],['ローズ',3]]],['菊花賞',[['セントライト',3],['神戸新聞杯',3]]],
      ['天皇賞（春）',[['阪神大賞典',1],['日経賞',1]]],['天皇賞（秋）',[['オールカマー',1],['毎日王冠',1],['京都大賞典',1]]],
      ['高松宮記念',[['阪急杯',1],['オーシャン',1]]],['大阪杯',[['中山記念',1],['金鯱賞',1]]],
      ['安田記念',[['マイラーズ',1],['京王杯スプリング',1]]],['スプリンターズ',[['キーンランド',1],['セントウル',1]]],
      ['マイルチャンピオンシップ',[['スワン',1],['富士',1]]],['チャンピオンズカップ',[['みやこ',1],['武蔵野',1]]]
    ];
    const eligible=trials.find(([name])=>P.normalize(r.name).includes(P.normalize(name)))?.[1];if(!eligible)return '';
    for(const e of s.outcomes){const p=P.courses[e.race];if(!e.skipped&&p&&p.date<r.date&&p.year===r.year&&eligible.some(([name,rank])=>P.normalize(p.name).includes(P.normalize(name))&&e.rank<=rank))return p.name;}
    return '';
  }
  function ranking(records,r){
    const jump=r.surface==='障害',young=r.maxAge>=2&&r.maxAge<=3;
    const springClassic=r.maxAge===3&&band(r)==='GⅠ'&&r.md<=630;
    let value=0;
    for(const e of records){
      const p=P.courses[e.race];if(!p||p.date>=r.date||(p.surface==='障害')!==jump)continue;
      if(springClassic&&(p.surface!=='芝'||['新馬','未勝利'].includes(band(p))))continue;
      const earned=e.prize?.version===1?e.prize.earned:award(p,e.rank??e.place).earned;
      const days=(Date.parse(r.date)-Date.parse(p.date))/86400000;
      value+=earned*(1+(!young&&days<=365?1:0)+(!young&&days<=730&&band(p)==='GⅠ'?1:0));
    }
    return value;
  }
  function rivalRanking(key,r){
    const starts=window.RaceHistory.starts(key),tag=key+'/'+r.id;
    const previous=cache.get(tag);if(previous?.length===starts.length)return previous.value;
    const value=ranking(starts,r);cache.set(tag,{length:starts.length,value});return value;
  }
  // A conservative capacity for the represented G1 venues. No unseen reserve
  // entries are invented; selection is only applied to an already full card.
  function capacity(r){
    if(r.surface==='障害')return 16;
    if(r.surface==='ダート')return 16;
    if(r.venue==='中山'&&[1200,2500].includes(r.distance))return 16;
    return 18;
  }
  function selection(s,r){
    if(r.majorOnly||!r.historical||r.area==='海外'||r.area==='地方'||band(r)!=='GⅠ')return {status:'open'};
    const pass=priority(s,r);if(pass)return {status:'priority',via:pass};
    const field=window.RaceHistory.official(r.id);if(!field||field.length!==capacity(r))return {status:'open'};
    const amount=ranking(s.outcomes.filter(e=>!e.skipped),r),scores=field.map(n=>rivalRanking(n[0],r)),cut=Math.min(...scores);
    if(amount<cut)return {status:'excluded',amount,cut,reason:`出走馬決定賞金が不足（${money(amount)}／この出走表の最低額 ${money(cut)}）`};
    if(amount===cut&&cut>0){
      const same=scores.filter(v=>v===cut).length;
      let hash=2166136261;for(const c of r.id+':'+s.lot+':entry')hash=Math.imul(hash^c.charCodeAt(0),16777619)>>>0;
      const selected=hash/4294967296<same/(same+1);
      return {status:selected?'lottery-pass':'excluded',amount,cut,reason:selected?'賞金同額の抽選で出走可':'出走馬決定賞金が同額の抽選で除外'};
    }
    return {status:'qualified',amount,cut};
  }
  window.RacePrizes={table,award,resultAward,ledger,money,className,entryAmount,priority,ranking,selection};
})();
