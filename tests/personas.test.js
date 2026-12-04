import { before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { getDay, homeVersion, totalDays } from '../src/lib/plan.js';
import { exercises } from '../src/data/workouts.js';
import { exerciseMeta } from '../src/data/exerciseMeta.js';
import { registration } from '../src/data/guide.js';
import { GENTLE_SWAPS, applyPersona, personaFor, personas } from '../src/data/personas.js';
import { freezeToday, profileFor } from './helpers.js';

before(() => freezeToday());

const JUMPING = ['jumpSquat', 'highKnees', 'burpees', 'jumpRope', 'sprints'];

describe('"Which sounds most like you?"', () => {
  test('every gentle swap points at a real exercise with library details', () => {
    for (const [from, options] of Object.entries(GENTLE_SWAPS)) {
      assert.ok(exercises[from], `${from} is not an exercise`);
      for (const to of options) {
        assert.ok(exercises[to], `${to} is not an exercise`);
        assert.ok(exerciseMeta[to], `${to} has no library details`);
      }
    }
  });

  test('50 or older: no jumping moves on any path, schedule or level, all year, with a longer warm-up', () => {
    for (const lookingFor of registration.lookingFor)
      for (const schedule of registration.schedules)
        for (const level of ['Beginner', 'Intermediate', 'Advanced']) {
          const profile = profileFor({ lookingFor, schedule, level, goals: ['Lose fat'], timeline: '1 year+', persona: 'over50' });
          for (let i = 0; i < totalDays(profile); i++) {
            const where = `${lookingFor} / ${schedule} / ${level} / day ${i}`;
            for (const day of [getDay(profile, i), homeVersion(profile, getDay(profile, i))].filter(Boolean)) {
              if (day.type !== 'train') continue;
              const ids = day.items.map((it) => it.id);
              assert.ok(ids.length > 0, `${where}: empty workout`);
              for (const id of ids) assert.ok(!JUMPING.includes(id), `${where}: ${id}`);
              assert.equal(new Set(ids).size, ids.length, `${where}: an exercise appears twice (${ids})`);
              for (const it of day.items) assert.ok(it.name && it.dose, `${where}: ${it.id} has no dose`);
              for (const it of day.items) assert.ok(!['Run', 'Speed'].includes(it.group), `${where}: group ${it.group}`);
              assert.match(day.warmup, /8–10 minutes/, where);
              assert.doesNotMatch(`${day.title} ${day.focus}`, /\b(run|jog|sprint)|(?<!no )jump/i, `${where}: ${day.title} · ${day.focus}`);
            }
          }
        }
  });

  test('the same plan without the answer keeps its jumping moves (nothing else changes)', () => {
    const base = { lookingFor: 'Overall cardio', schedule: '4 days a week', goals: ['Lose fat'] };
    const days = (p) => Array.from({ length: 28 }, (_, i) => getDay(p, i));
    const plain = days(profileFor(base)).flatMap((d) => d.items ?? []).map((it) => it.id);
    assert.ok(plain.some((id) => JUMPING.includes(id)), 'expected jumping moves in a normal cardio plan');
    const student = days(profileFor({ ...base, persona: 'student' })).flatMap((d) => d.items ?? []).map((it) => it.id);
    assert.deepEqual(student, plain);
  });

  test('each answer sets sensible defaults', () => {
    const empty = profileFor({ lookingFor: '', level: 'Beginner', goals: [], challenges: [] });
    const student = applyPersona(empty, 'student');
    assert.equal(student.lookingFor, 'Home workout');
    assert.ok(student.challenges.includes('Not enough time'));
    const bb = applyPersona(empty, 'bodybuilder');
    assert.equal(bb.lookingFor, 'Gym work');
    assert.equal(bb.level, 'Intermediate');
    assert.ok(bb.goals.includes('Build muscle'));
    assert.equal(applyPersona({ ...empty, level: 'Advanced' }, 'over50').level, 'Beginner');
    assert.equal(personaFor({ persona: 'beginner' }).label, 'Total beginner');
    assert.equal(personaFor({ persona: '' }), null);
    assert.equal(new Set(personas.map((p) => p.id)).size, personas.length);
  });
});
