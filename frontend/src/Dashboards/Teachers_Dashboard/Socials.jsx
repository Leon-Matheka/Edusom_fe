import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { BookOpen, Home, FolderOpen, Users, MessageCircle, Bell, Send, Plus, UserCircle, ExternalLink, Search, X } from "lucide-react";
import { useTheme } from "../../components/layout/ThemeContext.js";
import { students } from "../../mockData/classMockData";
import useMessagingStore, { threadKey } from "../../store/messagingStore";
import useStaffroomStore, { ME_ID, initials } from "../../store/staffroomStore";

// TODO: replace with the signed-in teacher once auth is wired up. This is the teacher whose
// conversations with parents show here (and on the Parents messaging page).
const MESSAGING_TEACHER_ID = 1;

const navItems = [
  { id: "home", label: "Home", icon: Home },
  { id: "resources", label: "Resources", icon: FolderOpen },
  { id: "community", label: "Community", icon: Users },
  { id: "messages", label: "Messages", icon: MessageCircle },
];

const postTypes = [
  { id: "question", label: "Question" },
  { id: "idea", label: "Idea" },
  { id: "dev_update", label: "Feedback for devs" },
];

// Reusable two-pane chat: conversation list on the left, thread on the right.
function ChatPanel({ t, items, activeId, onSelect, messages, onSend, emptyText }) {
  const [draft, setDraft] = useState("");
  const active = items.find((i) => i.id === activeId);
  const send = () => {
    if (!draft.trim() || !active) return;
    onSend(draft.trim());
    setDraft("");
  };
  return (
    <div className="grid h-[460px] md:grid-cols-[260px_1fr] overflow-hidden rounded-2xl" style={{ background: t.card, border: `1px solid ${t.border}` }}>
      <div className="overflow-y-auto" style={{ borderRight: `1px solid ${t.border}` }}>
        {items.map((c) => {
          const on = c.id === activeId;
          return (
            <button key={c.id} onClick={() => onSelect(c.id)} className="w-full px-4 py-3 text-left transition" style={{ background: on ? t.tealSoft : "transparent" }}>
              <p className="text-sm font-semibold" style={{ color: on ? t.tealStrong : t.text }}>{c.name}</p>
              {c.sub && <p className="text-[11px]" style={{ color: t.subtle }}>{c.sub}</p>}
              <p className="mt-0.5 truncate text-xs" style={{ color: t.subtle }}>{c.preview}</p>
            </button>
          );
        })}
      </div>
      <div className="flex min-h-0 flex-col">
        {active ? (
          <>
            <div className="px-4 py-3" style={{ borderBottom: `1px solid ${t.border}` }}>
              <p className="text-sm font-semibold">{active.name}</p>
              {active.sub && <p className="text-xs" style={{ color: t.subtle }}>{active.sub}</p>}
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-4">
              {messages.length === 0 ? (
                <p className="text-sm" style={{ color: t.subtle }}>No messages yet. Say hi!</p>
              ) : (
                messages.map((m, i) => (
                  <div key={i} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
                    <span className="max-w-[80%] rounded-2xl px-3.5 py-2 text-sm" style={{ background: m.mine ? t.teal : t.input, color: m.mine ? "#fff" : t.text }}>
                      {m.text}
                    </span>
                  </div>
                ))
              )}
            </div>
            <div className="flex gap-2 p-3" style={{ borderTop: `1px solid ${t.border}` }}>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder="Type a message…"
                className="flex-1 rounded-lg px-3 py-2 text-sm outline-none"
                style={{ background: t.input, border: `1px solid ${t.border}`, color: t.text }}
              />
              <button onClick={send} aria-label="Send message" className="rounded-lg px-3" style={{ background: t.teal, color: "#fff" }}>
                <Send size={15} />
              </button>
            </div>
          </>
        ) : (
          <p className="p-6 text-sm" style={{ color: t.subtle }}>{emptyText}</p>
        )}
      </div>
    </div>
  );
}

export default function SocialsPage() {
  const { dark } = useTheme();
  const nav = useLocation().state; // set when arriving from a profile ("Message") or a community link
  const store = useStaffroomStore();
  const { teachers, posts, resources, communities } = store;

  const [tab, setTab] = useState(nav?.tab || "home");
  const [homeTab, setHomeTab] = useState("feed"); // feed | dev
  const [msgTab, setMsgTab] = useState("teachers");
  const [composerOpen, setComposerOpen] = useState(false);
  const [composer, setComposer] = useState({ type: "question", text: "" });
  const [resourceInput, setResourceInput] = useState("");
  // The form is always an object (never null): the compiled production build read its fields
  // before the "is it open?" check and crashed the whole page.
  const blankCommunity = { name: "", topic: "", description: "" };
  const [communityOpen, setCommunityOpen] = useState(false);
  const [communityForm, setCommunityForm] = useState(blankCommunity);
  const [search, setSearch] = useState("");

  const [notifications, setNotifications] = useState([
    "Dev Team replied to your question on uploads.",
    "Jane Smith shared a new Mathematics resource.",
  ]);
  const [notifOpen, setNotifOpen] = useState(false);

  // Teacher/dev direct messages (local to this page); a profile's "Message" button adds a contact.
  const [dmContacts] = useState(() => {
    const base = [
      { id: "dev-team", name: "Dev Team", sub: "Dev" },
      { id: "t456", name: "Mr. Kamau", sub: "Teacher" },
    ];
    return nav?.dm && !base.some((c) => c.id === nav.dm.id) ? [nav.dm, ...base] : base;
  });
  const [dms, setDms] = useState({
    "dev-team": [{ mine: false, text: "We're checking the bug you reported." }, { mine: true, text: "Thanks, let me know what you find." }],
    t456: [{ mine: true, text: "Are you using the new resources page?" }, { mine: false, text: "Yes, it's very clear and useful." }],
  });
  const [dmActive, setDmActive] = useState(nav?.dm?.id || "dev-team");

  // Parent conversations — shared with the Parents messaging page through the store
  const threads = useMessagingStore((s) => s.threads);
  const sendToParent = useMessagingStore((s) => s.send);
  const parentContacts = useMemo(
    () =>
      students
        .map((s) => {
          const msgs = threads[threadKey(s.parent.id, MESSAGING_TEACHER_ID)] || [];
          const last = msgs[msgs.length - 1];
          return { id: s.parent.id, name: s.parent.name, sub: `Parent of ${s.name.split(" ")[0]}`, preview: last?.text || "No messages yet", awaitingReply: last?.from === "parent" };
        })
        .sort((a, b) => Number(b.awaitingReply) - Number(a.awaitingReply)),
    [threads]
  );
  const [parentActive, setParentActive] = useState(null);

  const t = {
    text: dark ? "#E8F0F0" : "#1B1F3B",
    subtle: dark ? "#96A8B0" : "#6B7280",
    card: dark ? "#161F2C" : "#FFFFFF",
    border: dark ? "#283648" : "#E7E4DC",
    input: dark ? "#182230" : "#F3F1EA",
    gold: "#D9A02C",
    goldSoft: dark ? "rgba(217,160,44,0.16)" : "rgba(217,160,44,0.12)",
    goldStrong: dark ? "#F0C25E" : "#8A6110",
    teal: "#2E8F86",
    tealSoft: dark ? "rgba(46,143,134,0.22)" : "rgba(46,143,134,0.12)",
    tealStrong: dark ? "#7FD8CE" : "#1F6359",
    indigo: "#5B5FA0",
    tint: dark ? "#0E1A24" : "#E3F1EF", // page wash so Socials is not plain white
    nav: "#0F312B", // same deep teal as the side panel
    onNav: "#CFEAE6",
  };
  const card = { background: t.card, borderWidth: "1px", borderStyle: "solid", borderColor: t.border };
  const typeAccent = (type) => (type === "question" ? t.gold : type === "idea" ? t.teal : t.indigo);
  const typeLabel = (type) => postTypes.find((p) => p.id === type)?.label.replace("Feedback for devs", "Dev update") || type;

  const nameOf = (id) => (id === "dev" ? "Dev Team" : teachers.find((x) => x.id === id)?.name || "Teacher");
  const profilePath = (id) => (id === ME_ID ? "/teacher/profile" : `/teacher/profile/${id}`);
  const Author = ({ id }) =>
    id === "dev" ? (
      <span className="text-sm font-semibold">Dev Team</span>
    ) : (
      <Link to={profilePath(id)} className="text-sm font-semibold hover:underline">{nameOf(id)}</Link>
    );
  const Avatar = ({ id }) => (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold" style={{ background: id === "dev" ? t.teal : t.gold, color: id === "dev" ? "#fff" : "#12172B" }}>
      {id === "dev" ? "D" : initials(nameOf(id))}
    </div>
  );

  const submitPost = () => {
    if (!composer.text.trim()) return;
    store.addPost({ authorId: ME_ID, type: composer.type, topic: typeLabel(composer.type), content: composer.text.trim() });
    setNotifications([`You posted a new ${typeLabel(composer.type).toLowerCase()}.`, ...notifications]);
    setComposer({ type: "question", text: "" });
    setComposerOpen(false);
    setHomeTab(composer.type === "dev_update" ? "dev" : "feed");
  };

  const shareResource = () => {
    if (!resourceInput.trim()) return;
    store.shareResource(ME_ID, resourceInput.trim());
    setResourceInput("");
  };

  const submitCommunity = (e) => {
    e.preventDefault();
    if (!communityForm.name.trim()) return;
    store.createCommunity(ME_ID, { name: communityForm.name.trim(), topic: communityForm.topic.trim(), description: communityForm.description.trim() });
    setCommunityForm(blankCommunity);
    setCommunityOpen(false);
  };

  const q = search.trim().toLowerCase();
  const found = q ? teachers.filter((x) => [x.name, x.subject, x.school].some((v) => v.toLowerCase().includes(q))).slice(0, 6) : [];

  const feedPosts = posts.filter((p) => (homeTab === "dev" ? p.type === "dev_update" : p.type !== "dev_update"));
  const iconBtn = "relative flex h-9 w-9 items-center justify-center rounded-lg transition";
  const field = { background: t.input, border: `1px solid ${t.border}`, color: t.text };

  return (
    <div className="rounded-3xl p-4 md:p-6" style={{ color: t.text, background: t.tint, minHeight: "calc(100vh - 9rem)" }}>
    <div className="mx-auto max-w-5xl space-y-5">
      {/* TOP NAV */}
      <nav className="flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5" style={{ background: t.nav }} aria-label="Staffroom">
        <div className="flex flex-wrap items-center gap-1">
          <div className="mr-3 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: "#7FD8CE" }}>
              <BookOpen size={16} color="#0F312B" />
            </div>
            <span className="font-semibold text-white">Staffroom</span>
          </div>
          {navItems.map(({ id, label, icon: Icon }) => {
            const on = tab === id;
            return (
              <button key={id} onClick={() => setTab(id)} aria-current={on ? "page" : undefined} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition" style={{ background: on ? "rgba(255,255,255,0.16)" : "transparent", color: on ? "#FFFFFF" : t.onNav }}>
                <Icon size={16} /> {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          {/* Teacher search */}
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: t.onNav }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search teachers…"
              aria-label="Search teachers"
              className="w-44 rounded-lg py-2 pl-8 pr-3 text-sm text-white outline-none placeholder:text-white/60 md:w-56"
              style={{ background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.22)" }}
            />
            {q && (
              <div className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl shadow-lg" style={card}>
                {found.length === 0 ? (
                  <p className="px-4 py-4 text-sm" style={{ color: t.subtle }}>No teachers match “{search}”.</p>
                ) : (
                  <ul>
                    {found.map((x) => (
                      <li key={x.id}>
                        <Link to={profilePath(x.id)} className="flex items-center gap-3 px-4 py-2.5 hover:opacity-80" style={{ borderBottom: `1px solid ${t.border}` }}>
                          <span className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold" style={{ background: t.gold, color: "#12172B" }}>{initials(x.name)}</span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium">{x.name}</span>
                            <span className="block truncate text-xs" style={{ color: t.subtle }}>{x.subject} · {x.school}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className="relative">
            <button onClick={() => setNotifOpen((v) => !v)} aria-label="Staffroom notifications" title="Notifications" className={iconBtn} style={{ border: "1px solid rgba(255,255,255,0.25)", color: "#FFFFFF", background: notifOpen ? "rgba(255,255,255,0.16)" : "transparent" }}>
              <Bell size={16} />
              {notifications.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-semibold" style={{ background: t.teal, color: "#fff" }}>{notifications.length}</span>
              )}
            </button>
            {notifOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                <div className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl shadow-lg" style={card}>
                  <p className="px-4 py-3 text-sm font-semibold" style={{ borderBottom: `1px solid ${t.border}` }}>Notifications</p>
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-center text-xs" style={{ color: t.subtle }}>You're all caught up.</p>
                  ) : (
                    <ul className="max-h-72 overflow-y-auto">
                      {notifications.map((n, i) => (
                        <li key={i} className="px-4 py-2.5 text-xs leading-relaxed" style={{ borderBottom: i < notifications.length - 1 ? `1px solid ${t.border}` : "none" }}>{n}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}
          </div>
          <Link to="/teacher/profile" aria-label="My profile" title="My profile" className={iconBtn} style={{ border: "1px solid rgba(255,255,255,0.25)", color: "#FFFFFF" }}>
            <UserCircle size={18} />
          </Link>
        </div>
      </nav>

      {/* HOME: one combined feed + dev updates */}
      {tab === "home" && (
        <>
          <div className="flex items-center justify-between gap-4" style={{ borderBottom: `1px solid ${t.border}` }}>
            <div className="flex gap-6">
              {[["feed", "Feed"], ["dev", "Dev updates"]].map(([id, label]) => (
                <button key={id} onClick={() => setHomeTab(id)} className="relative pb-3 text-sm font-medium" style={{ color: homeTab === id ? t.text : t.subtle }}>
                  {label}
                  {homeTab === id && <span className="absolute -bottom-px left-0 right-0 h-[2px] rounded-full" style={{ background: t.teal }} />}
                </button>
              ))}
            </div>
            <button onClick={() => setComposerOpen(true)} className="mb-2 flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium" style={{ background: t.teal, color: "#fff" }}>
              <Plus size={15} /> New post
            </button>
          </div>

          <div className="space-y-3">
            {feedPosts.length === 0 ? (
              <p className="rounded-2xl p-6 text-center text-sm" style={{ ...card, color: t.subtle }}>Nothing here yet. Be the first to post.</p>
            ) : (
              feedPosts.map((p) => (
                <article key={p.id} className="flex gap-3 rounded-2xl p-4" style={{ ...card, boxShadow: `inset 3px 0 0 ${typeAccent(p.type)}` }}>
                  <Avatar id={p.authorId} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Author id={p.authorId} />
                        <span className="rounded-full px-2 py-0.5 text-[11px] font-medium" style={{ background: t.input, color: t.subtle }}>{typeLabel(p.type)}</span>
                        <span className="rounded-full px-2 py-0.5 text-[11px] font-medium" style={{ background: t.tealSoft, color: t.tealStrong }}>{p.topic}</span>
                      </div>
                      <span className="whitespace-nowrap text-xs" style={{ color: t.subtle }}>{p.time}</span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed">{p.content}</p>
                  </div>
                </article>
              ))
            )}
          </div>

          {composerOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setComposerOpen(false)}>
              <div role="dialog" aria-label="New post" className="w-full max-w-lg rounded-2xl p-5" style={card} onClick={(e) => e.stopPropagation()}>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-semibold">New post</h2>
                  <button onClick={() => setComposerOpen(false)} aria-label="Close" style={{ color: t.subtle }}><X size={18} /></button>
                </div>
                <div className="mb-3 inline-flex rounded-lg p-1" style={{ background: t.input }}>
                  {postTypes.map((pt) => (
                    <button key={pt.id} onClick={() => setComposer((c) => ({ ...c, type: pt.id }))} className="rounded-md px-3 py-1.5 text-sm font-medium" style={{ background: composer.type === pt.id ? t.card : "transparent", color: composer.type === pt.id ? t.tealStrong : t.subtle }}>
                      {pt.label}
                    </button>
                  ))}
                </div>
                <textarea
                  autoFocus
                  value={composer.text}
                  onChange={(e) => setComposer((c) => ({ ...c, text: e.target.value }))}
                  placeholder={composer.type === "question" ? "Ask other teachers or the devs…" : composer.type === "idea" ? "Share a teaching idea, tip or resource…" : "Share feedback or an observation with the dev team…"}
                  className="mb-3 min-h-[110px] w-full resize-none rounded-lg p-3 text-sm outline-none"
                  style={field}
                />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setComposerOpen(false)} className="rounded-lg px-4 py-2 text-sm" style={{ color: t.subtle }}>Cancel</button>
                  <button onClick={submitPost} className="rounded-lg px-4 py-2 text-sm font-medium" style={{ background: t.teal, color: "#fff" }}>Post</button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* RESOURCES: latest shared + everything shared, linked to profiles */}
      {tab === "resources" && (
        <div className="space-y-5">
          <section className="rounded-2xl p-4" style={card}>
            <h2 className="mb-3 text-sm font-semibold">Latest shared</h2>
            <ul className="grid gap-2 sm:grid-cols-3">
              {resources.slice(0, 3).map((r) => (
                <li key={r.id} className="rounded-lg p-3" style={{ border: `1px solid ${t.border}` }}>
                  <p className="line-clamp-2 break-words text-sm">{r.content}</p>
                  <p className="mt-1 text-[11px]" style={{ color: t.subtle }}>by <Link to={profilePath(r.authorId)} className="hover:underline">{nameOf(r.authorId)}</Link></p>
                </li>
              ))}
            </ul>
          </section>

          <div className="rounded-2xl p-4" style={card}>
            <h2 className="mb-1 text-lg font-semibold">Share a resource</h2>
            <p className="mb-3 text-xs" style={{ color: t.subtle }}>Anything you share also appears on your profile.</p>
            <div className="flex gap-2">
              <input value={resourceInput} onChange={(e) => setResourceInput(e.target.value)} placeholder="Paste a link or write a short description…" className="flex-1 rounded-lg p-2.5 text-sm outline-none" style={field} />
              <button onClick={shareResource} className="flex shrink-0 items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium" style={{ background: t.teal, color: "#fff" }}>
                <Plus size={14} /> Share
              </button>
            </div>
          </div>

          <ul className="space-y-2 rounded-2xl p-4" style={card}>
            {resources.map((r) => (
              <li key={r.id} className="rounded-lg p-3" style={{ border: `1px solid ${t.border}` }}>
                <p className="break-words text-sm">{r.content}</p>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <Link to={profilePath(r.authorId)} className="text-xs hover:underline" style={{ color: t.tealStrong }}>{nameOf(r.authorId)}</Link>
                  <span className="rounded-full px-1.5 py-0.5 text-[10px] font-medium" style={{ background: t.tealSoft, color: t.tealStrong }}>{r.type}</span>
                  <span className="text-xs" style={{ color: t.subtle }}>· {r.time}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* COMMUNITY: create and join */}
      {tab === "community" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Communities</h2>
              <p className="text-xs" style={{ color: t.subtle }}>Groups where teachers share ideas on a topic. Anyone can join.</p>
            </div>
            <button onClick={() => { setCommunityForm(blankCommunity); setCommunityOpen(true); }} className="flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium" style={{ background: t.teal, color: "#fff" }}>
              <Plus size={15} /> Create community
            </button>
          </div>

          {communityOpen && (
            <form onSubmit={submitCommunity} className="space-y-3 rounded-2xl p-4" style={card}>
              <div className="grid gap-3 sm:grid-cols-2">
                <input value={communityForm.name} onChange={(e) => setCommunityForm({ ...communityForm, name: e.target.value })} placeholder="Community name" aria-label="Community name" className="rounded-lg p-2.5 text-sm outline-none" style={field} />
                <input value={communityForm.topic} onChange={(e) => setCommunityForm({ ...communityForm, topic: e.target.value })} placeholder="Topic or subject" aria-label="Topic" className="rounded-lg p-2.5 text-sm outline-none" style={field} />
              </div>
              <textarea value={communityForm.description} onChange={(e) => setCommunityForm({ ...communityForm, description: e.target.value })} placeholder="What is this community for?" aria-label="Description" rows={2} className="w-full resize-none rounded-lg p-2.5 text-sm outline-none" style={field} />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setCommunityOpen(false)} className="px-3 text-sm" style={{ color: t.subtle }}>Cancel</button>
                <button type="submit" className="rounded-lg px-4 py-2 text-sm font-medium" style={{ background: t.teal, color: "#fff" }}>Create</button>
              </div>
            </form>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {communities.map((c) => {
              const joined = c.members.includes(ME_ID);
              const owner = c.ownerId === ME_ID;
              return (
                <article key={c.id} className="flex flex-col rounded-2xl p-4" style={card}>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold">{c.name}</h3>
                    <span className="rounded-full px-2 py-0.5 text-[11px] font-medium" style={{ background: t.tealSoft, color: t.tealStrong }}>{c.topic}</span>
                  </div>
                  <p className="mt-1 flex-1 text-sm" style={{ color: t.subtle }}>{c.description}</p>
                  <p className="mt-3 text-xs" style={{ color: t.subtle }}>
                    {c.members.length} member{c.members.length === 1 ? "" : "s"} · led by <Link to={profilePath(c.ownerId)} className="hover:underline">{nameOf(c.ownerId)}</Link>
                  </p>
                  <div className="mt-3">
                    {owner ? (
                      <span className="text-xs font-medium" style={{ color: t.tealStrong }}>You created this community</span>
                    ) : (
                      <button
                        onClick={() => store.toggleMembership(c.id, ME_ID)}
                        className="rounded-lg px-3 py-1.5 text-sm font-medium"
                        style={joined ? { border: `1px solid ${t.border}`, color: t.text } : { background: t.teal, color: "#fff" }}
                      >
                        {joined ? "Leave" : "Join"}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* MESSAGES: teachers + parents */}
      {tab === "messages" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg p-1" style={{ background: t.input }}>
              {[["teachers", "Teachers & devs"], ["parents", "Parents"]].map(([id, label]) => (
                <button key={id} onClick={() => setMsgTab(id)} className="rounded-md px-4 py-1.5 text-sm font-medium transition" style={{ background: msgTab === id ? t.card : "transparent", color: msgTab === id ? t.tealStrong : t.subtle }}>
                  {label}
                </button>
              ))}
            </div>
            {msgTab === "parents" && (
              <Link to="/parent/messages" className="flex items-center gap-1.5 text-xs font-medium" style={{ color: t.tealStrong }}>
                Open the parents' messaging page <ExternalLink size={12} />
              </Link>
            )}
          </div>

          {msgTab === "teachers" ? (
            <ChatPanel
              t={t}
              items={dmContacts.map((c) => ({ ...c, preview: dms[c.id]?.[dms[c.id].length - 1]?.text || "No messages yet" }))}
              activeId={dmActive}
              onSelect={setDmActive}
              messages={dms[dmActive] || []}
              onSend={(text) => setDms((prev) => ({ ...prev, [dmActive]: [...(prev[dmActive] || []), { mine: true, text }] }))}
              emptyText="Select a conversation to start messaging."
            />
          ) : (
            <ChatPanel
              t={t}
              items={parentContacts}
              activeId={parentActive}
              onSelect={setParentActive}
              messages={(threads[threadKey(parentActive, MESSAGING_TEACHER_ID)] || []).map((m) => ({ mine: m.from === "teacher", text: m.text }))}
              onSend={(text) => sendToParent(parentActive, MESSAGING_TEACHER_ID, "teacher", text)}
              emptyText="Select a parent to read and reply to their messages."
            />
          )}
        </div>
      )}
    </div>
    </div>
  );
}
