import { useState } from "react";
import { AlertTriangle, ArrowLeft, Plus, Play, ShieldCheck, Square, Trash2, UserX } from "lucide-react";
import { students } from "../../mockData/classMockData";
import useClassStore from "../../store/classStore";
import useLiveQuizStore, { INCIDENT_LABELS, invitedIds } from "../../store/liveQuizStore";

const input =
  "rounded-lg border border-border bg-white px-3 py-1.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200";

const statusStyle = {
  draft: "bg-panel text-subtle",
  live: "bg-primary-100 text-primary-800",
  ended: "bg-slate-200 text-slate-700",
};

const blankQuestion = () => ({ text: "", options: ["", "", "", ""], answer: 0 });
const time = (ts) => new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

function NewQuizForm({ onDone }) {
  const classes = useClassStore((s) => s.classes);
  const createExam = useLiveQuizStore((s) => s.createExam);
  const [f, setF] = useState({ title: "", subject: "", durationMin: 30, maxViolations: 3 });
  const [classIds, setClassIds] = useState([]);
  const [studentIds, setStudentIds] = useState([]);
  const [query, setQuery] = useState("");
  const [questions, setQuestions] = useState([blankQuestion()]);
  const [error, setError] = useState("");

  const q = query.trim().toLowerCase();
  const matches = q ? students.filter((s) => !studentIds.includes(s.id) && [s.name, s.login.username].some((v) => v.toLowerCase().includes(q))).slice(0, 5) : [];
  const setQ = (i, patch) => setQuestions((qs) => qs.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const submit = (e) => {
    e.preventDefault();
    const complete = questions.every((x) => x.text.trim() && x.options.every((o) => o.trim()));
    if (!f.title.trim()) return setError("Give the quiz a title.");
    if (classIds.length + studentIds.length === 0) return setError("Invite at least one class or student.");
    if (!complete) return setError("Every question needs a prompt and four filled-in options.");
    createExam({
      title: f.title.trim(),
      subject: f.subject.trim() || "General",
      durationMin: Math.max(1, Number(f.durationMin) || 30),
      maxViolations: Math.max(1, Number(f.maxViolations) || 3),
      invitedClassIds: classIds,
      invitedStudentIds: studentIds,
      questions: questions.map((x, i) => ({ id: `q${i + 1}`, text: x.text.trim(), options: x.options.map((o) => o.trim()), answer: x.answer })),
    });
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-6 rounded-2xl border border-border bg-white p-6">
      <h3 className="font-semibold">New live quiz</h3>
      <div className="grid gap-3 sm:grid-cols-4">
        <input className={`${input} sm:col-span-2`} placeholder="Quiz title" aria-label="Quiz title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <input className={input} placeholder="Subject" aria-label="Subject" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} />
        <label className="flex items-center gap-2 text-sm text-subtle">
          Minutes
          <input type="number" min={1} className={`${input} w-20`} value={f.durationMin} onChange={(e) => setF({ ...f, durationMin: e.target.value })} />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm text-subtle">
        Auto-submit a student after
        <input type="number" min={1} className={`${input} w-16`} value={f.maxViolations} onChange={(e) => setF({ ...f, maxViolations: e.target.value })} />
        flagged incidents
      </label>

      <div>
        <p className="mb-2 text-sm font-medium">Invite whole classes</p>
        {classes.length === 0 ? (
          <p className="text-sm text-subtle">Create a class on the Resources page first.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {classes.map((c) => (
              <label key={c.id} className="flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-sm">
                <input type="checkbox" checked={classIds.includes(c.id)} onChange={() => setClassIds((ids) => (ids.includes(c.id) ? ids.filter((i) => i !== c.id) : [...ids, c.id]))} />
                {c.name} <span className="text-subtle">({c.studentIds.length})</span>
              </label>
            ))}
          </div>
        )}
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">Invite other students</p>
        <input className={`${input} w-full max-w-sm`} placeholder="Search by name or username" aria-label="Search students" value={query} onChange={(e) => setQuery(e.target.value)} />
        {matches.length > 0 && (
          <ul className="mt-1 max-w-sm rounded-lg border border-border">
            {matches.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => { setStudentIds([...studentIds, s.id]); setQuery(""); }} className="w-full px-3 py-2 text-left text-sm hover:bg-panel">
                  {s.name} <span className="text-subtle">· @{s.login.username}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-2 flex flex-wrap gap-2">
          {studentIds.map((id) => (
            <span key={id} className="flex items-center gap-1 rounded-full bg-primary-50 px-3 py-1 text-xs text-primary-800">
              {students.find((s) => s.id === id)?.name}
              <button type="button" onClick={() => setStudentIds(studentIds.filter((i) => i !== id))} aria-label="Remove invite">×</button>
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <p className="text-sm font-medium">Questions (multiple choice)</p>
        {questions.map((x, i) => (
          <div key={i} className="space-y-2 rounded-lg border border-border p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Question {i + 1}</span>
              {questions.length > 1 && (
                <button type="button" onClick={() => setQuestions(questions.filter((_, j) => j !== i))} className="text-subtle hover:text-red-600" aria-label={`Delete question ${i + 1}`}>
                  <Trash2 size={14} />
                </button>
              )}
            </div>
            <input className={`${input} w-full`} placeholder="Question" aria-label={`Question ${i + 1}`} value={x.text} onChange={(e) => setQ(i, { text: e.target.value })} />
            {x.options.map((o, k) => (
              <label key={k} className="flex items-center gap-2 text-sm">
                <input type="radio" name={`correct-${i}`} checked={x.answer === k} onChange={() => setQ(i, { answer: k })} aria-label={`Mark option ${k + 1} correct`} />
                <input className={`${input} flex-1`} placeholder={`Option ${k + 1}`} aria-label={`Question ${i + 1} option ${k + 1}`} value={o} onChange={(e) => setQ(i, { options: x.options.map((v, m) => (m === k ? e.target.value : v)) })} />
              </label>
            ))}
            <p className="text-xs text-subtle">Select the radio button beside the correct option.</p>
          </div>
        ))}
        <button type="button" onClick={() => setQuestions([...questions, blankQuestion()])} className="flex items-center gap-1 text-sm text-primary-700 hover:underline">
          <Plus size={14} /> Add question
        </button>
      </div>

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700">Create quiz</button>
        <button type="button" onClick={onDone} className="rounded-lg border border-border px-4 py-2 text-sm">Cancel</button>
      </div>
    </form>
  );
}

function Monitor({ exam, onBack }) {
  const { attempts, setStatus, removeStudent } = useLiveQuizStore();
  const classes = useClassStore((s) => s.classes);
  const [openId, setOpenId] = useState(null);
  const ids = invitedIds(exam, classes);
  const rows = ids.map((id) => {
    const s = students.find((x) => x.id === id);
    return { id, name: s?.name || `Student ${id}`, attempt: attempts[exam.id]?.[id] };
  });
  const count = (fn) => rows.filter((r) => fn(r.attempt)).length;
  const flagged = count((a) => a && a.incidents.length > 0);

  const stateOf = (a) => (!a ? "Not joined" : a.status === "in_progress" ? "Writing" : a.status === "submitted" ? "Submitted" : "Removed");

  return (
    <div className="space-y-5">
      <button onClick={onBack} className="flex items-center gap-1 text-sm text-primary-700 hover:underline">
        <ArrowLeft size={14} /> All quizzes
      </button>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-semibold">
            {exam.title} <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyle[exam.status]}`}>{exam.status}</span>
          </h2>
          <p className="text-sm text-subtle">
            {exam.subject} · {exam.questions.length} questions · {exam.durationMin} min · auto-submit after {exam.maxViolations} incidents
          </p>
        </div>
        <div className="flex gap-2">
          {exam.status === "draft" && (
            <button onClick={() => setStatus(exam.id, "live")} className="flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700">
              <Play size={14} /> Start exam
            </button>
          )}
          {exam.status === "live" && (
            <button onClick={() => setStatus(exam.id, "ended")} className="flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">
              <Square size={14} /> End exam for everyone
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        {[["Invited", rows.length], ["Writing now", count((a) => a?.status === "in_progress")], ["Submitted", count((a) => a?.status === "submitted")], ["With incidents", flagged]].map(([l, v]) => (
          <div key={l} className="rounded-2xl border border-border bg-white p-4">
            <p className="text-sm text-subtle">{l}</p>
            <p className="text-2xl font-semibold">{v}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-white">
        <table className="w-full min-w-[680px] text-sm">
          <thead>
            <tr className="border-b border-border bg-panel text-left text-subtle">
              <th className="px-4 py-2.5 font-medium">Student</th>
              <th className="px-3 py-2.5 font-medium">Status</th>
              <th className="px-3 py-2.5 font-medium">Answered</th>
              <th className="px-3 py-2.5 font-medium">Score</th>
              <th className="px-3 py-2.5 font-medium">Incidents</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ id, name, attempt: a }) => (
              <FragmentRows key={id}>
                <tr className="border-b border-border">
                  <td className="px-4 py-2.5 font-medium">{name}</td>
                  <td className="px-3 py-2.5">{stateOf(a)}{a?.endReason && a.status !== "in_progress" ? <span className="block text-xs text-subtle">{a.endReason}</span> : null}</td>
                  <td className="px-3 py-2.5">{a ? `${Object.keys(a.answers).length}/${exam.questions.length}` : "–"}</td>
                  <td className="px-3 py-2.5">{a?.score != null ? `${a.score}/${exam.questions.length}` : "–"}</td>
                  <td className="px-3 py-2.5">
                    {a && a.incidents.length > 0 ? (
                      <button onClick={() => setOpenId(openId === id ? null : id)} className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700">
                        <AlertTriangle size={12} /> {a.incidents.length}
                      </button>
                    ) : (
                      <span className="text-subtle">0</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {a?.status === "in_progress" && exam.status === "live" && (
                      <button onClick={() => removeStudent(exam.id, id)} className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline">
                        <UserX size={13} /> Remove
                      </button>
                    )}
                  </td>
                </tr>
                {openId === id && a && (
                  <tr className="border-b border-border bg-panel">
                    <td colSpan={6} className="px-4 py-3">
                      <ul className="space-y-1 text-xs">
                        {a.incidents.map((inc, i) => (
                          <li key={i}>
                            <span className="text-subtle">{time(inc.time)}</span> · {INCIDENT_LABELS[inc.type] || inc.type}
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                )}
              </FragmentRows>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Groups the two <tr> rows a student can have without adding a DOM wrapper.
function FragmentRows({ children }) {
  return <>{children}</>;
}

export default function LiveQuiz() {
  const exams = useLiveQuizStore((s) => s.exams);
  const classes = useClassStore((s) => s.classes);
  const [creating, setCreating] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const selected = exams.find((e) => e.id === selectedId);

  if (selected) return <Monitor exam={selected} onBack={() => setSelectedId(null)} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">Live quiz</h2>
          <p className="text-subtle">
            Run a proctored exam and moderate it live. This is separate from the AI-driven daily quiz students practise with.
          </p>
        </div>
        {!creating && (
          <button onClick={() => setCreating(true)} className="flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700">
            <Plus size={15} /> New live quiz
          </button>
        )}
      </div>

      {creating && <NewQuizForm onDone={() => setCreating(false)} />}

      <div className="grid gap-4 md:grid-cols-2">
        {exams.map((e) => (
          <button key={e.id} onClick={() => setSelectedId(e.id)} className="rounded-2xl border border-border bg-white p-5 text-left transition-colors hover:border-primary-400">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold">{e.title}</h3>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyle[e.status]}`}>{e.status}</span>
            </div>
            <p className="mt-1 text-sm text-subtle">
              {e.subject} · {e.questions.length} questions · {e.durationMin} min
            </p>
            <p className="mt-3 text-sm">{invitedIds(e, classes).length} students invited</p>
          </button>
        ))}
      </div>

      <p className="flex items-start gap-2 rounded-xl bg-primary-50 p-4 text-sm text-primary-900">
        <ShieldCheck size={18} className="mt-0.5 shrink-0" />
        Students write in fullscreen. Copy, paste, right-click and screenshot or print keys are blocked, and leaving the window or fullscreen is logged for you here. A browser cannot stop a phone camera or another device, so treat the incident log as evidence to review, not proof.
      </p>
    </div>
  );
}
