import { create } from "zustand";
import useClassStore from "./classStore";

// Proctored live exams. The teacher is the moderator: they create, start, monitor and end the exam.
// This store is in-memory, so teacher and student only share it inside one browser session.
// For real use, move these actions behind an API with WebSockets (see the advice notes).

export const INCIDENT_LABELS = {
  tab_hidden: "Switched tab or minimised window",
  window_blur: "Window lost focus",
  fullscreen_exit: "Left fullscreen",
  resize: "Window resized (possible split screen)",
  copy: "Tried to copy or cut",
  paste: "Tried to paste",
  context_menu: "Opened right-click menu",
  screenshot_key: "Pressed a screenshot or print key",
  print: "Tried to print",
  devtools: "Tried to open developer tools",
  shortcut: "Used a blocked shortcut",
};

// Everyone invited: whole classes plus individually invited students.
export function invitedIds(exam) {
  const classes = useClassStore.getState().classes;
  const ids = new Set(exam.invitedStudentIds);
  exam.invitedClassIds.forEach((cid) => classes.find((c) => c.id === cid)?.studentIds.forEach((s) => ids.add(s)));
  return [...ids];
}

const q = (id, text, options, answer) => ({ id, text, options, answer });

const useLiveQuizStore = create((set, get) => ({
  exams: [
    {
      id: "ex1",
      title: "Mathematics Mid-term (demo)",
      subject: "Mathematics",
      durationMin: 20,
      maxViolations: 3,
      status: "draft", // draft | live | ended
      invitedClassIds: ["cl1"],
      invitedStudentIds: [],
      questions: [
        q("q1", "What is 3/4 + 1/8?", ["7/8", "4/12", "1", "5/8"], 0),
        q("q2", "Solve: 2x + 6 = 20", ["x = 5", "x = 7", "x = 10", "x = 13"], 1),
        q("q3", "What is the area of a rectangle 8 cm by 5 cm?", ["13 cm²", "26 cm²", "40 cm²", "80 cm²"], 2),
      ],
    },
  ],
  // attempts[examId][studentId] = { status, answers, score, startedAt, submittedAt, endReason, incidents[] }
  attempts: {},

  createExam: (exam) =>
    set((s) => ({ exams: [{ id: `ex${Date.now()}`, status: "draft", ...exam }, ...s.exams] })),
  setStatus: (examId, status) =>
    set((s) => {
      const exams = s.exams.map((e) => (e.id === examId ? { ...e, status } : e));
      if (status !== "ended") return { exams };
      // Ending the exam submits everyone still writing.
      const attempts = { ...s.attempts, [examId]: { ...(s.attempts[examId] || {}) } };
      const exam = s.exams.find((e) => e.id === examId);
      Object.entries(attempts[examId]).forEach(([sid, a]) => {
        if (a.status === "in_progress") attempts[examId][sid] = finish(exam, a, "Exam ended by teacher");
      });
      return { exams, attempts };
    }),

  startAttempt: (examId, studentId) =>
    set((s) => {
      const existing = s.attempts[examId]?.[studentId];
      if (existing) return s;
      return {
        attempts: {
          ...s.attempts,
          [examId]: { ...(s.attempts[examId] || {}), [studentId]: { status: "in_progress", answers: {}, score: null, startedAt: Date.now(), incidents: [] } },
        },
      };
    }),
  answer: (examId, studentId, questionId, optionIndex) =>
    set((s) => patch(s, examId, studentId, (a) => ({ ...a, answers: { ...a.answers, [questionId]: optionIndex } }))),
  logIncident: (examId, studentId, type) =>
    set((s) => patch(s, examId, studentId, (a) => ({ ...a, incidents: [...a.incidents, { type, time: Date.now() }] }))),
  submit: (examId, studentId, reason = "Submitted") =>
    set((s) => {
      const exam = s.exams.find((e) => e.id === examId);
      return patch(s, examId, studentId, (a) => (a.status === "in_progress" ? finish(exam, a, reason) : a));
    }),
  removeStudent: (examId, studentId) =>
    set((s) =>
      patch(s, examId, studentId, (a) => ({ ...a, status: "removed", endReason: "Removed by teacher", submittedAt: Date.now() }), true)
    ),
  incidentCount: (examId, studentId) => get().attempts[examId]?.[studentId]?.incidents.length || 0,
}));

function finish(exam, a, reason) {
  const score = exam.questions.filter((qq) => a.answers[qq.id] === qq.answer).length;
  return { ...a, status: "submitted", score, submittedAt: Date.now(), endReason: reason };
}

function patch(s, examId, studentId, fn, create = false) {
  const current = s.attempts[examId]?.[studentId];
  if (!current && !create) return s;
  const base = current || { status: "in_progress", answers: {}, score: null, startedAt: Date.now(), incidents: [] };
  return { attempts: { ...s.attempts, [examId]: { ...(s.attempts[examId] || {}), [studentId]: fn(base) } } };
}

export default useLiveQuizStore;
