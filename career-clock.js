(function careerClock(){
  'use strict';
  const DAY=86400000;
  const stamp=day=>Date.parse(day+'T00:00:00Z');
  const add=(day,n)=>new Date(stamp(day)+n*DAY).toISOString().slice(0,10);
  const diff=(a,b)=>Math.round((stamp(b)-stamp(a))/DAY);
  const valid=day=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(stamp(day))&&new Date(stamp(day)).toISOString().slice(0,10)===day;
  const active=s=>s?.schedule===1&&Number.isInteger(s.era);
  const start=s=>s.era+'-06-01',end=s=>(s.era+4)+'-12-31';
  const age=(s,day=s.day)=>Number(day.slice(0,4))-s.era+2;
  const label=day=>valid(day)?`${Number(day.slice(0,4))}年${Number(day.slice(5,7))}月${Number(day.slice(8))}日`:'';
  const short=day=>valid(day)?`${Number(day.slice(5,7))}月${Number(day.slice(8))}日`:'';
  function season(s){
    const md=Number(s.day.slice(5).replace('-',''));
    return (age(s)-2)*4+(md<(age(s)===2?701:516)?0:md<901?1:md<1125?2:3);
  }
  function oldDay(s,turn){
    const stage=Math.floor((turn-1)/3),year=s.era+Math.floor(stage/4);
    return add(year+(stage===0?'-06-01':['-01-01',stage<4?'-07-01':'-05-16','-09-01','-11-25'][stage%4]),((turn-1)%3)*7);
  }
  function migrate(s,courses){
    if(active(s)||!s.era||!s.registered||s.phase==='end')return s;
    const outcomes=s.outcomes.map(r=>({...r,date:courses[r.race]?.date||oldDay(s,r.stage*3+1)}));
    let day=oldDay(s,s.turn);
    if(day<start(s))day=start(s);
    let earliest=start(s);
    for(const r of outcomes)if(r.date>=earliest)earliest=add(r.date,1);
    if(day<earliest)day=earliest;
    const planned=courses[s.target],oldStage=Math.floor((s.turn-1)/3);
    // The previous system's weeks were abstract. Preserve an already selected
    // race inside that seasonal period even when it predates the estimated day.
    if(planned?.date>=earliest&&planned.date<day&&planned.year===s.era+Math.floor(oldStage/4)&&window.MeadowProgram.partOf(planned,2+Math.floor(oldStage/4))===oldStage%4)day=planned.date;
    if(day>end(s))day=end(s);
    const journal=s.journal.map(e=>{
      const index=Math.floor((e.turn-1)/3);
      if(e.type!=='action')return {...e,date:outcomes[index]?.date||oldDay(s,e.turn),outcomeIndex:index};
      const age=2+Math.floor(index/4),label=window.MeadowProgram.stageFor(age,index%4)?.label||'';
      return {...e,date:oldDay(s,e.turn),oldDate:e.oldDate||`${age}歳・${label} ${(e.turn-1)%3+1}週（旧方式）`};
    });
    const v={...s,schedule:1,day,phase:'train',outcomes,journal};
    if(v.wish){const race=courses[v.wish.id];if(race?.date>=day)v.wish={id:race.id,date:race.date};else delete v.wish;}
    return v;
  }
  function options(s,courses,history){
    const through=add(s.day,6),years=[Number(s.day.slice(0,4))];
    if(through.slice(0,4)!==s.day.slice(0,4))years.push(Number(through.slice(0,4)));
    return years.flatMap(year=>history.idsFor(s,year)).filter(id=>{
      const r=courses[id];
      return r.date>=s.day&&r.date<=through&&r.date<=end(s)&&window.MeadowProgram.ageOK(r,age(s,r.date));
    });
  }
  function interval(s,courses,requested=7){
    let days=Math.min(requested,diff(s.day,end(s))+1);
    const target=courses[s.target||s.wish?.id];
    if(target?.date>=s.day)days=Math.min(days,diff(s.day,target.date));
    return Math.max(0,days);
  }
  window.CareerClock={active,stamp,add,diff,valid,start,end,age,label,short,season,oldDay,migrate,options,interval};
})();
