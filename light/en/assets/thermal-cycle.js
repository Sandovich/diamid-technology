// Exploded view of a thermal measuring cell. Heights are illustrative.
function mountThermal({ stage, svg, read }, intensity) {
  const { Cam, proj, fit, facing, rrect, prism, put, solid, mk, register,
    tween, tset, tval, tdone, pointer, open, disposer } = HL;
  const camera = Cam(30, .42, 2.15);
  fit(camera, [[-58, -45, 0], [58, 45, 0], [-32, -32, 94], [32, 32, 94]], 200, 156);
  const project = proj(camera), front = facing(camera);
  const clean = disposer();
  const disk = (radius) => rrect(-radius, -radius, radius, radius, radius, 16);
  const layers = [
    { name: 'Thermoblock', ring: rrect(-49,-39,49,39,7), inner: rrect(-47,-37,47,37,5), bottom: 0, top: 24 },
    { name: 'Sample', ring: disk(25), inner: disk(23.5), bottom: 35, top: 44 },
    { name: 'Temperature sensor', ring: rrect(-5,-5,5,5,5,8), inner: disk(3.9), bottom: 51, top: 84 },
  ].map(layer => ({ ...layer, body: solid(svg), mark: mk('path',{class:'nf lo'},svg), lift: tween(0) }));
  let active = -1;
  let selected = -1;
  const loop = register(stage, (_, time) => {
    layers.forEach((layer, i) => {
      const z = tval(layer.lift, time);
      if (layer.last === z) return;
      layer.last = z;
      put(layer.body, prism(project, front, layer.ring, layer.inner, layer.bottom + z, layer.top + z));
      if (i === 0) layer.mark.setAttribute('d', open(disk(27).map(p => project(p.u,p.v,layer.top+z)))+'Z');
      if (i === 2) layer.mark.setAttribute('d', open([[0,0,84],[0,0,90],[5,0,95],[18,0,95]].map(([x,y,h]) => project(x,y,h+z))));
    });
    return layers.some(layer => !tdone(layer.lift,time));
  });
  function choose(index) {
    active = index;
    layers.forEach((layer,i) => {
      layer.body.sil.classList.toggle('hi', i === (index < 0 ? 1 : index));
      const distance = Math.abs(i-index);
      tset(layer.lift, index < 0 ? 0 : intensity * 12 / (1 + distance * 2), performance.now(), distance * 32);
    });
    read.textContent = layers[index]?.name ?? 'rest';
    loop.wake();
  }
  const hits = layers.map((layer,i) => ({
    center: project(0,0,i===2 ? 68 : layer.top), rx:[101,55,19][i], ry:[40,30,39][i]
  }));
  function pick([x,y]) {
      const distances = hits.map(({center,rx,ry}) => ((x-center[0])/rx)**2 + ((y-center[1])/ry)**2);
      const min = Math.min(...distances);
      return min <= 1 ? distances.indexOf(min) : selected;
  }
  clean.add(pointer(stage, {
    move: point => { const next = pick(point); if (next !== active) choose(next); },
    down: point => { selected = pick(point); choose(selected); },
    leave: () => choose(selected)
  }));
  clean.add(loop.unregister);
  choose(-1);
  return { choose(index) { selected=index; choose(index); }, set(value) { intensity=value; choose(active); }, destroy: clean.dispose };
}
hairline({
  name: 'thermal-cycle',
  means: 'The thermoblock sets the temperature cycle, the sample takes the working position, the sensor records the temperature at the installation point.',
  rules: [1,2,4,8],
  range: [0,.65,1],
  tour: [[145,204],[201,155],[202,98],null],
  mount: mountThermal
});
