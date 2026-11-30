(() => {
  'use strict';
  // Permanent gains use these base values before age, fatigue, repetition and remaining potential.
  const lessons={
    rhythm:{name:'折り合い練習',group:'実戦練習',icon:'horse',color:'lilac',summary:'抑える合図を覚え、道中の消耗を減らす',gains:{composure:6.8,stamina:1.5,bond:2,energy:-9,sharpness:5,fatigue:0},scene:'先導馬の後ろで速さを変え、手綱を緩めても同じリズムを保ちます。前へ行きたがる馬や長距離戦で、折り合いが脚を残す助けになります。',after:'前の馬が動いても、手綱の合図を待てる時間が長くなった。'},
    bends:{name:'コーナー練習',group:'実戦練習',icon:'shoe',color:'green',summary:'手前の替え方を磨き、曲がるロスを減らす',gains:{balance:6.5,power:1.8,speed:0.5,energy:-12,sharpness:7,fatigue:1},scene:'左右のコーナーで重心と手前を合わせます。コーナリングは小回りや多くのコーナーを通る競走で効きます。',after:'カーブの出口で外へ膨らまず、次の一歩が前へ向いた。'},
    finishwork:{name:'終い重点',group:'仕上げ',icon:'bolt',color:'blue',summary:'最後だけ加速し、直線の瞬発力を磨く',gains:{burst:6.5,speed:2,energy:-14,sharpness:13,fatigue:3},scene:'前半は余力を残し、最後の区間だけ鋭く加速します。折り合い練習や併せ馬の次に行うと、合図に反応する練習がつながります。',after:'前半の余力を、最後の数完歩で伸びに変えた。'},
    interval:{name:'インターバル走',group:'コース調教',icon:'heart',color:'peach',summary:'持久力・折り合い・加速をまとめて鍛える',gains:{stamina:5,composure:2.8,burst:1,energy:-20,sharpness:8,fatigue:5},scene:'速い区間と息を整える区間を交互に走ります。持久力とリズムを鍛えますが、負荷が高いので疲れの少ない週に。',after:'ひと息入れると呼吸が戻り、もう一度同じリズムで走れた。'},
    longhill:{name:'長い坂の乗り込み',group:'コース調教',icon:'hill',color:'green',summary:'重い負荷で脚力・持久力をまとめて鍛える',gains:{power:4.4,stamina:4.2,balance:1.6,energy:-24,sharpness:5,fatigue:7},scene:'長い坂を何本かゆっくり登り、後ろ脚と体幹を鍛えます。基礎づくりに向きますが、次の週は疲労を抜く余地を残しましょう。',after:'坂の上まで腰を支えた。厩舎ではじっくり体をほぐした。'},
    canter:{name:'軽めのキャンター',group:'仕上げ',icon:'leaf',color:'green',fixedLoad:true,summary:'強い調教の翌週に疲れを抜き動きを整える',gains:{balance:1.4,stamina:0.6,energy:6,sharpness:6,fatigue:-9},scene:'軽いキャンターで体をほぐし、調教で覚えたリズムを確かめます。直前の週に強い負荷をかけていれば、仕上がりをさらに整えます。',after:'無理に速めず、一完歩ずつ動きを整えて戻ってきた。'},
    schooling:{name:'パドック慣らし',group:'仕上げ',icon:'flower',color:'lilac',fixedLoad:true,summary:'周囲の音に慣れ、落ち着きと体力を戻す',gains:{composure:2.6,bond:3,energy:9,sharpness:3,fatigue:-5},scene:'人の動きや物音のある場所をゆっくり歩きます。気が散りやすい馬の折り合いを育てながら、体力も少し回復します。',after:'物音に耳を向けても、歩くリズムを崩さず周回できた。'},
    turf:{name:'芝の追い切り',group:'コース調教',icon:'turf',color:'blue',summary:'速さを中心に、瞬発力と仕上がりも磨く',gains:{speed:5.6,power:1,burst:1,energy:-16,sharpness:16,fatigue:2},scene:'芝の直線を速いラップで駆け抜けます。速さと、レースに向けた仕上がりを重視します。',after:'手前を替えると、軽い脚さばきで直線を抜けていった。'},
    hill:{name:'坂路調教',group:'コース調教',icon:'hill',color:'green',summary:'坂を上って脚力と持久力を養う',gains:{power:4.5,stamina:3,balance:0.8,energy:-20,sharpness:12,fatigue:4},scene:'上り坂を同じリズムで登ります。大きな負荷をかけてパワーとスタミナを伸ばします。',after:'一完歩ずつ、しっかりと地面を蹴って坂を上った。'},
    wood:{name:'ウッドで長め',group:'コース調教',icon:'leaf',color:'green',summary:'持久力を伸ばし、折り合いも身につける',gains:{stamina:5.6,speed:0.8,composure:1.2,energy:-15,sharpness:7,fatigue:2},scene:'ウッドチップのコースで長めに乗り込みます。最後まで同じフォームで走る持久力を育てます。',after:'長い距離を走り切っても、呼吸のリズムが乱れなかった。'},
    sand:{name:'ダート調教',group:'コース調教',icon:'power',color:'peach',summary:'砂を踏み込み、パワーと体のバランスを鍛える',gains:{power:5.5,speed:1.2,balance:1,energy:-17,sharpness:10,fatigue:3},scene:'砂の上で深く踏み込む練習です。推進力を鍛え、パワーが問われるダート戦に備えます。',after:'砂を巻き上げて加速する姿に、力強さが加わった。'},
    gates:{name:'ゲート練習',group:'実戦練習',icon:'flag',color:'blue',summary:'発馬を磨き、出遅れを抑える',gains:{gate:7,speed:0.5,bond:1.8,energy:-8,sharpness:6,fatigue:0},scene:'枠入りから飛び出しまでを繰り返します。発馬が高いほど序盤が安定し、とくに短距離戦で差が出ます。',after:'扉が開く音に合わせ、一歩目がすっと前へ出た。'},
    jumpwork:{name:'飛越練習',group:'実戦練習',icon:'hill',color:'green',summary:'踏切を合わせて障害に備える',gains:{jump:6.4,power:1.8,balance:0.8,energy:-14,sharpness:8,fatigue:2},scene:'低い障害から踏切と着地を繰り返します。飛越は障害戦での走力に直接効きます。',after:'歩幅を合わせ、落ち着いて障害を飛び越えた。'},
    paired:{name:'併せ馬',group:'実戦練習',icon:'horse',color:'blue',summary:'並走で速さ・加速・騎手との連携を磨く',gains:{speed:3.2,power:2,composure:1,burst:1.4,bond:3.2,energy:-15,sharpness:12,fatigue:3},scene:'隣を走る馬と脚を合わせ、騎手の合図で加速します。実戦に近い形で速さと信頼度を養います。',after:'相手の肩に並ぶと、騎手の合図でもうひと伸びした。'},
    pool:{fixedLoad:true,name:'プール調教',group:'ケア・回復',icon:'leaf',color:'blue',summary:'疲労を軽くしながら心肺を鍛える',gains:{stamina:3.3,energy:-6,fatigue:-7,sharpness:1},scene:'プールをゆっくり泳ぎ、スタミナを養います。脚への負荷を抑えながら疲労を軽くできます。',after:'水しぶきの間から、ゆったりとした息づかいが聞こえた。'},
    care:{fixedLoad:true,name:'ブラッシング',group:'ケア・回復',icon:'brush',color:'peach',summary:'手入れで信頼度と体力を回復',gains:{bond:6.5,energy:12,sharpness:3,fatigue:-6},scene:'毛並みに沿って手入れをします。信頼度が高い馬は、レースで作戦の合図に応えやすくなります。',after:'ブラシを止めると、もっと、と言うように鼻先を寄せてきた。'},
    rest:{fixedLoad:true,name:'放牧・休養',group:'ケア・回復',icon:'pasture',color:'lilac',summary:'牧草地で体力を戻し疲労を抜く',gains:{energy:34,bond:1.5,sharpness:-7,fatigue:-14},scene:'放牧地で一週間を過ごします。仕上がりは少し下がり、体力と疲労が回復します。',after:'草の上でひと転がりして、軽い足取りで戻ってきた。'}
  };
  window.MeadowLessons=lessons;
})();
