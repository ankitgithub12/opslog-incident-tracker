import { useState } from 'react';
import { useOutletContext } from 'react-router';
import { api } from '../api/client.js';
import { Avatar } from '../components/Avatar.jsx';
import { FormError } from '../components/FormError.jsx';
import { FormField } from '../components/FormField.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { RotaEditor } from '../components/RotaEditor.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useSubmit } from '../hooks/useSubmit.js';
import { formatDateTime } from '../utils/format.js';

function ShiftForm({ shift, users, onSave, onCancel }) {
  const { submit, saving, error } = useSubmit(({ userId }) => onSave(userId || null));

  return (
    <form className="shift-form" onSubmit={submit}>
      <FormError error={error} />
      <FormField
        as="select"
        label={`On call from ${formatDateTime(shift.startsAt)}`}
        name="userId"
        defaultValue={shift.isCover ? shift.user.id : ''}
        error={error?.fields?.userId}
      >
        <option value="">Follow the rota</option>
        {users.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </FormField>
      <div className="actions">
        <button type="submit" disabled={saving}>
          Save shift
        </button>
        <button type="button" className="button-outline" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/** `users` is only given to admins, who can change shifts. */
function Shift({ shift, isCurrent, users, onChange }) {
  const [editing, setEditing] = useState(false);
  const { user, startsAt, isCover } = shift;

  if (editing) {
    return (
      <li>
        <ShiftForm
          shift={shift}
          users={users}
          onSave={async (userId) => {
            await onChange(shift.day, userId);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }

  return (
    <li>
      <Avatar name={user.name} />
      <div>
        <strong>{user.name}</strong>
        <span className="detail">From {formatDateTime(startsAt)}</span>
      </div>
      {isCurrent && <span className="pill">On call now</span>}
      {isCover && <span className="pill">Covering</span>}
      {users && (
        <button
          type="button"
          className="link"
          aria-label={`Change the shift from ${formatDateTime(startsAt)}`}
          onClick={() => setEditing(true)}
        >
          Change
        </button>
      )}
    </li>
  );
}

function Rota({ members, isDefault, users, onSave }) {
  const [editing, setEditing] = useState(false);

  return (
    <aside className="panel" aria-labelledby="rota-heading">
      <h2 id="rota-heading">Who takes turns</h2>
      {editing ? (
        <RotaEditor
          members={isDefault ? [] : members}
          users={users}
          onSave={async (ids) => {
            await onSave(ids);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <>
          {isDefault ? (
            <p>No rota has been chosen yet, so everyone on the team takes turns.</p>
          ) : (
            <ol className="rota-members">
              {members.map(({ id, name }) => (
                <li key={id}>
                  <strong>{name}</strong>
                </li>
              ))}
            </ol>
          )}
          {users ? (
            <button type="button" className="button-outline" onClick={() => setEditing(true)}>
              {isDefault ? 'Choose a rota' : 'Change rota'}
            </button>
          ) : (
            <p className="detail">Only admins can change the schedule.</p>
          )}
        </>
      )}
    </aside>
  );
}

export function OnCall() {
  const { user } = useAuth();
  const { checkNow } = useOutletContext();
  const { data, error, reload } = useFetch('/on-call');
  const team = useFetch('/users').data?.users;
  const users = user.role === 'admin' ? team : undefined;

  async function save(path, body) {
    await api.put(path, body);
    reload();
    // Also updates who is on call in the sidebar.
    checkNow();
  }

  return (
    <>
      <PageHeader title="On-call schedule" description="Who to call first when something breaks. Each shift lasts one day." />
      {data ? (
        <div className="incident-body">
          <ol className="panel people">
            {data.shifts.map((shift, index) => (
              <Shift
                key={shift.day}
                shift={shift}
                isCurrent={index === 0}
                users={users}
                onChange={(day, userId) => save(`/on-call/shifts/${day}`, { userId })}
              />
            ))}
          </ol>
          <Rota
            members={data.members}
            isDefault={data.isDefault}
            users={users}
            onSave={(members) => save('/on-call/rota', { members })}
          />
        </div>
      ) : (
        <LoadStatus error={error} onRetry={reload} />
      )}
    </>
  );
}
