const {
  Cam, disposer, facing, fit, mk, open, place, poly, prism, proj, put, rad,
  register, rings, rrect, seg, solid, tdone, tset, tval, tween, pointer, unproj,
} = HL;

const modules = [
  { x: 10, y: 11, width: 52, depth: 44, height: 28, rest: 2, label: 'Sensor' },
  { x: 82, y: 28, width: 56, depth: 49, height: 20, rest: 6, label: 'Data collection' },
  { x: 156, y: 10, width: 56, depth: 46, height: 12, rest: 3, label: 'Protocol' },
];

function mount({ stage, svg, read }, initial) {
  const clean = disposer();
  const camera = Cam(30, .58, 1.47);
  fit(camera, [[0, 0, 0], [226, 89, -7], [226, 0, 52], [0, 89, 52]], 200, 160);
  const P = proj(camera);
  const front = facing(camera);
  const [floor, floorInset] = rings(0, 0, 226, 89, 8, 2);
  put(solid(svg), prism(P, front, floor, floorInset, -7, 0));

  const route = [P(36, 34, 0), P(73, 34, 0), P(86, 52, 0), P(138, 52, 0), P(151, 34, 0), P(184, 34, 0)];
  mk('path', { class: 'nf lo dash', d: open(route) }, svg);

  const parts = modules.map((module, index) => {
    const { x, y, width, depth } = module;
    const guide = mk('path', { class: 'nf lo dash' }, svg);
    const [rim, inset] = rings(x, y, x + width, y + depth, 4, 1.6);
    const cover = solid(svg);
    const markings = mk('path', { class: 'nf lo' }, cover.g);
    const pins = index === 1 ? [0, 1, 2, 3].map(() => mk('circle', { r: 1.25, class: 'dot m' }, cover.g)) : [];
    return { ...module, guide, rim, inset, cover, markings, pins, lift: tween(module.rest), last: null };
  });

  function draw(part, index, lift) {
    if (part.last === lift) return;
    part.last = lift;
    const { x, y, width, depth, height, rim, inset } = part;
    const z = height + lift;
    const cx = x + width / 2;
    part.guide.setAttribute('d', seg(P(cx, y + depth / 2, 0), P(cx, y + depth / 2, lift)));
    put(part.cover, prism(P, front, rim, inset, lift, z));

    const onLid = (u, v) => P(x + u, y + v, z);
    if (index === 0) {
      const lens = (radius) => Array.from({ length: 28 }, (_, sample) => {
        const angle = rad(sample * 360 / 28);
        return P(cx + radius * Math.cos(angle), y + depth, lift + 14 + radius * Math.sin(angle));
      });
      part.markings.setAttribute('d', poly(lens(8)) + poly(lens(4)));
    } else if (index === 1) {
      const channels = [13, 21, 29, 37];
      part.markings.setAttribute('d', channels.map((row) => seg(onLid(20, row), onLid(41, row))).join(''));
      part.pins.forEach((pin, number) => place(pin, onLid(14, channels[number])));
    } else {
      const page = poly(rrect(10, 7, 46, 39, 2).map(({ u, v }) => onLid(u, v)));
      const lines = [16, 23, 30].map((row, i) => seg(onLid(16, row), onLid(39 - 4 * i, row)));
      part.markings.setAttribute('d', page + lines.join(''));
    }
  }

  let choice = -1;
  let selected = -1;
  let intensity = initial;
  parts[0].cover.sil.classList.add('hi');

  const motion = register(stage, (_delta, now) => {
    parts.forEach((part, i) => draw(part, i, tval(part.lift, now)));
    return parts.some((part) => !tdone(part.lift, now));
  });
  clean.add(motion.unregister);
  motion.wake();

  function pick([sx, sy]) {
    return parts.findIndex(({ x, y, width, depth, height, rest }) => {
      const [u, v] = unproj(camera, sx, sy, height + rest);
      return u >= x - 5 && u <= x + width + 5 && v >= y - 5 && v <= y + depth + 12;
    });
  }

  function show(next) {
    const source = next < 0 ? choice : next;
    const now = performance.now();
    choice = next;
    parts.forEach((part, index) => {
      const distance = Math.abs(index - source);
      const added = next < 0 ? 0 : intensity * 14 / (1 + distance * 1.8);
      tset(part.lift, part.rest + added, now, distance * 42);
      part.cover.sil.classList.toggle('hi', index === (next < 0 ? 0 : next));
    });
    read.textContent = parts[next]?.label ?? 'rest';
    motion.wake();
  }

  clean.add(pointer(stage, {
    down: (point) => { const hit = pick(point); if (hit >= 0) { selected = hit; show(hit); } },
    move: (point) => { const hit = pick(point); const next = hit < 0 ? selected : hit; if (next !== choice) show(next); },
    leave: () => { if (choice !== selected) show(selected); },
  }));
  clean.add(() => svg.replaceChildren());

  return {
    choose(index) { selected = index; show(index); },
    set(value) { intensity = value; if (choice >= 0) show(choice); },
    destroy: clean.dispose,
  };
}

hairline({
  name: 'measurement-chain',
  means: 'The sensor registers the value, the module collects data, and the program prepares a protocol.',
  rules: [1, 2, 3, 5, 8],
  range: [0, .6, 1],
  tour: [[110, 79], [191, 128], [299, 160], null],
  mount,
});
