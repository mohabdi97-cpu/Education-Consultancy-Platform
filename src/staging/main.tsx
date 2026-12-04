import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Workspace } from './Workspace';
import { Journey } from './Journey';
import type { Command, Locale, Snapshot } from './types';
import '../styles.css';

const empty: Snapshot = { actor: null, people: [], cases: [], revision: 0 };
const room = new URLSearchParams(location.search).get('demo') === 'qa' ? 'qa' : 'showcase';
const endpoint = '/api/staging?room=' + room;

type Operation =
  | { action: 'sign-in'; personId: string }
  | { action: 'sign-out' }
  | { action: 'command'; caseId: string; command: Command };

function startingLocale(): Locale {
  try {
    return localStorage.getItem('bridgeway-staging-locale') === 'ar' ? 'ar' : 'en';
  } catch {
    return 'en';
  }
}

function App() {
  const [current, setCurrent] = useState<Snapshot>(empty);
  const [locale, setLocale] = useState<Locale>(startingLocale);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();
  const sequence = useRef(0);
  const mutation = useRef(false);

  function updateLocale(value: Locale) {
    setLocale(value);
    try {
      localStorage.setItem('bridgeway-staging-locale', value);
    } catch {
      // The locale remains available for the current page.
    }
  }

  useEffect(() => {
    let disposed = false;
    const refresh = async (showFailure: boolean) => {
      if (mutation.current) return;
      const token = ++sequence.current;
      try {
        const response = await fetch(endpoint, { cache: 'no-store' });
        const body = await response.json() as Snapshot & { error?: string };
        if (!response.ok) throw new Error(body.error || 'Could not load staging.');
        if (!disposed && token === sequence.current) setCurrent(body);
      } catch (error) {
        if (!disposed && showFailure && token === sequence.current) {
          setMessage(error instanceof Error ? error.message : 'Could not load staging.');
        }
      }
    };
    const onFocus = () => { if (document.visibilityState === 'visible') void refresh(false); };
    void refresh(true);
    const timer = window.setInterval(onFocus, 20_000);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      disposed = true;
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, []);

  async function mutate(operation: Operation) {
    if (mutation.current) return false;
    mutation.current = true;
    sequence.current++;
    setBusy(true);
    setMessage(undefined);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(operation),
      });
      const body = await response.json() as Snapshot & { error?: string; errorAr?: string };
      if (!response.ok) {
        if (response.status === 401) setCurrent(previous => ({ ...previous, actor: null, cases: [] }));
        throw new Error((locale === 'ar' && body.errorAr) || body.error || 'Could not save this update.');
      }
      setCurrent(body);
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save this update.');
      return false;
    } finally {
      setBusy(false);
      mutation.current = false;
    }
  }

  const onCommand = (caseId: string, command: Command) => mutate({ action: 'command', caseId, command });

  return <Workspace
    snapshot={current} locale={locale} onLocale={updateLocale}
    onSignIn={personId => void mutate({ action: 'sign-in', personId })}
    onSignOut={() => void mutate({ action: 'sign-out' })}
    onCommand={onCommand} busy={busy} message={message}
  >
    {item => current.actor && <Journey key={`${current.actor.id}/${item.record.id}`} item={item} actor={current.actor} people={current.people} locale={locale} busy={busy} onCommand={onCommand} />}
  </Workspace>;
}

createRoot(document.getElementById('root')!).render(<App />);
