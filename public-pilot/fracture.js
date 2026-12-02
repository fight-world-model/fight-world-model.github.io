/* Irregular impact glass: dense core, sparse long splinters and fine forks.
 * The hidden facet mesh is used for motion only, never outlined as a grid. */
window.makeFracture = function(width, height, origin, portrait = null) {
  let seed = 60217;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const { x: cx, y: cy } = origin;
  const extent = Math.hypot(width, height) * 1.35;
  const unit = Math.max(.65, Math.min(width, height) / 800);
  // Unequal angular gaps leave broad quiet areas between a few crack bundles.
  const angles = [-3.06,-2.83,-2.39,-2.12,-1.99,-1.78,-1.43,-.94,-.47,-.12,.39,.86,1.21,1.67,2.18,2.71];
  const radii = [0, 19*unit, 54*unit, 132*unit, 330*unit, extent];
  const count = angles.length;
  const spokes = angles.map((angle, index) => {
    let previous = 0;
    return radii.map((radius, level) => {
      const r = level === 0 ? 0 : Math.max(previous + 8*unit, radius*(level === 5 ? 1 : .57+random()*.94));
      previous = r;
      const bend = level === 0 ? 0 : (random()-.5)*(.08+level*.018);
      return { x:cx+Math.cos(angle+bend)*r, y:cy+Math.sin(angle+bend)*r };
    });
  });
  if(portrait){
    const at=(x,y)=>({x:portrait.left+x*portrait.width,y:portrait.top+y*portrait.height});
    // Two continuous rays pass beside the eye and across the upper cheek.
    // They share vertices with the optical panes: no face-shaped exclusion mask.
    spokes[7][3]=at(.40,.36);
    spokes[7][4]=at(.51,.17);
    const a=spokes[7][4],b=spokes[7][3],length=Math.hypot(a.x-b.x,a.y-b.y);
    spokes[7][5]={x:a.x+(a.x-b.x)/length*extent,y:a.y+(a.y-b.y)/length*extent};
    spokes[8][3]=at(.43,.40);
    spokes[8][4]=at(.61,.34);
    spokes[8][5]={x:width*1.5,y:portrait.top+portrait.height*.28};
  }
  const cracks = [];
  function crack(points, weight=1, brightness=.5) {
    const detailed = [points[0]];
    for(let i=1;i<points.length;i++) {
      const a=points[i-1], b=points[i], dx=b.x-a.x, dy=b.y-a.y, length=Math.hypot(dx,dy);
      const cuts=Math.max(1,Math.ceil(length/(40+random()*65)));
      for(let j=1;j<=cuts;j++) {
        const f=j/cuts, kink=j===cuts?0:(random()-.5)*Math.min(7*unit,length*.035);
        detailed.push({x:a.x+dx*f-dy/length*kink,y:a.y+dy*f+dx/length*kink});
      }
    }
    const glints=[];
    for(let i=1;i<detailed.length;i++) {
      if(random()>.49)continue;
      const a=detailed[i-1],b=detailed[i],length=Math.hypot(b.x-a.x,b.y-a.y);
      const f=random()*.76, end=Math.min(1,f+(2+random()*14)*unit/length);
      glints.push([{x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f},{x:a.x+(b.x-a.x)*end,y:a.y+(b.y-a.y)*end}]);
    }
    cracks.push({points:detailed,weight,brightness,glints});
  }
  spokes.forEach((points,i) => {
    const terminal=[0,3,5,7,8,10,13,15].includes(i)?5:4;
    crack(points.slice(0,terminal+1),.65+random()*.7,.36+random()*.24);
    for(let j=2;j<terminal;j++) {
      if(random()>.67)continue;
      const a=points[j], angle=angles[i]+(random()<.5?-1:1)*(.12+random()*.34);
      const length=(24+random()*110)*(j===2?.45:1)*unit;
      crack([a,{x:a.x+Math.cos(angle)*length*.48,y:a.y+Math.sin(angle)*length*.48},{x:a.x+Math.cos(angle+.07)*length,y:a.y+Math.sin(angle+.07)*length}],.35+random()*.25,.21+random()*.25);
    }
  });
  // Short, staggered links around the impact. No complete concentric rings.
  for(let level=1;level<5;level++)for(let i=0;i<count;i++) {
    if(random()>[0,.8,.66,.28,.07][level])continue;
    const a=spokes[i][level], b0=spokes[(i+1)%count][level], b1=spokes[(i+1)%count][Math.min(level+1,5)];
    const f=level<3?random()*.3:random()*.17;
    const b={x:b0.x+(b1.x-b0.x)*f,y:b0.y+(b1.y-b0.y)*f};
    crack([a,{x:a.x+(b.x-a.x)*.45+(random()-.5)*6*unit,y:a.y+(b.y-a.y)*.45+(random()-.5)*6*unit},b],.4+random()*.5,.33+random()*.27);
  }
  // Small needles and branching chips are concentrated close to contact.
  for(let i=0;i<43;i++) {
    const angle=random()*Math.PI*2, r=(3+random()*35)*unit, length=(3+random()*26)*unit;
    const a={x:cx+Math.cos(angle)*r,y:cy+Math.sin(angle)*r};
    crack([a,{x:a.x+Math.cos(angle-.13)*length*.45,y:a.y+Math.sin(angle-.13)*length*.45},{x:a.x+Math.cos(angle)*length,y:a.y+Math.sin(angle)*length}],.35+random()*.4,.3+random()*.45);
  }
  const dust=Array.from({length:64},()=>{
    const a=random()*Math.PI*2,r=(random()**1.7)*62*unit;
    return {x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r,size:(.3+random()*.9)*unit,alpha:.2+random()*.4};
  });
  const shards=[];
  for(let level=0;level<5;level++)for(let i=0;i<count;i++) {
    const next=(i+1)%count;
    const points=level===0?[origin,spokes[i][1],spokes[next][1]]:[spokes[i][level],spokes[i][level+1],spokes[next][level+1],spokes[next][level]];
    const x=points.reduce((a,p)=>a+p.x,0)/points.length,y=points.reduce((a,p)=>a+p.y,0)/points.length;
    const angle=Math.atan2(y-cy,x-cx);
    shards.push({points,x,y,angle,speed:650+random()*1500,spin:(random()-.5)*5.2,tone:random(),delay:random()*.025});
  }
  return {cracks,dust,shards,extent};
};
