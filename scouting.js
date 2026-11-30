(() => {
  'use strict';
  const stride={
    speed:['脚の回転が速い。放すと、最初の数完歩で仲間に並びかける。','手綱を緩めた瞬間の反応が鋭い。小さな合図もよく拾う。'],
    stamina:['大きな歩幅で、放牧地の奥まで同じ調子で走っていく。','仲間が足を止めた後も、一定のリズムで柵の向こうまで駆けていく。'],
    power:['地面を蹴る後ろ脚が力強い。坂にかかっても腰がぶれにくい。','踏み込むたびに、蹄の跡が深く残る。後ろから見ると腰の動きが大きい。']
  };
  const company={
    front:'並んで歩かせると、半馬身ほど前へ出たがる。',
    steady:'先導馬の肩につくと、耳を前に向けて落ち着く。',
    late:'前の馬を目で追い、離れかけると自分から歩幅を伸ばす。',
    deep:'群れの後ろではゆったり歩くが、呼び戻すと一気に駆けてくる。'
  };
  function firstLook(h){
    const strengths=Object.keys(stride).sort((a,b)=>(h.caps[b]+h.initial[b]*.3)-(h.caps[a]+h.initial[a]*.3));
    return stride[strengths[0]][h.portrait%2];
  }
  function distanceGrade(h,meters){
    const gap=Math.max(h.range[0]-meters,meters-h.range[1],0);
    if(gap===0)return 'A';
    if(gap<=(meters<h.range[0]?Math.max(200,h.range[0]*.23):200))return 'B';
    if(gap<=600)return 'C';
    return 'D';
  }
  const surfaceNotes={
    芝:['芝を捉えると、ひと完歩ごとに脚がすっと前へ出た。','芝の上で何度か手前を替え、走りやすいリズムを探っていた。'],
    ダート:['砂をかぶっても頭が上がらず、力強く踏み込んでいた。','砂をかぶると少し頭を上げた。前が開いてからは落ち着いた。'],
    障害:['踏切の何歩か前に自分で歩幅を合わせ、滑らかに着地した。','踏切の前で細かく脚を刻んだ。着地の後も立て直しに数歩かかった。']
  };
  function surface(h,kind){return surfaceNotes[kind][['A','B'].includes(h.surfaces[kind])?0:1];}

  function training(s,key){
    const h=window.MeadowHorses.horse(s);
    const work={turf:'芝',sand:'ダート',jumpwork:'障害'}[key];
    if(s.fatigue>=65&&work)return '今日は踏み込みが浅い。疲れが抜けた日にもう一度、同じコースで見たい。';
    const repeat=s.journal.filter(e=>e.type==='action'&&e.key===key).length;
    const skill={turf:'speed',hill:'power',wood:'stamina',sand:'power',pool:'stamina',gates:'gate',jumpwork:'jump'}[key];
    if(skill&&repeat>=2&&repeat%3===2){
      const room=(h.caps[skill]-s[skill])/(h.caps[skill]-h.initial[skill]);
      if(room<.25)return '以前よりフォームが固まってきた。ここ数回は、同じ稽古で動きが大きく変わることは少ない。';
      if(room>.55)return '同じ稽古を前より楽にこなした。体の使い方には、まだ余裕がありそうだ。';
      return '前に同じ稽古をした時より、動きの無駄が減ってきた。';
    }
    if(key==='jumpwork'&&repeat===0)return '低い横木をまたぎ、着地してから数完歩でリズムを取り直した。次は助走を変えて見てみたい。';
    if(work)return surface(h,work);
    if(key==='paired')return company[h.temper]+' 併せた相手が離れるまで、その並びを好んだ。';
    if(key==='gates')return s.gate>45?'扉が開くのを待ち、ひと息で前へ踏み出した。':'前脚を置く位置を何度も直しながら、扉の音を聞いていた。';
    if(key==='wood'||key==='pool')return h.caps.stamina>=85?'長めに動かしても呼吸がそろい、戻り道の足取りに余裕があった。':'前半は軽い足取り。最後のひと回りで息づかいが大きくなった。';
    if(key==='hill')return h.caps.power>=85?'坂の上でも腰が沈まず、踏み込みに力があった。':'坂の終わりで少し前のめり。短い区間なら素直に脚が出ている。';
    if(['rhythm','bends','finishwork','interval','longhill','canter','schooling'].includes(key))return window.MeadowLessons[key].after;
    if(key==='care')return company[h.temper];
    return firstLook(h);
  }
  function afterRace(s,r){
    const h=window.MeadowHorses.horse(s);
    if(s.fatigue>65||s.energy<22)return '戻ってきてもしばらく息が荒かった。今日は脚質を見極める余裕がなかった。';
    let condition=surface(h,r.surface);
    if(r.surface!=='障害'){
      if(r.distance>h.range[1]+200)condition='直線の途中から歩幅が小さくなった。もう少し短いところでも見てみたい。';
      if(r.distance<h.range[0]-200)condition='道中は追走に忙しく、ゴールを過ぎたころにようやく歩幅が伸びた。';
    }
    return condition;
  }
  window.MeadowScouting={firstLook,company:h=>company[h.temper],distanceGrade,training,afterRace};
})();
