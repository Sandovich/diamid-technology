function mountComparison({stage,svg,read}, strength) {
  const {Cam,proj,fit,facing,rings,solid,put,prism,register,tween,tset,tval,tdone,pointer,disposer} = HL;
  const camera = Cam(25,.52,1.58);
  fit(camera, [[0,0,0],[208,52,0],[208,0,74],[0,52,0]],200,160);
  const P=proj(camera), front=facing(camera);
  const base=rings(0,0,208,52,5,1.6);
  put(solid(svg),prism(P,front,...base,-6,0));
  const points=Array.from({length:5},(_,i)=>{
    const x=6+40*i, z=8+11*i;
    return {shape:rings(x,5,x+35,47,3,1.5), z, body:solid(svg), lift:tween(0), target:P(x+17,26,z)};
  });
  let selected=-1, active=-1;
  const clean=disposer();
  const motion=register(stage,(_,now)=>{
    points.forEach(point=>{
      const z=tval(point.lift,now);
      if(point.last===z) return;
      point.last=z;
      put(point.body,prism(P,front,...point.shape,z,z+point.z));
    });
    return points.some(point=>!tdone(point.lift,now));
  });
  function show(index) {
    active=index;
    points.forEach((point,i)=>{
      const distance=Math.abs(i-index);
      point.body.sil.classList.toggle('hi',i===(index<0?0:index));
      tset(point.lift,index<0?0:strength*12/(1+distance*2),performance.now(),distance*32);
    });
    read.textContent=index<0?'rest':index+' µm';
    motion.wake();
  }
  function pick([x,y]) {
      const distances=points.map(({target:[sx,sy]})=>((sx-x)/44)**2+((sy-y)/28)**2);
      const min=Math.min(...distances);
      return min<=1?distances.indexOf(min):selected;
  }
  clean.add(pointer(stage,{
    move:point=>{const i=pick(point);if(i!==active)show(i);},
    down:point=>{selected=pick(point);show(selected);},
    leave:()=>show(selected)
  }));
  clean.add(motion.unregister);
  show(-1);
  return {choose(i){selected=i;show(i);},set(value){strength=value;show(active);},destroy:clean.dispose};
}
hairline({
  name:'comparison-points',means:'The five stages correspond to the five support positions of the model series.',
  rules:[1,2,4,8],range:[0,.65,1],tour:[[85,158],[200,145],[310,140],null],mount:mountComparison
});
