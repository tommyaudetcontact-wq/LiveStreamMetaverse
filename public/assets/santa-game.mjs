const STORAGE = 'metaverse-santa-v1';
export const GROUND = 650;
export const BIN_X = 6000;
const STEP = 1000 / 120;
const GRAVITY = 2;
const ELF_INTERVAL = 3;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

export class SantaVoices {
  constructor(base = new URL('./santa/audio/', import.meta.url)) {
    this.base = base;
    this.enabled = true;
    this.volume = .75;
    this.status = 'Clique pour activer les voix';
    this.context = null;
    this.buffers = new Map();
    this.sources = new Set();
    this.active = false;
    this.loading = null;
  }

  async unlock() {
    const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioContext) return false;
    try {
      this.context ??= new AudioContext();
      await this.context.resume();
      if (!this.master) {
        this.master = this.context.createGain();
        const limiter = this.context.createDynamicsCompressor();
        limiter.threshold.value = -4;
        limiter.knee.value = 3;
        limiter.ratio.value = 10;
        limiter.attack.value = .003;
        limiter.release.value = .12;
        this.master.connect(limiter);
        limiter.connect(this.context.destination);
      }
      this.setVolume(this.volume);
      this.loading ??= this.load();
      await this.loading;
      return this.context.state === 'running';
    } catch {
      this.status = 'Voix indisponibles · réessaie Activer les voix';
      this.loading = null;
      return false;
    }
  }

  async load() {
    this.status = 'Préparation des voix…';
    const response = await fetch(new URL('clips.json', this.base));
    if (!response.ok) throw Error('Clips absents');
    this.clips = await response.json();
    await Promise.all(Object.entries(this.clips).flatMap(([kind, clips]) => clips.map(async (clip, i) => {
      const response = await fetch(new URL(clip.file, this.base));
      if (!response.ok) throw Error('Réplique absente');
      this.buffers.set(kind + i, await this.context.decodeAudioData(await response.arrayBuffer()));
    })));
    this.status = 'Les 20 répliques sont prêtes';
  }

  setVolume(value) {
    this.volume = clamp(Number(value) || 0, 0, 1);
    if (this.master) this.master.gain.value = this.enabled && this.active ? this.volume : 0;
  }

  setActive(active) {
    this.active = active;
    if (!active) this.stop();
    this.setVolume(this.volume);
  }

  stop() {
    for (const source of this.sources) { try { source.stop(); } catch {} }
    this.sources.clear();
  }

  play(kind, level) {
    const index = clamp(Math.floor(level), 0, 9);
    const buffer = this.buffers.get(kind + index);
    if (kind === 'noel') this.stop();
    if (!this.enabled || !this.active || !buffer || this.context?.state !== 'running') {
      return this.clips?.[kind]?.[index]?.duration || (kind === 'noel' ? .9 : 1.3);
    }
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.connect(this.master);
    source.onended = () => this.sources.delete(source);
    this.sources.add(source);
    source.start();
    return buffer.duration;
  }

  impact() {
    if (!this.enabled || !this.active || this.context?.state !== 'running' || !this.master) return;
    const context = this.context, now = context.currentTime;
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * .16), context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * Math.exp(-i / (context.sampleRate * .025));
    const noise = context.createBufferSource();
    noise.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 1800;
    const gain = context.createGain(); gain.gain.value = .65;
    noise.connect(filter); filter.connect(gain); gain.connect(this.master);
    const thud = context.createOscillator();
    thud.frequency.setValueAtTime(145, now);
    thud.frequency.exponentialRampToValueAtTime(45, now + .13);
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(.75, now);
    envelope.gain.exponentialRampToValueAtTime(.001, now + .17);
    thud.connect(envelope); envelope.connect(this.master);
    for (const source of [noise, thud]) {
      this.sources.add(source);
      source.onended = () => {
        this.sources.delete(source); source.disconnect();
        if (source === noise) { filter.disconnect(); gain.disconnect(); }
        else envelope.disconnect();
      };
      source.start(now);
      source.stop(now + .18);
    }
  }
}

function loadState(storage) {
  const empty = { settingsVersion: 2, goal: 2000, total: 0, hits: 0, wins: 0, queue: [], seen: [], current: null,
    cooldownSeconds: { hit: 30, bin: 120 }, cooldown: null };
  try {
    const saved = JSON.parse(storage?.getItem(STORAGE) || 'null');
    if (!saved || !Number.isSafeInteger(saved.total) || saved.total < 0 ||
        !Number.isSafeInteger(saved.hits) || saved.hits < 0) return empty;
    return { ...empty, ...saved,
      settingsVersion: 2,
      cooldownSeconds: Object.fromEntries(Object.entries(empty.cooldownSeconds).map(([kind, fallback]) =>
        [kind, Number.isFinite(saved.cooldownSeconds?.[kind]) ? clamp(saved.cooldownSeconds[kind], 0, 3600) : fallback])),
      cooldown: ['hit', 'bin'].includes(saved.cooldown?.kind) && Number.isFinite(saved.cooldown?.elapsed)
        ? { kind: saved.cooldown.kind, elapsed: clamp(saved.cooldown.elapsed, 0, 3600) } : null,
      goal: saved.settingsVersion !== 2 && saved.goal === 3000 ? 2000 : clamp(Math.round(Number(saved.goal) || 2000), 1, 100000000),
      queue: (saved.queue || []).filter(validGift),
      seen: (saved.seen || []).filter(id => typeof id === 'string'),
      current: saved.current && validGift(saved.current.entry) ? saved.current : null };
  } catch { return empty; }
}

function validGift(entry) {
  return entry && typeof entry.creditId === 'string' && typeof entry.name === 'string' &&
    Number.isSafeInteger(entry.profile?.cents) && entry.profile.cents > 0;
}

export class SantaGame {
  constructor({ Matter, voices, storage = null, random = Math.random } = {}) {
    this.M = Matter;
    this.voices = voices || { play: () => .1, stop() {}, setActive() {} };
    this.storage = storage;
    this.random = random;
    this.state = loadState(storage);
    this.seen = new Set(this.state.seen);
    this.active = false;
    this.paused = false;
    this.clock = 0;
    this.last = 0;
    this.accumulator = 0;
    this.elfLevel = 0;
    this.elfHasSpoken = false;
    this.elfAt = ELF_INTERVAL;
    this.elfSpeakingUntil = 0;
    this.camera = { x: 240, y: 440, width: 650 };
    this.viewRatio = .67;
    this.confetti = [];
    this.message = 'Un don, une envolée.';
    this.saveAt = 0;
    this.engine = Matter.Engine.create({ gravity: { x: 0, y: GRAVITY },
      positionIterations: 12, velocityIterations: 10, constraintIterations: 8, enableSleeping: false });
    this.floor = Matter.Bodies.rectangle(14000, GROUND + 30, 30000, 60,
      { isStatic: true, friction: .75, restitution: .12 });
    this.binFloor = Matter.Bodies.rectangle(BIN_X, GROUND - 10, 230, 35, { isStatic: true });
    this.binWall = Matter.Bodies.rectangle(BIN_X + 112, GROUND - 105, 25, 210,
      { isStatic: true, restitution: .12 });
    Matter.Composite.add(this.engine.world, [this.floor, this.binFloor, this.binWall]);
    this.rig = null;
    if (this.state.current?.phase === 'flight' || this.state.current?.phase === 'result') {
      this.createRig();
      const poses = this.state.current.poses;
      if (Array.isArray(poses) && poses.length === this.rig.parts.length) {
        poses.forEach((pose, i) => {
          if (![pose.x, pose.y, pose.vx, pose.vy, pose.angle, pose.spin].every(Number.isFinite)) return;
          const body = this.rig.parts[i].body;
          Matter.Body.setPosition(body, { x: pose.x, y: pose.y });
          Matter.Body.setAngle(body, pose.angle);
          Matter.Body.setVelocity(body, { x: pose.vx, y: pose.vy });
          Matter.Body.setAngularVelocity(body, pose.spin);
        });
      } else this.launch();
    }
  }

  get anger() { return clamp(this.state.total / this.state.goal, 0, 1); }
  get current() { return this.state.current; }
  get pending() { return this.state.queue.length; }
  get cooldownRemaining() {
    const cooldown = this.state.cooldown;
    return cooldown ? Math.max(0, this.state.cooldownSeconds[cooldown.kind] - cooldown.elapsed) : 0;
  }

  setCooldownSeconds(kind, seconds) {
    if (!['hit', 'bin'].includes(kind) || !Number.isFinite(seconds) || seconds < 0 || seconds > 3600) return false;
    this.state.cooldownSeconds[kind] = seconds;
    this.persist();
    return true;
  }

  add(entry) {
    if (!validGift(entry)) return false;
    if (this.seen.has(entry.creditId)) return true;
    this.seen.add(entry.creditId);
    this.state.queue.push(structuredClone(entry));
    this.persist();
    return true;
  }

  releaseWaiting() {
    const entries = this.state.queue.splice(0);
    if (this.current && !this.current.charged) {
      entries.unshift(this.current.entry);
      this.state.current = null;
    }
    for (const entry of entries) this.seen.delete(entry.creditId);
    this.persist();
    return entries;
  }

  setActive(active) {
    this.active = active;
    this.last = 0;
    this.accumulator = 0;
    this.voices.setActive(active && !this.paused);
    this.persist();
  }

  togglePause() {
    this.paused = !this.paused;
    this.last = 0;
    this.voices.setActive(this.active && !this.paused);
  }

  setGoal(cents) {
    if (!Number.isSafeInteger(cents) || cents < 1 || cents > 100000000) return false;
    this.state.goal = cents;
    this.persist();
    return true;
  }

  reset() {
    this.clearRig();
    this.state.total = this.state.hits = this.state.wins = 0;
    if (this.current && !this.current.charged) this.state.queue.unshift(this.current.entry);
    this.state.current = null;
    this.state.cooldown = null;
    this.elfLevel = 0;
    this.elfHasSpoken = false;
    this.elfAt = this.clock + ELF_INTERVAL;
    this.voices.stop();
    this.message = 'Le Père Noël reprend son calme. Les dons en file sont gardés.';
    this.persist();
  }

  persist() {
    if (this.current && this.rig) {
      this.current.poses = this.rig.parts.map(({ body }) => ({ x: body.position.x, y: body.position.y,
        vx: body.velocity.x, vy: body.velocity.y, angle: body.angle, spin: body.angularVelocity }));
    }
    this.state.seen = [...this.seen];
    try { this.storage?.setItem(STORAGE, JSON.stringify(this.state)); } catch {}
  }

  update(now) {
    if (!this.active || this.paused) { this.last = 0; return; }
    const elapsed = this.last ? clamp(now - this.last, 0, 80) : 0;
    this.last = now;
    this.accumulator += elapsed;
    while (this.accumulator >= STEP) {
      this.step(STEP / 1000);
      this.accumulator -= STEP;
    }
    if (this.clock >= this.saveAt) { this.saveAt = this.clock + 1; this.persist(); }
  }

  step(dt = STEP / 1000) {
    if (!this.active || this.paused) return;
    this.clock += dt;
    if (this.state.cooldown) {
      this.state.cooldown.elapsed += dt;
      if (this.cooldownRemaining <= .000001) this.state.cooldown = null;
    }
    const flying = this.current?.phase === 'flight' || this.current?.phase === 'result';
    const desiredWidth = flying ? 1150 : 650;
    this.camera.width += (desiredWidth - this.camera.width) * (1 - Math.exp(-dt * 3));
    const { Body, Engine } = this.M;
    if (!this.current && !this.state.cooldown && this.state.queue.length) {
      const entry = this.state.queue.shift();
      this.state.current = { entry, charged: false, phase: 'ready', time: 0,
        voiceDuration: 0,
        kick: this.state.hits % 2 === 0 };
      this.message = 'Merci ' + entry.name + ' !';
      this.persist();
    }
    const current = this.current;
    if (!current) {
      if (this.clock >= this.elfAt) {
        if (this.elfHasSpoken) this.elfLevel = Math.min(9, this.elfLevel + 1);
        this.elfSpeakingUntil = this.clock + this.voices.play('fetes', this.elfLevel);
        this.elfHasSpoken = true;
        this.elfAt = this.clock + ELF_INTERVAL;
      }
      this.follow(240, GROUND - this.camera.width * this.viewRatio * .48, dt);
      return;
    }
    current.time += dt;
    // Legacy saved arrivals also resume in place, without replaying a walk-in.
    if (current.phase === 'ready' || current.phase === 'arrive') {
      current.phase = 'elfVoice';
      current.time = 0;
      current.elfVoiceLevel = this.elfLevel;
      this.voices.stop();
      current.voiceDuration = this.voices.play('fetes', current.elfVoiceLevel);
      this.elfSpeakingUntil = this.clock + current.voiceDuration;
      this.persist();
    }
    if (current.phase === 'elfVoice' && current.time >= current.voiceDuration + .12) {
      current.phase = 'voice';
      current.time = 0;
      const totalAfterGift = this.state.total + current.entry.profile.cents;
      current.santaVoiceLevel = clamp(Math.floor(totalAfterGift / this.state.goal * 10), 0, 9);
      current.voiceDuration = this.voices.play('noel', current.santaVoiceLevel);
      this.persist();
    }
    if (current.phase === 'voice' && current.time >= current.voiceDuration + .12) {
      current.phase = 'windup';
      current.time = 0;
    }
    if (current.phase === 'windup' && current.time >= .32) {
      if (!current.charged) {
        this.state.total = Math.min(Number.MAX_SAFE_INTEGER, this.state.total + current.entry.profile.cents);
        this.state.hits++;
        current.charged = true;
      }
      this.elfLevel = 0;
      this.elfHasSpoken = false;
      this.elfAt = this.clock + ELF_INTERVAL;
      this.elfSpeakingUntil = 0;
      this.launch();
      this.state.cooldown = { kind: 'hit', elapsed: 0 };
      this.voices.impact?.();
      this.persist();
    }
    if (current.phase === 'flight' && this.rig) {
      const center = this.center();
      const max = current.power >= 1;
      if (max && center.x > BIN_X - 350 && center.y > GROUND - 400 && center.vy > 0) {
        // A broad physical funnel makes every maximum-anger shot enter the bin.
        for (const { body } of this.rig.parts) {
          const dx = BIN_X - body.position.x;
          const dy = GROUND - 100 - body.position.y;
          Body.applyForce(body, body.position, { x: clamp(dx * .0000015 * body.mass, -.025, .025),
            y: clamp(dy * .0000008 * body.mass, -.012, .012) });
        }
      }
      Engine.update(this.engine, STEP);
      if (current.kick && Number.isFinite(current.flipRate) &&
          (center.vy < 0 || center.y < GROUND - 110) &&
          (!max || center.x < BIN_X - 180)) {
        // Joint damping must not erase the chosen full-body somersault.
        // Rotate the articulated pose about its mass center, preserving its flight path.
        const pivot = this.center();
        const angle = current.flipStartAngle + current.flipRate * Math.min(current.time, current.flipDuration);
        this.M.Composite.rotate(this.rig.composite, angle - this.rig.torso.body.angle, pivot, true);
      }
      const pose = this.center();
      current.distance = Math.max(current.distance || 0, (pose.x - 220) / 6);
      this.follow(pose.x + 120, Math.min(350, pose.y - 110), dt);
      const inBin = max && Math.abs(pose.x - BIN_X) < 65 && pose.y > GROUND - 165 && pose.vy > 0;
      const settled = current.time > 1 && pose.y > GROUND - 75 && Math.abs(pose.vx) + Math.abs(pose.vy) < 2.5;
      if (current.time > .25 && pose.vy > 0 && pose.y > GROUND - 70) {
        for (const { body } of this.rig.parts) body.frictionAir = .035;
      }
      if (inBin || (!max && (settled || current.time > 7))) {
        if (inBin) {
          // Absorb the landing inside the bin instead of ricocheting out at flight speed.
          for (const { body } of this.rig.parts) {
            Body.setVelocity(body, { x: body.velocity.x * .12, y: body.velocity.y * .6 });
            Body.setAngularVelocity(body, body.angularVelocity * .4);
            body.restitution = .05;
            body.frictionAir = .04;
          }
        }
        current.phase = 'result';
        current.time = 0;
        current.inBin = inBin;
        if (inBin) {
          this.state.wins++;
          this.state.cooldown = { kind: 'bin', elapsed: 0 };
        }
        this.message = inBin ? 'Direct à la poubelle ! Merci ' + current.entry.name + ' !' :
          Math.round(current.distance || 0) + ' m · Merci ' + current.entry.name + ' !';
        this.persist();
      }
    } else if (current.phase === 'result') {
      Engine.update(this.engine, STEP);
      // Finish the camera catch-up so the landing stays visible during the result.
      this.follow(current.inBin ? BIN_X : this.center().x,
        GROUND - this.camera.width * this.viewRatio * .48, dt);
      if (current.time > 1.3) {
        this.clearRig();
        this.state.current = null;
        this.persist();
      }
    } else {
      this.follow(240, GROUND - this.camera.width * this.viewRatio * .48, dt);
    }
  }

  follow(x, y, dt) {
    const blend = 1 - Math.exp(-dt * 6);
    this.camera.x += (Math.max(240, x) - this.camera.x) * blend;
    this.camera.y += (y - this.camera.y) * blend;
  }

  clearRig() {
    if (this.rig) this.M.Composite.remove(this.engine.world, this.rig.composite, true);
    this.rig = null;
  }

  createRig() {
    this.clearRig();
    const { Bodies, Body, Composite, Constraint } = this.M;
    const group = Body.nextGroup(true);
    const options = { collisionFilter: { group }, friction: .65, frictionAir: 0,
      restitution: .32, density: .0025, slop: .08 };
    const parts = [];
    const add = (kind, x, y, w, h, color) => {
      const body = kind === 'head' ? Bodies.circle(x, y, w / 2, options) :
        Bodies.rectangle(x, y, w, h, { ...options, chamfer: { radius: Math.min(6, w / 3) } });
      const part = { body, kind, w, h, color };
      parts.push(part);
      return part;
    };
    const x = 220, y = GROUND;
    const torso = add('torso', x, y - 67, 28, 36, '#2c9271');
    const hip = add('hip', x, y - 43, 26, 16, '#b93651');
    const head = add('head', x, y - 102, 29, 29, '#f5d34d');
    const joints = [];
    const join = (a, b, ax, ay, bx, by) => joints.push(Constraint.create({ bodyA: a.body,
      bodyB: b.body, pointA: { x: ax, y: ay }, pointB: { x: bx, y: by },
      length: 0, stiffness: .85, damping: .16 }));
    join(torso, head, 0, -18, 0, 14);
    join(torso, hip, 0, 18, 0, -8);
    for (const side of [-1, 1]) {
      const arm = add('arm', x + side * 18, y - 64, 12, 26, '#2c9271');
      const hand = add('hand', x + side * 18, y - 39, 11, 24, '#f5d34d');
      const thigh = add('leg', x + side * 9, y - 26, 12, 24, '#e9bf54');
      const shin = add('boot', x + side * 9, y - 6, 13, 22, '#19564d');
      join(torso, arm, side * 13, -9, -side * 5, -12);
      join(arm, hand, 0, 13, 0, -12);
      join(hip, thigh, side * 8, 7, 0, -12);
      join(thigh, shin, 0, 12, 0, -11);
    }
    const composite = Composite.create();
    Composite.add(composite, [...parts.map(p => p.body), ...joints]);
    Composite.add(this.engine.world, composite);
    this.rig = { parts, composite, torso };
  }

  center() {
    let mass = 0, x = 0, y = 0, vx = 0, vy = 0;
    for (const { body } of this.rig.parts) {
      mass += body.mass;
      x += body.position.x * body.mass;
      y += body.position.y * body.mass;
      vx += body.velocity.x * body.mass;
      vy += body.velocity.y * body.mass;
    }
    return { x: x / mass, y: y / mass, vx: vx / mass, vy: vy / mass };
  }

  launch() {
    this.createRig();
    const current = this.current;
    const power = this.anger;
    current.power = power;
    current.phase = 'flight';
    current.time = 0;
    current.distance = 0;
    const center = this.center();
    const height = 140 + 750 * Math.pow(power, 1.3);
    const gravity = GRAVITY * .001 * Math.pow(1000 / 60, 2);
    const vy = -Math.sqrt(2 * gravity * height);
    const targetX = power >= 1 ? BIN_X : 220 + 300 + 4300 * Math.pow(power, 1.2);
    const targetY = power >= 1 ? GROUND - 125 : GROUND - 55;
    const duration = (-vy + Math.sqrt(vy * vy + 2 * gravity * (targetY - center.y))) / gravity;
    const vx = (targetX - center.x) / duration;
    if (current.kick) {
      const variants = [0, .12, .5, 1, 2, 3];
      const turns = variants[Math.min(variants.length - 1, Math.floor(this.random() * variants.length))];
      current.flipTurns = turns * (this.random() < .5 ? -1 : 1);
      current.flipDuration = duration / 60;
      current.flipRate = current.flipTurns * Math.PI * 2 / current.flipDuration;
      current.flipStartAngle = this.rig.torso.body.angle;
    }
    const spin = current.kick ? current.flipRate / 60 : -(.055 + power * .025);
    current.flipSpin = spin;
    for (const { body } of this.rig.parts) {
      this.M.Body.setVelocity(body, { x: vx - spin * (body.position.y - center.y),
        y: vy + spin * (body.position.x - center.x) });
      this.M.Body.setAngularVelocity(body, spin + (this.random() - .5) * .04);
    }
  }
}

function rounded(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = '#253432';
  ctx.lineWidth = 2;
  ctx.stroke();
}

const characterArt = new Map();
function sprite(name) {
  if (typeof Image === 'undefined') return null;
  if (!characterArt.has(name)) {
    const image = new Image();
    image.src = new URL('./santa/characters/' + name + '.webp?v=2', import.meta.url);
    characterArt.set(name, image);
  }
  const image = characterArt.get(name);
  return image.complete && image.naturalWidth ? image : null;
}

function elfFace(ctx, x, y, angle, speaking = false) {
  const image = sprite(speaking ? 'elf-head-talk' : 'elf-head');
  if (image) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.drawImage(image, -25, -36, 51, 54); ctx.restore(); return;
  }
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(-1, 1);
  ctx.strokeStyle = '#253432'; ctx.lineWidth = 2;
  ctx.fillStyle = '#f5d34d'; ctx.beginPath(); ctx.ellipse(0, 0, 15, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, -7); ctx.lineTo(-23, -5); ctx.lineTo(-13, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e9bf54'; ctx.beginPath(); ctx.moveTo(-17, -10); ctx.quadraticCurveTo(1, -48, 23, -22);
  ctx.lineTo(9, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ec5366'; ctx.fillRect(-17, -13, 31, 8); ctx.beginPath(); ctx.arc(23, -22, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fffdf2'; ctx.beginPath(); ctx.ellipse(5, -3, 7, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#163d3b'; ctx.beginPath(); ctx.arc(8, -2, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f5d34d'; ctx.beginPath(); ctx.ellipse(15, 3, 8, 5, -.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(8, 8, speaking ? 5 : 3, speaking ? 5 : 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawElf(ctx, game) {
  if (!game.rig) {
    ctx.save();
    const torso = sprite('elf-torso'), hip = sprite('elf-hip'), arm = sprite('elf-arm'), hand = sprite('elf-hand');
    const leg = sprite('elf-leg'), boot = sprite('elf-boot');
    if (torso && hip && arm && hand && leg && boot) {
      for (const side of [-1, 1]) {
        ctx.drawImage(leg, 220 + side * 9 - 6, GROUND - 40, 12, 27);
        ctx.drawImage(boot, 220 + side * 9 - 13, GROUND - 24, 25, 26);
        ctx.drawImage(arm, 220 + side * 16 - 7, GROUND - 80, 14, 27);
        ctx.drawImage(hand, 220 + side * 16 - 7, GROUND - 57, 14, 28);
      }
      ctx.drawImage(hip, 204, GROUND - 52, 33, 22);
      ctx.drawImage(torso, 203, GROUND - 87, 35, 43);
      elfFace(ctx, 220, GROUND - 102, Math.sin(game.clock * 2) * .04, game.clock < game.elfSpeakingUntil);
      ctx.restore(); return;
    }
    rounded(ctx, 207, GROUND - 83, 28, 40, 8, '#2c9271');
    rounded(ctx, 209, GROUND - 44, 10, 35, 4, '#e9bf54');
    rounded(ctx, 223, GROUND - 44, 10, 35, 4, '#e9bf54');
    rounded(ctx, 203, GROUND - 15, 21, 11, 5, '#19564d');
    rounded(ctx, 223, GROUND - 15, 23, 11, 5, '#19564d');
    elfFace(ctx, 220, GROUND - 102, Math.sin(game.clock * 2) * .04, game.clock < game.elfSpeakingUntil);
    ctx.restore();
    return;
  }
  for (const { body, kind, w, h, color } of game.rig.parts) {
    if (kind === 'head') { elfFace(ctx, body.position.x, body.position.y, body.angle); continue; }
    ctx.save(); ctx.translate(body.position.x, body.position.y); ctx.rotate(body.angle);
    const image = sprite('elf-' + kind);
    if (image) {
      const width = kind === 'boot' ? w * 1.9 : w * 1.2;
      ctx.drawImage(image, -width / 2, -h * .58, width, h * 1.16);
      ctx.restore(); continue;
    }
    rounded(ctx, -w / 2, -h / 2, w, h, 4, color);
    if (kind === 'torso') { ctx.fillStyle = '#f9e4a1'; ctx.fillRect(-w / 2, 8, w, 5); }
    if (kind === 'boot') rounded(ctx, -w / 2, h / 2 - 8, w + 10, 9, 4, color);
    ctx.restore();
  }
}

function drawSanta(ctx, game) {
  const phase = game.current?.phase;
  const windup = phase === 'windup' ? clamp(game.current.time / .32, 0, 1) : 0;
  const impact = phase === 'flight' ? Math.max(0, 1 - game.current.time * 4) : 0;
  const kick = game.current?.kick;
  const image = sprite('santa-' + (impact > 0 ? (kick ? 'kick' : 'punch') : phase === 'voice' ? 'shout' : 'idle'));
  if (image) {
    ctx.save();
    const breath = Math.sin(game.clock * 2) * 1.3;
    const height = 178 + breath, width = height * image.naturalWidth / image.naturalHeight;
    ctx.translate(122 + impact * 16 - windup * 8, GROUND);
    ctx.rotate(-windup * .08);
    ctx.drawImage(image, -52, -height, width, height);
    ctx.restore(); return;
  }
  ctx.save(); ctx.translate(122 + impact * 43 - windup * 8, GROUND - 10);
  const breath = Math.sin(game.clock * 2) * 1.7;
  rounded(ctx, -33, -27, 30, 27, 8, '#25393e');
  ctx.save(); ctx.translate(12, -21); ctx.rotate(kick ? -impact * 1.3 + windup * .35 : 0);
  rounded(ctx, -12, 0, 37, 20, 8, '#25393e'); ctx.restore();
  rounded(ctx, -42, -87 + breath, 77, 70, 23, '#c62e4c');
  ctx.fillStyle = '#fff5df'; ctx.fillRect(-42, -32 + breath, 77, 11);
  ctx.fillStyle = '#1c4340'; ctx.fillRect(-43, -47 + breath, 79, 10);
  rounded(ctx, -4, -49 + breath, 19, 15, 3, '#f4c457');
  ctx.save(); ctx.translate(22, -72 + breath); ctx.rotate(kick ? windup * .4 : -impact * 1.3 + windup * .8);
  rounded(ctx, -8, -3, 22, 42, 9, '#a51e3f'); rounded(ctx, -7, 27, 24, 21, 9, '#fff3db'); ctx.restore();
  ctx.strokeStyle = '#253432'; ctx.lineWidth = 2.5;
  ctx.fillStyle = '#f5d34d'; ctx.beginPath(); ctx.ellipse(-2, -102 + breath, 24, 25, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff5df'; ctx.beginPath(); ctx.moveTo(-27, -106 + breath); ctx.quadraticCurveTo(-22, -65, 14, -74);
  ctx.quadraticCurveTo(35, -96, 20, -109 + breath); ctx.quadraticCurveTo(6, -84, -27, -106 + breath); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d63750'; ctx.beginPath(); ctx.moveTo(-29, -117 + breath); ctx.quadraticCurveTo(-24, -165, 26, -132);
  ctx.lineTo(26, -121); ctx.closePath(); ctx.fill(); ctx.stroke();
  rounded(ctx, -29, -126 + breath, 54, 12, 5, '#fff5df');
  ctx.beginPath(); ctx.arc(29, -131 + breath, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fffdf2'; ctx.beginPath(); ctx.ellipse(-10, -108 + breath, 8, 9, 0, 0, Math.PI * 2); ctx.ellipse(8, -108 + breath, 8, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#293b3e'; ctx.beginPath(); ctx.arc(-7, -106 + breath, 3, 0, Math.PI * 2); ctx.arc(11, -106 + breath, 3, 0, Math.PI * 2); ctx.fill();
  const anger = game.anger;
  ctx.strokeStyle = '#713142'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-16, -114 + breath);
  ctx.lineTo(-5, -111 + breath + anger * 4); ctx.moveTo(7, -111 + breath + anger * 4); ctx.lineTo(16, -114 + breath); ctx.stroke();
  ctx.fillStyle = '#edbc3c'; ctx.beginPath(); ctx.ellipse(8, -99 + breath, 10, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawBin(ctx, clock) {
  ctx.save(); ctx.translate(BIN_X, GROUND);
  rounded(ctx, -108, -200, 216, 192, 13, '#1c625c');
  rounded(ctx, -121, -218, 242, 25, 6, '#8ed4bc');
  ctx.fillStyle = '#103d3a'; ctx.fillRect(-91, -197, 182, 28);
  ctx.strokeStyle = '#8bd0b1'; ctx.lineWidth = 5;
  for (let x = -70; x <= 70; x += 35) { ctx.beginPath(); ctx.moveTo(x, -155); ctx.lineTo(x, -40); ctx.stroke(); }
  ctx.fillStyle = '#ffe8ab'; ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'center'; ctx.fillText('POUBELLE', 0, -110);
  ctx.fillStyle = '#ec5366'; ctx.beginPath(); ctx.arc(-107, -225, 9 + Math.sin(clock * 4) * 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawSantaGame(ctx, game, rect, background) {
  const { x, y, width, height } = rect;
  game.viewRatio = height / width;
  const worldWidth = game.camera.width;
  const scale = width / worldWidth;
  const worldHeight = height / scale;
  const left = game.camera.x - worldWidth / 2;
  const top = game.camera.y - worldHeight / 2;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, width, height); ctx.clip();
  ctx.fillStyle = '#25dffe'; ctx.fillRect(x, y, width, height);
  if (background?.complete && background.naturalWidth) {
    ctx.save(); ctx.filter = 'blur(2px)';
    const tileHeight = 760 * scale;
    const tileWidth = tileHeight * background.naturalWidth / background.naturalHeight;
    const offset = ((game.camera.x * scale * .23) % tileWidth + tileWidth) % tileWidth;
    const base = y + (GROUND - top) * scale;
    const tileTop = base - tileHeight * .94;
    // Alternate mirrored tiles so both boundaries meet without a visible seam.
    const first = Math.floor(game.camera.x * scale * .23 / tileWidth);
    for (let tile = -1; tile < Math.ceil(width / tileWidth) + 2; tile++) {
      const xx = x - offset + tile * tileWidth;
      ctx.save();
      if ((first + tile) % 2) { ctx.translate(xx + tileWidth, tileTop); ctx.scale(-1, 1); ctx.drawImage(background, 0, 0, tileWidth, tileHeight); }
      else ctx.drawImage(background, xx, tileTop, tileWidth, tileHeight);
      ctx.restore();
    }
    ctx.restore();
  }
  for (let i = 0; i < 32; i++) {
    const sx = x + ((i * 71.37 - game.camera.x * .025 + game.clock * (4 + i % 3)) % width + width) % width;
    const sy = y + ((i * 43.11 + game.clock * (8 + i % 5)) % height);
    ctx.fillStyle = '#fff7e0a0'; ctx.beginPath(); ctx.arc(sx, sy, .8 + i % 3 * .35, 0, Math.PI * 2); ctx.fill();
  }
  ctx.translate(x - left * scale, y - top * scale); ctx.scale(scale, scale);
  const snow = ctx.createLinearGradient(0, GROUND, 0, GROUND + 180);
  snow.addColorStop(0, '#fff8e8'); snow.addColorStop(1, '#b9dce1');
  ctx.fillStyle = snow; ctx.fillRect(left - 100, GROUND, worldWidth + 200, worldHeight + 1500);
  ctx.strokeStyle = '#b8d5d6'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(left - 100, GROUND); ctx.lineTo(left + worldWidth + 100, GROUND); ctx.stroke();
  for (let i = Math.floor(left / 360); i < (left + worldWidth) / 360 + 1; i++) {
    const px = i * 360;
    ctx.strokeStyle = i % 2 ? '#d64960' : '#2d8b7c'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(px, GROUND + 6); ctx.lineTo(px, GROUND - 48); ctx.quadraticCurveTo(px, GROUND - 72, px + 20, GROUND - 62); ctx.stroke();
  }
  drawBin(ctx, game.clock);
  drawSanta(ctx, game);
  drawElf(ctx, game);
  if (game.current?.phase === 'flight' && game.current.time < .18) {
    ctx.save(); ctx.translate(220, GROUND - 65); ctx.rotate(game.current.time * 2);
    ctx.fillStyle = '#ffdb4d'; ctx.strokeStyle = '#253432'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      const radius = (i % 2 ? 17 : 39) * (1 - game.current.time * 2);
      const xx = Math.cos(angle) * radius, yy = Math.sin(angle) * radius;
      if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  if (game.current && game.rig) {
    const head = game.rig.parts.find(part => part.kind === 'head').body;
    const label = game.current.entry.name;
    ctx.font = 'bold 25px system-ui'; ctx.textAlign = 'center';
    const textWidth = Math.min(330, ctx.measureText(label).width + 22);
    rounded(ctx, head.position.x - textWidth / 2, head.position.y - 68, textWidth, 35, 12, '#173f3ee8');
    ctx.fillStyle = '#fff5d9'; ctx.fillText(label, head.position.x, head.position.y - 43, textWidth - 14);
  }
  if (game.current?.phase === 'voice') {
    rounded(ctx, -10, GROUND - 260, 390, 78, 17, '#fff9e6');
    ctx.font = 'bold 25px system-ui'; ctx.fillStyle = '#a32540'; ctx.textAlign = 'center';
    ctx.fillText('JOYEUX NOËL !', 185, GROUND - 229);
    ctx.font = 'bold 22px system-ui'; ctx.fillStyle = '#19594e';
    ctx.fillText('de ' + game.current.entry.name, 185, GROUND - 199, 362);
  } else if (game.current?.phase === 'elfVoice' || (!game.current && game.clock < game.elfSpeakingUntil)) {
    rounded(ctx, 190, GROUND - 185, 340, 45, 16, '#fff9e6');
    ctx.font = 'bold 22px system-ui'; ctx.fillStyle = '#19594e'; ctx.textAlign = 'center'; ctx.fillText('Joyeux temps des fêtes !', 360, GROUND - 154);
  }
  ctx.restore();
  if (game.paused) {
    ctx.fillStyle = '#16483fc9'; ctx.fillRect(x, y, width, height);
    ctx.fillStyle = '#fff3ce'; ctx.font = 'bold 24px system-ui'; ctx.textAlign = 'center'; ctx.fillText('EN PAUSE', x + width / 2, y + height / 2);
  }
}
