import {
  FaBell,
  FaBoxOpen,
  FaCalendarAlt,
  FaBriefcase,
  FaShieldAlt,
  FaBuilding,
  FaLifeRing,
  FaHistory,
  FaFileAlt,
  FaUsers,
} from "react-icons/fa";

export const PLATFORM_APPS = [
  {
    id: "timetable",
    name: "Timetable",
    shortDesc: "Exam schedules & countdowns",
    about:
      "Browse odd and even semester exam dates by course, branch, and semester with live countdowns and session switching.",
    path: "/timetable",
    icon: FaCalendarAlt,
    accent: "text-blue-400",
    glow: "from-blue-600/20 via-blue-500/5 to-transparent border-blue-500/20 hover:border-blue-400/60",
  },
  {
    id: "notifications",
    name: "Notifications",
    shortDesc: "Emergency & exam circulars",
    about:
      "Read official university circulars, exam updates, and emergency notices tagged for your branch and semester.",
    path: "/notifications",
    icon: FaBell,
    accent: "text-yellow-400",
    glow: "from-yellow-600/20 via-yellow-500/5 to-transparent border-yellow-500/20 hover:border-yellow-400/60",
  },
  {
    id: "rooms",
    name: "Room Locator",
    shortDesc: "Buildings & exam rooms",
    about:
      "Explore campus examination buildings, photos, and room capacities.",
    path: "/rooms",
    icon: FaBuilding,
    accent: "text-amber-400",
    glow: "from-amber-600/20 via-amber-500/5 to-transparent border-amber-500/20 hover:border-amber-400/60",
    comingSoon: true,
  },
  {
    id: "jobs",
    name: "Job Updates",
    shortDesc: "Campus & off-campus drives",
    about:
      "Instant feed of newly posted internships and full-time roles with eligibility, package, deadlines, and direct apply links.",
    path: "/jobs",
    icon: FaBriefcase,
    accent: "text-emerald-400",
    glow: "from-emerald-600/20 via-emerald-500/5 to-transparent border-emerald-500/20 hover:border-emerald-400/60",
  },
  {
    id: "lost-found",
    name: "Lost & Found",
    shortDesc: "Campus belongings portal",
    about:
      "Report lost or found items on campus with photos, location, and private verification instructions.",
    path: "/lost-found",
    icon: FaBoxOpen,
    accent: "text-orange-400",
    glow: "from-orange-600/20 via-orange-500/5 to-transparent border-orange-500/20 hover:border-orange-400/60",
  },
  {
    id: "projects",
    name: "Project Partner",
    shortDesc: "Find teammates & ideas",
    about:
      "Post mini-project ideas and connect with frontend, backend, design, or marketing teammates on campus.",
    path: "/projects",
    icon: FaUsers,
    accent: "text-teal-400",
    glow: "from-teal-600/20 via-teal-500/5 to-transparent border-teal-500/20 hover:border-teal-400/60",
  },
  {
    id: "trust-hire",
    name: "TrustHire AI",
    shortDesc: "Company & skill analyzer",
    about:
      "Paste a JD link, text, or manual details to analyze company/role details and your optional skill match score.",
    path: "/trust-hire",
    icon: FaShieldAlt,
    accent: "text-purple-400",
    glow: "from-purple-600/20 via-purple-500/5 to-transparent border-purple-500/20 hover:border-purple-400/60",
  },
  {
    id: "assignments",
    name: "Assignments",
    shortDesc: "Print 3 & custom cover tool",
    about:
      "Generate clean university assignment cover pages (Print 3 preset or Custom Generator).",
    path: "/assignments",
    icon: FaFileAlt,
    accent: "text-indigo-400",
    glow: "from-indigo-600/20 via-indigo-500/5 to-transparent border-indigo-500/20 hover:border-indigo-400/60",
  },
  {
    id: "help",
    name: "Help & Contacts",
    shortDesc: "Campus exam coordinators",
    about:
      "Reach university examination, departmental, and placement coordinators for academic support and corrections.",
    path: "/help",
    icon: FaLifeRing,
    accent: "text-rose-400",
    glow: "from-rose-600/20 via-rose-500/5 to-transparent border-rose-500/20 hover:border-rose-400/60",
  },
  {
    id: "history",
    name: "History",
    shortDesc: "Saved searches & activity",
    about:
      "Quickly reopen your previously viewed exam timetables, TrustHire company analyses, and room searches.",
    path: "/history",
    icon: FaHistory,
    accent: "text-slate-300",
    glow: "from-slate-500/20 via-slate-500/5 to-transparent border-slate-500/20 hover:border-slate-400/60",
  },
];
