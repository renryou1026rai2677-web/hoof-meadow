(function conditions(){
  'use strict';
  // The home straights are A-course reference distances; usable width varies with the rail.
  const venues={
    札幌:['北海道',266,264,0,'小回り','洋芝の平坦なコース。大きく回るコーナーから短い直線へ向く。'],
    函館:['北海道',262,260,0,'小回り','洋芝の起伏を越えて、短い直線で決着する。'],
    福島:['東北',292,296,0,'小回り','小回りの右回り。早めに動いて直線に向きたい。'],
    新潟:['甲信越',359,354,659,'広い','芝は内回りと外回りで直線の長さが大きく違う。'],
    東京:['関東',526,502,0,'広い','広い左回り。直線に入って坂を越えてからも追い比べが続く。'],
    中山:['関東',310,308,0,'小回り','短い直線のゴール手前に急坂が待つ。'],
    中京:['東海',413,411,0,'標準','左回り。最後の直線に入ってすぐ急坂を上る。'],
    京都:['近畿',328,329,404,'標準','芝の外回りは3コーナーの坂を下って直線へ。'],
    阪神:['近畿',357,353,474,'広い','芝の内外で直線が変わり、ゴール前には急坂がある。'],
    小倉:['九州',293,291,0,'小回り','小回りで直線は短め。コーナーでの立ち回りが響く。'],
    大井:['関東・地方',386,386,0,'標準','外回りのダート。4コーナーを回ると386mの直線が続く。'],
    船橋:['関東・地方',308,308,0,'標準','左回りのダート外回り。2400mではコーナーを6回通り、折り合いと持久力を試す。'],
    シャンティイ:['フランス',600,600,600,'広い','右回りの芝外回り。長い直線へ向けて余力を残したい。'],
    パリロンシャン:['フランス',533,533,0,'広い','偽りの直線を抜けて、本当の直線へ。最後の533mに脚を残したい。'],
    メイダン:['アラブ首長国連邦',450,400,0,'広い','芝は一周2,400mの左回り。450mの直線で追い比べになる。'],
    シャティン:['香港',430,365,0,'広い','右回りの芝。最終コーナーの先に430mの直線がある。']
  };
  function direction(r){
    const course=r.course||'';
    if(course.includes('直線'))return '直線';
    if(/襷|左右|右左/.test(course)||r.surface==='障害'&&['福島','中山','阪神'].includes(r.venue))return '左右両回り';
    if(course.includes('左'))return '左回り';
    if(course.includes('右'))return '右回り';
    if(r.venue==='新潟'&&r.year&&r.year<2001)return '右回り';
    return ['東京','新潟','中京','メイダン'].includes(r.venue)?'左回り':'右回り';
  }
  function surfaceLabel(r){
    if(r.surface!=='障害')return r.surface;
    const ground=[...(r.course||'').matchAll(/芝|ダート/g)].map(m=>m[0]);
    return `障害（${[...new Set(ground)].join('・')||'馬場記録なし'}）`;
  }
  function courseLabel(r){
    const course=r.course||'';
    const extra=course.includes('襷')?'・襷コース':r.surface!=='障害'&&course.includes('外')?'・外回り':r.surface!=='障害'&&course.includes('内')?'・内回り':'';
    return `${surfaceLabel(r)} · ${direction(r)}${extra}`;
  }
  function straight(r){
    if(r.surface==='障害')return 0;
    if(r.course.includes('直線'))return r.distance;
    const [,turf,dirt,outer]=venues[r.venue];
    return r.surface==='ダート'?dirt:r.course.includes('外')&&outer?outer:turf;
  }
  function venueNote(r){
    const [region,,,,,note]=venues[r.venue];
    if(r.majorOnly)return `${region}・当時の開催地・距離・馬場を使用。コース形状は観戦用の模式表示です。`;
    if(r.course.includes('直線'))return `${region}・スタートからゴールまで一直線。コーナーの立ち回りは問われない。`;
    if(r.surface==='障害')return `${region}・障害コース。飛越の後、すぐ自分のリズムに戻れるかが大切。`;
    return `${region}・${note}`;
  }
  function fit(s,r){
    const pref=window.MeadowHorses.horse(s).preferences;
    const home=straight(r),direct=r.course.includes('直線');
    const way=direction(r),turn=way==='左回り'?'左':way==='右回り'?'右':'';
    const turns=turn&&pref.turn!=='自在'?(pref.turn===turn?1.55:-1.35):0;
    const stretch=home&&!direct?1.45-Math.min(3,Math.abs(home-pref.straight)/78):0;
    const roomy=venues[r.venue][4]==='広い'&&r.fieldSize<16||r.fieldSize<=9;
    const room=pref.room==='自在'?0:(pref.room==='外で伸びる')===roomy?1.3:-1;
    const wet=/稍|重|不良/.test(r.going);
    const footing=pref.wet==='自在'?0:(pref.wet==='道悪巧者')===wet?1.4:-1.2;
    const rain=/雨|雪/.test(r.weather);
    const temper=pref.nature==='繊細'&&rain?-1.5:pref.nature==='落ち着きがある'&&r.fieldSize>=14?.85:0;
    const travel=r.area==='海外'?[-2.6,-1.3,-.35][pref.travel]:0;
    const grass=r.surface==='芝'&&['函館','札幌'].includes(r.venue)?(pref.turf-1)*1.1:0;
    return turns+stretch+room+footing+temper+travel+grass;
  }
  function observe(s,r){
    const p=window.MeadowHorses.horse(s).preferences;
    if(r.area==='海外'&&p.travel===0)return '長旅のあと、現地の装鞍所でいつもより長く周囲を気にしていた。';
    if(/雨|雪/.test(r.weather)&&p.nature==='繊細')return '顔に雨粒が当たるたびに耳を振り、落ち着くまで少し時間がかかった。';
    if(/稍|重|不良/.test(r.going))return p.wet==='道悪巧者'?'水を含んだ馬場でも、蹄が流れずしっかり踏ん張れた。':p.wet==='良馬場向き'?'湿った馬場では踏み込むたびに歩幅が小さくなった。':'湿った走路でも普段と同じリズムで走れた。';
    if(r.course.includes('直線'))return 'コーナーのないコースで、ゴールまでまっすぐに脚を伸ばした。';
    if(r.surface==='障害')return '';
    const turn=r.course.includes('左')?'左':'右';
    if(p.turn!=='自在'&&(s.outcomes.length%2===0))return p.turn===turn?`${turn}回りのコーナーで自然に手前を替え、無理なく加速できた。`:`${turn}回りでは手前を替えるのに数歩かかり、少し外に膨らんだ。`;
    if(p.room==='外で伸びる'&&r.fieldSize>=14)return '密集したところでは頭を上げたが、前が開くと歩幅が伸びた。';
    return straight(r)>=410?(p.straight>=400?'長い直線でひと追いごとにストライドが伸びた。':'長い直線で気が散り、もう一度合図が要った。'):'直線に向く前から、鞍上の合図に耳を向けていた。';
  }
  function fences(r){
    if(r.surface!=='障害')return [];
    // Approximate spacing for the game's side view, not a surveyed course map.
    const count=Math.max(7,Math.round(r.distance/320));
    const major=r.venue==='中山'&&/グランドジャンプ|大障害/.test(r.name);
    return Array.from({length:count},(_,i)=>{
      const kind=major&&i===Math.floor(count*.38)?'大竹柵':major&&i===Math.floor(count*.70)?'大いけ垣':i%3===1?'竹柵':'いけ垣';
      return {m:Math.round(250+i*(r.distance-490)/(count-1)),kind};
    });
  }
  // A-course circumferences from JRA venue guides. The oval drawing is schematic:
  // it does not claim surveyed bends, chutes, historical rail settings or jump loops.
  const circuits={
    札幌:[1640.9,1640.9,1487],函館:[1626.6,1626.6,1475.8],福島:[1600,1600,1444.6],
    新潟:[1623,2223,1472.5],東京:[2083.1,2083.1,1899],中山:[1667.1,1839.7,1493],
    中京:[1705.9,1705.9,1530],京都:[1782.8,1894.3,1607.6],阪神:[1689,2089,1517.6],小倉:[1615.1,1615.1,1445.4],
    大井:[1600,1600,1600],船橋:[1400,1400,1400],シャンティイ:[2400,2400,2400],パリロンシャン:[2400,2400,2400],メイダン:[2400,2400,1750],シャティン:[1900,1900,1560]
  };
  const mod=(a,b)=>((a%b)+b)%b;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function layout(r){
    const direct=r.course.includes('直線'),right=r.course.includes('右')||(!r.course.includes('左')&&!['東京','新潟','中京','メイダン'].includes(r.venue));
    const mirror=right?-1:1,outer=r.course.includes('外'),dirt=r.surface==='ダート';
    let lap=(circuits[r.venue]||[1800,1900,1600])[dirt?2:outer?1:0];
    // Earlier course geometry is intentionally a schematic; modern circumferences
    // must not be presented as measurements of the historical venue.
    if(r.year&&r.year<2012&&r.venue==='中京')lap=1600;
    if(r.year&&r.year<2006&&r.venue==='阪神'&&!dirt)lap=1689;
    const home=Math.min(lap*.34,straight(r)||300);
    const stretch=Math.min(lap*.36,home+100),radius=(lap-2*stretch)/(2*Math.PI);
    const arc=Math.PI*radius,start=home-r.distance;
    function point(m,lane=0){
      if(direct)return {x:m,y:lane,tx:1,ty:0,nx:0,ny:1,bend:false,part:'直線'};
      const q=mod(start+m,lap);
      let x,y,tx,ty,bend=false,part;
      if(q<stretch){x=-stretch/2+q;y=radius;tx=1;ty=0;part=m>=r.distance-home?'最後の直線':'スタンド前';}
      else if(q<stretch+arc){
        const a=(q-stretch)/radius;x=stretch/2+radius*Math.sin(a);y=radius*Math.cos(a);
        tx=Math.cos(a);ty=-Math.sin(a);bend=true;part='コーナー';
      }else if(q<2*stretch+arc){x=stretch/2-(q-stretch-arc);y=-radius;tx=-1;ty=0;part='向正面';}
      else{
        const a=(q-2*stretch-arc)/radius;x=-stretch/2-radius*Math.sin(a);y=-radius*Math.cos(a);
        tx=-Math.cos(a);ty=Math.sin(a);bend=true;part=m>=r.distance-home-arc?'最終コーナー':'コーナー';
      }
      const nx=-ty,ny=tx;
      return {x:(x+nx*lane)*mirror,y:y+ny*lane,tx:tx*mirror,ty,nx:nx*mirror,ny,bend,part};
    }
    const section=m=>m<35?'スタート':m>=r.distance?'ゴール':point(m).part;
    return {point,section,direct,right,home,lap,start,radius,stretch};
  }
  window.RaceConditions={layout,venues,straight,venueNote,fit,observe,fences,direction,surfaceLabel,courseLabel};
})();
