import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertTriangle, Clock, Maximize, ShieldAlert } from "lucide-react";
import { students } from "../../../mockData/classMockData";
import useClassStore from "../../../store/classStore";
import useLiveQuizStore, { invitedIds } from "../../../store/liveQuizStore";
import { CURRENT_STUDENT_ID as SID } from "../studentIdentity";

const fsSupported = typeof document !== "undefined" && !!document.documentElement.requestFullscreen;
const enterFullscreen = () => document.documentElement.requestFullscreen?.().catch(() => {});
const clock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

function Notice({ title, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-page p-6">
      <div className="max-w-md rounded-2xl border border-border bg-white p-8 text-center">
        <h1 className="text-xl font-semibold">{title}</h1>
        <div className="mt-2 text-sm text-subtle">{children}</div>
        <Link to="/student/live-quiz" className="mt-5 inline-block rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700">
          Back to live quizzes
        </Link>
      </div>
    </div>
  );
}

// The proctored exam screen. It runs full screen, blocks copy/paste/right-click/print and
// screenshot shortcuts, hides the questions whenever focus or fullscreen is lost, and logs every
// incident for the teacher. Browsers cannot truly prevent screenshots or split screen: the
// goal is to deter, detect and leave an audit trail.
export default function ExamRunner() {
  const { examId } = useParams();
  const exam = useLiveQuizStore((s) => s.exams.find((e) => e.id === examId));
  const attempt = useLiveQuizStore((s) => s.attempts[examId]?.[SID]);
  const { startAttempt, answer, logIncident, submit } = useLiveQuizStore.getState();
  const classes = useClassStore((s) => s.classes);
  const student = students.find((s) => s.id === SID);

  const [begun, setBegun] = useState(false);
  const [covered, setCovered] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [current, setCurrent] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const lastLog = useRef({});

  const writing = begun && attempt?.status === "in_progress";
  const incidents = attempt?.incidents.length || 0;

  // Blocking, detection and logging
  useEffect(() => {
    if (!writing) return undefined;
    const record = (type, group = type) => {
      const t = Date.now();
      if (t - (lastLog.current[group] || 0) < 1500) return;
      lastLog.current[group] = t;
      logIncident(examId, SID, type);
    };
    const block = (type) => (e) => {
      e.preventDefault();
      record(type);
    };
    const uncover = () => setCovered(fsSupported && !document.fullscreenElement);

    const onVisibility = () => {
      if (document.hidden) {
        record("tab_hidden", "focus");
        setCovered(true);
      } else uncover();
    };
    const onBlur = () => {
      record("window_blur", "focus");
      setCovered(true);
    };
    const onFullscreen = () => {
      if (!document.fullscreenElement) {
        record("fullscreen_exit", "fs");
        setCovered(true);
      } else setCovered(false);
    };
    const onResize = () => {
      if (window.innerWidth < window.screen.width * 0.9 || window.innerHeight < window.screen.height * 0.85) record("resize", "fs");
    };
    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      const macShot = e.metaKey && e.shiftKey && ["Digit3", "Digit4", "Digit5"].includes(e.code);
      if (e.key === "PrintScreen" || macShot || (e.metaKey && e.shiftKey && k === "s")) {
        e.preventDefault();
        record("screenshot_key");
        navigator.clipboard?.writeText("").catch(() => {});
      } else if (mod && (k === "c" || k === "x")) block("copy")(e);
      else if (mod && k === "v") block("paste")(e);
      else if (mod && k === "p") block("print")(e);
      else if (k === "f12" || (mod && e.shiftKey && ["i", "j", "c"].includes(k))) block("devtools")(e);
      else if (mod && ["s", "u", "a"].includes(k)) block("shortcut")(e);
    };
    const onKeyUp = (e) => {
      if (e.key === "PrintScreen") {
        record("screenshot_key");
        navigator.clipboard?.writeText("").catch(() => {});
      }
    };
    const stop = (e) => e.preventDefault();
    const warnUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const handlers = [
      [document, "visibilitychange", onVisibility], [window, "blur", onBlur], [window, "focus", uncover],
      [document, "fullscreenchange", onFullscreen], [window, "resize", onResize],
      [document, "copy", block("copy")], [document, "cut", block("copy")], [document, "paste", block("paste")],
      [document, "contextmenu", block("context_menu")], [document, "dragstart", stop], [document, "selectstart", stop],
      [window, "beforeprint", () => record("print")], [document, "keydown", onKeyDown], [document, "keyup", onKeyUp],
      [window, "beforeunload", warnUnload],
    ];
    handlers.forEach(([target, type, fn]) => target.addEventListener(type, fn));
    return () => handlers.forEach(([target, type, fn]) => target.removeEventListener(type, fn));
  }, [writing, examId, logIncident]);

  // Clock + automatic submission on time-out or repeated incidents
  useEffect(() => {
    if (!writing) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [writing]);

  const remaining = writing ? attempt.startedAt + exam.durationMin * 60000 - now : 0;
  useEffect(() => {
    if (!writing) return;
    if (remaining <= 0) submit(examId, SID, "Time ran out");
    else if (incidents >= exam.maxViolations) submit(examId, SID, "Auto-submitted after repeated incidents");
  }, [writing, remaining, incidents, exam?.maxViolations, examId, submit]);

  // Leave fullscreen once the attempt is over
  useEffect(() => {
    if (attempt && attempt.status !== "in_progress" && document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  }, [attempt]);

  const watermark = useMemo(() => {
    const label = `${student?.name || "Student"} · ${student?.admissionNo || SID}`;
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='340' height='200'><text x='20' y='110' transform='rotate(-20 170 100)' font-size='16' font-family='sans-serif' fill='rgba(15,49,43,0.09)'>${label}</text></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }, [student]);

  if (!exam || !invitedIds(exam, classes).includes(SID)) {
    return <Notice title="Quiz not available">This live quiz doesn't exist, or you haven't been invited to it.</Notice>;
  }
  if (attempt?.status === "removed") return <Notice title="You were removed from this exam">Your teacher ended your attempt. Speak to them if you think this was a mistake.</Notice>;
  if (attempt?.status === "submitted") {
    return (
      <Notice title="Answers submitted">
        {attempt.endReason !== "Submitted" && <p className="mb-1">{attempt.endReason}.</p>}
        {exam.status === "ended" ? `You scored ${attempt.score} out of ${exam.questions.length}.` : "Your score appears here once your teacher ends the exam."}
      </Notice>
    );
  }
  if (exam.status !== "live") {
    return <Notice title={exam.status === "draft" ? "This quiz hasn't started" : "This quiz has ended"}>{exam.status === "draft" ? "Your teacher will start it when everyone is ready." : "You can no longer join."}</Notice>;
  }

  const begin = async () => {
    await enterFullscreen();
    startAttempt(examId, SID);
    setCovered(false);
    setBegun(true);
  };

  if (!writing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-page p-6">
        <div className="w-full max-w-lg rounded-2xl border border-border bg-white p-8">
          <ShieldAlert className="text-primary-600" />
          <h1 className="mt-3 text-xl font-semibold">{exam.title}</h1>
          <p className="text-sm text-subtle">{exam.questions.length} questions · {exam.durationMin} minutes</p>
          <ul className="mt-5 list-disc space-y-1.5 pl-5 text-sm">
            <li>The exam runs in fullscreen. Don't leave it, switch tabs or open another window.</li>
            <li>Copy, paste, right-click, printing and screenshot keys are blocked and logged.</li>
            <li>Your teacher sees every incident live. After {exam.maxViolations} incidents your exam is submitted automatically.</li>
            <li>Use a laptop or desktop. Close other apps and notifications first.</li>
          </ul>
          <button onClick={begin} className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 font-medium text-white hover:bg-primary-700">
            <Maximize size={16} /> {attempt ? "Resume exam" : "Start exam"}
          </button>
          <Link to="/student/live-quiz" className="mt-3 block text-center text-sm text-subtle hover:underline">Not now</Link>
        </div>
      </div>
    );
  }

  const question = exam.questions[current];
  const answered = Object.keys(attempt.answers).length;

  return (
    <div className="exam-root fixed inset-0 z-50 select-none overflow-y-auto bg-page text-ink" style={{ backgroundImage: watermark, userSelect: "none", WebkitUserSelect: "none" }}>
      <style>{"@media print { .exam-root { display: none !important; } }"}</style>

      <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-white/95 px-6 py-3">
        <div>
          <p className="font-semibold">{exam.title}</p>
          <p className="text-xs text-subtle">{student?.name} · {answered}/{exam.questions.length} answered</p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span className={`flex items-center gap-1 ${incidents ? "text-red-600" : "text-subtle"}`}>
            <AlertTriangle size={14} /> {incidents}/{exam.maxViolations}
          </span>
          <span className={`flex items-center gap-1 font-mono ${remaining < 60000 ? "text-red-600" : ""}`}>
            <Clock size={14} /> {clock(remaining)}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-6 p-6">
        <div className="flex flex-wrap gap-2">
          {exam.questions.map((qq, i) => (
            <button
              key={qq.id}
              onClick={() => setCurrent(i)}
              aria-label={`Go to question ${i + 1}`}
              className={`h-9 w-9 rounded-lg border text-sm font-medium ${
                i === current ? "border-primary-600 bg-primary-600 text-white" : attempt.answers[qq.id] != null ? "border-primary-300 bg-primary-50" : "border-border bg-white"
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>

        <section className="rounded-2xl border border-border bg-white p-6">
          <p className="text-xs text-subtle">Question {current + 1} of {exam.questions.length}</p>
          <h2 className="mt-1 text-lg font-semibold">{question.text}</h2>
          <div className="mt-4 space-y-2">
            {question.options.map((o, i) => (
              <button
                key={i}
                onClick={() => answer(examId, SID, question.id, i)}
                aria-pressed={attempt.answers[question.id] === i}
                className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm ${
                  attempt.answers[question.id] === i ? "border-primary-600 bg-primary-50" : "border-border hover:bg-panel"
                }`}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-border text-xs">{String.fromCharCode(65 + i)}</span>
                {o}
              </button>
            ))}
          </div>
        </section>

        <div className="flex items-center justify-between">
          <button disabled={current === 0} onClick={() => setCurrent(current - 1)} className="rounded-lg border border-border bg-white px-4 py-2 text-sm disabled:opacity-40">Previous</button>
          {current < exam.questions.length - 1 ? (
            <button onClick={() => setCurrent(current + 1)} className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white">Next</button>
          ) : confirming ? (
            <span className="flex items-center gap-2 text-sm">
              {answered < exam.questions.length && <span className="text-red-600">{exam.questions.length - answered} unanswered.</span>}
              <button onClick={() => submit(examId, SID, "Submitted")} className="rounded-lg bg-primary-600 px-4 py-2 font-medium text-white">Yes, submit</button>
              <button onClick={() => setConfirming(false)} className="px-2 text-subtle">Cancel</button>
            </span>
          ) : (
            <button onClick={() => setConfirming(true)} className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white">Submit exam</button>
          )}
        </div>
      </main>

      {covered && (
        <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-4 bg-primary-900 p-6 text-center text-white">
          <ShieldAlert size={36} />
          <h2 className="text-xl font-semibold">Exam paused</h2>
          <p className="max-w-sm text-sm text-primary-100">You left the exam window. This was logged for your teacher. Return to fullscreen to continue.</p>
          <button
            onClick={async () => {
              await enterFullscreen();
              setCovered(false);
            }}
            className="rounded-lg bg-primary-400 px-5 py-2.5 font-medium text-primary-900"
          >
            Return to exam
          </button>
        </div>
      )}
    </div>
  );
}
