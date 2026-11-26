import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import type { PrintedQuestion, QuestionOption } from '../api';
import { Notice } from '../components/Layout';

// Why a question is still printed, in words an admin acts on.
const WHY: Record<string, string> = {
  'page not checked': 'Its page is not checked yet: check the page, then classify again (or fix it here)',
  'no reading': 'The reader has no text for it',
  'reading runs into a heading': 'The reading ran into the next heading',
  figure: 'It has a figure',
  table: 'It has a table the app could not lay out',
  matrix: 'It has a matrix the app could not lay out',
  'kept as printed': 'Kept as printed by hand',
  printed: 'Printed (classify again to see why)',
};

// A Mathematics book's printed questions, resolved one by one: shown as text corrected from the
// printed page, or kept as the printed image. The QUESTION only: never an answer or a solution.
export function PrintedQuestions() {
  const { id = '' } = useParams();
  const [items, setItems] = useState<PrintedQuestion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [why, setWhy] = useState('');
  const [chapter, setChapter] = useState(0);

  useEffect(() => {
    api.printedQuestions(id).then(setItems).catch((e: Error) => setError(e.message));
  }, [id]);

  const reasons = useMemo(() => [...new Set((items ?? []).map((q) => (q.fix ? 'fixed' : q.why)))], [items]);
  const chapters = useMemo(() => [...new Set((items ?? []).map((q) => q.chapter))], [items]);
  const shown = (items ?? []).filter(
    (q) => (!why || (why === 'fixed' ? q.fix : !q.fix && q.why === why)) && (!chapter || q.chapter === chapter),
  );

  function replace(updated: PrintedQuestion | null, questionId: string) {
    setItems((all) => (all ?? []).map((q) => (q.question_id === questionId ? updated ?? { ...q, fix: null } : q)));
  }

  return (
    <>
      <div className="row spread">
        <h1>Printed questions</h1>
        <Link to={`/documents/${id}`}>← Back to the book</Link>
      </div>
      <div className="muted small">
        Questions students still see as a printed picture. Write the question as printed to show it as text, or keep the
        picture. Only the question: answers are always worked out by the tutor. A fix shows at once and stays after every
        classify.
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      {items && (
        <div className="row">
          <select value={why} onChange={(e) => setWhy(e.target.value)}>
            <option value="">Every reason ({items.length})</option>
            {reasons.map((r) => (
              <option key={r} value={r}>
                {r === 'fixed' ? 'Fixed by hand' : WHY[r] ?? r} ({items.filter((q) => (r === 'fixed' ? q.fix : !q.fix && q.why === r)).length})
              </option>
            ))}
          </select>
          <select value={chapter} onChange={(e) => setChapter(Number(e.target.value))}>
            <option value={0}>Every chapter</option>
            {chapters.map((c) => (
              <option key={c} value={c}>Chapter {c}</option>
            ))}
          </select>
          <span className="muted small">{shown.length} shown</span>
        </div>
      )}
      {shown.map((q) => (
        <QuestionCard key={q.question_id} id={id} question={q} onChange={(u) => replace(u, q.question_id)} />
      ))}
    </>
  );
}

function QuestionCard({ id, question, onChange }: { id: string; question: PrintedQuestion; onChange: (q: PrintedQuestion | null) => void }) {
  const [image, setImage] = useState<string | null>(null);
  const [text, setText] = useState(question.fix?.action === 'text' ? question.fix.text : question.reading);
  const [options, setOptions] = useState<QuestionOption[]>(
    question.fix?.action === 'text' && question.fix.options.length ? question.fix.options : question.reading_options,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (question.image_path) api.crop(question.image_path).then((c) => setImage(c.data_uri)).catch(() => setImage(null));
  }, [question.image_path]);

  async function act(run: () => Promise<PrintedQuestion | null>) {
    setBusy(true);
    setError(null);
    try {
      onChange(await run());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  }

  const state = question.fix ? (question.fix.action === 'text' ? '✓ shown as text' : '✓ kept as printed') : WHY[question.why] ?? question.why;
  return (
    <div className="card" style={{ display: 'grid', gap: 10 }}>
      <div className="row spread">
        <b>
          {question.question_id} · {question.kind}
          {question.printed_page ? ` · page ${question.printed_page}` : ''}
        </b>
        <span className={`pill ${question.fix ? 'live' : 'warn'}`}>{state}</span>
      </div>
      <div className="grid2">
        <div>{image ? <img src={image} alt={`Question ${question.question_id} as printed`} style={{ width: '100%', border: '1px solid var(--line)', borderRadius: 8 }} /> : <span className="muted small">No picture</span>}</div>
        <div style={{ display: 'grid', gap: 8 }}>
          <label className="small muted">The question, as printed (leave out figure labels like “A 2 E 3”)</label>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={7} style={{ width: '100%', fontSize: 15 }} />
          {options.length > 0 &&
            options.map((o, n) => (
              <label key={o.label} className="row small">
                ({o.label.toUpperCase()})
                <input value={o.text} style={{ flex: 1 }}
                  onChange={(e) => setOptions((all) => all.map((x, i) => (i === n ? { ...x, text: e.target.value } : x)))} />
              </label>
            ))}
          {error && <Notice tone="error">{error}</Notice>}
          <div className="row">
            <button className="btn" disabled={busy || !text.trim()}
              onClick={() => act(() => api.fixQuestion(id, question.question_id, { action: 'text', text, options }))}>
              Show as text
            </button>
            <button className="btn soft" disabled={busy}
              onClick={() => act(() => api.fixQuestion(id, question.question_id, { action: 'image' }))}>
              Keep as printed
            </button>
            {question.fix && (
              <button className="btn danger" disabled={busy}
                onClick={() => act(async () => { await api.undoQuestionFix(id, question.question_id); return null; })}>
                Undo
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
