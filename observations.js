(function observations(){
  'use strict';
  const entry=(topic,text)=>({topic,text});
  // Flavour varies deterministically, without consuming the race RNG or changing saves.
  function pick(s,key,lines){
    let hash=s.lot>>>0;for(const c of key+':'+s.turn+':'+(s.day||''))hash=Math.imul(hash^c.charCodeAt(0),16777619)>>>0;
    const last=s.journal?.at(-1)?.note||'';
    for(let i=0;i<lines.length;i++){const text=lines[(hash+i)%lines.length];if(!last.includes(text))return text;}
    return lines[hash%lines.length];
  }
  function condition(s){
    const say=(key,lines)=>pick(s,'condition:'+key,lines);
    if(s.energy<25)return say('empty',['歩き出しから脚取りが重そうです。まず体力を戻し、強い調教は見送りたい状態です。','動き出すまでに間があり、体力の余裕が少なく見えます。今は休ませる時間を取りたいところです。']);
    if(s.fatigue>=60)return say('tired',['体力があっても、疲れが動きに残っています。追い切りを重ねるより、休養を挟みたい状態です。','脚を運ぶ動きに疲れが見えます。仕上がりの高さだけで出走を決めず、疲労を抜きたいところです。','疲労が濃く、合図への反応も整えにくい状態です。負荷を増やす前に回復を優先しましょう。']);
    if(s.fatigue>=35)return say('heavy',['稽古はこなせそうですが、動きの終わりに疲れが見えます。軽い調整を挟む余地を残したいところです。','疲れが積み重なり始めています。次も強く追うより、回復を挟んでから課題を磨く組み立てがよさそうです。']);
    if(s.energy<50)return say('energy',['疲労とは別に、動くための体力が少なくなっています。次の負荷に備えてひと息入れたいところです。','足取りの余裕が少なめです。軽いメニューや手入れで体力を戻してから、しっかり乗り込みましょう。']);
    if(s.sharpness<45)return say('unready',['体を動かす余裕はありますが、レースへ向けた反応はこれから。休養と追い切りを分けて考えたい状態です。','体力は残っています。速い動きへの切り替えはまだ整える段階で、出走前に仕上げを挟みたいところです。']);
    if(s.sharpness>=80&&s.fatigue<20&&s.energy>=70)return say('ready',['体力を残しながら反応も整っています。今は負荷を積み足すより、目標日にこの動きを合わせたいところです。','疲れは少なく、速い動きへの準備も進んでいます。直前は軽く整える選択もできそうです。','体力と仕上がりの釣り合いがよい状態です。次走までの間隔を見て、疲れを増やしすぎずに送り出したいところです。']);
    return say('normal',['今は調教を組めるだけの体力があります。目標までの日数に合わせ、負荷と回復を組み合わせましょう。','動く余裕は残っています。鍛える週と整える週を分けると、次の一戦へつなげやすそうです。','強く追うか軽く整えるかを選べる状態です。疲労と仕上がりを見ながら、今週の役割を決めましょう。']);
  }
  function development(s){
    const p=window.HorseDevelopment?.phase(s);if(!p)return window.MeadowScouting.firstLook(window.MeadowHorses.horse(s));
    const lines={
      成長前:['体を使い切るには、まだ時間が必要そうです。今は小さな伸びを積み重ね、先の変化を見たい時期です。','速さを求めると、まだ動きがまとまりきらない印象です。基礎や合図を覚える時間も大切にしたいところです。','若さが残り、鍛えた力を走りへつなぐ途中です。今の伸び幅だけで将来を決めつけず、様子を追っていきましょう。'],
      成長期:p.growth>=1.1?['体づくりが進みやすい時期です。疲れを残さず乗り込めれば、新しい課題にも取り組めそうです。','今は力をつける時期に入っています。一度に仕上げ切るより、違う動きを経験させながら育てたいところです。','成長の勢いを感じる時期です。ただ、調教を詰めると疲れも残るので、回復する週も組み込みましょう。']:['体と動きが少しずつまとまる時期です。伸びを急がず、得意な動きと苦手な動きを確かめていきましょう。','成長の途中で、まだ完成した走りとはいえません。伸ばす稽古と、合図を覚える稽古を組み合わせたいところです。','体づくりを続けたい時期です。目先の着順だけでなく、調教の手応えの変化も見ていきましょう。'],
      充実期:['体と動きがかみ合う時期に入っています。実戦で力を出すには、ここからの疲労と仕上がりも大切です。','持っている力を走りへつなげやすい時期です。得意な条件を選び、調整を合わせて送り出したいところです。','成長の土台が整う時期です。能力を伸ばすことに加え、レース当日の余力を残す組み立てが生きてきます。'],
      円熟期:['体の成長は落ち着き、動きを磨く段階です。新しい力を増やす稽古だけでなく、得意な走りを整える時間も取りましょう。','完成に近い動きになっています。伸び幅が小さな週でも、仕上がりや疲労の調整には意味があります。','体づくりの伸びは以前ほど大きくない時期です。経験した条件を参考に、力を出しやすい一戦を選びたいところです。'],
      ベテラン:['年齢を重ね、鍛えた力を若い頃と同じように出すのが難しくなる時期です。負荷を増やすより、疲れを残さず得意条件へ。','成長よりも、今ある走りを引き出す調整が中心になる時期です。年齢による変化と、その週の疲労を分けて見ましょう。','体の反応には年齢による変化があります。一方で覚えた技術は残るので、折り合いや立ち回りも生かしたいところです。']
    };
    return pick(s,'development:'+p.state,lines[p.state]);
  }
  function raceCondition(s){
    if(s.energy<25)return '出走時の体力が少なく、走るための余裕が乏しい状態です。仕上がりとは別に、回復も必要な段階です。';
    if(s.fatigue>=60)return '仕上がりにかかわらず、出走時に疲れが強く残っています。鍛えた力を発揮しにくい状態です。';
    if(s.fatigue>=35)return '出走時には疲れが残り、普段の反応を整えにくい状態です。十分に回復したときの走りとも比べたいところです。';
    if(s.energy<50)return '出走時の体力にはあまり余裕がありません。道中と最後の脚をつなぐうえで、体力面も気になる状態です。';
    if(s.sharpness<45)return '体力は残っていますが、レース向けの反応はまだ整える途中です。体力の回復と仕上がりは分けて見たい状態です。';
    if(s.sharpness>=80&&s.energy>=70&&s.fatigue<20)return '体力を残して反応も整えられた状態です。今回の走りは、条件や作戦を比べる手がかりになりそうです。';
    return s.sharpness<65?'体力には余裕がありますが、レース向けの反応にはまだ整える余地がある状態です。':'走るための体力と反応は整ってきています。残る疲労や条件との組み合わせも、走りを見極める手がかりになります。';
  }
  function focus(s){
    const M=window.Meadow,r=M.courses[s.target||s.wish?.id];
    if(s.fatigue>=35||s.energy<50)return 'まずは「放牧・休養」や「軽めのキャンター」で疲労と体力を整えたいところです。仕上がりが高くても、疲れが残ると力を出しにくくなります。';
    if(r&&M.dated(s)&&window.CareerClock.diff(s.day,r.date)<=7)return s.sharpness<65?'目標が近づいています。大きく鍛え直すより、残る日数で反応を整える調整を考えましょう。':'目標はもう間近です。仕上がりを保ちつつ、レースへ残す体力を大切にしましょう。';
    const recent=s.journal.filter(e=>e.type==='action').slice(-5);
    if(recent.length>=4&&new Set(recent.map(e=>e.key)).size<=2)return '似た動きの稽古が続いています。コース調教の間に実戦練習を挟むと、別の課題にも取り組めます。';
    if(r?.surface==='障害')return '飛越は練習を重ねてから見極めたい課題です。踏切だけでなく、着地後のリズムも観察しましょう。';
    if(r?.distance>=2400)return s.composure<55?'長い距離へ向けて、道中で力まない練習も取り入れたいところです。持久力と折り合いを組み合わせましょう。':'長い距離が目標です。長めの乗り込みに、最後の加速や曲がる動きの確認も加えられそうです。';
    if(r?.distance<=1400)return s.gate<55?'短距離では最初の数完歩が大切です。速さに加え、ゲートを出てリズムに乗る練習も試しましょう。':'短い距離が目標です。発馬を確認しつつ、最後の加速へ余力を残す組み立ても考えたいところです。';
    if(r)return window.RaceConditions.straight(r)<360?'曲がる場面から短い直線へつなぐ目標です。コーナーの動きと、合図への反応を組み合わせて確かめましょう。':'直線で脚を伸ばす目標です。道中で力をためる練習と、最後に速める練習を組み合わせてみましょう。';
    return pick(s,'focus',['走りの技術にも目を向けたいところです。発馬・折り合い・曲がる動き・最後の加速で、課題を分けて試せます。','まず一戦、目標を決めてみましょう。距離や直線の長さが決まると、今週磨きたい動きも選びやすくなります。','得意不得意は一度の手応えだけでは決まりません。疲れの少ない日に同じ条件を試すと、違いを比べやすくなります。']);
  }
  function positionClue(s){
    const h=window.MeadowHorses.horse(s);
    const clues={front:'並ぶと自分から前へ出たがります。「逃げ」を試す手がかりです。',steady:'前の馬の肩につくと落ち着きます。「先行」を試す手がかりです。',late:'前の馬を見ながら、自分から歩幅を伸ばします。「差し」を試す手がかりです。',deep:'後ろではゆったり待ち、合図で加速します。「追込」を試す手がかりです。'};
    return clues[h.temper]+(h.temper==='front'&&s.gate<40?' 前へ出たがる性質と、ゲートを素早く出る技術は別です。発馬の練習も助けになります。':' 好む位置取りと、展開に合う作戦は分けて考えましょう。');
  }
  function stable(s){return s.phase==='end'?[entry('牧場での暮らし','競走生活を終え、体を休めながら過ごしています。現役時代の手応えは「愛馬の歩み」で振り返れます。')]:[entry('体調',condition(s)),entry('成長の様子',development(s)),entry('好む位置取り',positionClue(s)),entry('調整のヒント',focus(s))];}
  const skills={
    speed:[['促してから歩幅が伸びるまで、少し間があった。','速く動こうとすると、まだ脚の運びがそろいきらない。'],['合図に合わせて歩幅を伸ばし、速い動きの形を確かめた。','急がせすぎずに促すと、直線で脚を回すリズムをつかめた。'],['速い動きへ移ってもフォームを保ち、まっすぐ脚を伸ばした。','合図からの切り替えが滑らかで、速さを保ったまま走り切った。']],
    stamina:[['終わりの区間まで同じリズムで走ることが、今の課題だった。','長く動くほどフォームがばらつきやすく、まずは一定のペースを覚えた。'],['長く動く間もペースをそろえ、最後まで息を整える練習になった。','速さを欲張らず、長い区間でリズムを保つことに取り組んだ。'],['長めに動かしてもリズムを保ち、終わりまでフォームがまとまっていた。','長い区間を落ち着いて走り、最後まで同じ調子で脚を運べた。']],
    power:[['踏み込むときの腰の支え方を、何度も確かめた。','負荷がかかると前へ流れやすく、後ろ脚で支える動きを練習した。'],['後ろ脚で地面を押し、腰を支えながら進む動きを確かめた。','一歩ずつ踏み込みを深め、体の軸を保つことに取り組んだ。'],['負荷がかかっても腰がぶれにくく、踏み込みに力があった。','後ろ脚から力が伝わり、体を支えたまま前へ進めていた。']],
    gate:[['扉の音を確かめるように、一歩目が遅れる場面もあった。','枠の中で構えを何度も直し、合図を待つ練習から始めた。'],['扉の合図に合わせ、最初の数完歩をそろえる練習になった。','枠の中で姿勢を整え、前へ踏み出す形を繰り返し確かめた。'],['構えを崩さずに待ち、扉が開くと素直に一歩目を出せた。','発馬の合図から脚が出るまでが滑らかで、出た後も姿勢を保てた。']],
    jump:[['低い横木で助走の歩幅を確かめ、着地後にリズムを取り直した。','踏切の前で細かく脚を刻む場面があり、まず低い障害で動きを覚えた。'],['助走から踏切までの歩数をそろえ、着地後も走り続ける練習になった。','踏切と着地を一続きの動きにするため、低い障害を繰り返した。'],['踏切へ向けて歩幅を合わせ、着地後もリズムを保てた。','障害を越える前後で姿勢を乱しにくく、動きがまとまっていた。']],
    composure:[['速く行きたい気持ちを抑え、合図を待つところから繰り返した。','周囲の動きにつられず、同じリズムを守ることが課題だった。'],['手綱の合図で速さを変え、落ち着いてリズムを戻す練習になった。','前へ出す合図と待つ合図を分け、道中の力の使い方を確かめた。'],['速さを変える合図にも落ち着いて応え、無駄に力まず進めた。','周りが動いても自分のリズムを保ち、合図を待てていた。']],
    balance:[['曲がる出口で体が外へ流れやすく、重心を戻す練習をした。','カーブで歩幅が乱れる場面があり、ゆっくりした速さから形を確かめた。'],['カーブの入口から出口まで、重心を保って曲がる練習になった。','曲がる途中で急がず、出口からまっすぐ進む形を確かめた。'],['カーブでも重心を保ち、出口へ向けて滑らかに脚を運べた。','曲がる前後で歩幅が乱れにくく、次の動きへ素直につながった。']],
    burst:[['促してすぐに加速するのはまだ課題で、最後だけ速める形を覚えた。','前半に待ってから速める切り替えを、短い区間で繰り返した。'],['前半を抑えたぶん、終わりの区間で脚を伸ばす練習になった。','脚をためる時間と、合図から速める時間を分けて確かめた。'],['前半を落ち着いて運び、最後の合図から素早く脚を伸ばした。','待つ動きから加速への切り替えがよく、終わりに鋭さがあった。']]
  };
  const mainSkill={turf:'speed',wood:'stamina',sand:'power',hill:'power',longhill:'power',interval:'stamina',gates:'gate',jumpwork:'jump',rhythm:'composure',bends:'balance',finishwork:'burst',paired:'speed',pool:'stamina',canter:'balance',schooling:'composure'};
  const delta=(changes,key)=>changes.find(e=>e.key===key)?.delta||0;
  function training(s,key,changes,load){
    const M=window.Meadow,h=M.horse(s),p=window.HorseDevelopment?.phase(s),k=mainSkill[key];
    const after={...s};for(const e of changes)after[e.key]+=e.delta;
    const out=[];
    if(['rest','care','canter','schooling','pool'].includes(key)){
      const work={rest:['牧草地でゆっくり過ごし、強い運動を控えた。','走る稽古を休み、放牧地で体を休めた。'],care:['首から背中へ手入れを進め、人の合図に耳を向けていた。','毛並みに沿ってブラシをかけ、落ち着いて触れ合う時間を取った。'],canter:['速さを求めずに軽く乗り、動きのリズムを整えた。','前へ急がせず、軽いキャンターでフォームを確かめた。'],schooling:['周囲の音がする場所を歩き、合図を待つ時間を取った。','人の動きや物音のある場所で、ゆっくり周回を重ねた。'],pool:['水の中で一定のリズムを保ち、心肺を使う練習になった。','泳ぐ動きで体を支え、脚への負荷を抑えながら動いた。']};
      out.push(entry('手応え',pick(s,key,work[key])));
      out.push(entry('回復の様子',after.fatigue>=35||after.energy<40?'少し整えても、まだ余裕は十分ではありません。次も負荷を抑えるか、もう一度休む余地を残しましょう。':delta(changes,'energy')>0||delta(changes,'fatigue')<0?'回復のための時間を取れました。次の負荷は、体力だけでなく仕上がりも見て決めましょう。':'大きく体調が変わる状態ではありませんが、無理に負荷を足さず過ごせました。'));
      if(delta(changes,'sharpness')<0)out.push(entry('次の調整','休んだぶん、速い動きへの準備は少し緩んでいます。出走が近いときは、仕上げ直す日数も取りましょう。'));
    }else{
      const tier=after[k]<42?0:after[k]<65?1:2;
      const hand=s.fatigue>=60||s.energy<30?'今日は疲れや体力の影響が大きく、動きの良し悪しを決めつけにくかった。回復した日にもう一度確かめたい。':pick(s,key+':'+tier,skills[k][tier]);
      out.push(entry('手応え',hand));
      const used=s.journal.filter(e=>e.type==='action').slice(-5).filter(e=>e.key===key).length;
      let why;
      if(s.fatigue>=45)why='疲れがあるぶん、同じ負荷でも伸びは控えめです。回復してから取り組むと、稽古を生かしやすくなります。';
      else if(M.dated(s)&&M.trainingDays(s)<7)why='目標日までの短い調整です。伸びも消耗も日数に合わせて小さくなっています。';
      else if(used>=3)why='同じ稽古が続き、刺激が偏っています。別の動きの練習や回復を挟む組み立ても試せます。';
      else if(p&&p.maturity<.9&&window.HorseDevelopment.trainingLimit(s,k)-s[k]<5&&h.caps[k]-s[k]>8)why='今の体で伸ばせる範囲には近づいています。将来まで決まったわけではなく、成長を待ちながら別の課題を磨きたいところです。';
      else if(p&&p.growth<.5)why='体の成長が落ち着き、能力を増やすには時間がかかる時期です。伸び幅に加え、動きと仕上がりを整える役割も見ましょう。';
      else if(delta(changes,k)<=.2)why='今回の伸びは小さめでした。身についた動きを確かめつつ、別の課題や仕上がりにも目を向けたいところです。';
      else why=pick(s,'progress:'+key,['今回の課題に少しずつ取り組めています。一度の伸びだけでなく、数回の調整を通して手応えを比べましょう。','力をつける稽古になりました。次も詰め込むより、余力を残して続ける組み立てが大切です。','伸びを積み重ねる段階です。得意な動きだけに偏らず、実戦で必要になる技術も確かめていきましょう。']);
      out.push(entry('今回の伸び',why));
      if(load==='hard')out.push(entry('負荷','強めに取り組んだぶん、体力と疲労の負担も大きくなっています。次の週は軽く整える選択も考えましょう。'));
      else if(load==='light')out.push(entry('負荷','軽めに動きを確かめました。伸びは控えめですが、体力を残して次の調整へつなぐ組み立てです。'));
    }
    const link=M.connection(s,key);if(link)out.push(entry('前の経験とのつながり',link.note));
    const surface=window.SurfaceObservations?.observe(s,window.SurfaceObservations.kinds[key]);if(surface)out.push(surface);
    if(['paired','rhythm','schooling'].includes(key))out.push(entry('位置取りの手がかり',s.fatigue>=35||s.energy<50?'今日は体調の影響もあるため、位置取りの新しい判断は保留です。疲れを抜いて、前に出すときと後ろで待つときの動きを比べましょう。':positionClue(s)));
    const trait=window.HorseTraits.trainingNote(s,key);if(trait)out.push(entry('この馬らしい動き',trait));
    return out;
  }
  function suitability(s,r,strategy){
    const M=window.Meadow,h=M.horse(s),fit=M.fit(s,r),past=s.outcomes.filter(e=>!e.skipped&&!e.legacy&&M.courses[e.race]?.surface===r.surface&&Math.abs(M.courses[e.race].distance-r.distance)<=200).length;
    const tentative=past<2?'まだ経験が少ない条件です。':'';
    if(r.surface==='障害')return s.jump<45?'飛越はまだ形を覚える段階です。踏切と着地後のリズムを練習で確かめたいところです。':tentative+'飛越の練習は実戦で試す段階です。今回だけで向き不向きを決めず、越えた後の走りも見ていきましょう。';
    if(['C','D'].includes(fit.distance))return tentative+(r.distance>h.range[1]?'この距離では最後まで余力を保てるかが課題になりそうです。短めの条件との比較も手がかりになります。':'追走の速さが課題になりそうです。もう少し長い距離で、リズムの違いも比べてみたいところです。');
    if(['C','D'].includes(fit.surface))return tentative+`${r.surface}では、力を走りへつなげるのに工夫が要りそうです。別の馬場での手応えとも比べましょう。`;
    return tentative+'距離や馬場には、持ち味を試せそうな手応えがあります。着順だけでなく、道中と最後の脚を見たい一戦です。';
  }
  function styleNote(s,strategy,observing=false){
    const h=window.MeadowHorses.horse(s),name=window.Meadow.strategies[strategy].name;
    const clear=observing&&s.energy>=50&&s.fatigue<35&&s.sharpness>=45;
    const past=s.outcomes.some(e=>!e.skipped&&!e.legacy&&e.strategy===strategy&&e.observations?.some(n=>n.topic==='出走時の状態'&&/体力を残して反応も整えられた状態|走るための体力と反応は整って/.test(n.text)));
    if(!clear&&!past)return strategy===h.temper?`${name}は、普段の様子から試してみたい作戦です。勝ちやすさは発馬や展開、当日の余力でも変わります。`:`${name}での手応えは、まだ見極めていません。スタミナやスピードの高さだけで脚質は決まりません。普段の位置取りの好みも手がかりにしてください。`;
    const awkward={front:'前を取りに行くと、自分のリズムを整えにくい様子でした。',steady:'前の馬の近くにとどまると、力をためるリズムをつくりにくい様子でした。',late:'中団で待ってから進出する切り替えに、戸惑いが残りました。',deep:'後ろで長く待つと、動き出しを合わせにくい様子でした。'};
    if(['C','D'].includes(h.styles[strategy]))return `${name}での実戦では、${awkward[strategy]}別の位置取りも比べたいところです。`;
    return `${name}での実戦には、リズムを保ちやすそうな手応えがありました。着順だけで適性を決めず、疲労や展開が違う日とも比べましょう。`;
  }
  function preparation(s,r,strategy){
    const ready=window.Meadow.raceState(s,r),today=window.Meadow.dated(s)&&r.date===s.day;
    const weights=window.Meadow.raceWeights(r),names=['スピード','スタミナ','パワー'];
    const demand=weights.map((v,i)=>({v,name:names[i]})).sort((a,b)=>b.v-a.v);
    const guide=`この条件では${demand[0].name}の比重が最も大きく、次に${demand[1].name}が生きます。`+(r.surface==='障害'?'飛越は障害を越えるときの減速を抑えます。':'発馬はスタート、コーナリングは曲がる動作と内への収まり、折り合いは道中の消耗、瞬発力は終盤の加速に効きます。')+'得意な作戦・馬場・距離は力の出しやすさを変えます。回り方の好みや特殊な動きは補助です。';
    return [entry('このレースで生きる能力',guide),entry('出走日の体調',raceCondition(ready)+(ready.fatigue>=35||ready.energy<50?(today?' 今日は開催日です。疲れを抜いてから走らせるなら、今回を見送って次の目標を選べます。':' 出走前に「放牧・休養」や「軽めのキャンター」を挟む余地を検討しましょう。'):'')),entry('普段の位置取り',positionClue(s)),entry('選んだ作戦',styleNote(s,strategy)),entry('距離と馬場',suitability(s,r,strategy)+(r.surface==='ダート'?' 砂への向き不向きと距離への向き不向きは別です。ダートが合っていても、それだけで芝より上の着順になるわけではありません。':''))];
  }
  function course(s,r){
    const p=window.MeadowHorses.horse(s).preferences,wet=/稍|重|不良/.test(r.going),turn=r.course.includes('左')?'左':r.course.includes('右')?'右':'';
    if(r.area==='海外')return p.travel===0?'長旅では普段のリズムを整えにくい面がありそうです。国内の走りと単純に比べず、遠征後の疲れにも目を向けましょう。':'海外では移動の負担も加わります。走りの手応えと、遠征後の回復を分けて見ていきたいところです。';
    if(/雨|雪/.test(r.weather)&&p.nature==='繊細')return '周囲の刺激を気にしやすい面があり、雨や雪は落ち着きを保つうえで気になる条件です。晴れた日の走りとも比べたいところです。';
    if(wet)return p.wet==='良馬場向き'?'水を含んだ走路では、普段の踏み込みを生かしにくそうです。乾いた馬場での動きも比較の手がかりになります。':p.wet==='道悪巧者'?'水を含んだ走路で踏ん張る動きを試せる条件です。道悪だけで決まるわけではないので、距離や疲労も併せて見ましょう。':'水を含んだ走路ですが、馬場への好みは大きく偏らない印象です。まずは余力や位置取りの違いも確かめたいところです。';
    if(r.surface==='障害')return '障害では飛越だけでなく、着地してから走りをつなぐことも大切です。平地の速さだけで向き不向きを決めないようにしましょう。';
    if(r.course.includes('直線'))return '曲がる動きが問われないコースです。発馬から追走、最後の加速までを一続きに見ていきたいところです。';
    if(p.turn!=='自在'&&turn)return p.turn===turn?`${turn}回りは、普段の身のこなしを試せそうな向きです。反対回りの走りも見比べると、輪郭が見えてきそうです。`:`${turn}回りでは、普段の動きと合わせるのに工夫が要りそうです。曲がる練習や反対回りでの手応えも参考にしましょう。`;
    if(p.room==='外で伸びる'&&r.fieldSize>=14)return '頭数が多く、窮屈な位置取りには気を配りたい条件です。進路が開いたときの走りを比較の手がかりにしましょう。';
    return window.RaceConditions.straight(r)>=410?'長い直線で、どこから脚を使うかを試せるコースです。最後の加速と、その前に残せた余力を併せて見たいところです。':'直線が短く、曲がりながら次の動きへつなぐことが大切なコースです。コーナーの練習も生かしたいところです。';
  }
  function preview(s,r,strategy){
    const ready=window.Meadow.raceState(s,r);
    const out=[entry('当日の調整の見立て',raceCondition(ready)),entry('成長の様子',development(ready)),entry('条件・作戦の見立て',suitability(ready,r,strategy)+' '+styleNote(ready,strategy)),entry('コース・天候の見立て',course(ready,r))];
    // A preview only summarizes observations already made, never the next race.
    if(window.SurfaceObservations&&['芝','ダート','障害'].includes(r.surface)){const v=SurfaceObservations.view(s,r.surface);out.push(entry(r.surface+'の見立て',v.label+'。'+v.text));}
    return out;
  }
  function runnerReview(res,n,r){
    const rank=res.runners.indexOf(n)+1,marks=res.marks;
    if(!marks?.length||n.path?.length!==marks.length)return n.trip?.length?n.trip.map(e=>e.text+'。').join(''):'この記録には区間ごとの走りが残っていません。';
    const at=i=>window.MeadowRacing.rankAt(res.runners,i,n.id),mid=Math.max(0,Math.floor(marks.length/2)-1),six=marks.indexOf(r.distance-600);
    let text=`道中の中盤では${at(mid)}番手。`;
    if(n.pacing?.held>.1)text+=`前半は脚をため、残り${Math.round((r.distance-n.pacing.moveAt)/50)*50}m付近から追い出しました。`;
    else if(n.pacing?.paceSetter)text+='前へ行く馬が少なく、自ら流れを作りました。';
    if(six>=0){const from=at(six),change=from-rank;text+=change>0?`残り600mの${from}番手から${change}頭をかわし、${rank}着へ。`:change<0?`残り600mでは${from}番手でしたが、最後は${rank}着。`:rank===1?'残り600mから先頭を守り切りました。':`残り600mから着順を保ち、${rank}着でゴール。`;}
    else text+=`${rank}着でゴールしました。`;
    if(r.surface!=='障害'&&six>=0){
      const own=n.path.at(-1)-n.path[six],faster=res.runners.filter(v=>v.path.at(-1)-v.path[six]<own).length;
      if(faster===0)text+='最後の600mは出走馬の中で最速でした。';
      else if(faster<3)text+='最後の600mは出走馬の中でも速い脚でした。';
    }
    if(n.losses&&r.surface!=='障害'&&!r.course.includes('直線')){
      if(n.losses.bend<=.1)text+='曲がる動作で目立つ減速はありませんでした。';
      if(n.losses.wide<=.75)text+='コーナーでは内寄りを使い、余分な距離を抑えました。';
    }
    return text+(n.trip?.length?n.trip.map(e=>e.text+'。').join(''):'目立つ不利や消耗の記録はありません。');
  }
  function race(s,r,strategy,res){
    const own=res.runners.find(n=>n.id===0),rank=res.runners.indexOf(own)+1;
    const out=[entry('実戦の走り',runnerReview(res,own,r)),entry('出走時の状態',raceCondition(s)),entry('条件・作戦の見立て',suitability(s,r,strategy).replace('見たい一戦です','比較して振り返りたいところです')+' '+styleNote(s,strategy,true)),entry('コース・天候の見立て',course(s,r))];
    const surface=window.SurfaceObservations?.observe(s,r.surface,'race');if(surface)out.push(surface);
    const p=window.HorseDevelopment?.phase(s);if(p&&p.form<.96)out.push(entry('年齢による変化',development(s)));
    if(res.traitNote)out.push(entry('この馬らしい動き',res.traitNote));
    const incident=[...(own.trip||[])].sort((a,b)=>b.seconds-a.seconds)[0];
    const follow={wide:'外側を通った分の距離の損がありました。曲がる技術による減速とは別です。枠順・前の馬との位置関係も記録で比べてください。',start:'発馬の反応に課題が出ました。次はゲート練習を挟み、出た後の位置取りも考えてみましょう。',traffic:'進路が詰まる場面がありました。今回の着順だけで力を決めつけず、頭数や作戦を変えたときの走りも比べましょう。',tiring:'終盤に余力が足りませんでした。距離を見直すか、持久力と折り合いを整えて再挑戦したいところです。',pace:'前半の競り合いで消耗しました。次は控える作戦や、道中で力まない練習も試せます。',bend:'コーナーを回るロスがありました。曲がる動きを磨くとともに、広いコースでの走りとも比べてみましょう。'};
    const next=s.fatigue>=35||s.energy<50?'出走時から余裕が少ない状態でした。まず休ませ、疲れが抜けたときの走りと比較したいところです。':s.sharpness>=45&&['C','D'].includes(window.MeadowHorses.horse(s).styles[strategy])?'今回の作戦ではリズムを保ちにくい手応えでした。'+positionClue(s):follow[incident?.kind]||(rank===1?'今回の条件と作戦で結果が出ました。まずはレース後の疲れを抜き、同じ条件でもう一度試すのもよさそうです。':rank<=3?'上位に届いた条件です。次走は疲れを抜いてから、今回の距離や作戦を手がかりに選びましょう。':'大きな不利が記録されていない場合は、条件や相手との力関係も見直したいところです。近い条件の別の一戦も比較になります。');
    out.push(entry('次走へ向けて',next));return out;
  }
  function caption(s){
    if(s.phase==='end')return '競走生活を終え、牧場でゆっくり過ごしています。歩みの記録には、現役時代の手応えが残っています。';
    if(s.fatigue>=35||s.energy<35)return condition(s);
    const last=s.journal.at(-1);
    return last?.type==='action'&&last.observations?.[0]?.text||condition(s);
  }
  window.HorseObservations={pick,condition,development,focus,positionClue,styleNote,preparation,stable,training,suitability,course,preview,runnerReview,race,caption};
})();
