import { before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { dayFor, getDay, swapOptions, swappedDay, totalDays } from '../src/lib/plan.js';
import { exercises } from '../src/data/workouts.js';
import { registration } from '../src/data/guide.js';
import { emptyProgress, freezeToday, profileFor } from './helpers.js';

before(() => freezeToday());

const firstTrainDay = (profile) => {
  for (let i = 0; i < totalDays(profile); i++) if (getDay(profile, i).type === 'train' && swapOptions(profile, getDay(profile, i)).length) return i;
  return -1;
};

describe('"Change workout" for one day', () => {
  test('every path offers swaps on training days, and every swap builds a real workout', () => {
    for (const lookingFor of registration.lookingFor)
      for (const level of ['Beginner', 'Advanced']) {
        const profile = profileFor({ lookingFor, level });
        const i = firstTrainDay(profile);
        assert.ok(i >= 0, `${lookingFor}: no swappable day`);
        const planned = getDay(profile, i);
        for (const { key, label } of swapOptions(profile, planned)) {
          const day = swappedDay(profile, planned, key);
          assert.ok(day, `${lookingFor} ${label}`);
          assert.equal(day.type, 'train');
          assert.equal(day.index, i);
          assert.equal(day.swappedFrom, planned.title);
          assert.ok(day.items.length >= 3, `${lookingFor} ${label}: ${day.items.length} exercises`);
          for (const it of day.items) assert.ok(exercises[it.id], `${it.id} is not an exercise`);
        }
      }
  });

  test('gym members get Lower body; other paths get no-equipment sessions', () => {
    const gym = profileFor();
    const gymDay = getDay(gym, firstTrainDay(gym));
    assert.ok(swapOptions(gym, gymDay).some((s) => s.key === 'lower'));
    const home = profileFor({ lookingFor: 'Home workout' });
    const homeDay = getDay(home, firstTrainDay(home));
    assert.ok(!swapOptions(home, homeDay).some((s) => s.key === 'lower'));
    // The same no-equipment session as the gym's "Can't make it to the gym?" home version.
    assert.equal(swappedDay(home, homeDay, 'upper').title, 'Upper body');
  });

  test('only the swapped day changes, and the home version still works on it', () => {
    const profile = profileFor();
    const i = firstTrainDay(profile);
    const progress = { ...emptyProgress(), swapDays: { [i]: 'upper' } };
    const day = dayFor(profile, progress, i);
    assert.equal(day.sessionKey, 'upper');
    assert.equal(day.title, 'Upper body');
    assert.deepEqual(dayFor(profile, progress, i + 1), getDay(profile, i + 1));
    const home = dayFor(profile, { ...progress, homeDays: { [i]: true } }, i);
    assert.ok(home.atHome);
    assert.equal(home.gymTitle, 'Upper body');
    assert.equal(home.swappedFrom, getDay(profile, i).title);
  });

  test('no swaps on rest days, run-only days or a member\'s own routine', () => {
    const profile = profileFor({ schedule: '2 days a week' });
    let rest = 0;
    while (getDay(profile, rest).type !== 'rest') rest++;
    assert.deepEqual(swapOptions(profile, getDay(profile, rest)), []);
    assert.equal(dayFor(profile, { ...emptyProgress(), swapDays: { [rest]: 'push' } }, rest).type, 'rest');
    const runDay = { type: 'train', sessionKey: 'run', items: [{ id: 'run' }] };
    assert.deepEqual(swapOptions(profile, runDay), []);
    const routine = profileFor({ planMode: 'custom', routine: { days: {} } });
    assert.deepEqual(swapOptions(routine, { type: 'train', sessionKey: 'x', items: [{ id: 'squat' }] }), []);
  });
});

test('syncing with the account keeps changed workouts and "back to plan"', async () => {
  const { mergeProgress } = await import('../src/lib/storage.js');
  const merged = mergeProgress({ swapDays: { 3: 'push', 5: 'legs' }, homeDays: { 2: true } }, { swapDays: { 4: 'upper', 5: null }, homeDays: { 2: false } });
  assert.deepEqual(merged.swapDays, { 3: 'push', 4: 'upper', 5: null });
  assert.equal(merged.homeDays[2], false);
});
