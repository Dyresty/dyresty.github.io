// Planar 3-link arm doing pick and place with damped least-squares IK, the method used in the FR3 project.
const L = [1.25, 1.05, 0.55], LAMBDA = 0.25;

function fk(q) {
  const p = [[0, 0]];
  let a = 0;
  q.forEach((qi, i) => {
    a += qi;
    p.push([p[i][0] + L[i] * Math.cos(a), p[i][1] + L[i] * Math.sin(a)]);
  });
  return p;
}

// one step: dq = J^T (J J^T + lambda^2 I)^-1 e
function step(q, [tx, ty]) {
  const p = fk(q), e = p[3];
  let ex = tx - e[0], ey = ty - e[1];
  const k = Math.min(1, 0.2 / (Math.hypot(ex, ey) || 1));
  ex *= k; ey *= k;
  const J = q.map((_, i) => [-(e[1] - p[i][1]), e[0] - p[i][0]]);
  let a = LAMBDA ** 2, b = 0, d = LAMBDA ** 2;
  for (const [x, y] of J) { a += x * x; b += x * y; d += y * y; }
  const det = a * d - b * b, u = (d * ex - b * ey) / det, v = (a * ey - b * ex) / det;
  return q.map((qi, i) => qi + J[i][0] * u + J[i][1] * v);
}

if (typeof module !== 'undefined') module.exports = { fk, step };

if (typeof document !== 'undefined') {
  const cv = document.getElementById('arm'), out = document.getElementById('armout');
  const g = cv.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FLOOR = -0.45, CUBE = 0.22, TOP = FLOOR + CUBE;
  const rand = (from) => { let x; do x = (Math.random() < 0.5 ? -1 : 1) * (0.8 + Math.random() * 1.3); while (Math.abs(x - from) < 0.9); return x; };
  let q = [1.9, -1.2, -1.0], cube = [1.6, FLOOR], goal = -1.4, phase = 0, hold = false, t = [1.6, 1];
  const names = ['approach', 'descend', 'lift', 'transport', 'place', 'retract'];
  const targets = [() => [cube[0], 0.55], () => [cube[0], TOP], () => [cube[0], 0.8], () => [goal, 0.8], () => [goal, TOP], () => [goal, 0.6]];

  function tick() {
    const aim = targets[phase]();
    const dx = aim[0] - t[0], dy = aim[1] - t[1], d = Math.hypot(dx, dy), s = Math.min(1, 0.028 / (d || 1));
    t = [t[0] + dx * s, t[1] + dy * s];
    q = step(q, t);
    const e = fk(q)[3], err = Math.hypot(aim[0] - e[0], aim[1] - e[1]);
    if (hold) cube = [e[0], e[1] - CUBE];
    if (err < 0.03) {
      if (phase === 1) hold = true;
      if (phase === 4) { hold = false; cube = [goal, FLOOR]; }
      if (phase === 5) goal = rand(cube[0]);
      phase = (phase + 1) % 6;
    }
    out.textContent = `phase: ${names[phase]}   error: ${(err * 1000 / 2.85).toFixed(0)} mm   q: ${q.map(a => Math.atan2(Math.sin(a), Math.cos(a)).toFixed(2)).join(' ')}`;
  }

  let S, ox, oy;
  function draw() {
    const w = cv.clientWidth, h = cv.clientHeight, r = devicePixelRatio || 1;
    if (cv.width !== Math.round(w * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
    g.setTransform(r, 0, 0, r, 0, 0);
    g.clearRect(0, 0, w, h);
    S = w / 5; ox = w / 2; oy = h * 0.74;
    const X = x => ox + x * S, Y = y => oy - y * S;
    g.strokeStyle = '#1b2028'; g.lineWidth = 1;
    for (let x = ox % (S / 2); x < w; x += S / 2) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = oy % (S / 2); y < h; y += S / 2) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = '#3a424e';
    g.beginPath(); g.moveTo(0, Y(FLOOR)); g.lineTo(w, Y(FLOOR)); g.stroke();
    g.setLineDash([4, 4]); g.strokeStyle = '#ff6b2c';
    g.strokeRect(X(goal - CUBE / 2), Y(TOP), CUBE * S, CUBE * S);
    g.setLineDash([]);
    g.fillStyle = '#ff6b2c';
    g.fillRect(X(cube[0] - CUBE / 2), Y(cube[1] + CUBE), CUBE * S, CUBE * S);
    g.fillStyle = '#232a34';
    g.fillRect(X(-0.18), Y(0), 0.36 * S, -FLOOR * S);
    const p = fk(q);
    g.lineCap = 'round';
    p.slice(1).forEach((b, i) => {
      g.strokeStyle = '#e8eaed'; g.lineWidth = (0.17 - i * 0.04) * S;
      g.beginPath(); g.moveTo(X(p[i][0]), Y(p[i][1])); g.lineTo(X(b[0]), Y(b[1])); g.stroke();
    });
    p.forEach(([x, y], i) => {
      g.fillStyle = '#0c0e11'; g.strokeStyle = '#ff6b2c'; g.lineWidth = 2;
      g.beginPath(); g.arc(X(x), Y(y), i === 3 ? 4 : 7, 0, 7); g.fill(); g.stroke();
    });
  }

  cv.addEventListener('click', ev => {
    const b = cv.getBoundingClientRect(), x = (ev.clientX - b.left - ox) / S;
    goal = Math.max(-2.2, Math.min(2.2, Math.abs(x) < 0.5 ? (x < 0 ? -0.5 : 0.5) : x));
    if (!hold) phase = 0;
    if (still) { for (let i = 0; i < 900; i++) tick(); draw(); }
  });

  if (still) { tick(); draw(); }
  else (function loop() { tick(); draw(); requestAnimationFrame(loop); })();
}
