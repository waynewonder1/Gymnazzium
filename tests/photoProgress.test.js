import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { photoProgress } from '../src/lib/progressStats.js';
import { agoText } from '../src/lib/photos.js';
import { COMPARES_PER_30_DAYS, cleanCompare, compareProblem, isCompare } from '../src/lib/bodyCheck.js';
import { buildReminder, photosDueOn } from '../supabase/functions/send-reminders/reminder.ts';
import { getDay } from '../src/lib/plan.js';
import { emptyProgress, profileFor } from './helpers.js';

// Plan starts Monday 12 Oct 2026, sign-up weight 70 kg.
const profile = profileFor();

describe('agoText', () => {
  const today = new Date('2026-12-08T20:00:00');
  test('plain words for how old a photo is', () => {
    assert.equal(agoText('2026-12-08', today), 'today');
    assert.equal(agoText('2026-12-07', today), 'yesterday');
    assert.equal(agoText('2026-11-26', today), '12 days ago');
    assert.equal(agoText('2026-10-08', today), '2 months ago');
    assert.equal(agoText('2025-12-01', today), 'a year ago');
  });
});

describe('photoProgress', () => {
  test('counts workouts between the two photo days and the weight change', () => {
    // Plan days 2, 5 and 30 done: 14 Oct, 17 Oct, 11 Nov. Photos on 15 Oct and 12 Nov.
    const progress = { ...emptyProgress(), done: { 2: true, 5: true, 30: true }, weights: { '2026-11-10': 68.6 } };
    const p = photoProgress(profile, progress, '2026-10-15', '2026-11-12');
    assert.equal(p.days, 28);
    assert.equal(p.workouts, 2); // 14 Oct is before the first photo
    assert.equal(p.kgChange, -1.4); // sign-up 70 kg → 68.6 kg
  });

  test('weight change is unknown without a weigh-in between the photos', () => {
    const p = photoProgress(profile, emptyProgress(), '2026-10-15', '2026-11-12');
    assert.equal(p.kgChange, null);
    assert.equal(p.workouts, 0);
  });
});

describe('what changed (AI comparison)', () => {
  const meta = { pose: 'front', thenDate: '2026-10-15', nowDate: '2026-11-12' };

  test('keeps only known body parts, once each, at most 3', () => {
    const r = cleanCompare({
      usable: true,
      changes: [
        { part: 'Abs', note: 'Abs look more defined' },
        { part: 'Abs', note: 'again' },
        { part: 'Face', note: 'nope' },
        { part: 'Chest', note: 'Chest looks fuller' },
        { part: 'Shoulders', note: 'Broader shoulders' },
        { part: 'Arms', note: 'Bigger arms' },
      ],
      cheer: 'Great work!',
    }, meta);
    assert.deepEqual(r.changes.map((c) => c.part), ['Abs', 'Chest', 'Shoulders']);
    assert.equal(r.kind, 'compare');
    assert.ok(isCompare(r));
    assert.equal(r.cheer, 'Great work!');
  });

  test('unusable photos give no notes', () => {
    assert.deepEqual(cleanCompare({ usable: false }, meta).changes, []);
    assert.equal(cleanCompare(null, meta).usable, false);
  });

  test('Premium only, adults only, monthly limit', () => {
    const now = new Date('2026-12-08T12:00:00');
    assert.match(compareProblem({ age: 25, premium: false, now }), /Premium/);
    assert.match(compareProblem({ age: 16, premium: true, now }), /18/);
    assert.equal(compareProblem({ age: 25, premium: true, now }), '');
    const recent = Array.from({ length: COMPARES_PER_30_DAYS }, () => '2026-12-01T10:00:00Z');
    assert.notEqual(compareProblem({ age: 25, premium: true, recent, now }), '');
  });
});

describe('monthly photo notification', () => {
  test('due 4 weeks after the last photos, Premium only', () => {
    const progress = { photosAt: '2026-11-10' };
    assert.equal(photosDueOn(progress, '2026-12-07', true), false); // 27 days
    assert.equal(photosDueOn(progress, '2026-12-08', true), true); // 28 days
    assert.equal(photosDueOn(progress, '2026-12-08', false), false);
    assert.equal(photosDueOn({}, '2026-12-08', true), false); // never took photos
  });

  test('replaces the rest-day message, never a workout reminder', () => {
    const p = { ...profile, timezone: 'Africa/Nairobi' };
    let rest = -1;
    let train = -1;
    for (let i = 40; i < 60 && (rest < 0 || train < 0); i++) {
      if (getDay(p, i).type === 'rest' && rest < 0) rest = i;
      if (getDay(p, i).type === 'train' && train < 0) train = i;
    }
    const at = (index) => new Date(Date.UTC(2026, 9, 12 + index, 17, 0)); // 20:00 Nairobi
    const progress = { ...emptyProgress(), photosAt: '2026-10-12' };

    assert.match(buildReminder(p, progress, at(rest), true).payload.title, /photos/);
    assert.doesNotMatch(buildReminder(p, progress, at(rest), false).payload.title, /photos/);
    assert.doesNotMatch(buildReminder(p, progress, at(train), true).payload.title, /photos/);
    const trained = { ...progress, done: { [train]: true } };
    assert.match(buildReminder(p, trained, at(train), true).payload.title, /photos/);
  });
});
