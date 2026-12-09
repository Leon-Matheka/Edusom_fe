import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Award, BadgeCheck, BookOpen, Briefcase, Building2, Calendar, Mail, MessageCircle, Pencil, Share2, Users } from "lucide-react";
import useStaffroomStore, { ME_ID, initials } from "../../store/staffroomStore";

const field =
  "mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200";

function Section({ title, icon: Icon, children }) {
  return (
    <section className="rounded-2xl border border-border bg-white p-6">
      <h3 className="mb-3 flex items-center gap-2 font-semibold">
        <Icon size={18} className="text-primary-600" /> {title}
      </h3>
      {children}
    </section>
  );
}

// /teacher/profile shows (and edits) your own profile; /teacher/profile/:id is the read-only page
// other teachers see.
export default function Profile() {
  const { id } = useParams();
  const profileId = id || ME_ID;
  const isOwn = profileId === ME_ID;
  const { teachers, updateProfile, resources, communities } = useStaffroomStore();
  const p = teachers.find((t) => t.id === profileId);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);

  if (!p) {
    return (
      <div className="rounded-2xl border border-border bg-white p-8 text-center">
        <p className="font-medium">We couldn't find that teacher.</p>
        <Link to="/teacher/socials" className="mt-2 inline-block text-sm text-primary-700 underline">
          Back to the Staffroom
        </Link>
      </div>
    );
  }

  const myResources = resources.filter((r) => r.authorId === p.id);
  const myCommunities = communities.filter((c) => c.members.includes(p.id));

  const startEdit = () => {
    setDraft({ title: p.title, school: p.school, bio: p.bio, specialization: p.specialization.join(", "), achievements: p.achievements.join("\n") });
    setEditing(true);
  };
  const save = () => {
    updateProfile(p.id, {
      title: draft.title.trim() || p.title,
      school: draft.school.trim() || p.school,
      bio: draft.bio.trim(),
      specialization: draft.specialization.split(",").map((x) => x.trim()).filter(Boolean),
      achievements: draft.achievements.split("\n").map((x) => x.trim()).filter(Boolean),
    });
    setEditing(false);
  };
  const set = (k) => (e) => setDraft((d) => ({ ...d, [k]: e.target.value }));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="overflow-hidden rounded-2xl border border-border bg-white">
        <div className="h-28 bg-gradient-to-r from-primary-800 to-primary-500" />
        <div className="px-6 pb-6">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-primary-600 text-2xl font-semibold text-white">
              {initials(p.name)}
            </div>
            <div className="flex gap-2">
              {isOwn ? (
                !editing && (
                  <button onClick={startEdit} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-panel">
                    <Pencil size={14} /> Edit profile
                  </button>
                )
              ) : (
                <Link
                  to="/teacher/socials"
                  state={{ tab: "messages", dm: { id: p.id, name: p.name, sub: p.subject } }}
                  className="flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
                >
                  <MessageCircle size={14} /> Message
                </Link>
              )}
            </div>
          </div>

          <div className="mt-3">
            <h2 className="flex items-center gap-2 text-2xl font-semibold">
              {p.name} <BadgeCheck size={20} className="text-primary-600" aria-label="Verified teacher" />
            </h2>
            <p className="text-subtle">{p.title}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-subtle">
              <span className="flex items-center gap-1"><Building2 size={14} /> {p.school}</span>
              <span className="flex items-center gap-1"><Mail size={14} /> {p.email}</span>
            </p>
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Years teaching", p.years],
              ["Subjects", p.specialization.length],
              ["Resources shared", myResources.length],
              ["Communities", myCommunities.length],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-panel p-3">
                <dt className="text-xs text-subtle">{label}</dt>
                <dd className="text-xl font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      {editing ? (
        <section className="space-y-4 rounded-2xl border border-border bg-white p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-subtle">Professional title<input className={field} value={draft.title} onChange={set("title")} /></label>
            <label className="text-sm font-medium text-subtle">School<input className={field} value={draft.school} onChange={set("school")} /></label>
          </div>
          <label className="block text-sm font-medium text-subtle">About<textarea rows={4} className={field} value={draft.bio} onChange={set("bio")} /></label>
          <label className="block text-sm font-medium text-subtle">Specialisations (comma separated)<input className={field} value={draft.specialization} onChange={set("specialization")} /></label>
          <label className="block text-sm font-medium text-subtle">Achievements (one per line)<textarea rows={3} className={field} value={draft.achievements} onChange={set("achievements")} /></label>
          <div className="flex gap-2">
            <button onClick={save} className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700">Save changes</button>
            <button onClick={() => setEditing(false)} className="rounded-lg border border-border px-4 py-2 text-sm">Cancel</button>
          </div>
        </section>
      ) : (
        <>
          <Section title="About" icon={BookOpen}>
            <p className="leading-relaxed text-subtle">{p.bio}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {p.specialization.map((s) => (
                <span key={s} className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-800">{s}</span>
              ))}
            </div>
          </Section>

          <div className="grid gap-6 md:grid-cols-2">
            <Section title="Achievements" icon={Award}>
              <ul className="space-y-2 text-sm">
                {p.achievements.map((a) => (
                  <li key={a} className="flex items-start gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-500" />{a}</li>
                ))}
              </ul>
            </Section>
            <Section title="Teaching history" icon={Briefcase}>
              <ol className="space-y-3 border-l border-border pl-4 text-sm">
                {p.history.map((h) => (
                  <li key={h.years + h.place}>
                    <p className="font-medium">{h.role}</p>
                    <p className="text-subtle">{h.place}</p>
                    <p className="flex items-center gap-1 text-xs text-subtle"><Calendar size={12} /> {h.years}</p>
                  </li>
                ))}
              </ol>
            </Section>
          </div>

          <Section title="Shared resources" icon={Share2}>
            {myResources.length === 0 ? (
              <p className="text-sm text-subtle">Nothing shared yet.</p>
            ) : (
              <ul className="space-y-2">
                {myResources.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm">
                    <span className="min-w-0 break-words">{r.content}</span>
                    <span className="shrink-0 text-xs text-subtle">{r.time}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Communities" icon={Users}>
            {myCommunities.length === 0 ? (
              <p className="text-sm text-subtle">Not in any communities yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {myCommunities.map((c) => (
                  <Link key={c.id} to="/teacher/socials" state={{ tab: "community" }} className="rounded-full border border-border px-3 py-1 text-sm hover:bg-panel">
                    {c.name}
                  </Link>
                ))}
              </div>
            )}
          </Section>
        </>
      )}
    </div>
  );
}
