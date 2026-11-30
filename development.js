(function development(){
  'use strict';
  // Continuous game curves: age changes gradually through the calendar year.
  // Stored training and genetic potential are never rewritten by age changes.
  const curves={
    早熟:{growth:[[2,1.28],[2.75,1.20],[3.25,.95],[4,.60],[5,.30],[6,.16],[7,.08]],
      maturity:[[2,.65],[2.5,.85],[3,1],[7,1]],form:[[2,.98],[2.5,1],[3.3,1],[4,.99],[5,.96],[6,.90],[7,.84]],peak:[2.5,3.3],veteran:5},
    持続:{growth:[[2,.9],[2.75,1.18],[3.5,1.12],[4,.85],[4.75,.65],[5.5,.40],[6.25,.24],[7,.14]],
      maturity:[[2,.48],[2.75,.72],[3.25,.95],[3.75,1],[7,1]],form:[[2,.97],[3,1],[4.5,1],[5,1],[6,.94],[7,.90]],peak:[3,4.2],veteran:5.3},
    晩成:{growth:[[2,.78],[3,1.08],[3.5,1.30],[4,1.15],[4.75,.80],[5.5,.50],[6.25,.30],[7,.18]],
      maturity:[[2,.40],[3,.70],[3.5,.90],[4,1],[7,1]],form:[[2,.96],[3,.985],[3.5,1],[4.5,1],[5,1],[6,.95],[7,.91]],peak:[3.5,4.8],veteran:5.5}
  };
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function fraction(s){
    if(s.schedule===1&&s.day&&s.era){
      const year=Number(s.day.slice(0,4)),now=Date.parse(s.day+'T00:00:00Z'),start=Date.UTC(year,0,1);
      return year-s.era+2+(now-start)/(Date.UTC(year+1,0,1)-start);
    }
    return 2+Math.max(0,(s.turn-1)/12);
  }
  function interpolate(points,age){
    if(age<=points[0][0])return points[0][1];
    for(let i=1;i<points.length;i++)if(age<=points[i][0]){
      const [x,y]=points[i-1],[x1,y1]=points[i];return y+(y1-y)*(age-x)/(x1-x);
    }
    return points.at(-1)[1];
  }
  function phase(s){
    const h=window.MeadowHorses.horse(s),c=curves[h.curve],age=fraction(s);
    const state=age<c.peak[0]?(h.curve==='晩成'&&age<3.2?'成長前':'成長期'):age<=c.peak[1]?'充実期':age<c.veteran?'円熟期':'ベテラン';
    const note=state==='成長前'?'まだ体の使い方に幼さが残り、鍛えた力を走りへつなげている途中です。':state==='成長期'?'骨格に筋肉がつき、前より無理なく動けるようになっています。':state==='充実期'?'体と動きがかみ合い、持っている力を発揮しやすい時期です。':state==='円熟期'?'動きは完成しています。伸ばす稽古に加え、今の走りを整える調整が大切です。':'経験を生かして走る一方、以前より反応を整える時間が必要になっています。';
    return {age,state,note,growth:interpolate(c.growth,age),maturity:interpolate(c.maturity,age),form:interpolate(c.form,age)};
  }
  function trainingLimit(s,key){
    const h=window.MeadowHorses.horse(s),p=phase(s),technical=!['speed','stamina','power','burst'].includes(key);
    return h.initial[key]+(h.caps[key]-h.initial[key])*Math.min(1,p.maturity+(technical?.16:0));
  }
  function racingSkills(s){
    const p=phase(s),keys=['speed','stamina','power','gate','jump','composure','balance','burst'];
    return Object.fromEntries(keys.map(key=>{
      const weight=['speed','stamina','power','burst'].includes(key)?1:key==='composure'?.15:.4;
      return [key,clamp(s[key]*(1-(1-p.form)*weight),0,100)];
    }));
  }
  window.HorseDevelopment={curves,fraction,phase,trainingLimit,racingSkills};
})();
