(function courseView(){
  'use strict';
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const layout=r=>window.RaceConditions.layout(r);
  function path(points,close=false){return points.map((p,i)=>(i?'L':'M')+p.x.toFixed(1)+','+p.y.toFixed(1)).join(' ')+(close?'Z':'');}
  function create(track,r,horses,obstacles){
    const course=layout(r),svg=track.querySelector('.course-scene'),mini=track.parentElement.querySelector('.course-map');
    svg.innerHTML='<path class="course-ground"/><path class="course-shade"/><path class="course-inner"/><path class="course-outer"/><path class="rail-posts"/><path class="finish-line"/><g class="course-fences"></g>';
    const nodes=Object.fromEntries(['ground','shade','inner','outer','fences'].map(k=>[k,svg.querySelector('.course-'+k)]));
    const posts=svg.querySelector('.rail-posts'),finish=svg.querySelector('.finish-line');
    const miniPoint=m=>{
      const p=course.point(m,12);
      if(course.direct)return{x:18+204*clamp(m/r.distance,0,1),y:45};
      return{x:120+p.x/(course.stretch/2+course.radius+45)*100,y:46+p.y/(course.radius+45)*29};
    };
    const end=miniPoint(r.distance),start=miniPoint(0),count=course.direct?1:160;
    const loop=Array.from({length:count+1},(_,i)=>miniPoint(course.direct?r.distance*i:(r.distance-course.home)+course.lap*i/count));
    mini.innerHTML=`<path class="mini-rail" d="${path(loop)}"/><path class="mini-start" d="M${start.x},${start.y-7}v14"/><path class="mini-finish" d="M${end.x},${end.y-7}v14"/><text x="${end.x}" y="${end.y+17}" text-anchor="middle">G</text>${horses.map(h=>`<circle r="${h.id===0?4.3:2.5}" class="${h.id===0?'mini-own':'mini-rival'}"/>`).join('')}`;
    const dots=[...mini.querySelectorAll('circle')];
    const fenceNodes=obstacles.map(f=>{
      const g=document.createElementNS('http://www.w3.org/2000/svg','g');
      g.setAttribute('class',f.kind.includes('竹')?'scene-fence bamboo':'scene-fence hedge');
      g.innerHTML='<path class="fence-shadow"/><path class="fence-face"/><text></text>';
      g.querySelector('text').textContent=f.kind;nodes.fences.append(g);return g;
    });
    let origin,scale=4,mode='close',focusDistance=0;
    function project(m,lane=0){
      const p=course.point(m,lane),dx=p.x-origin.x,dy=p.y-origin.y;
      return {x:(mode==='close'?590:730)+(dx*origin.tx+dy*origin.ty)*scale,
        y:250+(dx*origin.nx+dy*origin.ny)*scale*.8,
        angle:Math.atan2((p.tx*origin.nx+p.ty*origin.ny)*.8,p.tx*origin.tx+p.ty*origin.ty)*180/Math.PI};
    }
    function frame(racers,lead,rear){
      const own=racers.find(h=>h.n.id===0);
      focusDistance=mode==='close'&&own?own.pos:lead;
      origin=course.point(focusDistance);
      scale=mode==='close'?7.2:640/Math.max(130,(lead-rear)*1.45+38);
      const a=focusDistance-900/scale-50,b=focusDistance+600/scale+50;
      const samples=Array.from({length:75},(_,i)=>a+(b-a)*i/74);
      const inner=samples.map(m=>project(m,-2)),outer=samples.map(m=>project(m,34));
      nodes.ground.setAttribute('d',path([...inner,...outer.slice().reverse()],true));
      nodes.shade.setAttribute('d',path([...samples.map(m=>project(m,16)),...outer.slice().reverse()],true));
      nodes.inner.setAttribute('d',path(inner));nodes.outer.setAttribute('d',path(outer));
      let ticks='';
      for(let m=Math.ceil(a/14)*14;m<b;m+=14){const p=project(m,-2);ticks+=`M${p.x.toFixed(1)},${p.y.toFixed(1)}v-9 `;}
      posts.setAttribute('d',ticks);
      const p=project(r.distance,-2),q=project(r.distance,34);
      finish.setAttribute('d',focusDistance>r.distance-300&&focusDistance<r.distance+120?path([p,q]):'');
      for(let i=0;i<obstacles.length;i++){
        const f=obstacles[i],g=fenceNodes[i],visible=f.m>a&&f.m<b;
        g.style.display=visible?'':'none';if(!visible)continue;
        const p=project(f.m,-1),q=project(f.m,33),height=f.kind.startsWith('大')?26:19;
        g.querySelector('.fence-shadow').setAttribute('d',path([p,q]));
        g.querySelector('.fence-face').setAttribute('d',path([{x:p.x,y:p.y-height},{x:q.x,y:q.y-height},q,p],true));
        const text=g.querySelector('text');text.setAttribute('x',p.x);text.setAttribute('y',p.y-height-8);
      }
      racers.forEach((h,i)=>{const p=miniPoint(Math.min(r.distance,h.pos));dots[i].setAttribute('cx',p.x);dots[i].setAttribute('cy',p.y);});
      const ownIndex=horses.findIndex(h=>h.id===0);if(ownIndex>=0)mini.append(dots[ownIndex]);
      return project;
    }
    return {course,frame,setMode:value=>{mode=value;},get focusDistance(){return focusDistance;}};
  }
  window.RaceCourse={layout,create};
})();
