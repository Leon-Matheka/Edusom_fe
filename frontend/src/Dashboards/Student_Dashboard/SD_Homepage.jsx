import { useEffect } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { BookOpen, BarChart2, ClipboardCheck, Home, MessageSquare, ShieldCheck } from "lucide-react";
import useStudentStore from "../../store/studentStore";
import useClassStore from "../../store/classStore";
import useLiveQuizStore, { invitedIds } from "../../store/liveQuizStore";
import DashboardLayout from "../../components/layout/DashboardLayout";
import SubjectPerformanceChart from "./components/SubjectPerformanceChart";
import WeakTopics from "./components/WeakTopics";
import AITutorChat from "./components/AITutorChat";
import NotesSection from "./components/NotesSection";
import CurriculumPanel from "./components/CurriculumPanel";
import QuizPlatform from "./components/QuizPlatform";
import LiveQuizList from "./pages/LiveQuizList";
import ExamRunner from "./pages/ExamRunner";
import { CURRENT_STUDENT_ID } from "./studentIdentity";

// Each side-panel item is its own page.
const nav = [
  { label: "Dashboard", icon: Home, to: "/student" },
  { label: "Performance", icon: BarChart2, to: "/student/performance" },
  { label: "My courses", icon: BookOpen, to: "/student/courses" },
  { label: "AI tutor", icon: MessageSquare, to: "/student/tutor" },
  { label: "Daily quiz", icon: ClipboardCheck, to: "/student/quizzes" },
  { label: "Live quiz", icon: ShieldCheck, to: "/student/live-quiz" },
];

const titles = {
  "/student": ["Dashboard", "A quick look at where you are today."],
  "/student/performance": ["Performance", "Your results in each subject."],
  "/student/courses": ["My courses", "Lessons picked for you."],
  "/student/tutor": ["AI tutor", "Ask questions and keep your notes."],
  "/student/quizzes": ["Daily quiz", "AI-generated practice, any time."],
  "/student/live-quiz": ["Live quiz", "Exams set and supervised by your teacher."],
};

function Tile({ to, label, value, hint }) {
  return (
    <Link to={to} className="rounded-2xl border border-border bg-white p-5 transition-colors hover:border-primary-400">
      <p className="text-sm text-subtle">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      <p className="mt-0.5 text-xs text-subtle">{hint}</p>
    </Link>
  );
}

function Overview({ data }) {
  const exams = useLiveQuizStore((s) => s.exams);
  const classes = useClassStore((s) => s.classes);
  const live = exams.filter((e) => e.status === "live" && invitedIds(e, classes).includes(CURRENT_STUDENT_ID)).length;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile to="/student/performance" label="Overall progress" value={`${data.overall_progress}%`} hint="See subject results" />
        <Tile to="/student/performance" label="Focus areas" value={data.weak_topics.length} hint="Topics to revise" />
        <Tile to="/student/courses" label="Lessons for you" value={data.curriculum_suggestions.length} hint="Open My courses" />
        <Tile to="/student/live-quiz" label="Live quizzes" value={live} hint={live ? "A quiz is live now" : "None right now"} />
      </div>
      <section className="rounded-2xl border border-border bg-white p-6">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold">Continue learning</h3>
          <Link to="/student/courses" className="text-sm text-primary-700 hover:underline">See all</Link>
        </div>
        <ul className="divide-y divide-border">
          {data.curriculum_suggestions.map((c) => (
            <li key={c.title} className="flex items-center justify-between py-2.5 text-sm">
              <span>{c.title}</span>
              <span className="text-subtle">{c.type} · {c.duration} · {c.status}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Shell() {
  const { studentData, loading, fetchStudentData } = useStudentStore();
  const { pathname } = useLocation();

  useEffect(() => {
    fetchStudentData();
  }, [fetchStudentData]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-page">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-primary-600" />
      </div>
    );
  }
  if (!studentData) return null;

  const [title, subtitle] = titles[pathname.replace(/\/$/, "")] || titles["/student"];
  const first = studentData.name.split(" ")[0];

  return (
    <DashboardLayout
      role="Student"
      nav={nav}
      user={{ name: studentData.name, detail: "Grade 7B" }}
      title={pathname.replace(/\/$/, "") === "/student" ? `Welcome back, ${first}` : title}
      subtitle={subtitle}
      searchPlaceholder="Search courses, topics…"
    >
      <Routes>
        <Route path="/" element={<Overview data={studentData} />} />
        <Route
          path="performance"
          element={
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="rounded-2xl border border-border bg-white p-6 shadow-sm md:col-span-2">
                <h3 className="mb-6 text-lg font-semibold">Subject performance</h3>
                <div className="grid gap-6 md:grid-cols-2">
                  {studentData.subject_summary.map((subject) => (
                    <SubjectPerformanceChart key={subject.subject} subject={subject} />
                  ))}
                </div>
              </div>
              <WeakTopics topics={studentData.weak_topics} />
            </div>
          }
        />
        <Route path="courses" element={<CurriculumPanel curriculum={studentData.curriculum_suggestions} />} />
        <Route
          path="tutor"
          element={
            <div className="grid gap-6 lg:grid-cols-2">
              <AITutorChat />
              <NotesSection />
            </div>
          }
        />
        <Route path="quizzes" element={<QuizPlatform />} />
        <Route path="live-quiz" element={<LiveQuizList />} />
        <Route path="*" element={<Navigate to="/student" replace />} />
      </Routes>
    </DashboardLayout>
  );
}

export default function SD_Homepage() {
  return (
    <Routes>
      {/* The exam runs outside the dashboard shell: no side panel, fullscreen */}
      <Route path="live-quiz/:examId/take" element={<ExamRunner />} />
      <Route path="*" element={<Shell />} />
    </Routes>
  );
}
