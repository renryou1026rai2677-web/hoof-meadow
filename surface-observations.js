(function surfaceObservations(){
  'use strict';
  const kinds={turf:'芝',sand:'ダート',jumpwork:'障害'};
  const trial=(s,kind,days=7,type='work')=>['芝','ダート','障害'].includes(kind)?{kind,clear:s.energy>=50&&s.fatigue<35&&days>=4&&(type!=='race'||s.sharpness>=45)}:null;
  function evidence(s,kind){
    let work=0,races=0;
    for(const e of s.journal||[]){
      if(e.type!=='action'||kinds[e.key]!==kind)continue;
      // New records preserve the state before exercise. Old records provide
      // a conservative fallback only when their handover mentions no fatigue.
      const hand=e.observations?.find(n=>n.topic==='手応え')?.text||e.note||'';
      if(e.surfaceTrial?e.surfaceTrial.kind===kind&&e.surfaceTrial.clear:hand&&!/疲れ|疲労|体力.*少|踏み込みが浅/.test(hand))work++;
    }
    for(const e of s.outcomes||[]){
      if(e.skipped||e.legacy||window.Meadow.courses[e.race]?.surface!==kind)continue;
      const condition=e.observations?.find(n=>n.topic==='出走時の状態')?.text||'';
      if(e.surfaceTrial?e.surfaceTrial.kind===kind&&e.surfaceTrial.clear:/体力を残して反応も整えられた状態|走るための体力と反応は整って/.test(condition))races++;
    }
    return {work,races,weight:work+races*2};
  }
  function view(s,kind,current=null){
    const e=evidence(s,kind),weight=e.weight+(current?.clear?(current.type==='race'?2:1):0),jump=kind==='障害';
    if(!weight)return {kind,label:'まだ見極めていません',text:jump?'まずは疲れの少ない日に「飛越練習」を。低い障害での踏切と着地を何度か観察すると、障害向きの兆しが見えてきます。':kind==='芝'?'疲れの少ない日に「芝の追い切り」を試しましょう。芝を捉えて脚を伸ばす動きを、スピードの数値とは分けて見ていきます。':'疲れの少ない日に「ダート調教」を試しましょう。砂を踏んで前へ進む動きを、パワーの数値とは分けて見ていきます。',...e};
    if(jump&&weight<3)return {kind,label:'飛越の動きを観察中',text:'まだ障害への向き不向きは判断しきれません。疲れを抜いて飛越練習を重ね、踏切の迷いと着地後のリズムが変わるかを見ましょう。',...e};
    const good=['A','B'].includes(window.MeadowHorses.horse(s).surfaces[kind]),clear=weight>=(jump?5:3);
    const label=good?(clear?'得意そうな手応え':'向いていそうな兆し'):(clear?'相性に工夫が必要そう':'慎重に見たい手応え');
    let text=jump?(good?'踏切に合わせて歩幅を整え、着地から次の走りへつなげやすい様子です。障害で持ち味が出る可能性がありそうです。':'踏切の間合いと着地後の立て直しに戸惑いが残ります。障害との相性は慎重に見たいところです。平地の手応えとも比べましょう。'):(good?'砂を踏んだ力が前へ伝わり、芝とは違う走路でもリズムを保ちやすい様子です。ダートを試す価値がありそうです。':'砂を踏むたびに力が逃げ、前へ進むリズムをつくりにくい様子です。ダートとの相性には課題がありそうです。芝での走りとも比べましょう。');
    if(kind==='芝')text=good?'芝を捉えると脚が素直に前へ伸び、軽いリズムをつくりやすい様子です。芝で持ち味を試せそうです。距離や作戦による違いも見ていきましょう。':'芝を捉えるときに足運びがそろわず、加速を走りにつなげにくい様子です。芝との相性は慎重に見たいところです。ダートでの手応えとも比べましょう。';
    if(jump&&!good&&s.jump>=60)text='飛び越す動作は身についていますが、連続する障害では走りのリズムを保つのに余分な力を使う様子です。技術とは別に、障害との相性には課題がありそうです。平地の手応えとも比べましょう。';
    if(jump&&s.jump<45)text+=' 飛越の技術はまだ練習段階です。適性の兆しと、今すぐ実戦で跳べるかは別に考えましょう。';
    return {kind,label,text,...e};
  }
  function observe(s,kind,type='work'){
    const days=type==='work'?window.Meadow.trainingDays(s):7,t=trial(s,kind,days,type);
    if(!t)return null;
    if(!t.clear)return {topic:kind+'の見立て',text:days<4?'短い調整のため、適性の判断は保留です。余裕のある日に同じ動きを見たいところです。':'今日は疲れ・体力・仕上がりの影響があり、適性の判断は保留です。状態を整えた日の動きと比べましょう。'};
    const v=view(s,kind,{...t,type});return {topic:kind+'の見立て',text:v.label+'。'+v.text};
  }
  window.SurfaceObservations={kinds,trial,evidence,view,observe};
})();
