import * as THREE from 'three';

// Keeps the car on the drivable ribbon. A small local search avoids expensive
// full-track scans while still finding the nearest road centre around bends.
export function createRoadSafety(route, roadWidth, samples = 520) {
  const points = Array.from({length:samples+1},(_,i)=>route.getPointAt(i/samples));
  let lastIndex = 0;
  return function constrain(position, heading, speed) {
    const from = Math.max(0,lastIndex-28), to = Math.min(samples,lastIndex+28);
    let best = lastIndex, bestD = Infinity;
    for(let i=from;i<=to;i++){
      const dx=position.x-points[i].x, dz=position.z-points[i].z, d=dx*dx+dz*dz;
      if(d<bestD){bestD=d;best=i;}
    }
    // If the car has moved a long way, recover the nearest global section.
    if(bestD > 90*90){
      for(let i=0;i<=samples;i++){
        const dx=position.x-points[i].x, dz=position.z-points[i].z, d=dx*dx+dz*dz;
        if(d<bestD){bestD=d;best=i;}
      }
    }
    lastIndex=best;
    const center=points[best], tangent=route.getTangentAt(best/samples).normalize();
    const side=new THREE.Vector3(tangent.z,0,-tangent.x).normalize();
    const dx=position.x-center.x, dz=position.z-center.z;
    const lateral=dx*side.x+dz*side.z;
    const limit=roadWidth/2+0.5; // bumper reaches the guardrail before the car is stopped
    let nextSpeed=speed, hit=false;
    if(Math.abs(lateral)>limit){
      const clamped=THREE.MathUtils.clamp(lateral,-limit,limit);
      position.x=center.x+side.x*clamped;
      position.z=center.z+side.z*clamped;
      nextSpeed*=0.28;
      hit=true;
    }
    return {speed:nextSpeed,hit,center,tangent,lateral:THREE.MathUtils.clamp(lateral,-limit,limit)};
  };
}
