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

function tierWidth(tier, tiers) {
 return .55 + .45 * Math.pow((tier + 1) / tiers, .7);
}

function paintTree(ctx, balls, width, height, time, recent = -1, leader = '') {
 const tiers = Math.max(3, Math.ceil(balls.length / 9));
 const naturalHeight = 121 * tiers + 117;
 const backdrop = ctx.createRadialGradient(width * .48, height * .28, 0, width * .48, height * .37, height * .74);
 backdrop.addColorStop(0, '#23475a');
 backdrop.addColorStop(.5, '#132e41');
 backdrop.addColorStop(1, '#091924');
 ctx.fillStyle = backdrop;
 ctx.fillRect(0, 0, width, height);
 ctx.save();
 const scale = Math.min(width / 280, height / naturalHeight);
 const horizontalScale = Math.max(scale, width * .84 / 280);
 const originY = (height - naturalHeight * scale) / 2;
 ctx.translate((width - 280 * horizontalScale) / 2, originY);
 ctx.scale(horizontalScale, scale);
 const snowTime = reducedMotion.matches ? 0 : time;
 for (let i = 0; i < Math.min(150, 42 + 5 * tiers); i++) {
  const radius = 1 + (i % 4) * .57;
  ctx.fillStyle = i % 4 ? '#d6f4e68c' : '#fff0bbbe';
  ctx.beginPath();
  ctx.arc((i * 137.51) % 280, (i * 59.3 + snowTime * .016) % naturalHeight, radius, 0, Math.PI * 2);
  ctx.fill();
 }
 const ground = naturalHeight - 23;
 const snow = ctx.createLinearGradient(0, ground - 20, 0, ground + 17);
 snow.addColorStop(0, '#d1e7ec');
 snow.addColorStop(1, '#739caf');
 ctx.fillStyle = snow;
 ctx.beginPath();
 ctx.ellipse(140, ground, 117, 17, 0, 0, Math.PI * 2);
 ctx.fill();
 ctx.fillStyle = '#624137';
 ctx.fillRect(127, ground - 60, 26, 59);
 ctx.strokeStyle = '#ad7861';
 ctx.lineWidth = 2;
 ctx.beginPath();
 ctx.moveTo(134, ground - 52);
 ctx.lineTo(134, ground - 3);
 ctx.stroke();
 for (let tier = tiers - 1; tier >= 0; tier--) {
  const y = 55 + tier * 121;
  const spread = 125 * tierWidth(tier, tiers);
  // Paint from the outermost skirt towards the tip to overlap the branches.
  for (let row = 3; row >= 0; row--) {
   const branchY = y + row * 26;
   const half = spread * (.46 + row * .18);
   const needles = ctx.createLinearGradient(140 - half, branchY, 153 + half, branchY + 90);
   needles.addColorStop(0, '#397e62');
   needles.addColorStop(.37, '#215f49');
   needles.addColorStop(.78, '#114938');
   needles.addColorStop(1, '#0a3028');
   ctx.fillStyle = needles;
   ctx.beginPath();
   ctx.moveTo(140, branchY - 13);
   ctx.bezierCurveTo(119, branchY + 26, 140 - half * .7, branchY + 67, 140 - half, branchY + 79);
   for (let twig = 0; twig < 7; twig++) {
    const x = 140 - half + twig * half * 2 / 7;
    const next = x + half * 2 / 7;
    const sag = 79 + Math.sin(twig * Math.PI / 7) * 12;
    ctx.quadraticCurveTo((x + next) / 2, branchY + sag - 8, next, branchY + sag);
   }
   ctx.bezierCurveTo(140 + half * .65, branchY + 63, 155, branchY + 25, 140, branchY - 13);
   ctx.fill();
   ctx.strokeStyle = '#a6c99738';
   ctx.lineWidth = 1.6;
   for (const direction of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(140, branchY + 22);
    ctx.quadraticCurveTo(140 + direction * half * .3, branchY + 47, 140 + direction * half * .86, branchY + 71);
    ctx.stroke();
   }
  }
  ctx.strokeStyle = '#f1c678b0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(140 - spread * .78, y + 139);
  ctx.quadraticCurveTo(140, y + 171, 140 + spread * .78, y + 139);
  ctx.stroke();
  for (let lamp = 1; lamp < 12; lamp++) {
   const t = lamp / 12;
   const x = 140 + (2 * t - 1) * spread * .78;
   const lightY = y + 139 + 64 * t * (1 - t);
   const glow = ctx.createRadialGradient(x, lightY, 0, x, lightY, 10);
   glow.addColorStop(0, lamp % 3 ? '#ffd68dfa' : '#8ff0dafa');
   glow.addColorStop(1, '#ffe9ac00');
   ctx.fillStyle = glow;
   ctx.fillRect(x - 10, lightY - 10, 20, 20);
   ctx.fillStyle = '#fff0c8';
   ctx.beginPath();
   ctx.arc(x, lightY, 2, 0, Math.PI * 2);
   ctx.fill();
  }
 }
 ctx.restore();
 ctx.save();
 const starX = width / 2;
 const starY = originY + 55 * scale;
 const starSize = Math.max(13, 42 * scale);
 const haloSize = starSize * 1.65;
 const halo = ctx.createRadialGradient(starX, starY, starSize / 4, starX, starY, haloSize);
 halo.addColorStop(0, '#ffd29485');
 halo.addColorStop(1, '#ffd29400');
 ctx.fillStyle = halo;
 ctx.fillRect(starX - haloSize, starY - haloSize, haloSize * 2, haloSize * 2);
 paintStar(ctx, starX, starY, starSize, 1);
 if (leader) {
  ctx.font = 'bold 14px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labelWidth = Math.min(width - 16, ctx.measureText(leader).width + 18);
  ctx.fillStyle = '#ffe9bb';
  ctx.beginPath();
  ctx.roundRect(starX - labelWidth / 2, starY - 7, labelWidth, 18, 6);
  ctx.fill();
  ctx.fillStyle = '#492621';
  ctx.fillText(leader, starX, starY + 2, labelWidth - 12);
 }
 balls.forEach((ball, i) => {
  const slot = slots(ball.tier)[ball.slot];
  const x = width / 2 + (slot.x - 140) * horizontalScale * tierWidth(ball.tier, tiers);
  const y = originY + slot.y * scale;
  const radius = i === balls.length - 1 && recent >= 0 && !reducedMotion.matches
   ? 12 * scale * Math.min(1, .25 + recent / 320) : 12 * scale;
  ctx.fillStyle = '#e8ce93';
  ctx.fillRect(x - 3 * scale, y - radius - 4 * scale, 6 * scale, 5 * scale);
  const shine = ctx.createRadialGradient(x - 4 * scale, y - 5 * scale, 0, x, y, radius * 1.28);
  shine.addColorStop(0, '#fff8e9');
  shine.addColorStop(.28, ball.color);
  shine.addColorStop(.74, ball.color);
  shine.addColorStop(1, '#171e2e');
  ctx.fillStyle = shine;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff2c683';
  ctx.lineWidth = .8 * scale;
  ctx.stroke();
 });
 ctx.restore();
}

function donorPanel(ctx, names, width, count) {
 const height = 27 + Math.ceil(names.length / 2) * 21;
 ctx.fillStyle = '#102c3b';
 ctx.fillRect(0, 0, width, height);
 ctx.fillStyle = '#f8dba3';
 ctx.font = 'bold 13px system-ui';
 ctx.textAlign = 'center';
 ctx.textBaseline = 'middle';
 ctx.fillText(count + (count === 1 ? ' boule offerte' : ' boules offertes'), width / 2, 14);
 ctx.fillStyle = '#fff7e5';
 ctx.font = 'bold 12px system-ui';
 names.forEach((name, index) => {
  const x = width * (index % 2 ? .75 : .25);
  ctx.fillText(name, x, 35 + Math.floor(index / 2) * 21, width / 2 - 12);
 });
 return height;
}


export function createClay({ preview, isActive, topDonor = () => '' }) {
 const el = id => document.getElementById(id);
 const read = () => {
  if (preview) return empty();
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || empty(); }
  catch { return empty(); }
 };
 let live = read();
 let demo = null;
 let demoStep = 0;
 let demoRemaining = 0;
 const demoTotals = new Map();
 let demoTimer = 0;
 let shownProgress = Math.min(1, live.total / live.goal);
 let strokes = [];
 let strokeStarted = null;
 let ballAt = 0;
 let cachedBalls;
 let cachedSize = -1;
 let namedDonors = [];
 const state = () => demo || live;
 function leader() {
  if (!demo) return topDonor();
  return [...demoTotals].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
 }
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
  el('clayMore').hidden = !demo?.mounted;
  el('clayGoal').disabled = !!demo || live.mounted;
  el('clayTest').textContent = demo ? 'Quitter le test rapide' : 'Lancer le test rapide';
 }
 function add(cents, name, id, test = false) {
  const s = test ? demo : live;
  if (!s || !Number.isSafeInteger(cents) || cents <= 0 || (id && s.seen.includes(id))) return;
  if (id) s.seen.push(id);
  s.total += cents;
  if (test) demoTotals.set(name, (demoTotals.get(name) || 0) + cents);
  s.last = name;
  if (s.mounted) {
   const tier = Math.floor(s.balls.length / 9);
   const available = slots(tier).map((_, index) => index).filter(index =>
    !s.balls.slice(tier * 9).some(ball => ball.slot === index));
   const slot = available[Math.floor(Math.random() * available.length)];
   const color = colors[Math.floor(Math.random() * colors.length)];
   s.balls.push({ tier, slot, color, name });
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
  demoRemaining = 0;
  demoTotals.clear();
  el('clayNotice').textContent = '';
  strokes = [];
  strokeStarted = null;
  shownProgress = Math.min(1, live.total / live.goal);
  sync();
 }
 const fakeNames = ['Camille', 'Alex', 'Jo', 'Sam', 'Charlie', 'Léa', 'Olivier', 'Mika', 'Ariane'];
 function addTestWave(count) {
  const idle = demoRemaining === 0;
  demoRemaining += count;
  if (!idle) return;
  const step = () => {
   if (!demo?.mounted) return;
   const name = fakeNames[demoStep % fakeNames.length];
   add(100 + (demoStep % 5) * 25, name, null, true);
   demoStep++;
   demoRemaining--;
   if (demoRemaining) demoTimer = setTimeout(step, 150);
  };
  step();
 }
 function testClay() {
  const increments = [260, 340, 475, 390, 535];
  demoStep = 0;
  const step = () => {
   if (!demo || demo.mounted) return;
   add(increments[demoStep], fakeNames[demoStep], null, true);
   demoStep++;
   if (demoStep < increments.length) demoTimer = setTimeout(step, 730);
  };
  step();
 }
 el('clayMore').onclick = () => {
  if (demo?.mounted) addTestWave(90);
 };
 el('clayTest').onclick = () => {
  if (demo) return cancelDemo();
  el('clayNotice').textContent = 'Test isolé · pose l’étoile à 20 $ pour tester les boules.';
  demo = empty();
  strokes = [];
  strokeStarted = null;
  shownProgress = 0;
  testClay();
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
   addTestWave(30);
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
  const names = [...new Set(s.balls.map(ball => ball.name).filter(Boolean))];
  const nameHeight = 27 + Math.ceil(names.length / 2) * 21;
  const treeHeight = 121 * Math.max(3, Math.ceil(s.balls.length / 9)) + 117;
  const scale = Math.min(4, 8192 / (nameHeight + treeHeight));
  canvas.height = Math.floor((nameHeight + treeHeight) * scale);
  const imageWidth = Math.max(280, treeHeight * .37);
  canvas.width = Math.floor(imageWidth * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  donorPanel(ctx, names, imageWidth, s.balls.length);
  ctx.translate(0, nameHeight);
  paintTree(ctx, s.balls, imageWidth, treeHeight, 0, -1, leader());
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
   if (s.mounted) {
    if (cachedBalls !== s.balls || cachedSize !== s.balls.length) {
     cachedBalls = s.balls;
     cachedSize = s.balls.length;
     namedDonors = [...new Set(s.balls.map(ball => ball.name).filter(Boolean).reverse())];
    }
    const pages = Math.max(1, Math.ceil(namedDonors.length / 4));
    const page = Math.floor(Math.max(0, now - ballAt) / 3400) % pages;
    const names = namedDonors.slice(page * 4, page * 4 + 4);
    donorPanel(ctx, names, 280, s.balls.length);
    ctx.translate(0, 69);
    paintTree(ctx, s.balls, 280, 571, now, now - ballAt, leader());
   } else {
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
    ctx.fillStyle = '#643f33';
    ctx.beginPath();
    ctx.roundRect(16, 534, 248, 56, 8);
    ctx.fill();
    ctx.fillStyle = '#fff1d3';
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px system-ui';
    ctx.fillText('Chaque don manipule l’argile', 140, 568, 224);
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
