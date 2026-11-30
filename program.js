(function program(){
  'use strict';
  const old = window.RacingCalendar;
  const raw = window.JraSeason2025;
  const courses = Object.create(null);
  const ids = [];
  const oldGroups = new Map();
  const dateValue = text => {
    const m = text.match(/(\d+)月(\d+)日/);
    return m ? Number(m[1])*100+Number(m[2]) : 0;
  };
  const key = (r,day) => `${r.venue}/${day}/${r.distance}`;
  for(const [id,r] of Object.entries(old.courses)){
    const k=key(r,dateValue(r.day));
    if(!oldGroups.has(k))oldGroups.set(k,[]);
    oldGroups.get(k).push([id,r]);
  }
  const gradeLevels={'新馬':34,'未勝利':32,'1勝':35,'2勝':38,'3勝':42,OP:46,L:47,'GⅢ':52,'GⅡ':57,'GⅠ':63};
  const gradeBand=grade=>grade.replace(/^Jpn/,'G').replace(/^J[・.－\- ]*/,'');
  function levelFor(r){
    const band=gradeBand(r.grade),md=r.md||Number(r.date?.slice(5).replace('-',''))||630;
    const month=Math.floor(md/100),day=md%100,season=Math.max(0,Math.min(1,((month-6)*30+day-1)/213));
    const yearPart=Math.max(0,Math.min(1,((month-1)*30+day-1)/365));
    // Class and age share one scale. Two-year-old debutants start below the
    // mature maiden population and develop through their first racing season.
    if(['新馬','未勝利'].includes(band)&&r.surface!=='障害'){
      // Maiden winners leave this pool; it must not keep inheriting the
      // stronger debut winners' or later-class horses' ability benchmarks.
      // Ordinary preparation must also work for late-developing stayers,
      // whose natural juvenile speed is lower than the broad test average.
      // This is a class baseline, never a response to player stats or losses.
      const base=gradeLevels[band]-5;
      return base+(r.maxAge===2?-6+6*season:r.maxAge===3?-2+2*yearPart:0);
    }
    const base=band==='新馬'?44:band==='未勝利'?47:(gradeLevels[band]??68);
    // Young winners have their own class ladder, within the ability that can
    // be developed that season. OP must not accidentally exceed a juvenile G1.
    const juvenile={'1勝':34,'2勝':36,'3勝':39,OP:42,L:43,'GⅢ':45,'GⅡ':47,'GⅠ':50}[band];
    if(r.surface!=='障害'&&juvenile!==undefined){
      if(r.maxAge===2)return juvenile-7+7*season;
      if(r.maxAge===3)return juvenile+(base-juvenile)*yearPart;
    }
    return base+(r.maxAge===2?-16+7*season:r.maxAge===3?-7+5*yearPart:0);
  }
  function rivalSkills(r,age,ability,experience=0,style='steady',provenDistance=r.distance*.85){
    const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),year=Number(r.date?.slice(0,4))||r.year||2025;
    const date=r.date||`${year}-${String(Math.floor((r.md||630)/100)).padStart(2,'0')}-${String((r.md||630)%100).padStart(2,'0')}`;
    const fraction=(Date.parse(date+'T00:00:00Z')-Date.UTC(year,0,1))/(Date.UTC(year+1,0,1)-Date.UTC(year,0,1));
    const mature=clamp(ability-48,0,40),young=clamp((3.6-age-fraction)/1.2,0,1),proficiency=clamp((ability-42)/28,0,1);
    const novice=Math.max(0,3-experience)*.65,immaturity=young*(10-6*proficiency)+novice;
    return {stamina:clamp(39+provenDistance/120+mature*.48-young*(6-3*proficiency),32,91),composure:clamp(43+mature*.8-immaturity,25,88),balance:clamp(44+mature*.7-immaturity,26,87),burst:clamp(44+mature*.8+(['late','deep'].includes(style)?3:0)-immaturity,26,90),gate:clamp(43+mature*.42-immaturity*.85,24,75),jump:clamp(45+mature-immaturity,25,88)};
  }
  const isGraded=grade=>grade==='重賞'||/^G[ⅠⅡⅢ]+$/.test(gradeBand(grade));
  const ageOK=(race,age)=>age>=race.minAge&&(!race.maxAge||age<=race.maxAge);
  function partOf(r,age){
    const first=age===2?630:515;
    return r.md<=first?0:r.md<=831?1:r.md<=1124?2:3;
  }
  const normalize=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s・（）()]/g,'').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
  const aliases=[['東京優駿','日本ダービー','にほんだーびー','にっぽんだーびー'],['優駿牝馬','オークス','ゆうしゅんひんば'],['朝日杯フューチュリティステークス','朝日杯FS'],['天皇賞（春）','春天'],['天皇賞（秋）','秋天'],['有馬記念','ありまきねん'],['菊花賞','きっかしょう'],['皐月賞','さつきしょう'],['桜花賞','おうかしょう'],['宝塚記念','たからづかきねん'],['阪神ジュベナイルフィリーズ','阪神JF']];
  for(const row of raw.rows){
    const [,mm,dd]=row.date.split('-').map(Number),md=mm*100+dd;
    const matches=oldGroups.get(key(row,md))||[];
    const legacy=matches.find(([,r])=>{
      const number=r.url.match(/(\d{2})2025\d{4}(?:%2F|\/)/i)?.[1];
      return number?Number(number)===row.raceNo:r.grade===row.grade&&matches.filter(([,v])=>v.grade===r.grade).length===1;
    });
    const id=legacy?.[0]||row.id;
    if(courses[id])throw Error('Duplicate race '+id);
    const level=levelFor(row);
    const name=row.name;
    const names=aliases.filter(pair=>pair.some(n=>normalize(name).includes(normalize(n)))).flat();
    const search=normalize([name,...names,legacy?.[1].name,row.venue,`${row.raceNo}R`,row.distance,`${mm}月${dd}日`].join(' '));
    courses[id]={...row,id,md,day:`${mm}月${dd}日`,search,level};
    ids.push(id);
  }
  ids.sort((a,b)=>courses[a].md-courses[b].md||courses[a].venue.localeCompare(courses[b].venue,'ja')||courses[a].raceNo-courses[b].raceNo);
  // Old race identifiers remain readable in records even when their display name differs.
  for(const [id,r] of Object.entries(old.courses)){
    if(courses[id])continue;
    const match=ids.find(k=>key(courses[k],courses[k].md)===key(r,dateValue(r.day))&&courses[k].grade===r.grade&&normalize(courses[k].name).includes(normalize(r.name)));
    if(match)courses[id]=courses[match];
    else courses[id]={...r,id,surface:'芝',md:dateValue(r.day),minAge:2,maxAge:null,archived:true};
  }
  const stages=Array.from({length:20},(_,i)=>{
    const age=2+Math.floor(i/4),part=i%4;
    const options=ids.filter(id=>ageOK(courses[id],age)&&partOf(courses[id],age)===part);
    const labels=age===2?['初夏のデビュー','夏開催','秋開催','年末開催']:['春開催','初夏・夏開催','秋開催','年末開催'];
    return {label:labels[part],options,optionSet:new Set(options)};
  });
  function stageFor(age,part){return stages[(age-2)*4+part];}
  window.MeadowProgram={courses,ids,stageFor,ageOK,partOf,gradeBand,isGraded,normalize,levelFor,rivalSkills};
})();
