import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { TOUR, nextUpdate, tourSteps } from '../src/lib/onboarding.js';
import { UPDATES } from '../src/data/whatsNew.js';

const updates = [
  { id: 'b', date: '2026-12-20' },
  { id: 'a', date: '2026-12-08' },
];

describe("What's new", () => {
  test('members who started before an update see it, newest first', () => {
    assert.equal(nextUpdate({ startDate: '2026-11-01' }, [], updates).id, 'b');
    assert.equal(nextUpdate({ startDate: '2026-11-01' }, ['b'], updates).id, 'a');
    assert.equal(nextUpdate({ startDate: '2026-11-01' }, ['a', 'b'], updates), null);
  });

  test('members who joined after an update never see it', () => {
    assert.equal(nextUpdate({ startDate: '2026-12-10' }, [], updates).id, 'b');
    assert.equal(nextUpdate({ startDate: '2026-12-20' }, [], updates), null);
    assert.equal(nextUpdate(null, [], updates), null);
  });

  test('every update is complete and ids are unique', () => {
    for (const u of UPDATES) {
      assert.match(u.date, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(u.id && u.title && u.text && u.to && u.cta && u.icon);
    }
    assert.equal(new Set(UPDATES.map((u) => u.id)).size, UPDATES.length);
    assert.deepEqual(UPDATES.map((u) => u.date), [...UPDATES.map((u) => u.date)].sort().reverse());
  });
});

describe('tour', () => {
  test('feed stop only with an account, always ends on Today', () => {
    assert.ok(tourSteps({ hasAccount: true }).some((s) => s.to === '/feed'));
    assert.ok(!tourSteps({ hasAccount: false }).some((s) => s.to === '/feed'));
    assert.equal(TOUR.at(-1).to, '/plan');
    assert.ok(TOUR.at(-1).last);
  });
});
