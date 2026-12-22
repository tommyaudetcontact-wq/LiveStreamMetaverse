const test = require('node:test');
const assert = require('node:assert/strict');
const Matter = require('../public/assets/matter.js');
const modulePromise = import('../public/assets/santa-game.mjs');
const entry = (id, cents = 100) => ({ creditId: id, name: id, type: 'heart', profile: { cents }, live: { isTest: true } });

function advance(game, predicate, limit = 120 * 15) {
  for (let i = 0; i < limit && !predicate(); i++) game.step();
  assert.ok(predicate(), 'The game must complete the requested physical sequence');
}

test('thirty one-dollar gifts reach maximum anger, with a physical ragdoll and guaranteed repeat bin shots', async () => {
  const { SantaGame } = await modulePromise;
  for (const random of [() => 0, () => .99]) {
    const game = new SantaGame({ Matter, random });
    game.setActive(true);
    for (let i = 0; i < 29; i++) game.add(entry('donor-' + i));
    advance(game, () => !game.pending && !game.current, 120 * 180);
    assert.equal(game.state.hits, 29);
    assert.equal(game.state.wins, 0);
    assert.ok(game.anger < 1);
    for (let i = 0; i < 3; i++) {
      game.add(entry('max-' + i));
      advance(game, () => game.current?.phase === 'flight');
      assert.ok(game.rig.parts.length >= 10);
      assert.ok(game.rig.composite.constraints.length >= 9);
      advance(game, () => !game.current);
      assert.equal(game.state.wins, i + 1);
      assert.equal(game.voiceLevel, 9);
    }
  }
});

test('five gifts per Santa voice level and the elf restarts quietly after a hit', async () => {
  const { SantaGame } = await modulePromise;
  const spoken = [];
  const voices = { play(kind, level) { spoken.push({ kind, level }); return .05; }, stop() {}, setActive() {} };
  const game = new SantaGame({ Matter, voices });
  game.setActive(true);
  for (let i = 0; i < 2401; i++) game.step();
  assert.deepEqual(spoken.filter(s => s.kind === 'fetes').map(s => s.level), [0, 1]);
  for (let i = 0; i < 6; i++) game.add(entry('voice-' + i, 1));
  advance(game, () => !game.pending && !game.current, 120 * 90);
  assert.deepEqual(spoken.filter(s => s.kind === 'noel').map(s => s.level), [0, 0, 0, 0, 0, 1]);
  assert.equal(game.elfLevel, 0);
  const before = spoken.length;
  for (let i = 0; i < 1201; i++) game.step();
  assert.equal(spoken[before].kind, 'fetes');
  assert.equal(spoken[before].level, 0);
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
