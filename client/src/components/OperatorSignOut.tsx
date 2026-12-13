import { useState } from 'react';

export default function OperatorSignOut({ onLogout }: { onLogout: () => Promise<void> }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function signOut() {
    setPending(true);
    setError('');
    try {
      await onLogout();
    } catch {
      setError('Could not sign out. Try again.');
      setPending(false);
    }
  }

  return (
    <div>
      <button type="button" disabled={pending} onClick={signOut} className="text-sm font-semibold underline-offset-4 hover:underline disabled:opacity-60">
        {pending ? 'Signing out…' : 'Sign out'}
      </button>
      {error && <p role="alert" className="mt-1 text-xs">{error}</p>}
    </div>
  );
}
