const money = new Intl.NumberFormat('fr-CA', { style: 'currency', currency: 'CAD' });
const colors = ['#ef687b', '#f7c966', '#76dad0', '#b9a3ec', '#f9e6b9', '#f98d60'];
const STORAGE_KEY = 'metaverse-clay-v1';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const empty = (goal = 2000) => ({ goal, total: 0, mounted: false, seen: [], balls: [], last: '' });

function slots(tier) {
 const result = [];
 for (const [row, count] of [2, 3, 4].entries()) {
  for (let col = 0; col < count; col++) {
   result.push({ x: 140 + (col - (count - 1) / 2) * 43, y: 115 + tier * 121 + row * 36 });
  }
 }
 return result;
}

function star(ctx, x, y, radius, progress = 1) {
 ctx.beginPath();
 for (let i = 0; i < 10; i++) {
  const angle = i * Math.PI / 5 - Math.PI / 2;
  const r = radius * (i % 2 ? .83 - .41 * progress : .88 + .12 * progress);
  const px = x + Math.cos(angle) * r;
  const py = y + Math.sin(angle) * r;
  if (i === 0) ctx.moveTo(px, py);
  else ctx.lineTo(px, py);
 }
 ctx.closePath();
}

function paintStar(ctx, x, y, radius, progress) {
 ctx.save();
 ctx.shadowColor = '#451b1477';
 ctx.shadowBlur = 12;
 ctx.shadowOffsetY = 6;
 const color = ctx.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
 color.addColorStop(0, '#ffc09a');
 color.addColorStop(.42, '#d9835b');
 color.addColorStop(1, '#963e34');
 ctx.fillStyle = color;
 if (progress === 0) {
  ctx.beginPath();
  ctx.roundRect(x - radius * .78, y - radius * .63, radius * 1.56, radius * 1.26, 20);
 } else {
  star(ctx, x, y, radius, progress);
 }
 ctx.fill();
 ctx.shadowColor = 'transparent';
 ctx.strokeStyle = '#ffe0aa85';
 ctx.lineWidth = 1.7;
 ctx.stroke();
 ctx.restore();
}

function hand(ctx, x, y, mirror, press) {
 ctx.save();
 ctx.translate(x, y);
 ctx.scale(mirror, 1);
 ctx.rotate(-.16 + press * .18);
 const skin = ctx.createLinearGradient(0, -35, 0, 48);
 skin.addColorStop(0, '#ffdbb5');
 skin.addColorStop(1, '#c17f61');
 ctx.fillStyle = skin;
 ctx.strokeStyle = '#925744';
 ctx.lineWidth = 2;
 ctx.beginPath();
 ctx.moveTo(-51, 25);
 ctx.bezierCurveTo(-24, 21, -22, -5, -7, -13);
 ctx.bezierCurveTo(4, -19, 13, -32, 30, -43);
 ctx.bezierCurveTo(39, -49, 47, -41, 39, -34);
 ctx.lineTo(25, -20);
 ctx.lineTo(57, -37);
 ctx.bezierCurveTo(66, -42, 73, -33, 63, -26);
 ctx.lineTo(37, -9);
 ctx.lineTo(65, -21);
 ctx.bezierCurveTo(76, -25, 79, -15, 70, -9);
 ctx.lineTo(42, 5);
 ctx.lineTo(63, -1);
 ctx.bezierCurveTo(73, -3, 76, 6, 66, 10);
 ctx.lineTo(35, 23);
 ctx.bezierCurveTo(25, 35, 15, 34, 3, 38);
 ctx.lineTo(-49, 66);
 ctx.closePath();
 ctx.fill();
 ctx.stroke();
 ctx.fillStyle = '#405f65';
 ctx.beginPath();
 ctx.moveTo(-61, 22);
 ctx.lineTo(-25, 16);
 ctx.lineTo(-12, 50);
 ctx.lineTo(-60, 76);
 ctx.closePath();
 ctx.fill();
 ctx.restore();
}

function paintTree(ctx, balls, width, height, time, recent = -1) {
 const tiers = Math.max(3, ...balls.map(ball => ball.tier + 1));
 const naturalHeight = 121 * tiers + 117;
 const backdrop = ctx.createLinearGradient(0, 0, 0, height);
 backdrop.addColorStop(0, '#102c36');
 backdrop.addColorStop(1, '#225452');
 ctx.fillStyle = backdrop;
 ctx.fillRect(0, 0, width, height);
 ctx.save();
 const scale = Math.min(width / 280, height / naturalHeight);
 ctx.translate((width - 280 * scale) / 2, (height - naturalHeight * scale) / 2);
 ctx.scale(scale, scale);
 for (let i = 0; i < 55; i++) {
  ctx.fillStyle = i % 3 ? '#d6f4e67d' : '#fff0bbaa';
  ctx.beginPath();
  ctx.arc((i * 137.51) % 280, (i * 59.3 + time * .014) % naturalHeight, 1 + i % 3 * .5, 0, Math.PI * 2);
  ctx.fill();
 }
 ctx.fillStyle = '#915f49';
 ctx.fillRect(122, naturalHeight - 80, 36, 36);
 for (let tier = tiers - 1; tier >= 0; tier--) {
  const y = 53 + tier * 121;
  const branches = ctx.createLinearGradient(49, y, 243, y + 163);
  branches.addColorStop(0, '#448e71');
  branches.addColorStop(1, '#123d39');
  ctx.fillStyle = branches;
  ctx.beginPath();
  ctx.moveTo(140, y);
  ctx.bezierCurveTo(116, y + 59, 59, y + 124, 22, y + 154);
  ctx.quadraticCurveTo(140, y + 193, 258, y + 154);
  ctx.bezierCurveTo(211, y + 119, 162, y + 55, 140, y);
  ctx.fill();
  ctx.strokeStyle = '#f7d4849c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(61, y + 121);
  ctx.quadraticCurveTo(139, y + 160, 218, y + 121);
  ctx.stroke();
 }
 paintStar(ctx, 140, 55, 37, 1);
 balls.forEach((ball, i) => {
  const { x, y } = slots(ball.tier)[ball.slot];
  const radius = i === balls.length - 1 && recent >= 0 && !reducedMotion.matches
   ? 11 * Math.min(1, .25 + recent / 320) : 11;
  ctx.fillStyle = '#e8ce93';
  ctx.fillRect(x - 2.5, y - radius - 4, 5, 6);
  const shine = ctx.createRadialGradient(x - 3, y - 4, 0, x, y, radius);
  shine.addColorStop(0, '#fff8e2');
  shine.addColorStop(.38, ball.color);
  shine.addColorStop(1, ball.color);
  ctx.fillStyle = shine;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
 });
 ctx.restore();
}

export function createClay({ preview, isActive }) {
 const el = id => document.getElementById(id);
 const read = () => {
  if (preview) return empty();
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || empty(); }
  catch { return empty(); }
 };
 let live = read();
 let demo = null;
 let demoStep = 0;
 let demoTimer = 0;
 let shownProgress = Math.min(1, live.total / live.goal);
 let strokes = [];
 let strokeStarted = null;
 let ballAt = 0;
 const state = () => demo || live;
 const persist = () => {
  if (preview) return true;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(live)); return true; }
  catch { el('clayNotice').textContent = 'Sauvegarde locale indisponible.'; return false; }
 };
 function sync() {
  const s = state();
  el('clayStatus').textContent = money.format(s.total / 100) + ' / ' + money.format(s.goal / 100)
   + (s.mounted ? ' · ' + s.balls.length + ' boule(s)' : '');
  el('clayMount').disabled = s.total < s.goal || s.mounted;
  el('clayExport').disabled = !s.mounted;
  el('clayGoal').disabled = !!demo || live.mounted;
  el('clayTest').textContent = demo ? 'Quitter le test rapide' : 'Lancer le test rapide';
 }
 function add(cents, name, id, test = false) {
  const s = test ? demo : live;
  if (!s || !Number.isSafeInteger(cents) || cents <= 0 || (id && s.seen.includes(id))) return;
  if (id) s.seen.push(id);
  s.total += cents;
  s.last = name;
  if (s.mounted) {
   const tier = Math.floor(s.balls.length / 9);
   const available = slots(tier).map((_, index) => index).filter(index =>
    !s.balls.slice(tier * 9).some(ball => ball.slot === index));
   const slot = available[Math.floor(Math.random() * available.length)];
   const color = colors[Math.floor(Math.random() * colors.length)];
   s.balls.push({ tier, slot, color });
   if (s === state()) ballAt = performance.now();
  } else if (s === state() && isActive()) {
   strokes.push(Math.min(1, s.total / s.goal));
  }
  if (!test) persist();
  sync();
 }
 function cancelDemo() {
  clearTimeout(demoTimer);
  demo = null;
  el('clayNotice').textContent = '';
  strokes = [];
  strokeStarted = null;
  shownProgress = Math.min(1, live.total / live.goal);
  sync();
 }
 function test(startTree = false) {
  const names = ['Camille', 'Alex', 'Jo', 'Sam', 'Charlie'];
  const increments = [260, 340, 475, 390, 535];
  const step = () => {
   if (!demo) return;
   add(startTree ? 100 : increments[demoStep], names[demoStep % names.length], null, true);
   demoStep++;
   if (demoStep < (startTree ? 30 : increments.length)) demoTimer = setTimeout(step, startTree ? 240 : 730);
  };
  demoStep = 0;
  step();
 }
 el('clayTest').onclick = () => {
  if (demo) return cancelDemo();
  el('clayNotice').textContent = 'Test isolé · pose l’étoile à 20 $ pour tester les boules.';
  demo = empty();
  strokes = [];
  strokeStarted = null;
  shownProgress = 0;
  test();
 };
 el('clayMount').onclick = () => {
  const s = state();
  if (s.total < s.goal || s.mounted) return;
  s.mounted = true;
  strokes = [];
  strokeStarted = null;
  if (demo) {
   el('clayNotice').textContent = 'Test isolé · les faux dons décorent le sapin.';
   clearTimeout(demoTimer);
   test(true);
  } else persist();
  sync();
 };
 el('clayGoal').value = live.goal / 100;
 el('clayGoal').onchange = () => {
  const input = el('clayGoal');
  const cents = Math.round(input.valueAsNumber * 100);
  if (!input.validity.valid || !Number.isSafeInteger(cents) || cents < 1 || demo || live.mounted) {
   input.value = live.goal / 100;
   return;
  }
  live.goal = cents;
  shownProgress = Math.min(1, live.total / live.goal);
  strokes = [];
  strokeStarted = null;
  persist();
  sync();
 };
 el('clayReset').onclick = () => {
  if (demo) return cancelDemo();
  if (!confirm('Effacer l’argile, le total et le sapin de ce stream ?')) return;
  const seen = live.seen;
  live = { ...empty(live.goal), seen };
  strokes = [];
  strokeStarted = null;
  shownProgress = 0;
  persist();
  sync();
 };
 el('clayExport').onclick = () => {
  const s = state();
  if (!s.mounted) return;
  const canvas = document.createElement('canvas');
  canvas.height = Math.min(8192, (121 * Math.max(3, Math.ceil(s.balls.length / 9)) + 117) * 3);
  canvas.width = Math.max(280, Math.round(canvas.height * 280 / (121 * Math.max(3, Math.ceil(s.balls.length / 9)) + 117)));
  paintTree(canvas.getContext('2d'), s.balls, canvas.width, canvas.height, 0);
  const filename = demo ? 'sapin-test.png' : 'sapin-du-live.png';
  canvas.toBlob(blob => {
   if (!blob) return;
   const url = URL.createObjectURL(blob);
   const a = document.createElement('a');
   a.href = url;
   a.download = filename;
   a.click();
   setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/png');
 };
 sync();
 return {
  add,
  simulate(cents, name) {
   if (!demo) {
    demo = empty(live.goal);
    shownProgress = 0;
    strokes = [];
    strokeStarted = null;
    el('clayNotice').textContent = 'Test isolé · les vrais dons restent dans la partie du live.';
   }
   add(cents, name, null, true);
  },
  switchMode(active) {
   el('clayControls').hidden = !active;
   if (!active && demo) cancelDemo();
   if (!active) {
    strokes = [];
    strokeStarted = null;
   }
   shownProgress = Math.min(1, state().total / state().goal);
  },
  draw(ctx, now) {
   const s = state();
   const progress = Math.min(1, s.total / s.goal);
   ctx.save();
   ctx.textAlign = 'left';
   ctx.textBaseline = 'alphabetic';
   ctx.fillStyle = '#153e3c';
   ctx.fillRect(18, 100, 504, 110);
   ctx.fillStyle = '#fff1cc';
   ctx.font = 'bold 28px system-ui';
   ctx.fillText(money.format(s.total / 100) + ' / ' + money.format(s.goal / 100), 32, 141, 460);
   ctx.fillStyle = '#ffffff26';
   ctx.fillRect(32, 153, 476, 10);
   ctx.fillStyle = '#fbd57e';
   ctx.fillRect(32, 153, 476 * progress, 10);
   ctx.fillStyle = '#fff1cc';
   ctx.font = 'bold 15px system-ui';
   const message = s.mounted ? s.balls.length + ' boule(s) · un don, une boule'
    : progress === 1 ? 'Objectif atteint · l’étoile est prête' : 'Chaque don façonne l’argile';
   ctx.fillText((demo ? 'TEST · ' : '') + message, 32, 188, 476);
   ctx.translate(30, 230);
   ctx.beginPath();
   ctx.rect(0, 0, 280, 640);
   ctx.clip();
   if (s.mounted) paintTree(ctx, s.balls, 280, 640, now, now - ballAt);
   else {
    ctx.fillStyle = '#ece0c4';
    ctx.fillRect(0, 0, 280, 640);
    ctx.fillStyle = '#b88360';
    ctx.fillRect(0, 380, 280, 260);
    ctx.fillStyle = '#70452a27';
    ctx.beginPath();
    ctx.ellipse(140, 410, 105, 38, 0, 0, 2 * Math.PI);
    ctx.fill();
    if (strokeStarted === null && strokes.length) strokeStarted = now;
    const phase = strokeStarted === null ? 0 : Math.min(1, (now - strokeStarted) / 590);
    const press = reducedMotion.matches ? 0 : Math.sin(phase * Math.PI);
    const shape = strokes.length ? shownProgress + (strokes[0] - shownProgress) * phase : progress;
    if (phase === 1) {
     shownProgress = strokes.shift();
     strokeStarted = null;
    }
    paintStar(ctx, 140, 334 + press * 6, 100 - press * 5, shape);
    hand(ctx, 8 + press * 45, 270 + press * 36, 1, press);
    hand(ctx, 272 - press * 43, 413 - press * 28, -1, press);
   }
   ctx.restore();
   if (s.last) {
    ctx.save();
    ctx.fillStyle = '#153e3c';
    ctx.fillRect(30, 884, 480, 35);
    ctx.font = 'bold 15px system-ui';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff1cc';
    ctx.fillText('Merci ' + s.last + ' !', 270, 907, 450);
    ctx.restore();
   }
  }
 };
}
