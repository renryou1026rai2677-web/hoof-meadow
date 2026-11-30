(function archiveScreen(){
  'use strict';
  async function run(prepare,main){
    const nav=document.querySelector('nav'),wasHidden=nav.hidden;
    nav.hidden=true;
    const progress=(done,total,detail)=>{
      main.innerHTML='<section class="panel list-panel loading-program" role="status"><h1>世代の番組を準備しています</h1><p id="program-progress"></p><p id="program-detail"></p><small>初回は少し時間がかかります。愛馬の記録はそのままです。</small></section>';
      main.querySelector('#program-progress').textContent='新馬戦から古馬のレースまで、'+done+' / '+total+'年分';
      main.querySelector('#program-detail').textContent=detail?detail.year+'年の番組 '+detail.doneParts+' / '+detail.totalParts+(detail.retryAttempt?' · 通信を再試行中（'+detail.retryAttempt+'/3）':''):'';
    };
    while(true){
      try{progress(0,0);await prepare(progress);nav.hidden=wasHidden;return;}
      catch(error){
        main.innerHTML='<section class="panel list-panel loading-program" role="alert"><h1>番組の読み込みが止まりました</h1><p id="program-error"></p><p>愛馬と歴代の記録は保持しています。読み込めた分はそのままに、続きから再開できます。</p><p><button class="primary" id="retry-program" type="button">読み込みを再開</button></p><small id="program-code"></small></section>';
        main.querySelector('#program-error').textContent=(error.year?error.year+'年：':'')+(error.code?error.message:'番組の準備中に問題が起きました。ページを開き直してお試しください。');
        main.querySelector('#program-code').textContent='確認コード：'+(error.code||'STARTUP')+(error.part?' / '+error.part:'')+(error.diagnostic?' / '+error.diagnostic:'');
        await new Promise(resolve=>{main.querySelector('#retry-program').onclick=event=>{event.currentTarget.disabled=true;resolve();};});
      }
    }
  }
  window.RacingArchiveScreen={run};
})();
