import { create } from "zustand";
import { teachers as mockTeachers } from "../mockData/classMockData";

// Shared state for the teacher Staffroom (Socials), teacher profiles and shared resources.
// In-memory only for now — replace the actions with API calls when the backend exists.
export const ME_ID = "T123"; // TODO: replace with the signed-in teacher's id

const initials = (name) =>
  name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();

function profileFor(t, i) {
  return {
    id: String(t.id),
    name: t.name,
    title: `${t.subject} Teacher`,
    subject: t.subject,
    school: "NYS Primary",
    years: t.yearsOfExperience,
    email: t.email,
    bio: `${t.name} teaches ${t.subject} to Grade 7B and enjoys building lessons around real examples and regular feedback.`,
    specialization: [t.subject, "Lesson planning", i % 2 ? "Assessment design" : "Differentiated learning"],
    achievements: [i % 2 ? "Staff Excellence Award 2024" : "Best Class Results 2023", "Mentor, student support programme"],
    history: [
      { years: `${2026 - t.yearsOfExperience} – ${2026 - Math.max(2, Math.floor(t.yearsOfExperience / 2))}`, role: `${t.subject} Teacher`, place: "Previous school" },
      { years: `${2026 - Math.max(2, Math.floor(t.yearsOfExperience / 2))} – Present`, role: `${t.subject} Teacher`, place: "NYS Primary" },
    ],
  };
}

const me = {
  id: ME_ID,
  name: "Leon Otieno",
  title: "Mathematics & Physics Teacher",
  subject: "Mathematics & Physics",
  school: "NYS Primary",
  years: 5,
  email: "leon.otieno@example.com",
  bio: "I teach Mathematics and Physics and care about making abstract ideas concrete. I share lesson resources and run revision clinics before exams.",
  specialization: ["Mathematics", "Physics", "Data analysis"],
  achievements: ["Best Math Teacher 2024", "STEM Club mentor"],
  history: [{ years: "2021 – Present", role: "Mathematics & Physics Teacher", place: "NYS Primary" }],
};

const directory = [me, ...mockTeachers.map(profileFor)];

const useStaffroomStore = create((set) => ({
  teachers: directory,
  updateProfile: (id, patch) =>
    set((s) => ({ teachers: s.teachers.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),

  // Feed posts. type: question | idea | dev_update. authorId: a teacher id or "dev".
  posts: [
    { id: 1, authorId: "dev", type: "dev_update", topic: "Uploads", content: "We've improved upload stability for large lesson files.", time: "Today, 10:15 AM" },
    { id: 2, authorId: "2", type: "question", topic: "Analytics", content: "How can I see weekly performance for my 7B class?", time: "Yesterday, 3:42 PM" },
    { id: 3, authorId: "4", type: "idea", topic: "Science", content: "Try a five-minute exit ticket at the end of each lesson — it shows who needs help the next day.", time: "Mon, 8:20 AM" },
  ],
  addPost: (post) => set((s) => ({ posts: [{ id: Date.now(), time: "Just now", ...post }, ...s.posts] })),

  // Resources shared by teachers (shown in Socials > Resources and on each author's profile).
  resources: [
    { id: 1, authorId: ME_ID, content: "Grade 8 Algebra Revision PDF", type: "file", time: "Today" },
    { id: 2, authorId: "2", content: "https://example.com/science-experiment-ideas", type: "link", time: "Yesterday" },
  ],
  shareResource: (authorId, content, type) =>
    set((s) => ({
      resources: [
        { id: Date.now(), authorId, content, type: type || (content.startsWith("http") ? "link" : "note"), time: "Just now" },
        ...s.resources,
      ],
    })),

  // Private notes (saved without sharing).
  savedNotes: [],
  saveNote: (text) => set((s) => ({ savedNotes: [{ id: Date.now(), text, time: "Just now" }, ...s.savedNotes] })),
  deleteNote: (id) => set((s) => ({ savedNotes: s.savedNotes.filter((n) => n.id !== id) })),

  // Communities teachers can create and join.
  communities: [
    { id: "c1", name: "Mathematics Teachers", topic: "Mathematics", description: "Lesson ideas, past-paper walkthroughs and marking tips.", ownerId: "1", members: ["1", "2", ME_ID] },
    { id: "c2", name: "Science Lab Practicals", topic: "Science", description: "Low-cost experiments and safety checklists for primary labs.", ownerId: "4", members: ["4", "5"] },
    { id: "c3", name: "Exam Prep Circle", topic: "Assessment", description: "Share revision plans and mock exam papers.", ownerId: "3", members: ["3", ME_ID, "6"] },
  ],
  createCommunity: (ownerId, { name, topic, description }) =>
    set((s) => ({
      communities: [{ id: `c${Date.now()}`, name, topic: topic || "General", description, ownerId, members: [ownerId] }, ...s.communities],
    })),
  toggleMembership: (communityId, teacherId) =>
    set((s) => ({
      communities: s.communities.map((c) =>
        c.id !== communityId || c.ownerId === teacherId
          ? c
          : { ...c, members: c.members.includes(teacherId) ? c.members.filter((m) => m !== teacherId) : [...c.members, teacherId] }
      ),
    })),
}));

export { initials };
export default useStaffroomStore;
