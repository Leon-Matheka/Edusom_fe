import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import useClassStore from "../../../store/classStore";
import useLiveQuizStore, { invitedIds } from "../../../store/liveQuizStore";
import { CURRENT_STUDENT_ID as SID } from "../studentIdentity";

// Live quizzes the teacher has invited this student to. Separate from the AI daily quiz.
export default function LiveQuizList() {
  const exams = useLiveQuizStore((s) => s.exams);
  const attempts = useLiveQuizStore((s) => s.attempts);
  const classes = useClassStore((s) => s.classes);
  const mine = exams.filter((e) => e.status !== "draft" && invitedIds(e, classes).includes(SID));

  return (
    <div className="space-y-5">
      <p className="flex items-start gap-2 rounded-xl bg-primary-50 p-4 text-sm text-primary-900">
        <ShieldCheck size={18} className="mt-0.5 shrink-0" />
        Live quizzes are set and supervised by your teacher. You'll write in fullscreen on a laptop or desktop, and leaving the window is recorded.
      </p>

      {mine.length === 0 ? (
        <p className="rounded-2xl border border-border bg-white p-8 text-center text-subtle">No live quizzes right now. When your teacher starts one, it shows up here.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {mine.map((e) => {
            const a = attempts[e.id]?.[SID];
            const done = a && a.status !== "in_progress";
            return (
              <li key={e.id} className="rounded-2xl border border-border bg-white p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold">{e.title}</h3>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${e.status === "live" ? "bg-primary-100 text-primary-800" : "bg-slate-200 text-slate-700"}`}>{e.status}</span>
                </div>
                <p className="mt-1 text-sm text-subtle">{e.subject} · {e.questions.length} questions · {e.durationMin} min</p>
                <div className="mt-4 text-sm">
                  {e.status === "live" && !done && (
                    <Link to={`/student/live-quiz/${e.id}/take`} className="inline-block rounded-lg bg-primary-600 px-4 py-2 font-medium text-white hover:bg-primary-700">
                      {a ? "Resume exam" : "Join exam"}
                    </Link>
                  )}
                  {done && a.status === "submitted" && <p>Submitted{e.status === "ended" ? ` · Score ${a.score}/${e.questions.length}` : " · Score shown when the exam ends"}</p>}
                  {done && a.status === "removed" && <p className="text-red-600">Removed by teacher</p>}
                  {e.status === "ended" && !a && <p className="text-subtle">You didn't take this quiz.</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
