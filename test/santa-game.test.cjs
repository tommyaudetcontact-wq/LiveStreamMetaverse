const test = require('node:test');
const assert = require('node:assert/strict');
const Matter = require('../public/assets/matter.js');
const modulePromise = import('../public/assets/santa-game.mjs');
const entry = (id, cents = 100) => ({ creditId: id, name: id, type: 'heart', profile: { cents }, live: { isTest: true } });

function advance(game, predicate, limit = 120 * 15) {
  for (let i = 0; i < limit && !predicate(); i++) game.step();
  assert.ok(predicate(), 'The game must complete the requested physical sequence');
}

test('twenty one-dollar gifts reach maximum anger, with a physical ragdoll and guaranteed repeat bin shots', async () => {
  const { SantaGame } = await modulePromise;
  for (const random of [() => 0, () => .99]) {
    const game = new SantaGame({ Matter, random });
    game.setActive(true);
    for (let i = 0; i < 19; i++) game.add(entry('donor-' + i));
    advance(game, () => !game.pending && !game.current, 120 * 180);
    assert.equal(game.state.hits, 19);
    assert.equal(game.state.wins, 0);
    assert.ok(game.anger < 1);
    for (let i = 0; i < 3; i++) {
      game.add(entry('max-' + i));
      advance(game, () => game.current?.phase === 'flight');
      assert.ok(game.rig.parts.length >= 10);
      assert.ok(game.rig.composite.constraints.length >= 9);
      advance(game, () => !game.current);
      assert.equal(game.state.wins, i + 1);
    }
  }
});

test('maximum anger reaches the bin on its first airborne arc with exactly one impact', async () => {
  const { SantaGame, BIN_X, GROUND } = await modulePromise;
  for (const hits of [0, 1]) for (const seed of [0, .5, .99]) {
    let impacts = 0;
    const voices = { play: () => .05, impact: () => impacts++, stop() {}, setActive() {} };
    const game = new SantaGame({ Matter, voices, random: () => seed });
    game.state.hits = hits;
    game.setActive(true);
    game.add(entry('direct', game.state.goal));
    advance(game, () => game.current?.phase === 'flight');
    let elapsed = 0;
    let reachedApex = false;
    while (game.current.phase === 'flight' && elapsed < 3) {
      const before = game.center();
      if (before.vy >= 0) reachedApex = true;
      if (before.x < BIN_X - 350 && game.current.time > .1) {
        assert.ok(before.y < GROUND - 70, 'No early landing before the bin');
        assert.ok(game.rig.parts.every(p => p.body.frictionAir === 0), 'No airborne landing drag');
      }
      game.step(); elapsed += 1 / 120;
      if (reachedApex && game.current.phase === 'flight') {
        assert.ok(game.center().vy > 0, 'No second upward propulsion after the apex');
      }
    }
    assert.equal(game.current.phase, 'result');
    assert.equal(game.current.inBin, true);
    assert.ok(elapsed < 2.5, 'A brisk uninterrupted flight');
    advance(game, () => !game.current);
    assert.equal(impacts, 1);
    assert.equal(game.state.wins, 1);
    assert.equal(game.pending, 0);
  }
});

test('elf retains its last waiting level, Santa grows louder and the impact follows both voices', async () => {
  const { SantaGame } = await modulePromise;
  const events = [];
  let game;
  const voices = {
    play(kind, level) { events.push({ kind, level, time: game.clock }); return .2; },
    impact() { events.push({ kind: 'impact', time: game.clock }); }, stop() {}, setActive() {}
  };
  game = new SantaGame({ Matter, voices, random: () => .6 });
  game.setActive(true);
  for (let i = 0; i < 721; i++) game.step();
  assert.deepEqual(events.map(e => e.level), [0, 1]);
  events.length = 0;
  for (let i = 0; i < 2; i++) game.add(entry('voice-' + i, 1000));
  advance(game, () => !game.pending && !game.current, 120 * 40);
  assert.deepEqual(events.map(e => e.kind), ['fetes', 'noel', 'impact', 'fetes', 'noel', 'impact']);
  assert.deepEqual(events.filter(e => e.kind === 'fetes').map(e => e.level), [1, 0]);
  assert.deepEqual(events.filter(e => e.kind === 'noel').map(e => e.level), [5, 9]);
  for (let i = 0; i < events.length; i += 3) {
    assert.ok(events[i + 1].time - events[i].time >= .32);
    assert.ok(events[i + 2].time - events[i + 1].time >= .64);
  }
  assert.equal(game.elfLevel, 0);
});

test('a gift starts the waiting elf dialogue immediately, without an arrival or replacing a flying elf', async () => {
  const { SantaGame } = await modulePromise;
  const spoken = [];
  const voices = { play(kind, level) { spoken.push({kind, level}); return .2; }, stop() {}, setActive() {} };
  const game = new SantaGame({ Matter, voices });
  game.setActive(true);
  game.elfLevel = 4;
  game.add(entry('waiting-elf'));
  game.step();
  assert.equal(game.current.phase, 'elfVoice');
  assert.equal(game.current.time, 0);
  assert.equal(game.current.elfVoiceLevel, 4);
  assert.deepEqual(spoken, [{kind: 'fetes', level: 4}]);
  assert.equal(game.rig, null);
  assert.equal(game.state.hits, 0);
  advance(game, () => game.current?.phase === 'flight');
  const rig = game.rig;
  game.add(entry('next-elf'));
  game.step();
  assert.equal(game.current.entry.creditId, 'waiting-elf');
  assert.equal(game.rig, rig);
  assert.equal(game.pending, 1);
  advance(game, () => game.current?.entry.creditId === 'next-elf');
  assert.equal(game.current.phase, 'elfVoice');
  assert.equal(game.current.elfVoiceLevel, 0);
});

test('kick variants visibly deliver zero, partial, half, single, double and triple whole-body flips', async () => {
  const { SantaGame } = await modulePromise;
  for (const cents of [1, 2000]) for (const direction of [-1, 1]) {
    for (let variant = 0; variant < 6; variant++) {
      let calls = 0;
      const random = () => ++calls === 1 ? (variant + .1) / 6 : direction < 0 ? .1 : .9;
      const game = new SantaGame({ Matter, random });
      game.setActive(true);
      game.add(entry('flip', cents));
      advance(game, () => game.current?.phase === 'flight');
      const expected = [0,.12,.5,1,2,3][variant] * direction;
      assert.equal(game.current.flipTurns, expected);
      const duration = game.current.flipDuration;
      const initial = game.current.flipStartAngle;
      let measuredTurns = 0;
      while (game.current.phase === 'flight' && game.current.time < duration * .7) {
        game.step();
        measuredTurns = (game.rig.torso.body.angle - initial) / (2 * Math.PI);
      }
      assert.ok(Math.abs(measuredTurns - expected * .7) < .08,
        `Visible torso rotation must match variant ${expected}: observed ${measuredTurns}`);
      advance(game, () => game.current?.phase === 'result');
      if (cents === 2000) assert.equal(game.current.inBin, true);
    }
  }
});

test('idle elf repeats every three seconds, grows to maximum and stays there', async () => {
  const { SantaGame } = await modulePromise;
  const spoken = [];
  let game;
  const voices = { play(kind, level) { spoken.push({kind, level, time: game.clock}); return 1; }, stop() {}, setActive() {} };
  game = new SantaGame({ Matter, voices });
  game.setActive(true);
  advance(game, () => spoken.length === 11, 120 * 34);
  assert.deepEqual(spoken.map(s => s.level), [0,1,2,3,4,5,6,7,8,9,9]);
  assert.ok(spoken.every(s => s.kind === 'fetes'));
  assert.ok(Math.abs(spoken[0].time - 3) < .02);
  for (let i = 1; i < spoken.length; i++) assert.ok(Math.abs(spoken[i].time - spoken[i-1].time - 3) < .02);
});

test('legacy default becomes twenty dollars without losing gifts or custom goals', async () => {
  const { SantaGame } = await modulePromise;
  const saved = { goal: 3000, total: 1200, hits: 3, queue: [entry('waiting')], seen: ['waiting'] };
  const storage = { getItem: () => JSON.stringify(saved), setItem() {} };
  const game = new SantaGame({ Matter, storage });
  assert.equal(game.state.goal, 2000);
  assert.equal(game.state.total, 1200);
  assert.equal(game.pending, 1);
  assert.ok(game.seen.has('waiting'));
  saved.goal = 2500;
  assert.equal(new SantaGame({ Matter, storage }).state.goal, 2500);
  saved.goal = 3000; saved.settingsVersion = 2;
  assert.equal(new SantaGame({ Matter, storage }).state.goal, 3000);
});

test('mode changes preserve pending identities, deduplication and paused flight', async () => {
  const { SantaGame } = await modulePromise;
  const game = new SantaGame({ Matter });
  game.setActive(true);
  game.add(entry('first'));
  game.add(entry('second'));
  game.add(entry('second'));
  advance(game, () => game.current?.phase === 'flight');
  const waiting = game.releaseWaiting();
  assert.deepEqual(waiting.map(g => g.creditId), ['second']);
  const position = game.center();
  game.setActive(false);
  for (let i = 0; i < 120; i++) game.step();
  assert.deepEqual(game.center(), position);
  assert.equal(game.state.hits, 1);
  game.setActive(true);
  game.add(waiting[0]);
  game.add(entry('first'));
  advance(game, () => !game.pending && !game.current);
  assert.equal(game.state.hits, 2);
  assert.equal(game.state.total, 200);
});

test('refresh restores flying limb poses without charging the donation again', async () => {
  const { SantaGame } = await modulePromise;
  const values = new Map();
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  const game = new SantaGame({ Matter, storage });
  game.setActive(true);
  game.add(entry('reload'));
  advance(game, () => game.current?.phase === 'flight');
  for (let i = 0; i < 60; i++) game.step();
  game.persist();
  const restored = new SantaGame({ Matter, storage });
  assert.deepEqual(restored.center(), game.center());
  restored.setActive(true);
  advance(restored, () => !restored.current);
  assert.equal(restored.state.total, 100);
  assert.equal(restored.state.hits, 1);
});
