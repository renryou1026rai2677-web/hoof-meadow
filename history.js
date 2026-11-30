(function history(){
  'use strict';
  const P=window.MeadowProgram,raw=window.HistoricalRacing;
  const years=new Map(),starts=new Map(),official=new Map(),map=new Map(),stages=new Map();
  const archive=window.RacingArchiveManifest;
  const aliases=new Map(archive?.identityAliases||[]),canonical=key=>aliases.get(key)??key;
  function ingest(rows){
  // Reject incomplete identities before registering even the first race. A
  // retry must never see a half-written year or silently lose an opponent.
  for(const row of rows)for(const entry of row[20]){
    for(const key of [entry[0],canonical(entry[0])]){
      if(!Array.isArray(raw.horses[key])||typeof raw.horses[key][0]!=='string'||!Number.isInteger(raw.horses[key][1])){
        const error=new Error('Horse identity '+key+' is missing for race '+row[0]);error.code='HORSE_ID';throw error;
      }
    }
  }
  const touchedYears=new Set(),touchedHorses=new Set();
  for(const row of rows){
    const [key,date,venue,raceNo,name,grade,surface,distance,minAge,ageLimit,sex,region,requiresWin,course,weather,going,laps,win,url,area,field,majorOnly=false]=row;
    const id='h'+key,year=Number(date.slice(0,4)),md=Number(date.slice(5).replace('-',''));
    const maxAge=ageLimit||null;
    if(official.has(id)){
      // Retain the previously verified official major-race card and saved IDs.
      // Its eligibility now follows the ordinary programme in a complete year.
      const existing=P.courses[id];
      for(const runner of official.get(id)){
        const detail=field.find(n=>n[1]===runner[1]&&canonical(n[0])===canonical(runner[0]));
        if(!detail)continue;
        if(detail[7]>0)runner[7]=detail[7];
        // Older major-race cards did not include corner positions. Enrich both
        // views when the detailed annual archive arrives, preserving saved IDs.
        if(!(runner[5]>0)&&detail[5]>0)runner[5]=detail[5];
        if(!(runner[6]>0)&&detail[6]>0)runner[6]=detail[6];
        const entry=starts.get(canonical(runner[0]))?.find(e=>e.race===id&&e.number===runner[1]);
        if(entry){entry.passing=runner[5];entry.pop=runner[6];}
      }
      if(existing.majorOnly&&!majorOnly){existing.minAge=minAge;existing.maxAge=maxAge;existing.majorOnly=false;existing.level=P.levelFor(existing);}
      continue;
    }
    const level=P.levelFor({grade:majorOnly?'GⅠ':grade,maxAge,surface,md});
    const month=Number(date.slice(5,7)),day=Number(date.slice(8));
    const aliases=name.includes('東京優駿')?'日本ダービー にほんだーびー':name.includes('優駿牝馬')?'オークス':'';
    const search=P.normalize([year,name,aliases,venue,raceNo+'R',distance,month+'月'+day+'日',area,...field.map(n=>raw.horses[n[0]][0])].join(' '));
    const r={id,year,date,md,day:`${year}年${month}月${day}日`,venue,raceNo,name,grade,surface,distance,minAge,maxAge,
      sex:sex||null,region:region||null,requiresWin,course,weather,going,laps,win,url,area,fieldSize:field.length,level,search,historical:true,majorOnly};
    P.courses[id]=r;touchedYears.add(year);
    if(!years.has(year))years.set(year,[]);
    years.get(year).push(id);official.set(id,field);
    for(const entry of field){
      const key=canonical(entry[0]);touchedHorses.add(key);
      if(!starts.has(key))starts.set(key,[]);
      starts.get(key).push({race:id,number:entry[1],place:entry[4],passing:entry[5],pop:entry[6]});
      map.set(raw.horses[entry[0]][0]+'/'+raw.horses[entry[0]][1],key);
    }
  }
  for(const key of touchedHorses){const entries=starts.get(key);entries.sort((a,b)=>P.courses[a.race].date.localeCompare(P.courses[b.race].date));}
  for(const year of touchedYears){const ids=years.get(year);ids.sort((a,b)=>P.courses[a].date.localeCompare(P.courses[b].date)||P.courses[a].raceNo-P.courses[b].raceNo);}
  stages.clear();
  }
  ingest(raw.races);
  const counts={...Object.fromEntries([...years].map(([year,ids])=>[year,ids.length])),...archive?.countsByYear};
  for(const [year,count] of Object.entries(window.HistoricalSupplement?.countsByYear||{}))if(archive?.countsByYear[year])counts[year]+=count;
  const eras=Object.keys(counts).map(Number).filter(y=>Array.from({length:5},(_,i)=>!!counts[y+i]).every(Boolean)).sort((a,b)=>a-b);
  const weights=eras.map(era=>Math.max(1,Math.min(...Array.from({length:5},(_,i)=>counts[era+i]))));
  const totalWeight=weights.reduce((a,b)=>a+b,0);
  const coverage=year=>({count:counts[year]||0,majorOnly:!archive?.countsByYear[year]&&(years.get(year)||[]).every(id=>P.courses[id].majorOnly),partial:!!archive?.incompleteYears?.includes(year)});
  const generation={2019:['コントレイル','デアリングタクト','サリオス'],2020:['エフフォーリア','シャフリヤール','ソダシ'],2021:['イクイノックス','ドウデュース','スターズオンアース']};
  const yearOf=(s,index=window.Meadow.stage(s))=>s.era?s.era+Math.floor(index/4):2025;
  const eraFor=(lot,previousEra=null)=>{
    const availableWeight=totalWeight-(weights[eras.indexOf(previousEra)]||0);
    let draw=(Math.imul((lot>>>0)^0x429a6f31,2654435761)>>>0)/4294967296*availableWeight;
    for(let i=0;i<eras.length;i++){if(eras[i]===previousEra)continue;draw-=weights[i];if(draw<0)return eras[i];}
    return eras.filter(era=>era!==previousEra).at(-1);
  };
  const idsFor=(s,year=yearOf(s))=>s.era?(years.get(year)||[]):P.ids;
  const empty={label:'開催終了',options:[],optionSet:new Set()};
  function calendar(s,index){
    if(!s.era)return P.stageFor(2+Math.floor(index/4),index%4);
    const yr=yearOf(s,index),age=2+Math.floor(index/4),part=index%4,key=s.era+'/'+index;
    if(!stages.has(key)){
      const options=(years.get(yr)||[]).filter(id=>P.ageOK(P.courses[id],age)&&P.partOf(P.courses[id],age)===part);
      const label=P.stageFor(age,part)?.label||empty.label;
      stages.set(key,{label,options,optionSet:new Set(options)});
    }
    return stages.get(key);
  }
  const name=key=>raw.horses[key]?.[0]||'';
  const age=(key,year)=>year-raw.horses[key][1];
  const born=key=>raw.horses[key][1];
  function past(key,day){
    return (starts.get(canonical(key))||[]).filter(e=>P.courses[e.race].date<=day);
  }
  function styleOf(key,day){
    const known=past(key,day).filter(e=>P.courses[e.race].date<day&&e.passing>0).slice(-5);
    if(!known.length)return 'steady';
    const ratio=known.reduce((sum,e)=>sum+(e.passing-1)/Math.max(1,P.courses[e.race].fieldSize-1),0)/known.length;
    return known.filter(e=>e.passing===1).length>=Math.ceil(known.length/2)?'front':ratio<.38?'steady':ratio<.72?'late':'deep';
  }
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const memorial=key=>window.MemorialHorses?.horses[name(key)+'/'+born(key)]||null;
  function recordsBefore(key,r){
    const local=(starts.get(canonical(key))||[]).filter(e=>P.courses[e.race].date<r.date);
    const days=new Set(local.map(e=>P.courses[e.race].date));
    const records=local.map(e=>({...e,r:P.courses[e.race]}));
    // Supplement missing career context, not race cards. Unknown conditions
    // stay unknown; named allowance races must not become invented open races.
    for(const [date,grade,surface,distance,place,venue] of memorial(key)?.starts||[]){
      if(date>=r.date||days.has(date)||!grade)continue;
      const year=Number(date.slice(0,4)),a=year-born(key),race={date,year,grade,surface,distance,venue,maxAge:a<=3?a:null,fieldSize:16,md:Number(date.slice(5).replace('-',''))};
      race.level=P.levelFor(race);records.push({r:race,place,passing:0,reference:true});
    }
    return records.sort((a,b)=>a.r.date.localeCompare(b.r.date));
  }
  function dominance(r,place){
    if(place!==1)return 0;
    const second=official.get(r.id)?.find(e=>e[4]===2),clock=second?.[7];
    if(!(clock>r.win&&r.win>0))return 0;
    const lengths=(clock-r.win)/10*(r.distance/(r.win/10))/2.4;
    return Math.min(4,Math.max(0,lengths-2)*.65);
  }
  function performance(r,place,number){
    const rank=18*((place||r.fieldSize)-1)/Math.max(1,r.fieldSize-1);
    const row=official.get(r.id)?.find(e=>number?e[1]===number:e[4]===place),clock=row?.[7];
    // A narrowly beaten horse is not equivalent to a distant loser with the
    // same placing. The clock is relative to this meeting, never raw across eras.
    const measured=clock>0&&r.win>0&&place>0&&!['新馬','未勝利'].includes(P.gradeBand(r.grade));
    const deficit=measured?rank*.55+Math.min(18,Math.max(0,(clock-r.win)/10)*4*2000/r.distance)*.45:rank;
    return r.level+8-deficit+dominance(r,place);
  }
  function affinity(p,r){
    if(p.surface!==r.surface)return 0;
    const distance=Math.max(.12,1-Math.abs(p.distance-r.distance)/Math.max(700,r.distance*.42));
    const days=(Date.parse(r.date)-Date.parse(p.date))/86400000;
    return distance/(1+days/180)*(p.venue===r.venue?1.18:1)*(p.going===r.going?1.08:1);
  }
  function strengthAt(key,r){
    const entries=starts.get(canonical(key))||[],current=entries.find(e=>e.race===r.id);
    const recent=recordsBefore(key,r).filter(e=>e.place>0&&e.r.surface===r.surface&&(Date.parse(r.date)-Date.parse(e.r.date))/86400000<=540).slice(-8);
    let sum=0,weight=0;
    for(const e of recent){const classWeight=clamp((e.r.level-r.level+16)/10,.08,1),w=affinity(e.r,r)*classWeight*(e.reference?.65:1);sum+=performance(e.r,e.place,e.number)*w;weight+=w;}
    // A non-finish (injury etc.) is not evidence that the horse lost its ability.
    const today=current?.place>0?performance(r,current.place,current.number):weight?sum/weight:r.level+4;
    if(!weight)return today;
    const form=sum/weight,stage=today*.76+clamp(form,today-6,today+6)*.24;
    if(P.isGraded(r.grade))return stage;
    const proven=recent.filter(e=>e.place<=3&&P.isGraded(e.r.grade)&&affinity(e.r,r)>.2).map(e=>performance(e.r,e.place,e.number));
    // Real graded form can travel down the ladder, but future titles cannot.
    return Math.max(stage,today+clamp(Math.max(today,...proven)-today,0,9)*.65);
  }
  function strength(key,year){
    const rows=(starts.get(canonical(key))||[]).filter(e=>P.courses[e.race].year===year&&e.place>0);
    const values=rows.map(e=>strengthAt(key,P.courses[e.race])).sort((a,b)=>b-a).slice(0,3);
    return values.length?values.reduce((n,v)=>n+v,0)/values.length:0;
  }
  function raceStyle(key,r){
    const e=(starts.get(canonical(key))||[]).find(e=>e.race===r.id),p=e?.passing;
    if(!(p>0))return styleOf(key,r.date);
    const ratio=(p-1)/Math.max(1,r.fieldSize-1);
    return p===1?'front':ratio<.38?'steady':ratio<.72?'late':'deep';
  }
  function skills(key,r){
    const ability=strengthAt(key,r),style=raceStyle(key,r),prior=recordsBefore(key,r);
    const current=(starts.get(canonical(key))||[]).find(e=>e.race===r.id);
    const same=prior.filter(e=>e.r.surface===r.surface&&e.place>0).slice(-8);
    const proven=same.filter(e=>e.place<=3),distance=Math.max(r.distance*.85,...proven.map(e=>e.r.distance));
    const result=P.rivalSkills(r,age(key,r.year),ability,prior.length,style,distance);
    const runs=[...same,...(current?.place>0?[{...current,r}]:[])];
    const gains=runs.filter(e=>e.passing>0).map(e=>clamp((e.passing-e.place)/Math.max(1,e.r.fieldSize-1),-.5,1));
    const finish=gains.length?gains.reduce((n,g)=>n+g,0)/gains.length:0;
    const reliable=same.length?proven.length/same.length:.5;
    result.burst=clamp(result.burst+finish*7,26,90);
    result.composure=clamp(result.composure+(reliable-.5)*5,25,88);
    const home=proven.filter(e=>e.r.venue===r.venue&&Math.abs(e.r.distance-r.distance)<=600).length;
    result.balance=clamp(result.balance+Math.min(3,home*.65),26,87);
    result.paceResistance=style==='front'?clamp(runs.filter(e=>e.passing===1&&e.place<=3).length*.045,0,.24):0;
    return result;
  }
  function field(s,r){
    const actual=official.get(r.id);
    // The player takes one historically occupied entry, preserving gate count and capacity.
    const replacement=actual.slice().sort((a,b)=>(b[4]||99)-(a[4]||99)||b[1]-a[1])[0];
    let rivalId=0;
    return actual.map(([key,number,bracket,gate,place,passing,pop,clock])=>{
      const own=number===replacement[1];
      const ranked=place||actual.length;
      const rating=8-18*(ranked-1)/Math.max(1,actual.length-1);
      return {id:own?0:++rivalId,name:own?s.horse:name(key),number,bracket,gate,
        historical:own?null:key,age:own?window.Meadow.ageAt(window.Meadow.stage(s)):age(key,r.year),rating,
        style:raceStyle(key,r),finish:place,pop,
        quality:strengthAt(key,r),skills:own?null:skills(key,r),
        historicalLoss:clock>0?Math.max(0,(clock-r.win)/10):null};
    });
  }
  function contemporaries(s){
    if(generation[s.era])return generation[s.era].map(n=>map.get(n+'/'+(s.era-2))).filter(k=>k!==undefined);
    return [...starts.keys()].filter(key=>born(key)===s.era-2).map(key=>{
      const runs=starts.get(key).filter(e=>P.courses[e.race].year>=s.era&&P.courses[e.race].year<=s.era+4);
      return {key,score:runs.reduce((sum,e)=>{const r=P.courses[e.race];if(r.region==='アラブ系限定')return sum;const prestige=({GⅠ:70,GⅡ:35,GⅢ:20})[P.gradeBand(r.grade)]||(r.grade==='重賞'?50:0);return sum+(e.place===1?10+prestige:e.place<=3&&e.place>0?3+prestige*.3:1);},0)};
    }).sort((a,b)=>b.score-a.score||a.key-b.key).slice(0,3).map(h=>h.key);
  }
  window.RaceHistory={generationVersion:2,ingest,eras,weights,totalWeight,coverage,generation,eraFor,yearOf,idsFor,calendar,name,age,born,past,styleOf,raceStyle,strength,strengthAt,skills,field,contemporaries,memorial,recordsBefore,
    official:id=>official.get(id),starts:key=>starts.get(canonical(key))||[],keyByName:(n,b)=>map.get(n+'/'+b)};
})();
