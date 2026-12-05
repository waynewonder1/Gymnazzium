import { before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { bodyWeightPoints, doneIndexes, monthGrid, mondayOf, records, thisWeek, weeklyCounts, weightSeries, withWeight, workoutLog } from '../src/lib/progressStats.js';
import { compareFor, parsePhotoName, photoName, photosDue, videoName, videoProblem } from '../src/lib/photos.js';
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
    assert.deepEqual(parsePhotoName(name), { date: '2026-12-04', pose: 'side', video: false });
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

describe('progress videos', () => {
  test('names and reads video files', () => {
    const name = videoName('2026-12-05', 'video/quicktime', 'ab12cd');
    assert.equal(name, '2026-12-05_video_ab12cd.mov');
    assert.deepEqual(parsePhotoName(name), { date: '2026-12-05', pose: 'video', video: true });
    assert.equal(parsePhotoName('2026-12-05_video_ab12cd.jpg'), null);
    assert.equal(parsePhotoName('2026-12-05_front_ab12cd.mp4'), null);
  });

  test('keeps videos short and small', () => {
    const MB = 1024 * 1024;
    assert.equal(videoProblem({ type: 'video/mp4', size: 20 * MB, seconds: 12 }), '');
    assert.match(videoProblem({ type: 'video/mp4', size: 20 * MB, seconds: 40 }), /15 seconds/);
    assert.match(videoProblem({ type: 'video/mp4', size: 60 * MB, seconds: 10 }), /too big/);
    assert.match(videoProblem({ type: 'video/x-msvideo', size: MB, seconds: 5 }), /MP4 or MOV/);
  });
});

describe('monthly photo reminder', () => {
  const profile = { startDate: '2026-10-01' };
  const today = new Date(2026, 11, 5);
  test('asks for starting photos when there are none', () => {
    assert.deepEqual(photosDue(profile, null, today), { kind: 'first' });
  });
  test('asks again 4 weeks after the last photos', () => {
    assert.deepEqual(photosDue(profile, '2026-11-01', today), { kind: 'again', days: 34 });
    assert.equal(photosDue(profile, '2026-11-20', today), null);
  });
  test('waits until the member has trained a month', () => {
    assert.equal(photosDue({ startDate: '2026-11-20' }, '2026-10-01', today), null);
  });
});

describe('body weight graph', () => {
  test('starts from the sign-up weight so one weigh-in already draws a line', () => {
    const profile = { startDate: '2026-11-01', weight: '80' };
    const pts = bodyWeightPoints(profile, { weights: { '2026-12-05': 78.4 } });
    assert.deepEqual(pts.map((p) => p.kg), [80, 78.4]);
    assert.equal(pts[0].start, true);
  });
  test('no sign-up point when a weigh-in already covers the start day', () => {
    const pts = bodyWeightPoints({ startDate: '2026-11-01', weight: 80 }, { weights: { '2026-11-01': 81 } });
    assert.deepEqual(pts.map((p) => p.kg), [81]);
  });
});

describe('AI body check rules', async () => {
  const { checkProblem, cleanResult } = await import('../src/lib/bodyCheck.js');
  test('adults only, at least one photo, two checks a month', () => {
    const now = new Date('2026-12-05T10:00:00Z');
    assert.match(checkProblem({ age: 17, imageCount: 3, now }), /18 and over/);
    assert.match(checkProblem({ age: 25, imageCount: 0, now }), /at least one/);
    assert.equal(checkProblem({ age: 25, imageCount: 3, recent: ['2026-11-20T10:00:00Z'], now }), '');
    assert.match(checkProblem({ age: 25, imageCount: 3, recent: ['2026-11-20T10:00:00Z', '2026-12-01T10:00:00Z'], now }), /used your 2 checks/);
  });
  test('keeps the AI answer in safe bounds', () => {
    const r = cleanResult({ usable: true, bodyFatLow: 25, bodyFatHigh: 12, calories: 900, proteinGrams: 999, muscle: 'ok', strengths: ['Arms'], focus: [], nutritionTips: [], workoutTips: [], sinceLast: '', encouragement: '' }, { gender: 'Female' });
    assert.equal(r.bodyFatLow, 12);
    assert.equal(r.bodyFatHigh, 17); // range kept to 5 points
    assert.equal(r.calories, 1500); // never below the floor
    assert.equal(r.proteinGrams, 250);
    assert.equal(cleanResult({ usable: false, problem: 'Too dark.' }).usable, false);
  });
});

describe('free check and body parts', async () => {
  const { accessProblem, BODY_PARTS, cleanResult } = await import('../src/lib/bodyCheck.js');
  const { FOCUS_PARTS } = await import('../src/lib/plan.js');
  test('one free check, then Premium', () => {
    assert.equal(accessProblem({ premium: false, freeUsed: false }), '');
    assert.match(accessProblem({ premium: false, freeUsed: true }), /Premium/);
    assert.equal(accessProblem({ premium: true, freeUsed: true }), '');
  });
  test('the AI can only name body parts the plan knows', () => {
    assert.deepEqual(BODY_PARTS, FOCUS_PARTS);
    const r = cleanResult({ usable: true, bodyFatLow: 15, bodyFatHigh: 19, focus: ['Legs', 'Calves', 'Legs', 'Back', 'Chest'], strengths: ['Arms'], calories: 2500, proteinGrams: 140 });
    assert.deepEqual(r.focus, ['Legs', 'Back']);
  });
});
