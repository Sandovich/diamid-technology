function mountVersionBench({stage, svg, read}, strength) {
  const {Cam, fit, proj, facing, rings, prism, solid, put, open, seg, mk,
    tween, tset, tval, tdone, register, pointer, disposer, unproj} = HL;
  const camera = Cam(30, .65, 1.57);
  fit(camera, [[0,0,-6], [152,0,39], [152,100,0], [0,100,39]], 200, 160);
  const project = proj(camera), front = facing(camera);
  put(solid(svg), prism(project, front, ...rings(0,0,152,100,7,2), -6,0));
  const trace = xy => open(xy.map(([x,y]) => project(x,y,1)));
  const branches = [[16,50],[63,50],[75,38],[75,24],[109,24]];
  mk('path',{class:'nf lo',d:trace(branches) + trace([[63,50],[75,62],[75,75],[109,75]])},svg);
  const units = [
    {x:12, y:33, w:44, d:34, h:9, label:'Original entry'},
    {x:100, y:7, w:38, d:34, h:12, label:'Previous version'},
    {x:100, y:58, w:38, d:34, h:12, label:'New version'}
  ];
  for (const [i, unit] of units.entries()) {
    const {x,y,w,d} = unit;
    unit.base = i ? 3 : 1;
    unit.lift = tween(unit.base);
    unit.rings = rings(x,y,x+w,y+d,3.5,1.3);
    unit.body = solid(svg);
    unit.detail = mk('path',{class:'nf lo'},unit.body.g);
  }
  const clean = disposer();
  const motion = register(stage, (_, now) => {
    for (const [i, unit] of units.entries()) {
      const z = tval(unit.lift,now);
      if (unit.last === z) continue;
      unit.last = z;
      const {x,y,h,w,d} = unit;
      put(unit.body, prism(project,front,...unit.rings,z,z+h));
      const lid = (u,v) => project(x+u,y+v,z+h);
      if (i === 0) {
        unit.detail.setAttribute('d', [6,12,18,24,30].map(u => seg(lid(u,3),lid(u,9))).join('') +
          open([[5,24],[12,24],[17,18],[22,27],[28,21],[38,21]].map(([u,v])=>lid(u,v))));
      } else {
        const chip = open([[9,7],[w-9,7],[w-9,d-7],[9,d-7],[9,7]].map(([u,v])=>lid(u,v)));
        const pins = [10,15,20,25].map(v=>seg(lid(4,v),lid(9,v))+seg(lid(w-9,v),lid(w-4,v)));
        unit.detail.setAttribute('d',chip+pins.join(''));
      }
    }
    return units.some(unit => !tdone(unit.lift, now));
  });
  let active = -1, selected = -1;
  function show(index) {
    active = index;
    units.forEach((unit,i) => {
      const distance = Math.abs(i-index);
      const lift = index < 0 ? 0 : strength*13/(1+distance*3);
      tset(unit.lift, unit.base+lift, performance.now(), distance*38);
      unit.body.sil.classList.toggle('hi',i===(index<0?0:index));
    });
    read.textContent = units[index]?.label ?? 'rest';
    motion.wake();
  }
  function pick([sx,sy]) {
    const hit = units.findIndex(({x,y,w,d,h,base}) => {
      const [u,v] = unproj(camera,sx,sy,h+base);
      return u>=x-5 && u<=x+w+5 && v>=y-5 && v<=y+d+8;
    });
    return hit<0 ? selected : hit;
  }
  clean.add(pointer(stage,{
    move: point => { const i=pick(point); if(i!==active) show(i); },
    down: point => { selected=pick(point); show(selected); },
    leave: () => show(selected)
  }));
  clean.add(motion.unregister);
  show(-1);
  return {choose(i){selected=i;show(i);},set(value){strength=value;show(active);},destroy:clean.dispose};
}
hairline({
  name:'version-bench', means:'One entry goes to both versions of the program. Select a source or one of the processing branches.',
  rules:[1,2,4,8], range:[0,.65,1], tour:[[145,125],[278,150],[219,215],null], mount:mountVersionBench
});
