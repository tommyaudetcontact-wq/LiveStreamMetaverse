const money = new Intl.NumberFormat('fr-CA', { style: 'currency', currency: 'CAD' });
const colors = ['#ef687b', '#f7c966', '#76dad0', '#b9a3ec', '#f9e6b9', '#f98d60'];
const STORAGE_KEY = 'metaverse-clay-v1';
const TREE_VIEW_HEIGHT = 640;
const TREE_TOP_SPACE = 36;
const TREE_START_TIERS = 3;
const TREE_DETAIL_SCALE = 1.12;
const treeTiers = count => Math.max(TREE_START_TIERS, Math.ceil(count / 9));
const treeHeight = count => 121 * treeTiers(count) + 117 + TREE_TOP_SPACE;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const empty = (goal = 2000) => ({ goal, total: 0, mounted: false, seen: [], waitingDonors: [], balls: [], last: '' });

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

function hand(ctx, x, y, mirror, press, idleTilt) {
 ctx.save();
 ctx.translate(x, y);
 ctx.scale(mirror, 1);
 ctx.rotate(-.16 + press * .18 + idleTilt);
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

function paintTree(ctx, balls, width, height, time, recent = -1, leader = '', scroll = null) {
 const tiers = treeTiers(balls.length);
 const naturalHeight = treeHeight(balls.length) - TREE_TOP_SPACE;
 const backdrop = ctx.createRadialGradient(width * .48, height * .28, 0, width * .48, height * .37, height * .74);
 backdrop.addColorStop(0, '#427aca');
 backdrop.addColorStop(.51, '#285491');
 backdrop.addColorStop(1, '#203158');
 ctx.fillStyle = backdrop;
 ctx.fillRect(0, 0, width, height);
 ctx.save();
 const widthScale = width / 280;
 const isDetail = scroll !== null;
 const scale = isDetail ? widthScale * TREE_DETAIL_SCALE : Math.min(widthScale, (height - TREE_TOP_SPACE) / naturalHeight);
 const horizontalScale = Math.min(widthScale, Math.max(scale, widthScale * .84));
 const originY = scroll === null
  ? TREE_TOP_SPACE + (height - TREE_TOP_SPACE - naturalHeight * scale) / 2
  : TREE_TOP_SPACE - scroll;
 ctx.translate((width - 280 * horizontalScale) / 2, originY);
 ctx.scale(horizontalScale, scale);
 const snowTime = reducedMotion.matches ? 0 : time;
 for (let i = 0; i < Math.min(150, 42 + 5 * tiers); i++) {
  const radius = 1 + (i % 4) * .57;
  ctx.fillStyle = ['#f9e6ffd4', '#e3f9ffb8', '#ffdb9bc9', '#c6ffeeaf'][i % 4];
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
   needles.addColorStop(0, '#58b484');
   needles.addColorStop(.37, '#338459');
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
   glow.addColorStop(0, ['#ff9ac6', '#ffe5a3', '#abffdc', '#b2daff'][lamp % 4]);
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
  const labelY = starY - starSize - 22;
  ctx.roundRect(starX - labelWidth / 2, labelY, labelWidth, 18, 6);
  ctx.fill();
  ctx.fillStyle = '#492621';
  ctx.fillText(leader, starX, labelY + 9, labelWidth - 12);
 }
 balls.forEach((ball, i) => {
  const slot = slots(ball.tier)[ball.slot];
  const x = width / 2 + (slot.x - 140) * horizontalScale * tierWidth(ball.tier, tiers);
  const y = originY + slot.y * scale;
  if (y < -18 || y > height + 32) return;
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

  if (!ball.name) return;
  // Keep labels within their slot so neighbouring names stay separate.
  const labelWidth = 40 * horizontalScale * tierWidth(ball.tier, tiers);
  const labelY = y - (isDetail ? 21 : 19) * scale;
  const fontSize = (isDetail ? 12 : 10) * scale;
  ctx.font = 'bold ' + fontSize + 'px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#102826';
  ctx.lineWidth = 2.5 * scale;
  ctx.strokeText(ball.name, x, labelY, labelWidth);
  ctx.fillStyle = '#fff5da';
  ctx.fillText(ball.name, x, labelY, labelWidth);
 });
 ctx.restore();
}

export function createClay({ preview, isActive, topDonor = () => '' }) {
 const el = id => document.getElementById(id);
 const read = () => {
  if (preview) return empty();
  try {
   const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
   if (!saved) return empty();
   return { ...saved, waitingDonors: Array.isArray(saved.waitingDonors) ? saved.waitingDonors : [] };
  }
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
 let treeScroll = 0;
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
 function updateScroll() {
  const s = state();
  const contentHeight = treeHeight(s.balls.length) - TREE_TOP_SPACE;
  const max = Math.max(0, Math.ceil(TREE_TOP_SPACE + contentHeight * TREE_DETAIL_SCALE - TREE_VIEW_HEIGHT));
  treeScroll = Math.min(treeScroll, max);
  const toggle = el('clayScrollMode');
  const slider = el('clayScroll');
  el('clayScrollControls').hidden = !s.mounted || treeTiers(s.balls.length) === TREE_START_TIERS;
  el('clayScrollRange').hidden = !toggle.checked;
  slider.max = max;
  slider.value = treeScroll;
 }
 function sync() {
  const s = state();
  el('clayStatus').textContent = money.format(s.total / 100) + ' / ' + money.format(s.goal / 100)
   + (s.mounted ? ' · ' + s.balls.length + ' boule(s)' : ' · ' + s.waitingDonors.length + ' don(s) en réserve');
  el('clayMount').disabled = s.total < s.goal || s.mounted;
  el('clayExport').disabled = !s.mounted;
  el('clayMore').hidden = !demo?.mounted;
  el('clayGoal').disabled = !!demo || live.mounted;
  el('clayTest').textContent = demo ? 'Quitter le test rapide' : 'Lancer le test rapide';
  updateScroll();
 }
 function addOrnament(s, name) {
  const tier = Math.floor(s.balls.length / 9);
  const taken = new Set(s.balls.slice(tier * 9).map(ball => ball.slot));
  const available = slots(tier).map((_, index) => index).filter(index => !taken.has(index));
  const slot = available[Math.floor(Math.random() * available.length)];
  const color = colors[Math.floor(Math.random() * colors.length)];
  s.balls.push({ tier, slot, color, name });
 }
 function add(cents, name, id, test = false) {
  const s = test ? demo : live;
  if (!s || !Number.isSafeInteger(cents) || cents <= 0 || (id && s.seen.includes(id))) return;
  if (id) s.seen.push(id);
  s.total += cents;
  if (test) demoTotals.set(name, (demoTotals.get(name) || 0) + cents);
  s.last = name;
  if (s.mounted) {
   addOrnament(s, name);
   if (s === state()) ballAt = performance.now();
  } else {
   s.waitingDonors.push(name);
   if (s === state() && isActive()) strokes.push(Math.min(1, s.total / s.goal));
  }
  if (!test) persist();
  sync();
 }
 function cancelDemo() {
  clearTimeout(demoTimer);
  demo = null;
  treeScroll = 0;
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
  for (const name of s.waitingDonors) addOrnament(s, name);
  s.waitingDonors = [];
  s.mounted = true;
  if (s.balls.length) ballAt = performance.now();
  treeScroll = 0;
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
  treeScroll = 0;
  strokes = [];
  strokeStarted = null;
  shownProgress = 0;
  persist();
  sync();
 };
 el('clayFitMode').onchange = updateScroll;
 el('clayScrollMode').onchange = updateScroll;
 el('clayScroll').oninput = () => { treeScroll = Number(el('clayScroll').value); };
 el('clayExport').onclick = () => {
  const s = state();
  if (!s.mounted) return;
  const canvas = document.createElement('canvas');
  const imageHeight = treeHeight(s.balls.length);
  const scale = Math.min(4, 8192 / imageHeight);
  canvas.height = Math.floor(imageHeight * scale);
  const imageWidth = Math.max(280, imageHeight * .37);
  canvas.width = Math.floor(imageWidth * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  paintTree(ctx, s.balls, imageWidth, imageHeight, 0, -1, leader());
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
  scroll(delta, x, y) {
   if (!state().mounted || el('clayScrollControls').hidden || !el('clayScrollMode').checked
    || x < 30 || x > 310 || y < 230 || y > 870) return false;
   const next = Math.max(0, Math.min(Number(el('clayScroll').max), Math.round(treeScroll + delta)));
   if (next === treeScroll) return false;
   treeScroll = next;
   el('clayScroll').value = treeScroll;
   return true;
  },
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
   ctx.fillStyle = '#fff5d9';
   ctx.beginPath();
   ctx.roundRect(18, 100, 504, 110, 12);
   ctx.fill();
   ctx.strokeStyle = '#e2a145';
   ctx.lineWidth = 3;
   ctx.stroke();
   ctx.fillStyle = '#862442';
   ctx.font = 'bold 28px system-ui';
   ctx.fillText(money.format(s.total / 100) + ' / ' + money.format(s.goal / 100), 32, 141, 460);
   ctx.fillStyle = '#eddbc1';
   ctx.fillRect(32, 153, 476, 10);
   const progressColor = ctx.createLinearGradient(32, 153, 508, 153);
   progressColor.addColorStop(0, '#c52757');
   progressColor.addColorStop(.52, '#e87830');
   progressColor.addColorStop(1, '#27946f');
   ctx.fillStyle = progressColor;
   ctx.fillRect(32, 153, 476 * progress, 10);
   ctx.fillStyle = '#245445';
   ctx.font = 'bold 15px system-ui';
   const message = s.mounted ? s.balls.length + ' boule(s) · un don, une boule'
    : progress === 1 ? 'Objectif atteint · l’étoile est prête' : 'Chaque don façonne l’argile';
   ctx.fillText((demo ? 'TEST · ' : '') + message, 32, 188, 476);
   ctx.translate(30, 230);
   ctx.beginPath();
   ctx.rect(0, 0, 280, 640);
   ctx.clip();
   if (s.mounted) {
    const scroll = !el('clayScrollControls').hidden && el('clayScrollMode').checked ? treeScroll : null;
    paintTree(ctx, s.balls, 280, TREE_VIEW_HEIGHT, now, now - ballAt, leader(), scroll);
   } else {
    ctx.fillStyle = '#fff0d5';
    ctx.fillRect(0, 0, 280, 640);
    ctx.fillStyle = '#d8a574';
    ctx.fillRect(0, 380, 280, 260);
    ctx.fillStyle = '#70452a27';
    ctx.beginPath();
    ctx.ellipse(140, 410, 105, 38, 0, 0, 2 * Math.PI);
    ctx.fill();
    if (strokeStarted === null && strokes.length) strokeStarted = now;
    const phase = strokeStarted === null ? 0 : Math.min(1, (now - strokeStarted) / 590);
    const allowsMotion = !reducedMotion.matches;
    const press = allowsMotion ? Math.sin(phase * Math.PI) : 0;
    const breath = now * 2 * Math.PI / 4200;
    const idleWeight = allowsMotion ? 1 - .82 * press : 0;
    const leftSway = Math.sin(breath) * idleWeight;
    const rightSway = Math.sin(breath - .4) * idleWeight;
    const shape = strokes.length ? shownProgress + (strokes[0] - shownProgress) * phase : progress;
    if (phase === 1) {
     shownProgress = strokes.shift();
     strokeStarted = null;
    }
    paintStar(ctx, 140, 334 + press * 6, 100 - press * 5, shape);
    hand(ctx, 8 + press * 45 + leftSway * 1.8, 270 + press * 36 - leftSway * 4,
     1, press, leftSway * .025);
    hand(ctx, 272 - press * 43 - rightSway * 1.8, 413 - press * 28 - rightSway * 3.6,
     -1, press, rightSway * .027);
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
