import { useState } from 'react';
import { useSubmit } from '../hooks/useSubmit.js';
import { FormError } from './FormError.jsx';
import { FormField } from './FormField.jsx';

/** Lets an admin choose who takes turns, and in what order. */
export function RotaEditor({ members, users, onSave, onCancel }) {
  const [chosen, setChosen] = useState(members);
  const { submit, saving, error } = useSubmit(() => onSave(chosen.map(({ id }) => id)));
  const others = users.filter(({ id }) => !chosen.some((member) => member.id === id));

  const moveUp = (index) => setChosen(chosen.with(index - 1, chosen[index]).with(index, chosen[index - 1]));

  return (
    <form onSubmit={submit}>
      <FormError error={error} />
      <ol className="rota-members">
        {chosen.map(({ id, name }, index) => (
          <li key={id}>
            <strong>{name}</strong>
            {index > 0 && (
              <button type="button" className="link" aria-label={`Move ${name} up`} onClick={() => moveUp(index)}>
                Move up
              </button>
            )}
            <button
              type="button"
              className="link"
              aria-label={`Remove ${name}`}
              onClick={() => setChosen(chosen.filter((member) => member.id !== id))}
            >
              Remove
            </button>
          </li>
        ))}
      </ol>
      {others.length > 0 && (
        <FormField
          as="select"
          label="Add someone"
          value=""
          onChange={(event) => setChosen([...chosen, users.find(({ id }) => id === event.target.value)])}
        >
          <option value="" disabled>
            Choose a person
          </option>
          {others.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </FormField>
      )}
      <p className="detail">The first person takes over the current shift as soon as you save.</p>
      <div className="actions">
        <button type="submit" disabled={saving || chosen.length === 0}>
          Save rota
        </button>
        <button type="button" className="button-outline" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
