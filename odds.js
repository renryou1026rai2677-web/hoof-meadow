(function odds(){
  'use strict';
  const M=window.Meadow,H=window.RaceHistory;
  // Public pre-race information only. Never read this race's finish, clock,
  // historicalLoss, or the simulation's future-inclusive strength estimate.
  function rival(n,r){
    const pop=Number.isFinite(n.pop)&&n.pop>0?n.pop:(r.fieldSize+1)/2;
    const market=r.level+9-19*(pop-1)/Math.max(1,r.fieldSize-1);
    if(n.historical==null)return {score:r.level+(n.rating||0),reasons:['出走クラスから評価']};
    const past=H.starts(n.historical).filter(e=>M.courses[e.race].date<r.date);
    const evaluated=past.map(e=>{
      const p=M.courses[e.race],rank=e.place||p.fieldSize;
      const score=p.level+8-18*(rank-1)/Math.max(1,p.fieldSize-1);
      const fit=p.surface===r.surface?Math.max(.2,1-Math.abs(p.distance-r.distance)/2400):.15;
      return {score,fit,days:(Date.parse(r.date)-Date.parse(p.date))/86400000,race:p,rank};
    });
    const recent=evaluated.slice(-5),same=evaluated.filter(e=>e.fit>=.7).slice(-5);
    const avg=list=>{let sum=0,total=0;for(const e of list){const weight=e.fit/(1+e.days/200);sum+=e.score*weight;total+=weight;}return total?sum/total:market;};
    let score=past.length?avg(recent)*.42+avg(same)*.18+market*.4:market;
    const reasons=[past.length?`近走${Math.min(5,past.length)}戦を評価`:'初出走・事前人気を参考'];
    if(same.some(e=>e.rank<=3)){score+=1.1;reasons.push('近い距離・馬場で好走');}
    const last=recent.at(-1);if(last?.days>150){score-=1;reasons.push('休み明け');}
    if(pop<=3)reasons.push('史実の事前人気も参考');
    return {score,reasons};
  }
  function player(s,r){
    // The market sees race results and visible condition, not genes, aptitude,
    // selected tactics, growth curves, or the simulation's private race score.
    const past=s.outcomes.filter(e=>!e.skipped&&e.date<r.date&&M.courses[e.race]);
    const recent=past.slice(-5),evaluated=recent.map(e=>{
      const p=M.courses[e.race],count=e.fieldSize||e.runners?.length||p.fieldSize;
      const weight=(p.surface===r.surface?1:.25)*Math.max(.25,1-Math.abs(p.distance-r.distance)/2400);
      return {score:p.level+8-18*(e.rank-1)/Math.max(1,count-1),weight};
    });
    const reference=r.grade==='新馬'||r.grade==='未勝利'?r.level+1:r.level-4;
    const evidence=evaluated.reduce((sum,e)=>sum+e.score*e.weight,0),weight=evaluated.reduce((sum,e)=>sum+e.weight,0);
    const score=(evidence+reference)/(weight+1)+Math.max(-5,Math.min(2,(s.sharpness-60)*.035-(s.fatigue||0)*.035));
    const reasons=[past.length?`公開された近走${recent.length}戦から評価`:'初出走のため評価に幅あり'];
    if(s.fatigue>=40)reasons.push('疲れが残る');else if(s.sharpness>=70)reasons.push('仕上がり良好');
    return {score,reasons};
  }
  function estimate(s,r){
    const ready=M.raceState(s,r),field=M.raceField(ready,r);
    const evaluations=field.map(n=>{
      if(n.id!==0)return {...n,...rival(n,r)};
      return {...n,...player(ready,r)};
    });
    const max=Math.max(...evaluations.map(n=>n.score)),temperature=5.7;
    const weights=evaluations.map(n=>Math.exp(Math.max(-18,(n.score-max)/temperature)));
    const total=weights.reduce((a,b)=>a+b,0);
    const ordered=evaluations.map((n,i)=>({id:n.id,number:n.number,name:n.name,share:weights[i]/total,reasons:n.reasons})).sort((a,b)=>b.share-a.share||a.number-b.number);
    return ordered.map((n,i)=>({...n,popularity:i+1,odds:Math.max(1,Math.min(999.9,Math.floor(.8/n.share*10)/10))}));
  }
  window.RaceOdds={estimate,rival,player};
})();
