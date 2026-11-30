(function fanmail(){
  'use strict';
  const hash=text=>{let n=2166136261;for(const c of text)n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return n;};
  const voices=['スタンドで応援するファンより','週末の競馬を楽しみにしているファンより','親子で応援しているファンより','初めて競馬場を訪れたファンより'];
  const tiers=points=>points>=180?4:points>=80?3:points>=30?2:points>=10?1:0;
  function collect(s){
    const M=window.Meadow,P=window.MeadowProgram,letters=[],seen=new Set();
    let points=0,wins=0,graded=0,g1=0,near=0,lastTier=0,lastDate=null,starts=0;
    const venues=new Map();
    const add=(kind,index,e,r,lines)=>{
      const id=kind+'-'+index,horse=e?.runners?.find(n=>n.id===0)?.name||s.horse;
      const title=lines[0],body=lines[1].replaceAll('{horse}',horse).replaceAll('{race}',r?.name||'あの日のレース');
      letters.push({id,title,body,sender:voices[hash(s.lot+':'+id)%voices.length],date:e?.date||s.day||'',when:e?M.resultDate(s,e):M.currentDate(s),horse,read:(Array.isArray(s.fanMailRead)?s.fanMailRead:[]).includes(id)});
      seen.add(kind);
    };
    for(const [index,e] of (s.outcomes||[]).entries()){
      if(e.skipped)continue;
      const r=M.courses[e.race],band=r?P.gradeBand(r.grade):'',isGraded=r&&P.isGraded(r.grade),won=e.rank===1;
      const firstWin=won&&!wins,firstGraded=won&&isGraded&&!graded,firstG1=won&&band==='GⅠ'&&!g1;
      const popularity=e.odds?.find(n=>n.id===0)?.popularity;
      points+=won?(band==='GⅠ'?65:isGraded?32:11):e.rank<=3?(isGraded?16:5):isGraded?3:1;
      if(popularity>0&&popularity<=3)points+=2;
      const tier=tiers(points),gap=lastDate&&e.date?(Date.parse(e.date)-Date.parse(lastDate))/86400000:0;
      wins+=won;graded+=!!(won&&isGraded);g1+=!!(won&&band==='GⅠ');near+=e.rank===2||e.rank===3;starts++;
      if(won&&r)venues.set(r.venue,(venues.get(r.venue)||0)+1);
      if(firstG1)add('g1',index,e,r,['いちばん大きな拍手を','{race}のゴール前、思わず立ち上がってしまいました。{horse}が大きな舞台の先頭を駆け抜けた瞬間を、ずっと忘れません。牧場のみなさんにも、おめでとうを届けたくて手紙を書きました。']);
      else if(firstGraded)add('graded',index,e,r,['重賞の舞台で見つけた主役','{race}の勝利、おめでとうございます。強い相手の中で走り切った{horse}を見て、次の出走も追いかけたくなりました。大きな拍手が牧場にも届きますように。']);
      else if(firstWin)add('first',index,e,r,['初勝利、おめでとう','{race}で初めて先頭でゴールした{horse}を見ました。こちらまで胸がいっぱいです。これからどんな競走生活になるのか、一緒に楽しみにしています。']);
      else if(gap>=70&&tier>=1&&!seen.has('return'))add('return',index,e,r,['また会えてうれしいです','出走表に{horse}の名前を見つけて、待っていた気持ちがあふれました。久しぶりの{race}、また走る姿を見られてうれしかったです。次も無事に帰ってきてください。']);
      else if(near>=3&&!seen.has('close'))add('close',index,e,r,['あと少し、を一緒に','あと少しで届きそうなレースでも、最後まで走る{horse}を見ると応援したくなります。着順だけでは測れない楽しみをもらっています。次の一戦も、名前を呼びます。']);
      else if(won&&r&&venues.get(r.venue)>=2&&tier>=2&&!seen.has('home'))add('home',index,e,r,['いつもの競馬場から',r.venue+'でまた{horse}の勝つ姿を見られました。この競馬場に来る楽しみが一つ増えた気がします。次に名前を見つけたら、また応援に行きたいです。']);
      else if(tier>lastTier&&tier>=1)add('popular'+tier,index,e,r,['名前を覚えました',['','{race}を見てから、{horse}の名前が気になっています。次の出走表でも探してみます。これから応援させてください。','友人と競馬の話をすると、{horse}の名前が出るようになりました。次はどこで走るのか、みんなで楽しみにしています。','{horse}を応援するために、次の競馬場へ行く計画を立てています。走る姿を見る週末が、すっかり楽しみになりました。','{horse}のレースを、家族で何度も思い返しています。応援する時間そのものが、大切な思い出になりました。これからも見守っています。'][tier]]);
      else if(tier>=2&&e.rank>3&&!seen.has('support'))add('support',index,e,r,['勝てない日にも','{race}は思いどおりの結果ではなかったかもしれませんが、{horse}を好きな気持ちは変わりません。まずはゆっくり休んでください。また元気な姿を見られる日を待っています。']);
      lastTier=tier;lastDate=e.date||lastDate;
    }
    if(s.phase==='end'&&points>=10&&starts)add('retired','end',null,null,['たくさんの思い出をありがとう','{horse}の競走生活を見守れたことが、うれしいです。一戦一戦、応援した時間が大切な思い出になりました。これからは牧場で、穏やかな毎日を過ごしてください。']);
    const label=['これから応援の輪が広がります','応援の声が届きはじめています','名前を覚えてくれるファンが増えています','次の出走を待つファンが増えています','たくさんのファンの思い出に残る一頭です'][tiers(points)];
    return {label,letters:letters.reverse(),unread:letters.filter(l=>!l.read).length};
  }
  function read(s,id){
    if(!collect(s).letters.some(l=>l.id===id))return false;
    s.fanMailRead=[...new Set([...(Array.isArray(s.fanMailRead)?s.fanMailRead.filter(x=>typeof x==='string'):[]),id])].slice(-64);
    return true;
  }
  window.FanMail={collect,read};
})();
