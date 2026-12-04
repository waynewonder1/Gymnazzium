import { before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { bestWeekStreak, daysAway, isComingBack, levelFor, monthRecap, planWeeks, weekStreak, weeklyGoal } from '../src/lib/discipline.js';
import { getDay } from '../src/lib/plan.js';
import { newBadges } from '../src/lib/challenges.js';
import { emptyProgress, freezeToday, profileFor } from './helpers.js';

// Plan starts Monday 12 Oct 2026; today is Wednesday 4 Nov (day 23, week 4).
before(() => freezeToday('2026-11-04T09:00:00'));

const profile = profileFor({ lookingFor: 'Gym work', schedule: '4 days a week' });
const trainDays = (from, to) => Array.from({ length: to - from + 1 }, (_, k) => from + k).filter((i) => getDay(profile, i).type === 'train');
const done = (indexes) => ({ ...emptyProgress(), done: Object.fromEntries(indexes.map((i) => [i, true])) });

describe('weekly goal', () => {
  test('one miss allowed on weeks of 4+ workouts', () => {
    assert.equal(weeklyGoal(5), 4);
    assert.equal(weeklyGoal(4), 3);
    assert.equal(weeklyGoal(3), 3);
    assert.equal(weeklyGoal(2), 2);
  });

  test('weeks in a row: three full weeks hit, this week not over yet', () => {
    const p = done(trainDays(0, 20));
    assert.equal(weekStreak(profile, p, 23), 3);
    const weeks = planWeeks(profile, p, 23);
    assert.equal(weeks.length, 4);
    assert.equal(weeks.at(-1).current, true);
  });

  test('one missed workout in a 4-day week still counts', () => {
    const days = trainDays(0, 20);
    const p = done(days.filter((i) => i !== days[5])); // skip one in week 2
    assert.equal(weekStreak(profile, p, 23), 3);
  });

  test('a week with two misses breaks the run; best run is remembered', () => {
    const w2 = trainDays(7, 13);
    const p = done(trainDays(0, 20).filter((i) => !w2.slice(0, 2).includes(i)));
    assert.equal(weekStreak(profile, p, 23), 1);
    assert.equal(bestWeekStreak(profile, p, 23), 1);
    assert.equal(bestWeekStreak(profile, done(trainDays(0, 20)), 23), 3);
  });

  test('4 strong weeks earns a badge', () => {
    const p = done(trainDays(0, 27));
    assert.ok(newBadges(profile, p, new Date(2026, 10, 9)).includes('weeks-4'));
  });
});

describe('discipline levels', () => {
  test('levels by workouts done, with the gap to the next', () => {
    assert.equal(levelFor(0).name, 'New');
    assert.equal(levelFor(1).name, 'Rookie');
    const l = levelFor(20);
    assert.equal(l.name, 'Consistent');
    assert.equal(l.next.name, 'Disciplined');
    assert.equal(l.toNext, 10);
    assert.equal(l.pct, 33);
    assert.equal(levelFor(500).next, null);
  });
});

describe('welcome back', () => {
  test('after 5+ days since the last workout, not before, and not for someone who never started', () => {
    assert.equal(daysAway(profile, emptyProgress(), 23), null);
    assert.equal(isComingBack(profile, emptyProgress(), 23), false);
    assert.equal(daysAway(profile, done([0, 15]), 23), 8);
    assert.equal(isComingBack(profile, done([0, 15]), 23), true);
    assert.equal(isComingBack(profile, done([0, 20]), 23), false);
  });
});

describe('monthly recap', () => {
  test('last month in numbers', () => {
    const p = { ...done(trainDays(0, 19)), lifts: { benchPress: { 0: [{ w: 40, r: 10 }], 3: [{ w: 50, r: 10 }] } } };
    const r = monthRecap(profile, p, new Date(2026, 10, 3)); // 3 Nov → October
    assert.equal(r.month, 'October');
    assert.equal(r.workouts, trainDays(0, 19).length);
    assert.equal(r.volume, 900);
    assert.equal(r.prs, 1);
    assert.ok(r.pct > 0 && r.pct <= 100);
  });

  test('nothing to show before the plan started or with no workouts', () => {
    assert.equal(monthRecap(profile, done([0]), new Date(2026, 9, 3)), null);
    assert.equal(monthRecap(profile, emptyProgress(), new Date(2026, 10, 3)), null);
  });
});
