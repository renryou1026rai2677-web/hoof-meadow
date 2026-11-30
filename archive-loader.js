(function archiveLoader(){
  'use strict';
  const manifest=window.RacingArchiveManifest,loaded=new Set(),pending=new Map();
  const completeParts=new Set(),completeRaces=new Set(),waiters=[];
  const pendingHorseParts=new Map(),completeHorseParts=new Set(),identityAliases=new Map(manifest?.identityAliases||[]);
  const validHorse=h=>Array.isArray(h)&&typeof h[0]==='string'&&h[0].length>0&&Number.isInteger(h[1]);
  let requests=0;
  function yearsFor(s,wholeCareer=true){
    if(!s||!Number.isInteger(s.era)||s.era<1970||s.era>2021)return [];
    if(wholeCareer)return Array.from({length:5},(_,i)=>s.era+i);
    if(s.schedule===1)return [...new Set([Number(s.day?.slice(0,4)),...(s.outcomes||[]).filter(r=>!r.skipped).map(r=>Number(r.date?.slice(0,4)))])].filter(y=>y>=s.era&&y<=s.era+4);
    const stages=[Math.floor((Math.max(1,Math.min(60,s.turn||1))-1)/3),s.wish?.index];
    if(Array.isArray(s.outcomes))s.outcomes.slice(0,20).forEach((r,i)=>{if(r&&!r.skipped)stages.push(i);});
    return [...new Set(stages.filter(i=>Number.isInteger(i)&&i>=0&&i<20).map(i=>s.era+Math.floor(i/4)))];
  }
  function problem(code,year,part,detail){
    const error=new Error(detail);
    Object.assign(error,{code,year,part:part?.path});
    return error;
  }
  async function withConnection(action){
    if(requests>=2)await new Promise(resolve=>waiters.push(resolve));
    else requests++;
    try{return await action();}
    finally{if(waiters.length)waiters.shift()();else requests--;}
  }
  function validate(rows,year,part){
    const valid=part.kind==='horses'?validHorse:r=>Array.isArray(r)&&typeof r[1]==='string'&&Number(r[1].slice(0,4))===year&&Array.isArray(r[20]);
    if(!Array.isArray(rows)||rows.length!==part.count||!rows.every(valid))
      throw problem('DATA',year,part,'届いた番組データを確認できませんでした。');
    return rows;
  }
  async function getRows(year,part,onRetry){
    const embedded=part.kind==='horses'?window.EmbeddedRacingHorseParts?.[part.path]:window.EmbeddedRacingArchive?.[year];
    if(embedded){
      try{
        const bytes=Uint8Array.from(atob(embedded),c=>c.charCodeAt(0));
        const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        return validate(JSON.parse(await new Response(stream).text()),year,part);
      }catch(error){throw error.code?error:problem('LOCAL',year,part,'保存版の番組を展開できませんでした。公開版でお試しください。');}
    }
    for(let attempt=1;attempt<=3;attempt++){
      try{
        return await withConnection(async()=>{
          const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),45000);
          try{
            const response=await fetch('./archive/'+part.path+'?v='+part.sha256,{signal:controller.signal,cache:attempt>1?'reload':'default'});
            if(!response.ok)throw problem('HTTP_'+response.status,year,part,'番組の配信先が応答できませんでした（'+response.status+'）。');
            let rows;
            try{rows=await response.json();}
            catch(error){if(error.name==='AbortError'||controller.signal.aborted)throw error;throw problem('DATA',year,part,'番組データを最後まで読み取れませんでした。');}
            return validate(rows,year,part);
          }catch(error){
            if(error.code&&typeof error.code==='string')throw error;
            throw problem(controller.signal.aborted?'TIMEOUT':'NETWORK',year,part,controller.signal.aborted?'番組の取得に時間がかかっています。':'番組を取得する通信が途切れました。');
          }finally{clearTimeout(timeout);}
        });
      }catch(error){
        if(attempt===3||/^HTTP_4/.test(error.code)&&!['HTTP_408','HTTP_429'].includes(error.code))throw error;
        onRetry(attempt+1);
        await new Promise(resolve=>setTimeout(resolve,attempt*600));
      }
    }
  }
  function partsFor(year){
    return !window.EmbeddedRacingArchive?.[year]&&manifest.partsByYear?.[year]||[{path:year+'.json',count:manifest.countsByYear[year],sha256:manifest.sha256ByYear?.[year]||manifest.schema}];
  }
  async function ensureHorses(rows,year,onRetry){
    const horses=window.HistoricalRacing?.horses;
    if(!horses)throw problem('HORSE_BASE',year,null,'馬の基本情報を準備できませんでした。ページを開き直してお試しください。');
    const needed=new Set(),parts=new Set();
    for(const row of rows)for(const entry of row[20]){
      needed.add(entry[0]);needed.add(identityAliases.get(entry[0])??entry[0]);
    }
    for(const id of needed){
      if(validHorse(horses[id]))continue;
      const part=manifest.horseParts?.find(p=>id>=p.offset&&id<p.offset+p.count);
      if(!Number.isInteger(id)||!part)throw problem('HORSE_ID',year,null,'出走馬の情報を確認できませんでした（'+id+'）。');
      parts.add(part);
    }
    for(const part of parts){
      if(completeHorseParts.has(part.path))continue;
      if(!pendingHorseParts.has(part.path)){
        const pending=(async()=>{
          const names=await getRows(year,part,onRetry);
          // Validate the complete piece before changing any existing identity.
          for(let i=0;i<names.length;i++){
            const previous=horses[part.offset+i];
            if(validHorse(previous)&&(previous[0]!==names[i][0]||previous[1]!==names[i][1]))
              throw problem('HORSE_VERSION',year,part,'馬の情報の更新がそろっていません。ページを開き直してお試しください。');
          }
          for(let i=0;i<names.length;i++)horses[part.offset+i]=names[i];
          completeHorseParts.add(part.path);
        })();
        pendingHorseParts.set(part.path,pending);
      }
      const pending=pendingHorseParts.get(part.path);
      try{await pending;}finally{if(pendingHorseParts.get(part.path)===pending)pendingHorseParts.delete(part.path);}
    }
    for(const id of needed)if(!validHorse(horses[id]))throw problem('HORSE_ID',year,null,'出走馬の情報がまだそろっていません（'+id+'）。');
  }
  async function loadYear(year,onlyIds=null,onProgress=()=>{}){
    if(!manifest?.countsByYear[year]||loaded.has(year))return;
    if(pending.has(year)){
      await pending.get(year);
      if(loaded.has(year))return;
      return loadYear(year,onlyIds,onProgress);
    }
    const promise=(async()=>{
      const wanted=onlyIds?new Set([...onlyIds].filter(id=>!completeRaces.has(id))):null;
      if(wanted&&!wanted.size)return;
      const parts=partsFor(year).filter(part=>!wanted||!part.firstId||[...wanted].some(id=>id.slice(1)>=part.firstId&&id.slice(1)<=part.lastId));
      let done=0;
      const report=retryAttempt=>onProgress({year,doneParts:done,totalParts:parts.length,retryAttempt});
      report();
      // Finish in-flight requests, but stop scheduling after a failure.
      // Registered pieces survive retry, including a partial year's pieces.
      let nextPart=0,failure;
      const register=async part=>{
        const key=year+'/'+part.path+'@'+part.sha256;
        if(!completeParts.has(key)){
          const rows=await getRows(year,part,report);
          const selected=wanted?rows.filter(r=>wanted.has('h'+r[0])):rows;
          await ensureHorses(selected,year,report);
          try{if(selected.length)window.RaceHistory.ingest(selected);}
          catch(cause){
            const error=problem('REGISTER_'+(cause.name||'Error'),year,part,'番組をゲームに反映できませんでした。');
            error.diagnostic=String(cause.message||'').slice(0,180);throw error;
          }
          if(!wanted)completeParts.add(key);
          for(const row of selected)completeRaces.add('h'+row[0]);
        }
        done++;report();
      };
      const worker=async()=>{
        while(!failure&&nextPart<parts.length){
          const part=parts[nextPart++];
          try{await register(part);}catch(error){failure||=error;}
        }
      };
      await Promise.all([worker(),worker()]);
      if(failure)throw failure;
      if(!onlyIds)loaded.add(year);
    })();
    pending.set(year,promise);
    try{await promise;}finally{pending.delete(year);}
  }
  async function prepare(current,albums=[],onProgress=()=>{}){
    const complete=new Set(yearsFor(current)),archived=new Map();
    for(const horse of albums){
      if(!Array.isArray(horse?.outcomes))continue;
      for(const result of horse.outcomes.slice(0,2000)){
        const id=result?.race;
        if(typeof id!=='string'||!/^h\d{12}$/.test(id))continue;
        const year=Number(id.slice(1,5));
        if(!archived.has(year))archived.set(year,new Set());
        archived.get(year).add(id);
      }
    }
    const years=[...new Set([...complete,...archived.keys()])].filter(y=>manifest?.countsByYear[y]&&!loaded.has(y)).sort((a,b)=>a-b);
    let completed=0;
    onProgress(completed,years.length);
    for(const year of years){
      await loadYear(year,complete.has(year)?null:archived.get(year),detail=>onProgress(completed,years.length,detail));
      onProgress(++completed,years.length);
    }
  }
  window.RacingArchive={prepare,loadYear,yearsFor,loaded};
})();
