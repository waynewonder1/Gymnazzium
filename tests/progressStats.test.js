import { before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { doneIndexes, monthGrid, mondayOf, records, thisWeek, weeklyCounts, weightSeries, withWeight, workoutLog } from '../src/lib/progressStats.js';
import { compareFor, parsePhotoName, photoName } from '../src/lib/photos.js';
import { mergeProgress } from '../src/lib/storage.js';
import { emptyProgress, freezeToday, profileFor } from './helpers.js';

// Today = Monday 12 Oct 2026 + 15 days = Tuesday 27 Oct 2026 (plan started 12 Oct).
before(() => freezeToday('2026-10-27T09:00:00'));

const profile = profileFor({ lookingFor: 'Gym work', schedule: '5+ days a week' });
const withDone = (indexes, extra = {}) => ({ ...emptyProgress(), done: Object.fromEntries(indexes.map((i) => [i, true])), ...extra });

describe('progress overview', () => {
  test('weeks run Monday to Sunday', () => {
    assert.equal(mondayOf(new Date(2026, 9, 27)).toDateString(), new Date(2026, 9, 26).toDateString());
    assert.equal(mondayOf(new Date(2026, 10, 1)).toDateString(), new Date(2026, 9, 26).toDateString()); // a Sunday
  });

  test('counts workouts per calendar week, oldest first, this week last', () => {
    const weeks = weeklyCounts(profile, withDone([0, 1, 2, 7, 8, 14, 15]), 4);
    assert.deepEqual(weeks.map((w) => w.count), [0, 3, 2, 2]);
    assert.equal(weeks.at(-1).start.toDateString(), new Date(2026, 9, 26).toDateString());
  });

  test('this week: done vs planned training days', () => {
    const w = thisWeek(profile, withDone([14, 15]));
    assert.equal(w.done, 2);
    assert.ok(w.planned >= 4 && w.planned <= 7, `planned ${w.planned}`);
  });

  test('recent workouts are newest first with sets, kg and records', () => {
    const progress = withDone([0, 2], {
      lifts: { benchPress: { 0: [{ w: 40, r: 8 }], 2: [{ w: 45, r: 8 }, { w: 45, r: 0 }] } },
    });
    const log = workoutLog(profile, progress);
    assert.deepEqual(log.map((w) => w.index), [2, 0]);
    assert.equal(log[0].sets, 1); // the 0-rep set doesn't count
    assert.equal(log[0].volume, 360);
    assert.equal(log[0].prs, 1);
    assert.equal(log[1].prs, 0); // the first session only sets the baseline
    assert.ok(log[0].title);
  });

  test('personal records: heaviest set per exercise and the longest run', () => {
    const progress = withDone([0, 2], {
      lifts: { benchPress: { 0: [{ w: 40, r: 8 }], 2: [{ w: 50, r: 5 }] }, pushup: { 1: [{ r: 20 }], 3: [{ r: 15 }] } },
      runs: { 4: { km: 3, sec: 1200 }, 6: { km: 5, sec: 1800 } },
    });
    const byId = Object.fromEntries(records(profile, progress).map((r) => [r.id, r.value]));
    assert.equal(byId.benchPress, '50 kg × 5');
    assert.equal(byId.pushup, '20 reps');
    assert.equal(byId.run, '5 km');
  });

  test('month calendar starts on Monday and marks done days', () => {
    const cells = monthGrid(profile, withDone([0, 3]), 2026, 9); // October 2026 starts on a Thursday
    assert.equal(cells.slice(0, 3).every((c) => c === null), true);
    const done = cells.filter((c) => c?.done).map((c) => c.day);
    assert.deepEqual(done, [12, 15]);
  });

  test('done list ignores un-ticked days', () => {
    assert.deepEqual(doneIndexes({ done: { 3: true, 1: true, 2: false } }), [1, 3]);
  });
});

describe('body weight', () => {
  test('one weigh-in per day, sorted by date, 0 removes it', () => {
    let p = withWeight(emptyProgress(), 72.34, new Date(2026, 9, 20));
    p = withWeight(p, 71.9, new Date(2026, 9, 27));
    p = withWeight(p, 71.5, new Date(2026, 9, 27)); // same day: replaces
    assert.deepEqual(weightSeries(p).map((w) => w.kg), [72.3, 71.5]);
    assert.deepEqual(weightSeries(withWeight(p, 0, new Date(2026, 9, 20))).map((w) => w.iso), ['2026-10-27']);
  });

  test('weigh-ins from another device are kept when merging', () => {
    const merged = mergeProgress({ weights: { '2026-10-20': 72 } }, { weights: { '2026-10-27': 71 } });
    assert.deepEqual(merged.weights, { '2026-10-20': 72, '2026-10-27': 71 });
  });
});

describe('progress photos', () => {
  test('file names carry the date and pose, nothing personal', () => {
    const name = photoName('2026-12-04', 'side', 'k3x9ab');
    assert.equal(name, '2026-12-04_side_k3x9ab.jpg');
    assert.deepEqual(parsePhotoName(name), { date: '2026-12-04', pose: 'side' });
    assert.equal(parsePhotoName('selfie.png'), null);
    assert.equal(parsePhotoName('2026-12-04_face_k3x9ab.jpg'), null);
  });

  test('then vs now: first and latest of the same pose', () => {
    const photos = [
      { name: 'b', date: '2026-11-20', pose: 'front' },
      { name: 'a', date: '2026-10-01', pose: 'front' },
      { name: 'c', date: '2026-12-01', pose: 'side' },
    ];
    const c = compareFor(photos, 'front');
    assert.equal(c.then.date, '2026-10-01');
    assert.equal(c.now.date, '2026-11-20');
    assert.equal(c.days, 50);
    assert.equal(compareFor(photos, 'side'), null);
  });
});
