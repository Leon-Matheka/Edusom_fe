import { create } from "zustand";
import { students } from "../mockData/classMockData";

// Classes a teacher creates, with students added from existing student accounts.
// In-memory for now; swap for API calls later.
const useClassStore = create((set) => ({
  classes: [
    { id: "cl1", name: "Grade 7B Mathematics", subject: "Mathematics", studentIds: students.map((s) => s.id) },
  ],
  createClass: ({ name, subject }) =>
    set((s) => ({ classes: [...s.classes, { id: `cl${Date.now()}`, name, subject, studentIds: [] }] })),
  deleteClass: (id) => set((s) => ({ classes: s.classes.filter((c) => c.id !== id) })),
  addStudent: (classId, studentId) =>
    set((s) => ({
      classes: s.classes.map((c) =>
        c.id === classId && !c.studentIds.includes(studentId) ? { ...c, studentIds: [...c.studentIds, studentId] } : c
      ),
    })),
  removeStudent: (classId, studentId) =>
    set((s) => ({
      classes: s.classes.map((c) => (c.id === classId ? { ...c, studentIds: c.studentIds.filter((i) => i !== studentId) } : c)),
    })),
}));

export default useClassStore;
