(function racing(){
  'use strict';
  const intent={front:-1,steady:-.32,late:.4,deep:1};
  const bound=(v,low,high)=>Math.min(high,Math.max(low,v));
  function checkpoints(distance){
    const marks=[];
    for(let m=distance%200||200;m<=distance;m+=200)marks.push(m);
    return marks;
  }
  function forecast(field,strategy){
    const leaders=field.filter(n=>(n.id===0?strategy:n.style)==='front').length;
    const pressing=field.filter(n=>(n.id===0?strategy:n.style)==='steady').length;
    const heat=bound((leaders-1)*.55+(pressing/field.length-.3)*.8,-.75,1.45);
    const label=heat>=.42?'ハイペース':heat<=.1?'スローペース':'平均ペース';
    const detail=leaders===0?'逃げを主張する馬がおらず、出た馬が流れを作りそう。':leaders===1?(heat>=.42?'逃げを選ぶのは1頭ですが、先行馬が多く、後ろからの圧力で流れが速くなりそう。':'逃げを選ぶのは1頭。先頭でひと息入れられそう。'):`逃げを狙うのは${leaders}頭。ハナを譲らなければ、前半から脚を使う。`;
    return {heat,label,detail};
  }
  const straight=r=>window.RaceConditions.straight(r);
  function shape(m,distance,kickStart){
    const rise=Math.min(400,distance*.30),kick=Math.min(kickStart,distance*.50);
    return Math.min(1,m/rise,(distance-m)/kick);
  }
  function courseLabel(r){
    return window.RaceConditions.courseLabel(r);
  }
  function simulate(r,field,player,random=Math.random){
    const obstacles=window.RaceConditions.fences(r);
    const marks=checkpoints(r.distance),jump=r.surface==='障害';
    const predicted=forecast(field,player.style);
    const course=window.RaceConditions.layout(r),home=straight(r),moments=[],observedNotes=new Set();
    const gateSpan=Math.max(field.length,...field.map(n=>n.gate||n.number))-1;
    const horses=field.map(n=>{
      const own=n.id===0,style=own?player.style:n.style;
      const quality=own?player.score:(n.quality??r.level+n.rating)+(random()-.5)*1;
      const flight=own?(player.jump??35):(n.skills?.jump??48+n.rating*1.5);
      const composure=own?(player.composure??40):(n.skills?.composure??bound(48+n.rating*.8,28,80));
      const balance=own?(player.balance??40):(n.skills?.balance??bound(48+n.rating,26,85));
      const burst=own?(player.burst??40):(n.skills?.burst??bound(48+n.rating*1.5,25,88));
      const restless=own&&player.nature==='前向き'&&style!=='front'?(1-(player.bond??32)/125)*.16*Math.max(.15,1-(composure-35)/65):0;
      const stamina=own?player.stamina:(n.skills?.stamina??49+n.rating)+(random()-.5)*2;
      const gate=own?player.gate:(n.skills?.gate??47)+(random()-.5)*4;
      const start=bound(.20+(49-gate)*.009+(random()-.5)*.20,.025,.95);
      const width=.03+.86*((n.gate||n.number)-1)/Math.max(1,gateSpan);
      const runningLane=.025+((n.gate||n.number)-1)%3*.038;
      const kickAt=bound(({front:.52,steady:.61,late:.71,deep:.80})[style]+(random()-.5)*.035,.45,.86);
      const waiting=style==='late'||style==='deep';
      const runIn=waiting?bound(r.distance*(style==='late'?.30:.23),style==='late'?480:400,style==='late'?950:800)+(home<350?90:0)+(predicted.heat<=.1?60:predicted.heat>=.42?-40:0):r.distance*(1-kickAt);
      const moveAt=waiting?bound(r.distance-runIn+(kickAt-(style==='late'?.71:.80))*r.distance,r.distance*.40,r.distance-300):r.distance*kickAt;
      const form=(random()-.5)*.30;
      return {trip:[],losses:{bend:0,wide:0,tiring:0,pace:0},runningLane,lanes:[width],blocked:false,kickAt,moveAt,held:0,released:0,waiting,form,commonUsed:0,rareUsed:0,id:n.id,name:n.name,number:n.number,bracket:n.bracket,gate:n.gate,historical:n.historical,style,quality,stamina,width,start,flight,restless,
        composure,balance,burst,paceResistance:own?0:(n.skills?.paceResistance||0),historicalLoss:own?null:n.historicalLoss,distanceExcess:own?(player.distanceExcess||0):0,
        intent:intent[style]+(random()-.5)*.12,elapsed:0,spent:0,path:[]};
    });
    // A horse with ample ability can sustain a longer move instead of saving an
    // implausibly large advantage for a single final section.
    const qualities=horses.map(h=>h.quality).sort((a,b)=>a-b),middleQuality=qualities[Math.floor(qualities.length/2)];
    for(const h of horses)if(h.waiting){
      const sustained=r.distance*bound(.20+Math.max(0,h.quality-middleQuality)*.006,0,h.style==='deep'?.40:.43)+(home<350?90:0)+(predicted.heat<=.1?60:predicted.heat>=.42?-40:0);
      h.moveAt=Math.min(h.moveAt,r.distance-sustained);
    }
    // A field of closers still needs somebody to make the running. Choose by
    // willingness to lead, never by eventual finishing order or ability.
    const paceSetter=horses.some(h=>!h.waiting)?null:horses.slice().sort((a,b)=>a.intent-b.intent||a.number-b.number)[0]?.id;
    let previous=0;
    for(let i=0;i<marks.length;i++){
      const end=marks[i],span=end-previous,mid=(previous+end)/2,progress=mid/r.distance;
      const minTime=Math.min(...horses.map(h=>h.elapsed));
      const contenders=horses.filter(h=>h.style==='front'&&h.elapsed-minTime<.80).length;
      // A duel only keeps costing energy while the pace setters can still press one another.
      const heat=bound((contenders-1)*.58+predicted.heat*.25,-.65,1.20);
      const early=progress<.55;
      const snapshot=horses.map(h=>({id:h.id,time:h.elapsed,width:h.width}));
      const baseline=r.laps.length===marks.length?r.laps[i]/10:(r.win/10)*(span/r.distance);
      const base=baseline;
      const flights=jump?obstacles.filter(f=>f.m>previous&&f.m<=end).length:0;
      const bendShare=jump?0:Array.from({length:8},(_,j)=>course.point(previous+(j+.5)*span/8).bend?1:0).reduce((a,b)=>a+b,0)/8;
      for(const h of horses){
        const share=span/r.distance,closing=bound((progress-.52)/.32,0,1);
        const drive=bound((mid-h.moveAt)/Math.min(320,r.distance*.16),0,1);
        // Even a sprint closer starts advancing before the final 200 m.
        const kickStart=Math.max(Math.min(450,r.distance*.4),r.distance-h.moveAt);
        const near=snapshot.some(n=>n.id!==h.id&&Math.abs(n.time-h.elapsed)<.40);
        const onBend=bendShare>0;
        // Settle towards a reachable inside lane. Close neighbours prevent a cut-in.
        const beside=snapshot.some(n=>n.id!==h.id&&Math.abs(n.time-h.elapsed)<.16&&n.width<h.width&&h.width-n.width<.09);
        if(!beside)h.width+=(h.runningLane-h.width)*bound(.42+h.balance/180+(h.style==='deep'?.12:0),.5,.92);
        const positionChange=(shape(end,r.distance,kickStart)-shape(previous,r.distance,kickStart))*h.intent*1.85;
        const commitment=(1-h.intent)*.5;
        if(early)h.spent=Math.max(0,h.spent+(heat*commitment*Math.max(.35,1-(h.composure-40)/105)*(1-h.paceResistance)+h.restless)*share);
        const conserve=early?-heat*(.12+.17*commitment):0;
        const required=jump?55:38+r.distance/110;
        const shortage=Math.max(0,required-h.stamina)*.018*Math.min(2,r.distance/2000);
        const tiring=closing*(h.spent*1.8+shortage+(!jump?h.distanceExcess*.0012:0));
        const kick=drive*(h.burst-45)*.012*(h.style==='deep'?1.2:h.style==='late'?1.05:.75);
        const tactical=closing*Math.max(0,h.intent)*((predicted.heat<=.1?.12:0)+(home&&home!==r.distance?(410-home)/1150:0));
        const bend=bendShare*(Math.max(0,50-h.balance)*.006-Math.max(0,h.balance-50)*.002);
        // Extra distance comes from the actual radius and lane, not an arbitrary wide roll.
        const wide=bendShare*(h.width*29/Math.max(70,course.radius))*base;
        const start=i===0?h.start:0;
        const variation=(random()-.5)*(jump?.32:.12);
        const jumpDelay=flights*Math.max(-.12,(48-h.flight)*.008+(random()-.5)*.08);
        const observed=Number.isFinite(h.historicalLoss);
        // Recorded rivals retain the historical field's spread. Training, pace and
        // individual career form can change the outcome; no finishing place is forced.
        const ability=(r.level+8-h.quality)*base*.0024;
        const historical=observed?Math.min(90,h.historicalLoss)*.75*share*(.4+1.2*progress):0;
        const trait=h.id===0?window.HorseTraits.effect(player,h,{r,index:i,span,progress,remaining:r.distance-mid,bend:onBend,nearby:near,heat,flights}):{common:0,rare:0};
        const common=Math.max(0,Math.min(.24-h.commonUsed,(trait.common||0))),rare=Math.max(0,Math.min(.32-h.rareUsed,(trait.rare||0)));
        h.commonUsed+=common;h.rareUsed+=rare;
        for(const [gain,text] of [[common,trait.text],[rare,trait.rareText]]){
          if(gain>=.025&&text&&!observedNotes.has(text)){observedNotes.add(text);moments.push({type:'trait',m:mid,text});}
        }
        const ahead=snapshot.some(n=>n.id!==h.id&&h.elapsed-n.time>0&&h.elapsed-n.time<.4&&Math.abs(h.width-n.width)<.22);
        const trafficDraw=random(),trafficSize=random();let traffic=0;
        if(!h.blocked&&progress>.58&&progress<.9&&['steady','late','deep'].includes(h.style)&&ahead&&trafficDraw<bound(.08-(h.composure-30)*.001,.025,.08)){
          traffic=(.12+trafficSize*.28)*bound(1-(h.composure-40)/110,.45,1.15);h.blocked=true;
          h.width=bound(h.width+.075,0,.65);h.runningLane=h.width;
          h.trip.push({kind:'traffic',m:mid,seconds:Math.round(traffic*100)/100,text:'進路が塞がり、外へ持ち出すまで追い出しを待った'});
          moments.push({type:'incident',m:mid,text:`${h.name}は前が詰まり、進路を切り替える。`});
        }
        if(i===0&&start>.43)h.trip.push({kind:'start',m:0,seconds:Math.round(start*100)/100,text:'ゲートの反応が遅れ、序盤で位置を下げた'});
        h.losses.wide+=wide;h.losses.bend+=Math.max(0,bend)*span/200;h.losses.tiring+=closing*(shortage+(!jump?h.distanceExcess*.0012:0))*span/200;h.losses.pace+=closing*h.spent*1.8*span/200;
        const clock=base+jumpDelay+ability+historical+positionChange+start+h.form*share-common-rare+traffic+wide+
          (conserve+tiring+tactical+bend-kick+variation)*span/200;
        h.sectionClock=Math.max(span/25,clock);
      }
      // Decide against one immutable projection of this section. A strong closer
      // eases to the actual pack; a weak horse is never pulled forward to a slot.
      // Every second held back is stored, then spent progressively after the move.
      const projected=horses.map(h=>({id:h.id,time:h.elapsed+h.sectionClock})).sort((a,b)=>a.time-b.time||a.id-b.id);
      for(const h of horses){
        if(h.waiting&&h.id!==paceSetter){
          if(previous<h.moveAt&&horses.length>1){
            const others=projected.filter(n=>n.id!==h.id),quantile=h.style==='late'?.44:.74;
            const pack=others[Math.floor((others.length-1)*quantile)].time;
            const spread=(h.style==='late'?2.7:4.0)*Math.min(1,end/500)*Math.min(1,(horses.length-1)/7);
            const target=Math.min(pack+.08,projected[0].time+spread);
            const hold=Math.max(0,target-h.elapsed-h.sectionClock)*bound((h.moveAt-previous)/span,0,1);
            h.sectionClock+=hold;h.held+=hold;
          }
          if(end>h.moveAt&&h.held>0){
            const t=bound((end-h.moveAt)/(r.distance-h.moveAt),0,1);
            const requested=Math.max(0,h.held*t*(.8+.2*t)-h.released);
            // Saving effort cannot turn the last section into an unlimited sprint.
            const release=Math.min(requested,base*.20,Math.max(0,h.sectionClock-Math.max(span/25,base*.82)));
            h.sectionClock-=release;h.released+=release;
          }
        }
        h.elapsed+=h.sectionClock;
        h.path.push(Math.round(h.elapsed*1000));h.lanes.push(h.width);
      }
      previous=end;
    }
    for(const h of horses){
      for(const [kind,text,threshold] of [['bend','曲がる動作でリズムが乱れ、速度を保つのに苦労した',.35],['wide','コーナーの外側を通り、内側より長い距離を走った',.75],['tiring','距離に対して余力が足りず、終盤に脚色が鈍った',.55],['pace','先行争いの消耗が、最後の脚に響いた',.6]]){
        if(h.losses[kind]>threshold)h.trip.push({kind,m:r.distance-400,seconds:Math.round(h.losses[kind]*100)/100,text});
      }
    }
    const runners=horses.map(({id,name,number,bracket,gate,historical,style,path,trip,lanes,losses,moveAt,held,released})=>({id,name,number,bracket,gate,historical,style,path,trip,lanes,losses,pacing:{moveAt:Math.round(moveAt),held,released,paceSetter:id===paceSetter},time:path.at(-1)/1000}))
      .sort((a,b)=>a.time-b.time||a.number-b.number);
    const own=runners.find(n=>n.id===0);
    if(own?.pacing.held>.1)moments.push({type:'tactic',m:own.pacing.moveAt,text:'ここから追い出し。ためた脚で前との差を詰めにいきます。'});
    return {runners,marks,moments,traitNote:[...observedNotes].join(' ')};
  }
  function positionAt(marks,runner,seconds){
    const path=runner.path,ms=Math.round(seconds*1000);
    let i=path.findIndex(t=>t>=ms);
    if(i<0)i=path.length-1;
    const before=i?path[i-1]:0,start=i?marks[i-1]:0;
    return start+(marks[i]-start)*(ms-before)/(path[i]-before);
  }
  function laneAt(marks,runner,metres){
    if(!runner.lanes)return .05+.04*((runner.number-1)%3);
    const i=Math.min(marks.length-1,Math.max(0,marks.findIndex(m=>m>=metres)));
    if(metres>=marks.at(-1))return runner.lanes.at(-1);
    const start=i?marks[i-1]:0,t=bound((metres-start)/(marks[i]-start),0,1);
    return runner.lanes[i]+(runner.lanes[i+1]-runner.lanes[i])*t;
  }
  function rankAt(runners,index,id=0){
    return runners.slice().sort((a,b)=>a.path[index]-b.path[index]||a.number-b.number).findIndex(n=>n.id===id)+1;
  }
  function sectionals(marks,runners){
    let previous=0;
    return marks.map((m,i)=>{
      const t=Math.min(...runners.map(n=>n.path[i]));
      const split=(t-previous)/1000;
      previous=t;
      return split;
    });
  }
  function closingTime(r,marks,n){
    if(r.surface==='障害')return n.time*200/r.distance;
    return (n.path.at(-1)-n.path[marks.indexOf(r.distance-600)])/1000;
  }
  function margin(marks,previous,current){
    const metres=marks.at(-1)-positionAt(marks,current,previous.time);
    const lengths=metres/2.4;
    if(lengths<.08)return 'ハナ';
    if(lengths<.18)return 'アタマ';
    if(lengths<.38)return 'クビ';
    if(lengths>=10)return '大差';
    const q=Math.max(2,Math.round(lengths*4));
    return [Math.floor(q/4)||'', ['','¼','½','¾'][q%4]].join('')+'馬身';
  }
  function runningNote(marks,runners){
    const last=marks.length-1,point=last-3;
    const from=rankAt(runners,point),finish=runners.findIndex(n=>n.id===0)+1;
    if(finish<from)return `残り600mでは${from}番手。そこから${from-finish}頭をかわした。`;
    if(finish>from)return `残り600mでは${from}番手。ゴールまでに${finish-from}頭に先着を許した。`;
    return from===1?'残り600mでは先頭。そのまま押し切った。':`残り600mもゴールも${finish}番手だった。`;
  }
  function effortLabel(runner,metres){
    if(!runner.pacing)return '';
    if(metres<60)return '位置取りへ';
    if(runner.pacing.paceSetter)return '自ら流れを作る';
    if(metres>=runner.pacing.moveAt)return '追い出し';
    return {front:'先手を主張',steady:'前を見ながら追走',late:'差しに備えて脚をためる',deep:'末脚を温存'}[runner.style]||'';
  }
  window.MeadowRacing={checkpoints,forecast,straight,courseLabel,simulate,positionAt,laneAt,rankAt,sectionals,closingTime,margin,runningNote,effortLabel};
})();
