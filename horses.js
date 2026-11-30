(() => {
  'use strict';
  const types = {
    sprint:{name:'スプリンター',nickname:'コハク',range:[1000,1400],curve:'早熟',initial:[51,35,42],caps:[94,66,84],icon:'bolt'},
    mile:{name:'マイラー',nickname:'ナギ',range:[1400,1800],curve:'持続',initial:[46,42,45],caps:[84,80,94],icon:'power'},
    middle:{name:'中距離馬',nickname:'アカツキ',range:[1800,2400],curve:'晩成',initial:[40,48,40],caps:[78,96,88],icon:'leaf'},
    long:{name:'ステイヤー',nickname:'ホクト',range:[2200,3400],curve:'晩成',initial:[36,52,40],caps:[72,99,90],icon:'hill'}
  };
  const slots=Object.keys(types);
  const abilities=['speed','stamina','power'];
  function randomSource(seed){
    let x=seed>>>0;
    return limit=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x/4294967296*limit);};
  }
  function shuffle(items,draw){
    const pool=[...items];
    for(let i=pool.length-1;i>0;i--){const j=draw(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];}
    return pool;
  }
  const cache=new Map();
  function inspect(slot,lot,legacy=false,rules=2){
    const key=slot+'/'+lot+'/'+legacy+'/'+rules;
    if(cache.has(key))return cache.get(key);
    const i=slots.indexOf(slot);
    const batch=randomSource(lot^0x749a81fa);
    const kind=legacy?slot:shuffle(slots,batch)[i];
    const portrait=legacy?[0,1,2,2][i]:shuffle([0,1,2,3,4,5,6,7,8],batch)[i];
    const draw=randomSource(lot^(i+1)*2654435761);
    const base=types[kind],caps={},initial={};
    abilities.forEach((k,j)=>{caps[k]=Math.min(100,base.caps[j]+draw(9)-4);initial[k]=base.initial[j]+draw(5)-2;});
    const distance=legacy?[...base.range]:[Math.max(1000,base.range[0]+(draw(3)-1)*100),base.range[1]+(draw(3)-1)*100];
    const sex=legacy?'牡':draw(2)?'牝':'牡';
    const curve=legacy?base.curve:['早熟','持続','晩成'][draw(3)];
    const preferred=legacy?'芝':draw(10)<(rules>=3?7:5)?'芝':'ダート';
    const opposite=preferred==='芝'?'ダート':'芝';
    const surfaces={[preferred]:'A',[opposite]:legacy?'C':['B','C','B','A'][draw(4)],障害:legacy?'C':['A','B','C','C'][draw(4)]};
    const gate=legacy?30:22+draw(20),jump=legacy?18:({A:40,B:28,C:16})[surfaces.障害]+draw(9);
    caps.gate=75+draw(21);caps.jump=({A:90,B:80,C:68})[surfaces.障害]+draw(9);
    initial.gate=gate;initial.jump=jump;
    const birth=legacy?'日高':['日高','日高','胆振','青森','熊本','日高','胆振','鹿児島'][draw(8)];
    // An independent draw keeps established horses' appearance and potential stable.
    let habitSeed=lot^Math.imul(i+9,2246822519);
    habitSeed=Math.imul(habitSeed^(habitSeed>>>16),0x85ebca6b);
    habitSeed=Math.imul(habitSeed^(habitSeed>>>13),0xc2b2ae35);
    const habits=randomSource(habitSeed^(habitSeed>>>16));
    const order=shuffle(['front','steady','late','deep'],habits);
    const grades=['A',habits(3)?'B':'A',habits(3)?'C':'B',habits(3)?'D':'C'];
    const styles=Object.fromEntries(order.map((key,index)=>[key,grades[index]]));
    for(const surface of Object.keys(surfaces)){
      if(surfaces[surface]==='C'&&habits(3)===0)surfaces[surface]='D';
    }
    const preferences={turn:['右','左','自在'][habits(3)],straight:[300,400,530][habits(3)],
      room:['内で折り合う','外で伸びる','自在'][habits(3)],wet:['道悪巧者','良馬場向き','自在'][habits(3)],
      nature:['おっとり','前向き','繊細','落ち着きがある'][habits(4)],travel:habits(3),turf:habits(3)};
    if(rules>=2){
      const ticket=habits(100);
      surfaces.障害=ticket<2?'A':ticket<8?'B':ticket<29?'C':'D';
      initial.jump=16+habits(10);
      caps.jump=({A:91,B:78,C:60,D:43})[surfaces.障害]+habits(8);
    }
    // Separate seed: new trainable skills must not reroll existing coats or aptitudes.
    const skills=randomSource(lot^Math.imul(i+31,3266489917));
    for(const key of ['composure','balance','burst']){
      initial[key]=25+skills(13);caps[key]=70+skills(26);
    }
    const value={preferences,...base,slot,kind,nickname:types[slot].nickname,portrait,initial,caps,sex,curve,range:distance,preferred,surfaces,birth,styles,temper:order[0]};
    if(cache.size>256)cache.clear();
    cache.set(key,value);return value;
  }
  const horse=s=>inspect(s.type,s.lot,s.registered&&!s.genes,s.genes>=3?3:s.genes===2?2:1);
  window.MeadowHorses={slots,types,abilities,inspect,horse};
})();
