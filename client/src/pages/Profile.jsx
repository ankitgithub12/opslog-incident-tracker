import { useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import { api } from '../api/client.js';
import { Avatar } from '../components/Avatar.jsx';
import { FormError } from '../components/FormError.jsx';
import { FormField } from '../components/FormField.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useSubmit } from '../hooks/useSubmit.js';
import { checkForm } from '../utils/checkForm.js';
import { formatDate } from '../utils/format.js';

/** Says that a form was saved. The element stays in the page so screen readers announce it. */
function Saved({ children }) {
  return (
    <p role="status" className="form-saved">
      {children}
    </p>
  );
}

function DetailsForm() {
  const { user, updateProfile } = useAuth();
  const [saved, setSaved] = useState(false);
  const { submit, saving, error } = useSubmit(async (values) => {
    setSaved(false);
    await updateProfile(values);
    setSaved(true);
  });

  return (
    <section className="panel" aria-labelledby="details-heading">
      <h2 id="details-heading">Your details</h2>
      <form onSubmit={submit} onChange={() => setSaved(false)}>
        <FormError error={error} />
        <FormField
          label="Full name"
          name="name"
          autoComplete="name"
          required
          minLength={2}
          maxLength={80}
          defaultValue={user.name}
          hint="Shown on incidents, comments and the team page."
          error={error?.fields?.name}
        />
        <FormField
          label="Team or workspace (optional)"
          name="workspace"
          autoComplete="organization"
          minLength={2}
          maxLength={80}
          defaultValue={user.workspace}
          error={error?.fields?.workspace}
        />
        <div className="actions">
          <button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
          <Saved>{saved && 'Your details are saved.'}</Saved>
        </div>
      </form>
    </section>
  );
}

function PasswordForm() {
  const { changePassword } = useAuth();
  const [saved, setSaved] = useState(false);
  const { submit, saving, error } = useSubmit(async ({ currentPassword, newPassword, repeat }, form) => {
    setSaved(false);
    checkForm(form, { currentPassword, newPassword, repeat }, [
      ['currentPassword', (text) => text !== '', 'Enter your current password.'],
      ['newPassword', () => newPassword.length >= 8, 'Password must be at least 8 characters.'],
      ['repeat', () => repeat === newPassword, "The new passwords don't match."],
    ]);
    await changePassword({ currentPassword, newPassword });
    form.reset();
    setSaved(true);
  });

  return (
    <form onSubmit={submit} onChange={() => setSaved(false)} noValidate>
      <p className="detail">Changing it logs you out on your other devices.</p>
      <FormError error={error} />
      <FormField
        label="Current password"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        required
        error={error?.fields?.currentPassword}
      />
      <FormField
        label="New password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        required
        hint="Use 8+ characters with a number or symbol."
        error={error?.fields?.newPassword}
      />
      <FormField label="Repeat new password" name="repeat" type="password" autoComplete="new-password" required />
      <div className="actions">
        <button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Change password'}
        </button>
        <Saved>{saved && 'Your password is changed.'}</Saved>
      </div>
    </form>
  );
}

/** For people who only log in with Google. The email proves the address is theirs. */
function AddPassword() {
  const { user } = useAuth();
  const [sent, setSent] = useState(false);
  const { submit, saving, error } = useSubmit(async () => {
    await api.post('/auth/forgot-password', { email: user.email });
    setSent(true);
  });

  return (
    <form onSubmit={submit}>
      <p className="detail">
        You log in with Google. If you also want to log in with your email, we can send you a link to add a password.
        Using it logs you out everywhere.
      </p>
      <FormError error={error} />
      <div className="actions">
        <button type="submit" className="button-outline" disabled={saving || sent}>
          Email me a link
        </button>
        <Saved>{sent && `Check ${user.email} for the link. It works for 30 minutes.`}</Saved>
      </div>
    </form>
  );
}

function signInMethods({ password, google }) {
  if (password && google) return 'Google, or email and password';
  return google ? 'Google' : 'Email and password';
}

function Fact({ label, children }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function Profile() {
  const { user, logout } = useAuth();
  const { openTour } = useOutletContext();
  const { data, error, reload } = useFetch('/profile');

  return (
    <>
      <PageHeader title="Your profile" description="Your details, your incidents and how you log in.">
        <button type="button" className="button-outline" onClick={openTour}>
          Take the tour
        </button>
        {/* Only shown on small phones, where the top bar has no room for it. */}
        <button type="button" className="button-outline profile-logout" onClick={logout}>
          Log out
        </button>
      </PageHeader>
      <div className="profile">
        <section className="panel" aria-label="About you">
          <div className="profile-person">
            <Avatar name={user.name} />
            <div>
              <strong>{user.name}</strong>
              <span className="detail">{user.role === 'admin' ? 'Admin' : 'Engineer'}</span>
            </div>
          </div>
          <dl className="profile-facts">
            <Fact label="Email">{user.email}</Fact>
            {user.workspace && <Fact label="Team">{user.workspace}</Fact>}
            <Fact label="Joined">{formatDate(user.createdAt)}</Fact>
            {data && (
              <>
                <Fact label="Logs in with">{signInMethods(data.signIn)}</Fact>
                <Fact label="Incidents reported">{data.incidents.reported}</Fact>
                <Fact label="Assigned and unresolved">
                  <Link to={`/incidents?status=unresolved&assignee=${user.id}`}>
                    {data.incidents.assigned} {data.incidents.assigned === 1 ? 'incident' : 'incidents'}
                  </Link>
                </Fact>
                <Fact label="Assigned and fixed">{data.incidents.fixed}</Fact>
              </>
            )}
          </dl>
        </section>
        <div className="profile-forms">
          <DetailsForm />
          {data ? (
            <section className="panel" aria-labelledby="password-heading">
              <h2 id="password-heading">{data.signIn.password ? 'Change password' : 'Add a password'}</h2>
              {data.signIn.password ? <PasswordForm /> : <AddPassword />}
            </section>
          ) : (
            <LoadStatus error={error} onRetry={reload} />
          )}
        </div>
      </div>
    </>
  );
}
