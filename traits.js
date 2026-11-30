(function traits(){
  'use strict';
  const moves=['launch','rhythm','bend','longkick','snap','duel'];
  const lessons={launch:['gates'],rhythm:['rhythm','wood'],bend:['bends'],longkick:['longhill','interval'],snap:['finishwork','turf'],duel:['paired']};
  const clues={
    launch:'合図を聞いてから一歩目を出すまでが短い。発馬の反応に、この馬らしさが見える。',
    rhythm:'一定のリズムに落ち着くと、力まずに脚を運べている。',
    bend:'曲がりながらも歩幅が乱れにくい。コーナーでの身のこなしが軽い。',
    longkick:'早めに促しても、長く同じ脚を使えている。',
    snap:'十分に脚をためたあとの合図に、素早く反応している。',
    duel:'隣の馬に並ばれると、自分からもうひと伸びしようとする。'
  };
  function hash(x){x=Math.imul(x^(x>>>16),0x85ebca6b);x=Math.imul(x^(x>>>13),0xc2b2ae35);return (x^(x>>>16))>>>0;}
  function profile(s){
    const slot=window.MeadowHorses.slots.indexOf(s.type),pool=[...moves];
    let seed=hash((s.lot>>>0)^0x615db7e3);
    const draw=()=>{seed=hash(seed+0x9e3779b9);return seed/4294967296;};
    for(let i=pool.length-1;i>0;i--){const j=Math.floor(draw()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
    seed=hash((s.lot>>>0)^Math.imul(slot+17,2246822519));
    const rareDraw=draw(),strength=.85+draw()*.30;
    const rares=['secondWind','unshaken','lastStand','longReach'];
    if(['A','B'].includes(window.MeadowHorses.horse(s).surfaces.障害))rares.push('naturalJumper');
    return {move:pool[Math.max(0,slot)],strength,rare:rareDraw<.05?rares[Math.floor(draw()*rares.length)]:null};
  }
  const ready=p=>Math.max(.1,Math.min(1,((p.energy??80)/100)*(1-(p.fatigue??0)/130)*(.6+(p.sharpness??50)/200)));
  function trainingGain(s,key){return lessons[profile(s).move].includes(key)?1+.08*ready(s):1;}
  function trainingNote(s,key){
    const p=profile(s),work=lessons[p.move];
    return work.includes(key)&&ready(s)>.4&&s.journal.filter(e=>e.type==='action'&&work.includes(e.key)).length>=1?clues[p.move]:'';
  }
  function effect(p,h,c){
    if(!p.traits)return {common:0,rare:0};
    const {move,rare,strength}=p.traits,readiness=ready(p),unit=c.span/200;
    let common=0,special=0,text='',rareText='';
    const late=c.remaining<=600,turn=c.bend,settled=h.composure>=40;
    if(move==='launch'&&c.index===0){common=.22;text='合図からの一歩が速く、すぐに走りのリズムに乗った。';}
    if(move==='rhythm'&&c.progress>.2&&c.progress<.6&&h.style!=='front'){common=.065*unit;text='道中は力まず、一定のリズムで脚を運んだ。';}
    if(move==='bend'&&turn){common=.09*unit;text='コーナーでも歩幅を乱さず、軽く曲がっていった。';}
    if(move==='longkick'&&c.progress>.55&&h.stamina>=45){common=.075*unit;text='早めに動き、長く脚を使っている。';}
    if(move==='snap'&&c.remaining<=400&&settled&&h.style!=='front'){common=.16*unit;text='脚をためたぶん、合図に鋭く反応した。';}
    if(move==='duel'&&c.remaining<=400&&c.nearby){common=.15*unit;text='馬体が並んでから、もうひと伸びした。';}
    if(readiness>=.45){
      if(rare==='secondWind'&&c.r.distance>=2400&&late&&h.stamina>=55&&h.spent>.08){special=.18*unit;rareText='厳しい流れをこらえ、終盤でもう一度脚取りが力強くなった。';}
      if(rare==='unshaken'&&c.progress>.2&&c.progress<.7&&c.heat>.4&&settled){special=.12*unit;rareText='周囲が競り合う中でも、自分のリズムを崩さなかった。';}
      if(rare==='lastStand'&&c.remaining<=200&&c.nearby&&(p.power??0)>=50){special=.34*unit;rareText='最後の競り合いで、もう一段強く踏み込んだ。';}
      if(rare==='longReach'&&late&&['late','deep'].includes(h.style)&&h.burst>=48&&h.composure>=45&&h.stamina>=50){special=.20*unit;rareText='脚をためたあと、直線で何度促しても伸びが続いた。';}
      if(rare==='naturalJumper'&&c.flights>0&&h.flight>=30){special=.1*c.flights;rareText='踏切から着地まで滑らかで、障害を越えても勢いを失わない。';}
    }
    return {common:common*strength*readiness,rare:special*readiness,text,rareText};
  }
  function retired(s){
    if(s.phase!=='end')return [];
    const h=window.MeadowHorses.horse(s),p=h.preferences,t=profile(s);
    const labels={launch:'素早い一歩目',rhythm:'一定のリズム',bend:'しなやかなコーナーワーク',longkick:'長く続く脚',snap:'ためて弾ける加速',duel:'並んでからの勝負根性'};
    const rare={secondWind:['もうひと踏ん張り','長距離の厳しい流れでも、終盤に脚を立て直す。'],unshaken:['揺るがないリズム','周囲が競り合っても、落ち着いて余力を残す。'],lastStand:['最後の競り合い','ゴール直前に並ぶ相手がいると、力を出し切る。'],longReach:['伸び続ける末脚','後方で脚をため、直線で何度も加速する。'],naturalJumper:['天性の飛越','障害を滑らかに越え、着地後も勢いを保つ。']};
    return [['気性',p.nature],['回り方',p.turn==='自在'?'左右どちらもこなす':p.turn+'回りが得意'],['直線',p.straight===300?'短い直線で素早く決めたい':p.straight===530?'長い直線で伸ばしたい':'中くらいの直線が合う'],['馬群・広さ',p.room==='自在'?'内外を問わず走れる':p.room==='内で折り合う'?'内で落ち着いて走るのが好き':'広い進路で伸びるのが好き'],['馬場',p.wet==='自在'?'乾いた馬場も道悪もこなす':p.wet],['雨・雪',p.nature==='繊細'?'雨粒や雪を気にしやすい':'天候が変わっても動揺しにくい'],['遠征',['長旅は苦手','長旅には少し慣れが必要','長旅にもなじみやすい'][p.travel]],['洋芝',['重い芝では力を使う','芝質への偏りは少ない','北海道の洋芝が得意'][p.turf]],['得意な動き',labels[t.move]+'。'+clues[t.move]],['特別な持ち味',t.rare?rare[t.rare].join(' — '):'特別な持ち味はなし。普段の得意な動きが持ち味だった。']];
  }
  window.HorseTraits={profile,ready,trainingGain,trainingNote,effect,retired};
})();
