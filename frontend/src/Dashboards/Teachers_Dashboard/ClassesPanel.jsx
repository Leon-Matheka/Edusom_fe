import { useState } from "react";
import { Plus, Search, Trash2, UserMinus, UserPlus, X } from "lucide-react";
import { students } from "../../mockData/classMockData";
import useClassStore from "../../store/classStore";

const input =
  "rounded-lg border border-border bg-white px-3 py-1.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200";

// Create classes and add students by searching existing student accounts.
export default function ClassesPanel({ onClose }) {
  const { classes, createClass, deleteClass, addStudent, removeStudent } = useClassStore();
  const [openId, setOpenId] = useState(classes[0]?.id || null);
  const [query, setQuery] = useState("");

  const handleCreate = (e) => {
    e.preventDefault();
    const name = e.target.elements.name.value.trim();
    const subject = e.target.elements.subject.value.trim();
    if (!name) return;
    createClass({ name, subject: subject || "General" });
    e.target.reset();
  };

  const open = classes.find((c) => c.id === openId);
  const q = query.trim().toLowerCase();
  const matches =
    open && q
      ? students
          .filter((s) => !open.studentIds.includes(s.id))
          .filter((s) => [s.name, s.login.username, s.admissionNo].some((v) => v.toLowerCase().includes(q)))
          .slice(0, 5)
      : [];

  return (
    <section className="rounded-2xl border border-border bg-white p-6">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-semibold">Classes</h3>
        <button onClick={onClose} className="text-subtle hover:text-ink" aria-label="Close classes">
          <X size={18} />
        </button>
      </div>

      <form onSubmit={handleCreate} className="mb-5 flex flex-wrap gap-2">
        <input name="name" placeholder="Class name, e.g. Grade 8A Physics" className={`${input} min-w-[200px] flex-1`} />
        <input name="subject" placeholder="Subject" className={`${input} w-40`} />
        <button type="submit" className="flex items-center gap-1 rounded-lg bg-primary-600 px-3 py-1.5 text-sm text-white hover:bg-primary-700">
          <Plus size={14} /> Create class
        </button>
      </form>

      <div className="grid gap-5 md:grid-cols-[240px_1fr]">
        <ul className="space-y-1">
          {classes.length === 0 && <li className="text-sm text-subtle">No classes yet.</li>}
          {classes.map((c) => (
            <li key={c.id}>
              <button
                onClick={() => {
                  setOpenId(c.id);
                  setQuery("");
                }}
                className={`w-full rounded-lg border px-3 py-2 text-left text-sm ${
                  c.id === openId ? "border-primary-500 bg-primary-50 text-primary-800" : "border-border hover:bg-panel"
                }`}
              >
                <span className="block font-medium">{c.name}</span>
                <span className="text-xs text-subtle">
                  {c.subject} · {c.studentIds.length} students
                </span>
              </button>
            </li>
          ))}
        </ul>

        {open ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="font-medium">{open.name}</p>
              <button
                onClick={() => {
                  deleteClass(open.id);
                  setOpenId(null);
                }}
                className="flex items-center gap-1 text-sm text-red-600 hover:underline"
              >
                <Trash2 size={14} /> Delete class
              </button>
            </div>

            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtle" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find a student account by name, username or admission no."
                className={`${input} w-full pl-8`}
              />
            </div>
            {matches.length > 0 && (
              <ul className="rounded-lg border border-border">
                {matches.map((s) => (
                  <li key={s.id} className="flex items-center justify-between border-b border-border px-3 py-2 text-sm last:border-0">
                    <span>
                      {s.name} <span className="text-subtle">· @{s.login.username} · {s.admissionNo}</span>
                    </span>
                    <button
                      onClick={() => {
                        addStudent(open.id, s.id);
                        setQuery("");
                      }}
                      className="flex items-center gap-1 text-primary-700 hover:underline"
                    >
                      <UserPlus size={14} /> Add
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {q && matches.length === 0 && <p className="text-sm text-subtle">No matching accounts outside this class.</p>}

            <ul className="divide-y divide-border rounded-lg border border-border">
              {open.studentIds.length === 0 && <li className="p-3 text-sm text-subtle">No students in this class yet.</li>}
              {open.studentIds.map((id) => {
                const s = students.find((x) => x.id === id);
                if (!s) return null;
                return (
                  <li key={id} className="flex items-center justify-between px-3 py-2 text-sm">
                    <span>
                      {s.name} <span className="text-subtle">· @{s.login.username}</span>
                    </span>
                    <button onClick={() => removeStudent(open.id, id)} className="flex items-center gap-1 text-subtle hover:text-red-600" aria-label={`Remove ${s.name}`}>
                      <UserMinus size={14} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <p className="text-sm text-subtle">Select or create a class to manage its students.</p>
        )}
      </div>
    </section>
  );
}
