import { useEffect, useRef, useState } from 'react';
import { exercises } from '../data/workouts';
import { exerciseMeta, muscleGroups } from '../data/exerciseMeta';
import { exerciseMedia, photoSrc } from '../data/exerciseMedia';
import ExerciseCard from '../components/ExerciseCard';
import BodyMap from '../components/BodyMap';
import WorkoutTimer from '../components/WorkoutTimer';

const ids = Object.keys(exercises);
// Which side of the body shows a muscle best, for the filter icons.
const sideFor = (muscle) => (['Back', 'Triceps', 'Glutes'].includes(muscle) ? 'back' : 'front');

// One exercise in the picture grid: its photo, or a body map of the muscles it works.
function ExerciseTile({ id, onOpen }) {
  const ex = exercises[id];
  const meta = exerciseMeta[id];
  const media = exerciseMedia[id];
  return (
    <button type="button" className="ex-tile" onClick={() => onOpen(id)}>
      <span className={`ex-tile-pic${media ? ' photo' : ''}`}>
        {media ? (
          <img src={photoSrc(id, 0)} alt="" loading="lazy" decoding="async" width="640" height={media.wide ? 384 : 800} />
        ) : (
          <BodyMap muscles={meta.muscles} />
        )}
        {media?.video && <span className="ex-tile-badge">▶ Clip</span>}
      </span>
      <span className="ex-tile-name">{ex.name}</span>
      <span className="ex-tile-sub">{meta.muscles[0]}{meta.equipment === 'None' ? ' · No kit' : ''}</span>
    </button>
  );
}

// The full exercise (photos or body map, form cue, starting dose) in a sheet.
function ExerciseSheet({ id, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const close = () => dialog.current?.close();
  return (
    <dialog ref={dialog} className="ex-sheet" aria-label={exercises[id].name} onClose={onClose} onClick={(e) => e.target === dialog.current && close()}>
      <button type="button" className="icon-btn ex-sheet-close" onClick={close} aria-label="Close">✕</button>
      {!exerciseMedia[id] && <BodyMap muscles={exerciseMeta[id].muscles} className="ex-sheet-map" />}
      <ExerciseCard id={id} />
    </dialog>
  );
}

function Exercises() {
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState('All');
  const [noKit, setNoKit] = useState(false);
  const [open, setOpen] = useState(null);
  // Phones: the rest timer opens from a button instead of sitting above the list.
  const [timer, setTimer] = useState(() => !window.matchMedia('(max-width: 980px)').matches);

  const q = query.trim().toLowerCase();
  const list = ids.filter((id) => {
    const ex = exercises[id];
    const meta = exerciseMeta[id];
    if (muscle !== 'All' && !meta.muscles.includes(muscle)) return false;
    if (noKit && meta.equipment !== 'None') return false;
    return !q || ex.name.toLowerCase().includes(q) || ex.cue.toLowerCase().includes(q) || meta.muscles.some((m) => m.toLowerCase().includes(q));
  });

  return (
    <section className="page-top">
      <div className="section-label">Exercise library</div>
      <h1 className="page-title">Every move in your plan.</h1>

      <div className="library-tools">
        <input
          type="search"
          className="search"
          placeholder="Search: push-up, abs, forearms…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search exercises"
        />
        <div className="library-switches">
          <label className="toggle">
            <input type="checkbox" checked={noKit} onChange={(e) => setNoKit(e.target.checked)} />
            No equipment only
          </label>
          <button type="button" className={`chip timer-chip${timer ? ' active' : ''}`} aria-pressed={timer} onClick={() => setTimer(!timer)}>
            ⏱ Rest timer
          </button>
        </div>
      </div>
      <div className="muscle-row" role="group" aria-label="Filter by muscle">
        {['All', ...muscleGroups].map((m) => (
          <button key={m} type="button" className={`muscle-pick${muscle === m ? ' active' : ''}`} aria-pressed={muscle === m} onClick={() => setMuscle(m)}>
            <BodyMap muscles={m === 'All' ? [] : [m]} side={m === 'All' ? 'front' : sideFor(m)} className={m === 'All' ? 'all' : ''} />
            <span>{m}</span>
          </button>
        ))}
      </div>

      <div className={`library${timer ? '' : ' no-timer'}`}>
        <div>
          <p className="muted small result-count">{list.length} exercise{list.length === 1 ? '' : 's'} · tap one for how to do it</p>
          {list.length === 0 ? (
            <p className="muted">Nothing matches. Try another search or muscle.</p>
          ) : (
            <div className="ex-tiles">{list.map((id) => <ExerciseTile key={id} id={id} onOpen={setOpen} />)}</div>
          )}
        </div>
        {timer && (
          <aside className="library-timer">
            <WorkoutTimer />
          </aside>
        )}
      </div>
      {open && <ExerciseSheet key={open} id={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

export default Exercises;
