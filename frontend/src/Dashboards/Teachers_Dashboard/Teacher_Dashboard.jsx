import { useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import { LayoutDashboard, Upload as UploadIcon, FolderOpen, BarChart3, Users, ShieldCheck } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import { ThemeContext } from '../../components/layout/ThemeContext.js';
import Landing from './Landing.jsx';
import Profile from './Profile.jsx';
import Upload from './Upload.jsx';
import Resources from './Resources.jsx';
import Analytics from './Analytics.jsx';
import Socials from './Socials.jsx';
import LiveQuiz from './LiveQuiz.jsx';

// Profile is reached from the icon in the header, so it is not in the side panel.
const nav = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/teacher' },
  { label: 'Upload', icon: UploadIcon, to: '/teacher/upload' },
  { label: 'Resources', icon: FolderOpen, to: '/teacher/resources' },
  { label: 'Live quiz', icon: ShieldCheck, to: '/teacher/live-quiz' },
  { label: 'Analytics', icon: BarChart3, to: '/teacher/analytics' },
  { label: 'Socials', icon: Users, to: '/teacher/socials' },
];

export default function TeacherDashboard() {
  const [dark, setDark] = useState(false);

  return (
    <ThemeContext.Provider value={{ dark }}>
      <DashboardLayout
        role="Teacher"
        nav={nav}
        user={{ name: 'Leon Otieno', detail: 'Mathematics & Physics' }}
        title="Teacher portal"
        subtitle="Grade 7B · Term 3"
        searchPlaceholder="Search classes, students…"
        profileTo="/teacher/profile"
        darkMode={dark}
        onToggleDark={() => setDark((d) => !d)}
      >
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="profile" element={<Profile />} />
          <Route path="profile/:id" element={<Profile />} />
          <Route path="live-quiz" element={<LiveQuiz />} />
          <Route path="upload" element={<Upload />} />
          <Route path="resources" element={<Resources />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="socials" element={<Socials />} />
        </Routes>
      </DashboardLayout>
    </ThemeContext.Provider>
  );
}
