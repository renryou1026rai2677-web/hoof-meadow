(() => {
  'use strict';

  // Venue, date, grade and turf distance are taken from each race's 2025 JRA result.
  // Opponent strength and the favored tactic are game settings.
  const jra = 'https://www.jra.go.jp/';
  const g1Result = key => `datafile/seiseki/g1/${key}/result/${key}2025.html`;
  const gradedResult = number => `datafile/seiseki/replay/2025/${number}.html`;
  const raceCard = code => `JRADB/accessS.html?CNAME=${code}`;

  function course(name, venue, day, grade, distance, level, pace, resultPath) {
    return { name, venue, day, grade, distance, level, pace, url: jra + resultPath };
  }

  const courses = {
    debutTokyo:   course('メイクデビュー東京', '東京', '6月7日', '新馬', 1600, 47, 'late', raceCard('pw01sde0105202503010520250607%2F59')),
    debutHakodate: course('メイクデビュー函館', '函館', '6月14日', '新馬', 1000, 45, 'front', raceCard('pw01sde0102202501010520250614%2F3C')),
    debutHanshin: course('メイクデビュー阪神', '阪神', '6月14日', '新馬', 1200, 46, 'steady', raceCard('pw01sde0109202503030520250614%2F8A')),
    maidenHakodate: course('2歳未勝利', '函館', '7月20日', '未勝利', 1200, 44, 'front', raceCard('pw01sde1002202501120120250720%2FAB')),
    hakodate: course('函館2歳ステークス', '函館', '7月20日', 'GⅢ', 1200, 57, 'front', gradedResult('064')),
    niigata: course('新潟2歳ステークス', '新潟', '8月24日', 'GⅢ', 1600, 58, 'late', gradedResult('075')),
    saudi: course('サウジアラビアロイヤルカップ', '東京', '10月11日', 'GⅢ', 1600, 60, 'late', gradedResult('092')),
    maidenFukushima: course('2歳未勝利', '福島', '11月15日', '未勝利', 1200, 46, 'front', raceCard('pw01sde1003202503030420251115%2F66')),
    fukushima: course('福島2歳ステークス', '福島', '11月16日', 'OP', 1200, 56, 'front', raceCard('pw01sde1003202503040920251116%2F1F')),
    tosports: course('東京スポーツ杯2歳ステークス', '東京', '11月24日', 'GⅡ', 1800, 62, 'steady', gradedResult('106')),
    kyotoJuvenile: course('ラジオNIKKEI杯京都2歳ステークス', '京都', '11月29日', 'GⅢ', 2000, 60, 'steady', gradedResult('107')),
    maidenNakayama: course('2歳未勝利', '中山', '12月21日', '未勝利', 1600, 48, 'steady', raceCard('pw01sde0106202505060720251221%2F20')),
    asahi: course('朝日杯フューチュリティステークス', '阪神', '12月21日', 'GⅠ', 1600, 66, 'late', g1Result('afs')),
    hopeful: course('ホープフルステークス', '中山', '12月27日', 'GⅠ', 2000, 67, 'steady', g1Result('hopeful')),

    falcon: course('ファルコンステークス', '中京', '3月22日', 'GⅢ', 1400, 66, 'front', raceCard('pw01sde1007202502031120250322%2F91')),
    maidenSpring3: course('3歳未勝利', '中山', '4月20日', '未勝利', 2000, 50, 'steady', raceCard('pw01sde1006202503080420250420%2F85')),
    satsuki: course('皐月賞', '中山', '4月20日', 'GⅠ', 2000, 76, 'steady', g1Result('satsuki')),
    nhkMile: course('NHKマイルカップ', '東京', '5月11日', 'GⅠ', 1600, 75, 'late', g1Result('nmc')),
    aoi: course('葵ステークス', '京都', '5月31日', 'GⅢ', 1200, 68, 'front', gradedResult('053')),
    maidenSummer3: course('3歳未勝利', '東京', '6月1日', '未勝利', 1600, 51, 'late', raceCard('pw01sde1005202502120420250601%2F67')),
    derby: course('日本ダービー', '東京', '6月1日', 'GⅠ', 2400, 78, 'late', g1Result('derby')),
    kikka: course('菊花賞', '京都', '10月26日', 'GⅠ', 3000, 78, 'steady', g1Result('kikka')),

    takamatsu: course('高松宮記念', '中京', '3月30日', 'GⅠ', 1200, 82, 'late', g1Result('takamatsu')),
    derbyCT: course('ダービー卿チャレンジトロフィー', '中山', '4月5日', 'GⅢ', 1600, 71, 'late', gradedResult('037')),
    osaka: course('大阪杯', '阪神', '4月6日', 'GⅠ', 2000, 83, 'steady', g1Result('osaka')),
    ioji: course('医王寺特別', '福島', '4月20日', '1勝', 1200, 55, 'front', raceCard('pw01sde0103202501040920250420%2F23')),
    tennoSpring: course('天皇賞（春）', '京都', '5月4日', 'GⅠ', 3200, 84, 'steady', g1Result('haruten')),
    yasuda: course('安田記念', '東京', '6月8日', 'GⅠ', 1600, 82, 'late', g1Result('yasuda')),
    hakodateSprint: course('函館スプリントステークス', '函館', '6月14日', 'GⅢ', 1200, 70, 'front', gradedResult('056')),
    yakumo: course('八雲特別', '函館', '6月15日', '1勝', 1800, 56, 'steady', raceCard('pw01sde0102202501020920250615%2F40')),
    takarazuka: course('宝塚記念', '阪神', '6月15日', 'GⅠ', 2200, 83, 'front', g1Result('takara')),
    keiseiAutumn: course('京成杯オータムハンデキャップ', '中山', '9月6日', 'GⅢ', 1600, 71, 'late', gradedResult('079')),
    sprinters: course('スプリンターズステークス', '中山', '9月28日', 'GⅠ', 1200, 81, 'front', g1Result('sprint')),
    nakayamaOneWin: course('中山7R・3歳以上1勝クラス', '中山', '9月28日', '1勝', 1600, 56, 'late', raceCard('pw01sde0106202504090720250928%2FB8')),
    tennoAutumn: course('天皇賞（秋）', '東京', '11月2日', 'GⅠ', 2000, 83, 'late', g1Result('akiten')),
    mileCS: course('マイルチャンピオンシップ', '京都', '11月23日', 'GⅠ', 1600, 82, 'late', g1Result('mile')),
    japanCup: course('ジャパンカップ', '東京', '11月30日', 'GⅠ', 2400, 85, 'late', g1Result('jc')),
    sakae: course('栄特別', '中京', '12月7日', '1勝', 2200, 57, 'steady', raceCard('pw01sde1007202505021220251207%2F00')),
    chunichi: course('中日新聞杯', '中京', '12月13日', 'GⅢ', 2000, 72, 'steady', gradedResult('111')),
    hanshinCup: course('阪神カップ', '阪神', '12月27日', 'GⅡ', 1400, 77, 'front', gradedResult('114')),
    arima: course('有馬記念', '中山', '12月28日', 'GⅠ', 2500, 84, 'steady', g1Result('arima')),
  };

  const juvenile = [
    { label: '夏のデビュー', options: ['debutTokyo', 'debutHakodate', 'debutHanshin'] },
    { label: '夏の2歳戦', options: ['maidenHakodate', 'hakodate', 'niigata'] },
    { label: '秋の2歳戦', options: ['saudi', 'maidenFukushima', 'fukushima', 'tosports'] },
    { label: '暮れの2歳戦', options: ['kyotoJuvenile', 'maidenNakayama', 'asahi', 'hopeful'] },
  ];
  const threeYearOld = [
    { label: '春の3歳戦', options: ['falcon', 'maidenSpring3', 'satsuki', 'nhkMile'] },
    { label: '初夏の3歳戦', options: ['aoi', 'maidenSummer3', 'derby'] },
    { label: '秋競馬', options: ['keiseiAutumn', 'nakayamaOneWin', 'sprinters', 'kikka', 'mileCS'] },
    { label: '年末の大舞台', options: ['sakae', 'chunichi', 'hanshinCup', 'arima'] },
  ];
  const older = [
    { label: '春の古馬戦', options: ['takamatsu', 'derbyCT', 'osaka', 'ioji', 'tennoSpring'] },
    { label: '初夏の競馬', options: ['yasuda', 'hakodateSprint', 'yakumo', 'takarazuka'] },
    { label: '秋競馬', options: ['keiseiAutumn', 'nakayamaOneWin', 'sprinters', 'tennoAutumn', 'mileCS'] },
    { label: '年末の大舞台', options: ['japanCup', 'sakae', 'chunichi', 'hanshinCup', 'arima'] },
  ];
  const seasons = { 2: juvenile, 3: threeYearOld, 4: older, 5: older, 6: older };

  function stageFor(age, part) {
    return seasons[age]?.[part];
  }

  function stagesFor(age) {
    return seasons[age]?.length ?? 0;
  }

  window.RacingCalendar = { courses, stageFor, stagesFor };
})();
