import { useEffect, useState } from 'react';
import { api } from '../api';
import type { BoardClass, Enrolment } from '../api';
import { Notice } from '../components/Layout';

const BOARD_LABELS: Record<string, string> = { STATE: 'State Board', STATE_TAMIL: 'State Board (Tamil)' };
const key = (p: BoardClass) => `${p.board}|${p.class_level}`;

// The boards and classes parents may choose for a child, in "Add child" and "Change class" alike.
// Each cell says whether there is a book for it; with nothing ticked, those with a published book
// are offered.
export function EnrolmentPage() {
  const [data, setData] = useState<Enrolment | null>(null);
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function load(found: Enrolment) {
    setData(found);
    // Nothing ticked yet: start from what is offered now (the published books).
    setTicked(new Set((found.ticked.length ? found.ticked : found.published).map(key)));
  }

  useEffect(() => {
    api.enrolment().then(load).catch((e: Error) => setError(e.message));
  }, []);

  if (!data) return error ? <Notice tone="error">{error}</Notice> : <div className="muted">Loading…</div>;
  const published = new Set(data.published.map(key));
  const uploaded = new Set(data.uploaded.map(key));
  const usingBooks = data.ticked.length === 0;

  function toggle(k: string) {
    setTicked((was) => {
      const next = new Set(was);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
    setNote(null);
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const pairs = [...ticked].map((k) => ({ board: k.split('|')[0], class_level: k.split('|')[1] }));
      load(await api.saveEnrolment(pairs));
      setNote(pairs.length ? 'Saved. Parents see these in "Add child" and "Change class".' : 'Saved: nothing ticked, so the boards and classes with a published book are offered.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="row spread">
        <h1>Boards &amp; classes</h1>
        <button className="btn" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
      <div className="muted small">
        Tick the boards and classes parents may choose for a child, in “Add child” and “Change class”. A child can only be
        added for a ticked one.{' '}
        {usingBooks ? 'Nothing is ticked yet, so those with a published textbook are offered (shown ticked below).' : ''}
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      {note && <Notice tone="ok">{note}</Notice>}
      <div className="card" style={{ overflowX: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th>Board</th>
              {data.classes.map((c) => <th key={c} style={{ textAlign: 'center' }}>{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {data.boards.map((b) => (
              <tr key={b}>
                <td><b>{BOARD_LABELS[b] ?? b}</b></td>
                {data.classes.map((c) => {
                  const k = `${b}|${c}`;
                  const book = published.has(k) ? 'published' : uploaded.has(k) ? 'uploaded' : '';
                  return (
                    <td key={c} style={{ textAlign: 'center' }}
                      title={book === 'published' ? 'A textbook is published' : book === 'uploaded' ? 'A textbook is uploaded, not yet published' : 'No textbook yet'}>
                      <label style={{ display: 'grid', justifyItems: 'center', gap: 2, cursor: 'pointer' }}>
                        <input type="checkbox" checked={ticked.has(k)} onChange={() => toggle(k)} />
                        <span className="small" style={{ color: book === 'published' ? 'var(--green)' : 'var(--ink-soft)' }}>
                          {book === 'published' ? '📗' : book === 'uploaded' ? '📙' : '·'}
                        </span>
                      </label>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="muted small" style={{ marginTop: 10 }}>📗 a textbook is published · 📙 uploaded, not yet published · · no textbook yet. Ticking one with no published book lets parents add a child who will find nothing to learn from yet.</div>
      </div>
    </>
  );
}
