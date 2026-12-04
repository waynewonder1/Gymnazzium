import { useNavigate } from 'react-router-dom';
import { personaFor } from '../../data/personas';

// "Set up for you": what the "Which sounds most like you?" answer changed in the plan.
function PersonaNote({ profile }) {
  const navigate = useNavigate();
  const persona = personaFor(profile);
  if (!persona) return null;
  return (
    <div className="persona-note">
      <div className="persona-note-head">
        <span className="persona-note-icon" aria-hidden="true">{persona.icon}</span>
        <div>
          <span className="muted small">Your plan is set up for</span>
          <strong>{persona.label}</strong>
        </div>
        <button type="button" className="link-btn" onClick={() => navigate('/#register', { state: { edit: true } })}>Change</button>
      </div>
      <ul>
        {persona.points.map((p) => <li key={p}>{p}</li>)}
      </ul>
    </div>
  );
}

export default PersonaNote;
