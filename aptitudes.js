(function aptitudes(){
  'use strict';
  const labels={front:'逃げ',steady:'先行',late:'差し',deep:'追込'};
  const bins=[['短距離',0,1400],['マイル',1401,1800],['中距離',1801,2400],['長距離',2401,10000]];
  function retired(s){
    const h=window.MeadowHorses.horse(s);
    const group=(name,items)=>({name,items:items.map(([label,grade])=>({label,grade}))});
    return [
      group('馬場',Object.entries(h.surfaces)),
      group('距離',bins.map(([n,a,b])=>[n,window.MeadowScouting.distanceGrade(h,Math.max(a,Math.min(b,(h.range[0]+h.range[1])/2)))])),
      group('脚質',Object.entries(labels).map(([key,label])=>[label,h.styles[key]]))
    ];
  }
  window.HorseAptitudes={retired};
})();
