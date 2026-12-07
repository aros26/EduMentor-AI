<<<<<<< HEAD
import React, { useEffect, useState } from 'react';
import {
  BookOpen, LayoutDashboard, FileText, AlarmClock, FolderOpen,
  BrainCircuit, LogOut, Plus, CheckCircle2, Trash2, Upload,
  Menu, X, GraduationCap, ArrowRight, Bell, Download,
  ClipboardList, ChevronDown, ChevronUp, Eye, AlertTriangle,
  BookMarked, Send, FileCheck, Megaphone, Library, Rocket,
  Award, Shield, Sparkles, Map, MessageSquare, Target, Zap
} from 'lucide-react';
import { API, request, useData } from './api';
import CoursesModule from './components/CoursesModule';
import ProjectsModule from './components/ProjectsModule';
import SkillsLearningModule from './components/SkillsLearningModule';
import AdminModule from './components/AdminModule';
import MeetingModule from './components/MeetingModule';
import DeadlineModule from './components/DeadlineModule';
import ResourcesModule from './components/ResourcesModule';
import ThesisModule from './components/ThesisModule';
import StudentHub from './components/StudentHub';

// ─── App Root ─────────────────────────────────────────────────────────────────

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('edumentor.token'));
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('dashboard');
  const [menu, setMenu] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [prefillIdea, setPrefillIdea] = useState(null);

  useEffect(() => {
    if (token) {
      request('/api/auth/me')
        .then(u => { setUser(u); setTab('dashboard'); })
        .catch(() => { localStorage.removeItem('edumentor.token'); setToken(null); });
    }
  }, [token]);

  function logout() {
    localStorage.removeItem('edumentor.token');
    setToken(null); setUser(null);
  }

  function onAuth(d) {
    localStorage.setItem('edumentor.token', d.access_token);
    setToken(d.access_token);
    setUser(d.user);
    setTab('dashboard');
  }

  if (!token || !user) {
    return <Auth onAuth={onAuth} mode={authMode} setMode={setAuthMode} />;
  }

  const isAdmin = user.role === 'admin';
  const isTeacher = user.role === 'teacher';

  const teacherNav = [
    ['dashboard', 'Dashboard', LayoutDashboard],
    ['courses', 'Courses', BookMarked],
    ['notices', 'Notice Board', Megaphone],
    ['materials', 'Course Materials', Library],
    ['assignments', 'Assignments', ClipboardList],
    ['projects', 'Student Projects', Rocket],
    ['ai', 'AI Assistant', BrainCircuit],
  ];

  const studentNav = [
    ['dashboard', 'Dashboard', LayoutDashboard],
    ['hub', 'Student Hub', Sparkles],
    ['courses', 'Courses', BookMarked],
    ['notices', 'Notices', Bell],
    ['materials', 'Course Materials', Library],
    ['assignments', 'My Assignments', ClipboardList],
    ['projects', 'Projects & Ideas', Rocket],
    ['skills', 'Skills & AI Path', Award],
    ['thesis', 'Thesis Roadmap', Map],
    ['meetings', 'Meeting Solver', MessageSquare],
    ['tasks', 'Smart Deadlines', AlarmClock],
    ['resources', 'Digital Resources', FolderOpen],
    ['ai', 'AI Assistant', BrainCircuit],
  ];

  const adminNav = [
    ['dashboard', 'Dashboard', LayoutDashboard],
    ['admin', 'Admin Console', Shield],
    ['courses', 'Courses', BookMarked],
    ['notices', 'Notice Board', Megaphone],
    ['materials', 'Course Materials', Library],
    ['projects', 'All Projects', Rocket],
    ['skills', 'Skills & Roadmaps', Award],
    ['ai', 'AI Assistant', BrainCircuit],
  ];

  const nav = isAdmin ? adminNav : isTeacher ? teacherNav : studentNav;
  const themeClass = isAdmin ? 'admin-theme' : isTeacher ? 'teacher-theme' : 'student-theme';
  const badgeClass = isAdmin ? 'rbadge-admin' : isTeacher ? 'rbadge-teacher' : 'rbadge-student';
  const roleLabel = isAdmin ? '🛡️ Administrator' : isTeacher ? '🧑‍🏫 Teacher' : '🎓 Student';
  const portalName = isAdmin ? 'Admin Portal' : isTeacher ? 'Teacher Portal' : 'Student Portal';

  const aiTabs = ['thesis', 'meetings', 'tasks', 'resources', 'skills', 'projects'];

  return (
    <div className="app">
      <aside className={`sidebar ${themeClass} ${menu ? 'show' : ''}`}>
        <div className="brand">
          <div className="brandicon"><GraduationCap /></div>
          <div>
            <b>EduMentor<span>-AI</span></b>
            <small>SMART ACADEMIC HUB</small>
          </div>
          <button className="close mobile" onClick={() => setMenu(false)}><X /></button>
        </div>

        <div className="role-badge">
          <span className={`rbadge ${badgeClass}`}>{roleLabel}</span>
        </div>

        <div className="workspace-label">MENU</div>

        {nav.map(([id, label, Icon]) => (
          <button
            key={id}
            className={`nav ${tab === id ? 'active' : ''}`}
            onClick={() => { setTab(id); setMenu(false); }}
          >
            <Icon size={18} />
            {label}
            {id === 'ai' && <span className="new">AI</span>}
            {aiTabs.includes(id) && <span className="new ai-tag">✨</span>}
          </button>
        ))}

        <div className="sidebottom">
          <div className="profile">
            <div className="avatar">{user.name?.[0]?.toUpperCase()}</div>
            <div className="profiletext">
              <b>{user.name}</b>
              <small>{user.role}</small>
            </div>
            <button className="iconbtn" onClick={logout} title="Logout"><LogOut size={17} /></button>
=======

import { useEffect, useState } from "react";
import "./App.css";

const API = "http://127.0.0.1:8000";
const STUDENT_ID = "student101";

const departments = [
  "Undecided", "CSE", "SWE", "EEE", "Civil Engineering",
  "BBA", "Data Science", "Information Technology",
  "Cyber Security", "Mechanical Engineering"
];

const skillOptions = [
  "Python", "C", "C++", "Java", "JavaScript", "Problem Solving",
  "Communication", "Leadership", "Teamwork", "Mathematics",
  "Web Development", "Database Management", "Machine Learning"
];

const interestOptions = [
  "Artificial Intelligence", "Robotics", "Software Development",
  "Cybersecurity", "Data Science", "Web Development",
  "Mobile App Development", "Networking", "Research",
  "Business", "Graphic Design", "Cloud Computing"
];

const subjectOptions = [
  "Mathematics", "Physics", "Chemistry", "ICT",
  "Programming", "Statistics", "Biology", "Business Studies"
];

function App() {
  const [page, setPage] = useState("advisor");

  // Demo role selector. This is not real authentication.
  const [userRole, setUserRole] = useState("student");

  // Theme
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("edumentor-theme") || "dark";
    } catch {
      return "dark";
    }
  });

  // Advisor states
  const [department, setDepartment] = useState("Undecided");
  const [skills, setSkills] = useState(["Python", "Problem Solving"]);
  const [interests, setInterests] = useState(["Artificial Intelligence"]);
  const [subjects, setSubjects] = useState(["Mathematics", "Programming"]);
  const [customSkill, setCustomSkill] = useState("");
  const [customInterest, setCustomInterest] = useState("");
  const [academic, setAcademic] = useState("");
  const [career, setCareer] = useState("");
  const [workType, setWorkType] = useState(
    "Research and Software Development"
  );
  const [loading, setLoading] = useState(false);
  const [recommendation, setRecommendation] = useState(null);
  const [error, setError] = useState("");

  // Notification states
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationError, setNotificationError] = useState("");

  // Announcement states
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [studentIds, setStudentIds] = useState(STUDENT_ID);

  // Reminder states
  const [reminderTitle, setReminderTitle] = useState("");
  const [reminderMessage, setReminderMessage] = useState("");
  const [reminderType, setReminderType] = useState("meeting");
  const [reminderStudentIds, setReminderStudentIds] = useState(STUDENT_ID);

  const [sending, setSending] = useState(false);
  const [sendMessage, setSendMessage] = useState("");
  const [sendError, setSendError] = useState("");

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);

    try {
      localStorage.setItem("edumentor-theme", theme);
    } catch {
      // Theme works for the current session.
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((current) =>
      current === "dark" ? "light" : "dark"
    );
  };

  const toggleItem = (item, list, setter) => {
    setter(
      list.includes(item)
        ? list.filter((value) => value !== item)
        : [...list, item]
    );
  };

  const addCustom = (value, setter, list, listSetter) => {
    const cleanValue = value.trim();

    if (
      cleanValue &&
      !list.some(
        (item) => item.toLowerCase() === cleanValue.toLowerCase()
      )
    ) {
      listSetter([...list, cleanValue]);
    }

    setter("");
  };

  // Load student notifications
  const loadNotifications = async () => {
    try {
      setNotificationError("");

      const response = await fetch(
        `${API}/notifications/${STUDENT_ID}`
      );

      if (!response.ok) {
        throw new Error("Could not load notifications");
      }

      const data = await response.json();

      setNotifications(data.notifications || []);
      setUnreadCount(data.unread_count ?? 0);
    } catch {
      setNotificationError(
        "Notifications could not be loaded. Check that the backend is running."
      );
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  // Mark one notification as read
  const markAsRead = async (id) => {
    try {
      const response = await fetch(
        `${API}/notifications/${id}/read`,
        { method: "PATCH" }
      );

      if (!response.ok) {
        throw new Error("Could not update notification");
      }

      await loadNotifications();
    } catch {
      setNotificationError(
        "Could not mark notification as read."
      );
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      const response = await fetch(
        `${API}/notifications/${STUDENT_ID}/read-all`,
        { method: "PATCH" }
      );

      if (!response.ok) {
        throw new Error("Could not update notifications");
      }

      await loadNotifications();
    } catch {
      setNotificationError(
        "Could not mark all notifications as read."
      );
    }
  };

  // Delete notification
  const deleteNotification = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this notification?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API}/notifications/${id}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        throw new Error("Could not delete notification");
      }

      await loadNotifications();
    } catch {
      setNotificationError(
        "Could not delete notification."
      );
    }
  };

  // Convert comma-separated student IDs into an array
  const getStudentIdList = (value) => {
    return value
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);
  };

  // Send announcement
  const sendAnnouncement = async (event) => {
    event.preventDefault();

    const selectedStudents = getStudentIdList(studentIds);

    if (selectedStudents.length === 0) {
      setSendError("Please enter at least one Student ID.");
      return;
    }

    setSending(true);
    setSendMessage("");
    setSendError("");

    try {
      const response = await fetch(
        `${API}/notifications/announcement`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            sender_id: "mentor101",
            sender_role: "mentor",
            title: announcementTitle,
            message: announcementMessage,
            notification_type: "announcement",
            student_ids: selectedStudents
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Announcement could not be sent."
        );
      }

      setSendMessage(
        `Announcement sent successfully to ${data.total_notifications} student(s)!`
      );

      setAnnouncementTitle("");
      setAnnouncementMessage("");

      await loadNotifications();
    } catch (err) {
      setSendError(err.message);
    } finally {
      setSending(false);
    }
  };

  // Send mentor reminder
  const sendMentorReminder = async (event) => {
    event.preventDefault();

    const selectedStudents = getStudentIdList(
      reminderStudentIds
    );

    if (selectedStudents.length === 0) {
      setSendError("Please enter at least one Student ID.");
      return;
    }

    setSending(true);
    setSendMessage("");
    setSendError("");

    try {
      const response = await fetch(
        `${API}/notifications/mentor-reminder`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            mentor_id: "mentor101",
            title: reminderTitle,
            message: reminderMessage,
            reminder_type: reminderType,
            student_ids: selectedStudents,
            related_id: ""
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Reminder could not be sent."
        );
      }

      setSendMessage(
        `Reminder sent successfully to ${data.total_notifications} student(s)!`
      );

      setReminderTitle("");
      setReminderMessage("");

      await loadNotifications();
    } catch (err) {
      setSendError(err.message);
    } finally {
      setSending(false);
    }
  };

  // Generate AI recommendation
  const generateRecommendation = async (event) => {
    event.preventDefault();

    setLoading(true);
    setError("");
    setRecommendation(null);

    try {
      const response = await fetch(
        `${API}/advisor/recommend`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            student_id: STUDENT_ID,
            current_department: department,
            skills,
            interests,
            academic_background: academic,
            career_goal: career,
            favorite_subjects: subjects,
            preferred_work_type: workType
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Recommendation request failed"
        );
      }

      setRecommendation(data.recommendation);
    } catch (err) {
      setError(
        err.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const ChipGroup = ({ items, selected, onToggle }) => (
    <div className="chip-list">
      {items.map((item) => (
        <button
          type="button"
          key={item}
          className={`chip ${
            selected.includes(item) ? "selected" : ""
          }`}
          onClick={() => onToggle(item)}
        >
          {selected.includes(item) ? "✓ " : "+ "}
          {item}
        </button>
      ))}
    </div>
  );

  return (
    <div className="app-shell">

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">E</div>
          <div>
            <h2>EduMentor<span>AI</span></h2>
            <small>SMART ACADEMIC GUIDE</small>
          </div>
        </div>

        <div className="side-label">WORKSPACE</div>

        <button
          className={`nav-item ${
            page === "advisor" ? "active" : ""
          }`}
          onClick={() => setPage("advisor")}
        >
          <span>✦</span> AI Major Advisor
        </button>

        <button
          className={`nav-item ${
            page === "notifications" ? "active" : ""
          }`}
          onClick={() => {
            setPage("notifications");
            loadNotifications();
          }}
        >
          <span>♧</span> Notifications
          {unreadCount > 0 && (
            <b className="nav-count">{unreadCount}</b>
          )}
        </button>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">✧</div>
            <strong>Need guidance?</strong>
            <p>
              Let AI help you plan your academic future.
            </p>
            <button onClick={() => setPage("advisor")}>
              Explore Advisor →
            </button>
          </div>

          <div className="profile-mini">
            <div className="avatar">
              {userRole === "student" ? "S" : "M"}
            </div>
            <div>
              <strong>
                {userRole === "student" ? "Student" : "Mentor"}
              </strong>
              <small>
                {userRole === "student"
                  ? "Student Account"
                  : "Mentor Demo Account"}
              </small>
            </div>
            <span className="online-dot"></span>
>>>>>>> origin/feature-notification-advisor
          </div>
        </div>
      </aside>

<<<<<<< HEAD
      <main className="main">
        <header>
          <button className="iconbtn mobile" onClick={() => setMenu(true)}><Menu /></button>
          <div className="crumb">
            {portalName}
            <span>/</span>
            <b>{nav.find(([id]) => id === tab)?.[1] ?? tab}</b>
          </div>
          <div className="topright">
            <span className="statusdot" />
            <span className="ai-status-label">AI Active</span>
            <div className="avatar smallavatar">{user.name?.[0]?.toUpperCase()}</div>
          </div>
        </header>

        <section className="content">
          {tab === 'dashboard' && <Dashboard user={user} setTab={setTab} />}
          {tab === 'hub' && <StudentHub user={user} />}
          {tab === 'admin' && isAdmin && <AdminModule user={user} />}
          {tab === 'courses' && <CoursesModule user={user} setTab={setTab} />}
          {tab === 'notices' && <NoticeBoard user={user} />}
          {tab === 'materials' && <CourseMaterials user={user} />}
          {tab === 'assignments' && <Assignments user={user} />}
          {tab === 'projects' && (
            <ProjectsModule user={user} prefillIdea={prefillIdea} clearPrefill={() => setPrefillIdea(null)} />
          )}
          {tab === 'skills' && (
            <SkillsLearningModule
              user={user}
              onUserUpdate={setUser}
              onStartIdea={idea => { setPrefillIdea(idea); setTab('projects'); }}
            />
          )}
          {tab === 'thesis' && <ThesisModule />}
          {tab === 'meetings' && <MeetingModule user={user} />}
          {tab === 'tasks' && <DeadlineModule user={user} />}
          {tab === 'resources' && <ResourcesModule user={user} />}
          {tab === 'ai' && <Assistant user={user} />}

          <footer>© 2026 EduMentor-AI <span>AI-Powered Academic, Research & Skill Platform v4.0</span></footer>
        </section>
=======
      {/* Main Area */}
      <main className="main-area">

        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span>
            {page === "advisor"
              ? "AI Major Advisor"
              : "Notifications"}
          </div>

          <div className="topbar-actions">

            <button
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
            >
              {theme === "dark" ? "☀️" : "🌙"}
              <span>
                {theme === "dark" ? "Light Mode" : "Dark Mode"}
              </span>
            </button>

            <button
              className="top-notification"
              onClick={() => {
                setPage("notifications");
                loadNotifications();
              }}
              aria-label="Open notifications"
            >
              ♧
              {unreadCount > 0 && <i>{unreadCount}</i>}
            </button>

          </div>
        </header>

        {/* AI Advisor Page */}
        {page === "advisor" ? (
          <div className="content">

            <section className="welcome-banner">
              <div className="welcome-copy">
                <div className="eyebrow">
                  <span></span>
                  YOUR PERSONAL AI ACADEMIC GUIDE
                </div>

                <h1>
                  Discover the right path<br />
                  for your <em>future.</em>
                </h1>

                <p>
                  Tell us about yourself. Our AI will help you explore majors
                  that match your skills, interests and ambitions.
                </p>

                <div className="banner-points">
                  <span>✦ Personalized guidance</span>
                  <span>✦ Career-focused insights</span>
                </div>
              </div>

              <div className="banner-art">
                <div className="orbit orbit-one"></div>
                <div className="orbit orbit-two"></div>
                <div className="art-circle">✦</div>
                <div className="float-card float-top">
                  ✧ AI Powered
                </div>
                <div className="float-card float-bottom">
                  Your future starts here ↗
                </div>
              </div>

              <div className="banner-glow"></div>
            </section>

            <div className="section-heading">
              <div>
                <span className="section-kicker">
                  LET'S GET TO KNOW YOU
                </span>
                <h2>Build your student profile</h2>
                <p>
                  Complete the information below to get your personalized
                  recommendations.
                </p>
              </div>

              <div className="step-badge">
                <span>01</span> PROFILE DETAILS
              </div>
            </div>

            <form onSubmit={generateRecommendation}>

              <section className="form-card">
                <div className="card-heading">
                  <div className="card-icon purple">♙</div>
                  <div>
                    <h3>Academic Background</h3>
                    <p>
                      Start with your current academic information.
                    </p>
                  </div>
                </div>

                <div className="form-grid">
                  <label className="field">
                    <span>Current Department <b>*</b></span>
                    <select
                      value={department}
                      onChange={(e) =>
                        setDepartment(e.target.value)
                      }
                    >
                      {departments.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                    <small>
                      Select your current department or choose Undecided.
                    </small>
                  </label>

                  <label className="field">
                    <span>Academic Background <b>*</b></span>
                    <input
                      required
                      value={academic}
                      onChange={(e) =>
                        setAcademic(e.target.value)
                      }
                      placeholder="e.g. CSE student, strong in mathematics..."
                    />
                    <small>
                      Tell us about your studies and academic strengths.
                    </small>
                  </label>
                </div>
              </section>

              <section className="form-card">
                <div className="card-heading">
                  <div className="card-icon blue">⌘</div>
                  <div>
                    <h3>Your Skills</h3>
                    <p>
                      Choose the skills you already have. You can add your own too.
                    </p>
                  </div>
                </div>

                <ChipGroup
                  items={skillOptions}
                  selected={skills}
                  onToggle={(item) =>
                    toggleItem(item, skills, setSkills)
                  }
                />

                <div className="custom-add">
                  <input
                    value={customSkill}
                    onChange={(e) =>
                      setCustomSkill(e.target.value)
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustom(
                          customSkill,
                          setCustomSkill,
                          skills,
                          setSkills
                        );
                      }
                    }}
                    placeholder="Add another skill..."
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addCustom(
                        customSkill,
                        setCustomSkill,
                        skills,
                        setSkills
                      )
                    }
                  >
                    + Add Skill
                  </button>
                </div>

                <div className="selected-summary">
                  Selected: {skills.length} skills
                </div>
              </section>

              <section className="form-card">
                <div className="card-heading">
                  <div className="card-icon orange">♡</div>
                  <div>
                    <h3>Your Interests</h3>
                    <p>
                      What topics or fields excite you the most?
                    </p>
                  </div>
                </div>

                <ChipGroup
                  items={interestOptions}
                  selected={interests}
                  onToggle={(item) =>
                    toggleItem(item, interests, setInterests)
                  }
                />

                <div className="custom-add">
                  <input
                    value={customInterest}
                    onChange={(e) =>
                      setCustomInterest(e.target.value)
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustom(
                          customInterest,
                          setCustomInterest,
                          interests,
                          setInterests
                        );
                      }
                    }}
                    placeholder="Add your own interest..."
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addCustom(
                        customInterest,
                        setCustomInterest,
                        interests,
                        setInterests
                      )
                    }
                  >
                    + Add Interest
                  </button>
                </div>

                <div className="selected-summary">
                  Selected: {interests.length} interests
                </div>
              </section>

              <section className="form-card">
                <div className="card-heading">
                  <div className="card-icon green">▤</div>
                  <div>
                    <h3>Favorite Subjects</h3>
                    <p>
                      Which subjects do you enjoy studying?
                    </p>
                  </div>
                </div>

                <ChipGroup
                  items={subjectOptions}
                  selected={subjects}
                  onToggle={(item) =>
                    toggleItem(item, subjects, setSubjects)
                  }
                />
              </section>

              <section className="form-card">
                <div className="card-heading">
                  <div className="card-icon pink">◎</div>
                  <div>
                    <h3>Career Goals & Work Preferences</h3>
                    <p>
                      Help us understand where you want to go.
                    </p>
                  </div>
                </div>

                <div className="form-grid">
                  <label className="field">
                    <span>Career Goal <b>*</b></span>
                    <input
                      required
                      value={career}
                      onChange={(e) =>
                        setCareer(e.target.value)
                      }
                      placeholder="e.g. Become an AI Engineer"
                    />
                  </label>

                  <label className="field">
                    <span>Preferred Work Type</span>
                    <select
                      value={workType}
                      onChange={(e) =>
                        setWorkType(e.target.value)
                      }
                    >
                      <option>
                        Research and Software Development
                      </option>
                      <option>Practical and Project Work</option>
                      <option>Business and Management</option>
                      <option>Creative and Design Work</option>
                      <option>Teaching and Education</option>
                      <option>Not specified</option>
                    </select>
                  </label>
                </div>
              </section>

              {error && (
                <div className="error-message">⚠ {error}</div>
              )}

              <div className="submit-row">
                <div>
                  <strong>
                    Ready to discover your path?
                  </strong>
                  <p>
                    Our AI will analyze your profile and suggest suitable majors.
                  </p>
                </div>

                <button
                  className="generate-btn"
                  type="submit"
                  disabled={loading}
                >
                  {loading
                    ? "Analyzing your profile..."
                    : "✦ Generate AI Recommendations →"}
                </button>
              </div>
            </form>

            {/* Advisor Results */}
            {recommendation && (
              <section className="results-section">
                <div className="results-title">
                  <span className="section-kicker">
                    YOUR PERSONALIZED RESULTS
                  </span>
                  <h2>AI Major Recommendations ✦</h2>
                  <p>
                    {recommendation.profile_analysis}
                  </p>
                </div>

                <div className="recommendation-grid">
                  {(recommendation.recommendations || []).map(
                    (item, index) => (
                      <article
                        className="recommendation-card"
                        key={index}
                      >
                        <div className="rank-row">
                          <span>
                            RECOMMENDATION #{item.rank || index + 1}
                          </span>
                          <b>
                            {item.suitability || "Suggested"}
                          </b>
                        </div>

                        <h3>{item.major}</h3>
                        <p>{item.reason}</p>

                        <div className="result-block">
                          <strong>Required Skills</strong>
                          <ul>
                            {(item.required_skills || []).map(
                              (x, i) => <li key={i}>{x}</li>
                            )}
                          </ul>
                        </div>

                        <div className="result-block">
                          <strong>Skill Gaps</strong>
                          <ul>
                            {(item.skill_gaps || []).map(
                              (x, i) => <li key={i}>{x}</li>
                            )}
                          </ul>
                        </div>

                        <div className="result-block">
                          <strong>Learning Roadmap</strong>
                          <ol>
                            {(item.learning_roadmap || []).map(
                              (x, i) => <li key={i}>{x}</li>
                            )}
                          </ol>
                        </div>

                        <div className="result-block">
                          <strong>Career Opportunities</strong>
                          <ul>
                            {(item.career_opportunities || []).map(
                              (x, i) => <li key={i}>{x}</li>
                            )}
                          </ul>
                        </div>

                        {item.advantages?.length > 0 && (
                          <div className="result-block">
                            <strong>Advantages</strong>
                            <ul>
                              {item.advantages.map(
                                (x, i) => <li key={i}>{x}</li>
                              )}
                            </ul>
                          </div>
                        )}

                        {item.challenges?.length > 0 && (
                          <div className="result-block">
                            <strong>Challenges</strong>
                            <ul>
                              {item.challenges.map(
                                (x, i) => <li key={i}>{x}</li>
                              )}
                            </ul>
                          </div>
                        )}
                      </article>
                    )
                  )}
                </div>

                {recommendation.final_suggestion && (
                  <div className="final-suggestion">
                    <strong>✦ AI Final Suggestion</strong>
                    <p>
                      {recommendation.final_suggestion}
                    </p>
                  </div>
                )}
              </section>
            )}
          </div>

        ) : (

          /* Notification Page */
          <div className="content">

            <div className="section-heading notification-heading">
              <div>
                <span className="section-kicker">
                  STAY UPDATED
                </span>
                <h2>
                  {userRole === "student"
                    ? "Your Notifications"
                    : "Mentor Notification Center"}
                </h2>
                <p>
                  {userRole === "student"
                    ? "Keep track of important reminders, announcements and updates."
                    : "Send announcements and important reminders to students."}
                </p>
              </div>

              {userRole === "student" && unreadCount > 0 && (
                <button
                  className="mark-all-btn"
                  onClick={markAllAsRead}
                >
                  ✓ Mark all as read
                </button>
              )}
            </div>

            {/* Demo Role Selector */}
            <section className="form-card">
              <div className="card-heading">
                <div className="card-icon purple">♙</div>
                <div>
                  <h3>Demo Account View</h3>
                  <p>
                    Switch between Student and Mentor to test the notification features.
                  </p>
                </div>
              </div>

              <div className="custom-add">
                <button
                  type="button"
                  className={userRole === "student" ? "selected" : ""}
                  onClick={() => {
                    setUserRole("student");
                    setSendMessage("");
                    setSendError("");
                    loadNotifications();
                  }}
                >
                  Student View
                </button>

                <button
                  type="button"
                  className={userRole === "mentor" ? "selected" : ""}
                  onClick={() => {
                    setUserRole("mentor");
                    setSendMessage("");
                    setSendError("");
                  }}
                >
                  Mentor / Teacher View
                </button>
              </div>

              <small>
                Demo only: actual role access must be protected by backend authentication.
              </small>
            </section>

            {/* Mentor Forms */}
            {userRole === "mentor" ? (
              <>
                <section className="form-card">
                  <div className="card-heading">
                    <div className="card-icon blue">✉</div>
                    <div>
                      <h3>Send Announcement</h3>
                      <p>
                        Send an important announcement to one or more students.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={sendAnnouncement}>
                    <div className="form-grid">
                      <label className="field">
                        <span>Announcement Title *</span>
                        <input
                          required
                          minLength={3}
                          maxLength={100}
                          value={announcementTitle}
                          onChange={(e) =>
                            setAnnouncementTitle(e.target.value)
                          }
                          placeholder="e.g. Class Schedule Update"
                        />
                      </label>

                      <label className="field">
                        <span>Student IDs *</span>
                        <input
                          required
                          value={studentIds}
                          onChange={(e) =>
                            setStudentIds(e.target.value)
                          }
                          placeholder="student101, student102"
                        />
                        <small>
                          Separate multiple Student IDs with commas.
                        </small>
                      </label>
                    </div>

                    <label className="field">
                      <span>Announcement Message *</span>
                      <textarea
                        required
                        minLength={5}
                        maxLength={500}
                        rows={4}
                        value={announcementMessage}
                        onChange={(e) =>
                          setAnnouncementMessage(e.target.value)
                        }
                        placeholder="Write your announcement here..."
                      />
                    </label>

                    <button
                      className="generate-btn"
                      type="submit"
                      disabled={sending}
                    >
                      {sending
                        ? "Sending..."
                        : "✉ Send Announcement"}
                    </button>
                  </form>
                </section>

                <section className="form-card">
                  <div className="card-heading">
                    <div className="card-icon orange">◷</div>
                    <div>
                      <h3>Send Mentor Reminder</h3>
                      <p>
                        Notify students about meetings, tasks and deadlines.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={sendMentorReminder}>
                    <div className="form-grid">
                      <label className="field">
                        <span>Reminder Title *</span>
                        <input
                          required
                          minLength={3}
                          maxLength={100}
                          value={reminderTitle}
                          onChange={(e) =>
                            setReminderTitle(e.target.value)
                          }
                          placeholder="e.g. Project Meeting"
                        />
                      </label>

                      <label className="field">
                        <span>Reminder Type *</span>
                        <select
                          value={reminderType}
                          onChange={(e) =>
                            setReminderType(e.target.value)
                          }
                        >
                          <option value="meeting">Meeting</option>
                          <option value="task">Task</option>
                          <option value="deadline">Deadline</option>
                        </select>
                      </label>

                      <label className="field">
                        <span>Student IDs *</span>
                        <input
                          required
                          value={reminderStudentIds}
                          onChange={(e) =>
                            setReminderStudentIds(e.target.value)
                          }
                          placeholder="student101, student102"
                        />
                        <small>
                          Separate multiple Student IDs with commas.
                        </small>
                      </label>
                    </div>

                    <label className="field">
                      <span>Reminder Message *</span>
                      <textarea
                        required
                        minLength={5}
                        maxLength={500}
                        rows={4}
                        value={reminderMessage}
                        onChange={(e) =>
                          setReminderMessage(e.target.value)
                        }
                        placeholder="Write reminder details here..."
                      />
                    </label>

                    <button
                      className="generate-btn"
                      type="submit"
                      disabled={sending}
                    >
                      {sending
                        ? "Sending..."
                        : "◷ Send Reminder"}
                    </button>
                  </form>
                </section>

                {sendMessage && (
                  <div className="success-message">
                    ✓ {sendMessage}
                  </div>
                )}

                {sendError && (
                  <div className="error-message">
                    ⚠ {sendError}
                  </div>
                )}
              </>

            ) : (

              /* Student Notification View */
              <>
                <div className="notification-summary">
                  <div>
                    <span className="summary-icon">♧</span>
                    <div>
                      <strong>{notifications.length}</strong>
                      <small>Total notifications</small>
                    </div>
                  </div>

                  <div>
                    <span className="summary-icon unread-icon">✦</span>
                    <div>
                      <strong>{unreadCount}</strong>
                      <small>Unread notifications</small>
                    </div>
                  </div>
                </div>

                {notificationError && (
                  <div className="error-message">
                    {notificationError}
                  </div>
                )}

                <div className="notification-list">
                  {notifications.length === 0 ? (
                    <div className="empty-state">
                      <div>♧</div>
                      <h3>You're all caught up!</h3>
                      <p>
                        New reminders and announcements will appear here.
                      </p>
                    </div>
                  ) : (
                    notifications.map((item) => (
                      <article
                        className={`notification-item ${
                          item.is_read ? "" : "unread"
                        }`}
                        key={item._id}
                      >
                        <div className="notification-symbol">
                          ✦
                        </div>

                        <div className="notification-body">
                          <div className="notification-meta">
                            <strong>{item.title}</strong>

                            {!item.is_read && (
                              <span className="unread-label">
                                NEW
                              </span>
                            )}
                          </div>

                          <p>{item.message}</p>

                          <small>
                            {item.notification_type || "Notification"}
                            {" · "}
                            {item.created_at
                              ? new Date(
                                  item.created_at
                                ).toLocaleString()
                              : "Recently"}
                          </small>

                          {item.sender_role && (
                            <small>
                              Sent by: {item.sender_role}
                            </small>
                          )}
                        </div>

                        <div className="notification-actions">
                          {!item.is_read && (
                            <button
                              className="read-btn"
                              onClick={() =>
                                markAsRead(item._id)
                              }
                            >
                              Mark as read
                            </button>
                          )}

                          <button
                            type="button"
                            className="delete-notification-btn"
                            onClick={() =>
                              deleteNotification(item._id)
                            }
                          >
                            Delete
                          </button>
                        </div>
                      </article>
                    ))
                  )}
                </div>

                <button
                  className="refresh-btn"
                  onClick={loadNotifications}
                >
                  ↻ Refresh Notifications
                </button>
              </>
            )}
          </div>
        )}

        <footer className="footer">
          © 2026 EduMentor AI · Your academic journey, guided by intelligence.
        </footer>

>>>>>>> origin/feature-notification-advisor
      </main>
    </div>
  );
}

<<<<<<< HEAD
// ─── Auth ─────────────────────────────────────────────────────────────────────

function Auth({ onAuth, mode, setMode }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student' });
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr(''); setLoading(true);
    try {
      const d = await request('/api/auth/' + (mode === 'login' ? 'login' : 'register'), {
        method: 'POST', body: JSON.stringify(form)
      });
      onAuth(d);
    } catch (x) {
      setErr(x.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth">
      <div className="authvisual">
        <div className="authbrand">
          <div className="brandicon"><GraduationCap /></div>
          <b>EduMentor<span>-AI</span></b>
        </div>
        <div className="visualcopy">
          <div className="eyebrow">AI-POWERED ACADEMIC PLATFORM v4.0</div>
          <h1>Learn smarter.<br /><em>Build faster.</em></h1>
          <p>An intelligent university platform — solve live meeting problems, manage deadlines, build projects, and get personalized AI mentorship powered by Google Gemini.</p>
          <div className="visualstats">
            <div><b>🎯</b><small>LIVE AI SOLVER</small></div>
            <div><b>⏰</b><small>SMART DEADLINES</small></div>
            <div><b>🗺️</b><small>THESIS ROADMAP</small></div>
            <div><b>📚</b><small>AI RESOURCES</small></div>
            <div><b>🤖</b><small>AI MENTOR</small></div>
          </div>
        </div>
        <div className="authfoot">EduMentor-AI v4.0 · Powered by Google Gemini</div>
      </div>

      <div className="authform">
        <div className="formwrap">
          <div className="eyebrow">WELCOME TO EDUMENTOR-AI</div>
          <h2>{mode === 'login' ? 'Sign in to your account' : 'Create your account'}</h2>
          <p className="muted">{mode === 'login' ? 'Enter your credentials to continue.' : 'Join the EduMentor AI academic community.'}</p>

          <form onSubmit={submit}>
            {mode === 'register' && (
              <label>Full name
                <input required minLength="2" placeholder="Your full name"
                  value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </label>
            )}
            <label>Email address
              <input type="email" required placeholder="you@university.edu"
                value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </label>
            <label>Password
              <input type="password" required minLength="8" placeholder="At least 8 characters"
                value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
            </label>
            {mode === 'register' && (
              <label>Account type
                <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                  <option value="student">🎓 Student</option>
                  <option value="teacher">🧑‍🏫 Teacher</option>
                </select>
              </label>
            )}
            {err && <div className="error">{err}</div>}
            <button className="primary full" disabled={loading}>
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
              <ArrowRight size={17} />
            </button>
          </form>

          <div className="switch">
            {mode === 'login' ? "Don't have an account?" : "Already have an account?"}
            <button onClick={() => { setErr(''); setMode(mode === 'login' ? 'register' : 'login'); }}>
              {mode === 'login' ? 'Create account' : 'Sign in'}
            </button>
          </div>
          <div className="secure"><CheckCircle2 size={15} /> Role-based access & encrypted authentication.</div>
        </div>
      </div>
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

function Dashboard({ user, setTab }) {
  const [d, setD] = useState(null);
  useEffect(() => { request('/api/dashboard').then(setD).catch(() => {}); }, []);

  if (!d) return <div className="loading-msg">Loading dashboard...</div>;

  if (user.role === 'admin') {
    return (
      <>
        <div className="page-header">
          <div className="eyebrow">ADMINISTRATOR DASHBOARD</div>
          <h1>Welcome, {user.name.split(' ')[0]}! 🛡️</h1>
          <p className="muted">Manage users, project categories, skills, and platform activity.</p>
        </div>
        <div className="statsgrid">
          {[
            ['Total Users', d.total_users ?? 0, Shield, 'blue'],
            ['Courses', d.total_courses ?? 0, BookMarked, 'purple'],
            ['Student Projects', d.total_projects ?? 0, Rocket, 'green'],
            ['Notices', d.total_notices ?? 0, Megaphone, 'orange'],
          ].map(([label, val, Icon, color]) => (
            <div className="stat" key={label}>
              <div className={`staticon ${color}`}><Icon size={19} /></div>
              <div><small>{label}</small><strong>{val}</strong></div>
            </div>
          ))}
        </div>
        <div className="quickgrid">
          <button onClick={() => setTab('admin')} className="quick"><Shield /><b>Admin Console</b><small>Users, categories & skills</small></button>
          <button onClick={() => setTab('projects')} className="quick"><Rocket /><b>Monitor Projects</b><small>Review submissions & progress</small></button>
          <button onClick={() => setTab('ai')} className="quick"><BrainCircuit /><b>AI Assistant</b><small>Ask EduMentor AI</small></button>
        </div>
      </>
    );
  }

  if (user.role === 'teacher') {
    return (
      <>
        <div className="page-header">
          <div className="eyebrow">TEACHER DASHBOARD</div>
          <h1>Welcome back, {user.name.split(' ')[0]}! 🧑‍🏫</h1>
          <p className="muted">Manage courses with AI syllabi, post notices, upload materials, and track student projects.</p>
        </div>
        <div className="statsgrid">
          {[
            ['My Courses', d.courses_count ?? 0, BookMarked, 'blue'],
            ['Notices Posted', d.notices_posted ?? 0, Megaphone, 'orange'],
            ['Course Materials', d.materials_uploaded ?? 0, Library, 'purple'],
            ['Submissions', d.total_submissions ?? 0, FileCheck, 'green'],
          ].map(([label, val, Icon, color]) => (
            <div className="stat" key={label}>
              <div className={`staticon ${color}`}><Icon size={19} /></div>
              <div><small>{label}</small><strong>{val}</strong></div>
            </div>
          ))}
        </div>
        <div className="quickgrid">
          <button onClick={() => setTab('notices')} className="quick">
            <Megaphone /><b>Post a Notice</b><small>Announce to students with AI draft</small>
          </button>
          <button onClick={() => setTab('courses')} className="quick">
            <Sparkles /><b>AI Course Syllabus</b><small>Generate professional syllabi with AI</small>
          </button>
          <button onClick={() => setTab('projects')} className="quick">
            <Rocket /><b>Student Projects</b><small>Assign & evaluate projects</small>
          </button>
        </div>
      </>
    );
  }

  // Student dashboard
  return (
    <>
      <div className="page-header">
        <div className="eyebrow">STUDENT DASHBOARD</div>
        <h1>Welcome back, {user.name.split(' ')[0]}! 🎓</h1>
        <p className="muted">Your AI-powered academic hub. Solve problems live, manage deadlines, build projects.</p>
      </div>
      <div className="statsgrid">
        {[
          ['New Notices', d.total_notices ?? 0, Bell, 'blue'],
          ['Course Materials', d.total_materials ?? 0, Library, 'purple'],
          ['Pending Tasks', d.pending_tasks ?? 0, AlarmClock, 'orange'],
          ['Active Projects', d.projects_count ?? 0, Rocket, 'green'],
        ].map(([label, val, Icon, color]) => (
          <div className="stat" key={label}>
            <div className={`staticon ${color}`}><Icon size={19} /></div>
            <div><small>{label}</small><strong>{val}</strong></div>
          </div>
        ))}
      </div>

      {/* AI Feature Cards */}
      <div className="ai-features-grid">
        <button onClick={() => setTab('meetings')} className="ai-feature-card blue-card">
          <MessageSquare size={22} />
          <b>Live Problem Solver</b>
          <small>Raise any meeting problem → AI solves it instantly</small>
        </button>
        <button onClick={() => setTab('tasks')} className="ai-feature-card orange-card">
          <AlarmClock size={22} />
          <b>Smart Deadlines</b>
          <small>AI analyzes & prioritizes all your deadlines</small>
        </button>
        <button onClick={() => setTab('thesis')} className="ai-feature-card purple-card">
          <Map size={22} />
          <b>Thesis Roadmap</b>
          <small>AI-powered research roadmap & chapter outlines</small>
        </button>
        <button onClick={() => setTab('resources')} className="ai-feature-card teal-card">
          <FolderOpen size={22} />
          <b>Digital Resources</b>
          <small>AI finds PPT, PDF, Docs & tools for any topic</small>
        </button>
      </div>

      {d.recent_projects?.length > 0 && (
        <div className="panel" style={{ marginBottom: 20 }}>
          <div className="panelhead">
            <div><h3>🚀 Recent Projects</h3><p className="muted">Track your active project milestones</p></div>
            <button className="textbutton" onClick={() => setTab('projects')}>View all <ArrowRight size={15} /></button>
          </div>
          <div className="projectlist">
            {d.recent_projects.map(p => (
              <div className="project" key={p.id}>
                <div className="projecticon"><Rocket /></div>
                <div className="projectinfo">
                  <b>{p.title}</b>
                  <small>{p.status}</small>
                  <div className="progress"><i style={{ width: p.progress + '%' }} /></div>
                </div>
                <b className="percent">{p.progress}%</b>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="quickgrid">
        <button onClick={() => setTab('courses')} className="quick">
          <BookMarked /><b>AI Course Advisor</b><small>Get personalized course recommendations</small>
        </button>
        <button onClick={() => setTab('projects')} className="quick">
          <Rocket /><b>Projects & Ideas</b><small>Build & submit projects with AI plan</small>
        </button>
        <button onClick={() => setTab('skills')} className="quick">
          <Award /><b>Skills & AI Roadmap</b><small>Personalized career learning path</small>
        </button>
      </div>
    </>
  );
}

// ─── Notice Board ─────────────────────────────────────────────────────────────

function NoticeBoard({ user }) {
  const [courseFilter, setCourseFilter] = useState('');
  const [data, , , reload] = useData('/api/notices' + (courseFilter ? `?course_id=${courseFilter}` : ''), 0);
  const [courses] = useData('/api/courses', 0);
  const [show, setShow] = useState(false);
  const [f, setF] = useState({ title: '', content: '', priority: 'normal', course_id: '' });
  const [err, setErr] = useState('');
  const [summaries, setSummaries] = useState({});
  const [loadingSum, setLoadingSum] = useState(null);
  const [drafting, setDrafting] = useState(false);

  const isTeacherOrAdmin = user.role === 'teacher' || user.role === 'admin';

  async function save(e) {
    e.preventDefault(); setErr('');
    try {
      await request('/api/notices', {
        method: 'POST',
        body: JSON.stringify({ ...f, course_id: f.course_id ? Number(f.course_id) : null })
      });
      setF({ title: '', content: '', priority: 'normal', course_id: '' }); setShow(false); reload();
    } catch (x) { setErr(x.message); }
  }

  async function aiDraft() {
    if (!f.title.trim()) { setErr('Enter a notice title/topic first to use AI Draft.'); return; }
    setDrafting(true); setErr('');
    try {
      const fd = new FormData();
      fd.append('topic', f.title);
      fd.append('draft_type', 'notice');
      const res = await request('/api/ai/teacher-draft', { method: 'POST', body: fd });
      setF(prev => ({ ...prev, content: res.draft }));
    } catch (x) { setErr(x.message); }
    finally { setDrafting(false); }
  }

  async function summarize(id) {
    setLoadingSum(id);
    try {
      const res = await request(`/api/notices/${id}/ai-summarize`, { method: 'POST' });
      setSummaries(prev => ({ ...prev, [id]: res.summary }));
    } catch (x) {
      setSummaries(prev => ({ ...prev, [id]: '❌ ' + x.message }));
    } finally { setLoadingSum(null); }
  }

  async function del(id) {
    if (!confirm('Delete this notice?')) return;
    await request('/api/notices/' + id, { method: 'DELETE' }); reload();
  }

  return (
    <div className="panel">
      <div className="panelhead">
        <div>
          <h3>📢 Notice Board</h3>
          <p className="muted">{isTeacherOrAdmin ? 'Post AI-drafted announcements for students across courses.' : 'Latest announcements from your instructors — AI can summarize them.'}</p>
        </div>
        <div className="formrow" style={{ margin: 0, flexWrap: 'nowrap' }}>
          <select value={courseFilter} onChange={e => setCourseFilter(e.target.value)} style={{ maxWidth: 180 }}>
            <option value="">All Courses</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.code}</option>)}
          </select>
          {isTeacherOrAdmin && (
            <button className="primary" onClick={() => setShow(!show)}>
              <Plus size={16} /> Post Notice
            </button>
          )}
        </div>
      </div>

      {isTeacherOrAdmin && show && (
        <form className="inlineform" onSubmit={save}>
          <div className="formrow">
            <label>Notice Title <input required value={f.title} onChange={e => setF({ ...f, title: e.target.value })} placeholder="e.g. Midterm Schedule Updated" /></label>
            <label>Course (Optional)
              <select value={f.course_id} onChange={e => setF({ ...f, course_id: e.target.value })}>
                <option value="">All Courses</option>
                {courses.map(c => <option key={c.id} value={c.id}>{c.code} · {c.title}</option>)}
              </select>
            </label>
            <label>Priority
              <select value={f.priority} onChange={e => setF({ ...f, priority: e.target.value })}>
                <option value="normal">Normal</option>
                <option value="urgent">🔴 Urgent</option>
              </select>
            </label>
          </div>
          <label>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Content</span>
              <button type="button" className="textbutton" onClick={aiDraft} disabled={drafting}>
                <Sparkles size={13} /> {drafting ? 'Drafting...' : 'AI Draft Content'}
              </button>
            </div>
            <textarea value={f.content} onChange={e => setF({ ...f, content: e.target.value })} placeholder="Write notice details here..." />
          </label>
          {err && <div className="error">{err}</div>}
          <div className="formrow">
            <button className="primary" type="submit">Post Notice</button>
            <button type="button" className="secondary" onClick={() => setShow(false)}>Cancel</button>
          </div>
        </form>
      )}

      {data.length === 0 && !show && (
        <Empty title="No notices yet" text={isTeacherOrAdmin ? 'Post your first notice to inform students.' : 'No notices posted yet.'} />
      )}

      <div className="notice-list">
        {data.map(n => (
          <div className={`notice-card ${n.priority === 'urgent' ? 'urgent' : ''}`} key={n.id}>
            <div className="notice-top">
              {n.priority === 'urgent' && <span className="priority-badge"><AlertTriangle size={12} /> URGENT</span>}
              <span className="pill pill-blue">{n.course_name}</span>
              <b>{n.title}</b>
              <button className="textbutton" onClick={() => summarize(n.id)} disabled={loadingSum === n.id}>
                <Sparkles size={13} /> {loadingSum === n.id ? 'Summarizing...' : 'AI Summarize'}
              </button>
              {isTeacherOrAdmin && (user.role === 'admin' || n.teacher_id === user.id) && (
                <button className="iconbtn danger" onClick={() => del(n.id)}><Trash2 size={15} /></button>
              )}
            </div>
            <p className="notice-body">{n.content}</p>
            {summaries[n.id] && <div className="answer" style={{ marginTop: 10 }}>{summaries[n.id]}</div>}
            <small className="notice-meta">Posted by {n.teacher_name} · {new Date(n.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Course Materials ─────────────────────────────────────────────────────────

function CourseMaterials({ user }) {
  const [courseFilter, setCourseFilter] = useState('');
  const [data, , , reload] = useData('/api/materials' + (courseFilter ? `?course_id=${courseFilter}` : ''), 0);
  const [courses] = useData('/api/courses', 0);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [courseId, setCourseId] = useState('');
  const [file, setFile] = useState(null);
  const [msg, setMsg] = useState('');
  const [show, setShow] = useState(false);
  const [guides, setGuides] = useState({});
  const [loadingGuide, setLoadingGuide] = useState(null);

  const isTeacherOrAdmin = user.role === 'teacher' || user.role === 'admin';

  async function upload(e) {
    e.preventDefault(); setMsg('');
    if (!file) return;
    const fd = new FormData();
    fd.append('title', title);
    fd.append('description', desc);
    if (courseId) fd.append('course_id', courseId);
    fd.append('file', file);
    try {
      await request('/api/materials', { method: 'POST', body: fd });
      setMsg('✅ Uploaded successfully!');
      setTitle(''); setDesc(''); setCourseId(''); setFile(null);
      setShow(false); reload();
      e.target.reset();
    } catch (x) { setMsg('❌ ' + x.message); }
  }

  async function aiStudy(id) {
    setLoadingGuide(id);
    try {
      const res = await request(`/api/materials/${id}/ai-study`, { method: 'POST' });
      setGuides(prev => ({ ...prev, [id]: res.study_guide }));
    } catch (x) {
      setGuides(prev => ({ ...prev, [id]: '❌ ' + x.message }));
    } finally { setLoadingGuide(null); }
  }

  async function del(id) {
    if (!confirm('Delete this material?')) return;
    await request('/api/materials/' + id, { method: 'DELETE' }); reload();
  }

  const fileTypeIcon = (ct) => {
    if (!ct) return '📁';
    if (ct.includes('pdf')) return '📄';
    if (ct.includes('powerpoint') || ct.includes('presentation')) return '📊';
    if (ct.includes('word') || ct.includes('wordprocessingml')) return '📝';
    if (ct.includes('image')) return '🖼️';
    return '📁';
  };

  return (
    <div className="panel">
      <div className="panelhead">
        <div>
          <h3>📚 Course Materials</h3>
          <p className="muted">{isTeacherOrAdmin ? 'Upload PPT, PDF, Docs for your students. AI creates study guides.' : 'Download course files. AI generates comprehensive study guides for each material.'}</p>
        </div>
        <div className="formrow" style={{ margin: 0, flexWrap: 'nowrap' }}>
          <select value={courseFilter} onChange={e => setCourseFilter(e.target.value)} style={{ maxWidth: 180 }}>
            <option value="">All Courses</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.code}</option>)}
          </select>
          {isTeacherOrAdmin && (
            <button className="primary" onClick={() => setShow(!show)}>
              <Upload size={16} /> Upload Material
            </button>
          )}
        </div>
      </div>

      {isTeacherOrAdmin && show && (
        <form className="uploadbox" onSubmit={upload}>
          <Upload size={28} />
          <b>Upload Course Material</b>
          <p>PDF, PPT, DOCX, TXT, ZIP, PNG, JPG supported</p>
          <input required placeholder="Material title" value={title} onChange={e => setTitle(e.target.value)} />
          <input placeholder="Description (optional)" value={desc} onChange={e => setDesc(e.target.value)} />
          <select value={courseId} onChange={e => setCourseId(e.target.value)}>
            <option value="">General (All Students)</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.code} · {c.title}</option>)}
          </select>
          <input required type="file" accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.zip,.png,.jpg,.jpeg"
            onChange={e => setFile(e.target.files[0])} />
          <div className="formrow">
            <button className="primary" disabled={!file}>Upload File</button>
            <button type="button" className="secondary" onClick={() => setShow(false)}>Cancel</button>
          </div>
          {msg && <small>{msg}</small>}
        </form>
      )}

      {data.length === 0 && (
        <Empty title="No materials yet" text={isTeacherOrAdmin ? 'Upload your first course file.' : 'No materials uploaded yet.'} />
      )}

      <div className="materials-grid">
        {data.map(m => (
          <div key={m.id} className="material-card">
            <div className="material-icon">{fileTypeIcon(m.content_type)}</div>
            <div className="material-info">
              <b>{m.title} <span className="pill pill-blue">{m.course_name}</span></b>
              <small>{m.description || m.filename} · by {m.teacher_name}</small>
            </div>
            <div className="material-actions">
              <button className="secondary sm" onClick={() => aiStudy(m.id)} disabled={loadingGuide === m.id}>
                <Sparkles size={13} /> {loadingGuide === m.id ? 'Generating...' : 'AI Study Guide'}
              </button>
              <a className="btn-download" href={API + m.url} target="_blank" rel="noreferrer">
                <Download size={14} /> Download
              </a>
              {isTeacherOrAdmin && (user.role === 'admin' || m.teacher_id === user.id) && (
                <button className="iconbtn danger" onClick={() => del(m.id)}><Trash2 size={15} /></button>
              )}
            </div>
            {guides[m.id] && <div className="answer material-guide" style={{ marginTop: 10 }}>{guides[m.id]}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Assignments ──────────────────────────────────────────────────────────────

function Assignments({ user }) {
  const [data, , , reload] = useData('/api/assignments', 0);
  const [courses] = useData('/api/courses', 0);
  const [show, setShow] = useState(false);
  const [f, setF] = useState({ title: '', description: '', due_date: '', course_id: '' });
  const [err, setErr] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [subs, setSubs] = useState({});
  const [submitFiles, setSubmitFiles] = useState({});
  const [submitMsg, setSubmitMsg] = useState({});
  const [gradeInputs, setGradeInputs] = useState({});

  const isTeacherOrAdmin = user.role === 'teacher' || user.role === 'admin';

  async function create(e) {
    e.preventDefault(); setErr('');
    try {
      await request('/api/assignments', {
        method: 'POST',
        body: JSON.stringify({ ...f, course_id: f.course_id ? Number(f.course_id) : null })
      });
      setF({ title: '', description: '', due_date: '', course_id: '' }); setShow(false); reload();
    } catch (x) { setErr(x.message); }
  }

  async function del(id) {
    if (!confirm('Delete this assignment?')) return;
    await request('/api/assignments/' + id, { method: 'DELETE' }); reload();
  }

  async function viewSubs(id) {
    if (expanded === id) { setExpanded(null); return; }
    setExpanded(id);
    const s = await request('/api/assignments/' + id + '/submissions');
    setSubs(prev => ({ ...prev, [id]: s }));
  }

  async function gradeSub(aid, sid) {
    const g = gradeInputs[sid] || {};
    if (!g.grade) return;
    await request(`/api/submissions/${sid}/grade`, {
      method: 'PATCH',
      body: JSON.stringify({ grade: g.grade, feedback: g.feedback || '' })
    });
    const s = await request('/api/assignments/' + aid + '/submissions');
    setSubs(prev => ({ ...prev, [aid]: s }));
  }

  async function submitAssignment(aid) {
    const file = submitFiles[aid];
    if (!file) return;
    const fd = new FormData(); fd.append('file', file);
    try {
      await request('/api/assignments/' + aid + '/submit', { method: 'POST', body: fd });
      setSubmitMsg(prev => ({ ...prev, [aid]: '✅ Submitted successfully!' }));
      reload();
    } catch (x) {
      setSubmitMsg(prev => ({ ...prev, [aid]: '❌ ' + x.message }));
    }
  }

  return (
    <div className="panel">
      <div className="panelhead">
        <div>
          <h3>📋 {isTeacherOrAdmin ? 'Assignments' : 'My Assignments'}</h3>
          <p className="muted">{isTeacherOrAdmin ? 'Create assignments, review submissions, and grade work.' : 'View, submit, and check grades for assignments.'}</p>
        </div>
        {isTeacherOrAdmin && (
          <button className="primary" onClick={() => setShow(!show)}>
            <Plus size={16} /> New Assignment
          </button>
        )}
      </div>

      {isTeacherOrAdmin && show && (
        <form className="inlineform" onSubmit={create}>
          <div className="formrow">
            <label>Assignment Title <input required value={f.title} onChange={e => setF({ ...f, title: e.target.value })} placeholder="e.g. Chapter 3 Report" /></label>
            <label>Course (Optional)
              <select value={f.course_id} onChange={e => setF({ ...f, course_id: e.target.value })}>
                <option value="">General</option>
                {courses.map(c => <option key={c.id} value={c.id}>{c.code} · {c.title}</option>)}
              </select>
            </label>
            <label>Due Date <input type="date" value={f.due_date} onChange={e => setF({ ...f, due_date: e.target.value })} /></label>
          </div>
          <label>Instructions <textarea value={f.description} onChange={e => setF({ ...f, description: e.target.value })} placeholder="Describe what students need to submit..." /></label>
          {err && <div className="error">{err}</div>}
          <div className="formrow">
            <button className="primary" type="submit">Create Assignment</button>
            <button type="button" className="secondary" onClick={() => setShow(false)}>Cancel</button>
          </div>
        </form>
      )}

      {data.length === 0 && !show && (
        <Empty title="No assignments yet" text={isTeacherOrAdmin ? 'Create your first assignment.' : 'No assignments yet.'} />
      )}

      <div className="assign-list">
        {data.map(a => {
          const isExpanded = expanded === a.id;
          const overdue = a.due_date && new Date(a.due_date) < new Date();
          return (
            <div className={`assign-card ${a.submitted ? 'submitted' : ''}`} key={a.id}>
              <div className="assign-top">
                <div className="assign-info">
                  <b>{a.title} <span className="pill pill-blue">{a.course_name}</span></b>
                  <small>
                    By {a.teacher_name}
                    {a.due_date && <> · Due: <span className={overdue && !a.submitted ? 'overdue' : ''}>{a.due_date}</span></>}
                  </small>
                  {a.description && <p className="assign-desc">{a.description}</p>}
                  {a.my_submission?.grade && (
                    <div className="feedback-box" style={{ marginTop: 8 }}>
                      <b>Grade: {a.my_submission.grade}</b>
                      {a.my_submission.feedback && <p style={{ margin: '2px 0 0', fontSize: 12 }}>{a.my_submission.feedback}</p>}
                    </div>
                  )}
                </div>
                <div className="assign-actions">
                  {a.submitted && <span className="status-badge submitted-badge">✅ Submitted</span>}
                  {!a.submitted && overdue && !isTeacherOrAdmin && <span className="status-badge overdue-badge">⚠️ Overdue</span>}
                  {isTeacherOrAdmin && (
                    <button className="textbutton" onClick={() => viewSubs(a.id)}>
                      <Eye size={14} /> {a.submission_count} submissions
                      {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                  )}
                  {isTeacherOrAdmin && (user.role === 'admin' || a.teacher_id === user.id) && (
                    <button className="iconbtn danger" onClick={() => del(a.id)}><Trash2 size={15} /></button>
                  )}
                </div>
              </div>

              {isTeacherOrAdmin && isExpanded && (
                <div className="subs-list">
                  {subs[a.id]?.length === 0 && <p className="muted" style={{ padding: '10px 0' }}>No submissions yet.</p>}
                  {subs[a.id]?.map(s => (
                    <div className="sub-item" key={s.id} style={{ flexWrap: 'wrap' }}>
                      <FileCheck size={15} />
                      <span><b>{s.student_name}</b></span>
                      <small>{new Date(s.submitted_at).toLocaleDateString()}</small>
                      <a href={API + s.url} target="_blank" rel="noreferrer" className="textbutton">
                        <Download size={13} /> Download
                      </a>
                      {s.grade && <span className="pill pill-green">Grade: {s.grade}</span>}
                      <div className="formrow" style={{ width: '100%', marginTop: 6 }}>
                        <input placeholder="Grade (e.g. A, 92/100)" style={{ maxWidth: 140 }}
                          defaultValue={s.grade}
                          onChange={e => setGradeInputs(prev => ({ ...prev, [s.id]: { ...prev[s.id], grade: e.target.value } }))} />
                        <input placeholder="Feedback..."
                          defaultValue={s.feedback}
                          onChange={e => setGradeInputs(prev => ({ ...prev, [s.id]: { ...prev[s.id], feedback: e.target.value } }))} />
                        <button className="primary sm" onClick={() => gradeSub(a.id, s.id)}>Save Grade</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!isTeacherOrAdmin && !a.submitted && (
                <div className="submit-row">
                  <input type="file" accept=".pdf,.doc,.docx,.txt,.zip"
                    onChange={e => setSubmitFiles(prev => ({ ...prev, [a.id]: e.target.files[0] }))} />
                  <button className="primary sm" onClick={() => submitAssignment(a.id)} disabled={!submitFiles[a.id]}>
                    <Send size={14} /> Submit
                  </button>
                  {submitMsg[a.id] && <small>{submitMsg[a.id]}</small>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── AI Assistant (Enhanced with Chat History) ────────────────────────────────

function Assistant({ user }) {
  const [messages, setMessages] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [contextType, setContextType] = useState('general');

  async function ask(e) {
    e.preventDefault();
    if (!q.trim()) return;
    const userMsg = q.trim();
    setQ(''); setLoading(true);
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);

    try {
      const history = messages.slice(-6).map(m => `${m.role}: ${m.text}`).join('\n');
      const fd = new FormData();
      fd.append('message', userMsg);
      fd.append('conversation_history', history);
      fd.append('context_type', contextType);
      const d = await request('/api/ai/chat', { method: 'POST', body: fd });
      setMessages(prev => [...prev, { role: 'ai', text: d.reply }]);
    } catch (x) {
      setMessages(prev => [...prev, { role: 'ai', text: '❌ ' + x.message }]);
    } finally { setLoading(false); }
  }

  const isTeacher = user.role === 'teacher' || user.role === 'admin';
  const tips = isTeacher
    ? ['Draft a project rubric for Web Development', 'Generate an assignment description for algorithms', 'Suggest evaluation criteria for capstone projects', 'Create a quiz on data structures']
    : ['Recommend skills for my target career', 'Help me solve my thesis methodology problem', 'Create a study plan for my upcoming exam', 'Explain REST API for my project'];

  return (
    <div className="aiwrap">
      <div className="aibanner">
        <div className="aiorb"><BrainCircuit size={30} /></div>
        <div>
          <div className="eyebrow">YOUR AI ACADEMIC & SKILL COMPANION</div>
          <h2>Ask EduMentor AI</h2>
          <p>Multi-turn conversation with memory. Get help with courses, projects, thesis, deadlines, and skill roadmaps. Powered by Google Gemini.</p>
        </div>
      </div>

      <div className="panel chatpanel">
        {/* Context Selector */}
        <div className="context-selector">
          <small className="muted">Context mode:</small>
          {['general', 'thesis', 'projects', 'deadlines'].map(c => (
            <button key={c} className={`context-chip ${contextType === c ? 'active' : ''}`}
              onClick={() => setContextType(c)}>
              {c === 'general' ? '🌐' : c === 'thesis' ? '📖' : c === 'projects' ? '🚀' : '⏰'} {c}
            </button>
          ))}
        </div>

        {/* Quick prompts */}
        {messages.length === 0 && (
          <>
            <div className="chatintro">
              <div className="aiavatar"><BrainCircuit /></div>
              <div><b>EduMentor Assistant</b><small>Gemini AI · Multi-turn Chat · {user.role} mode</small></div>
            </div>
            <p className="muted">Try asking:</p>
            <div className="ai-tips">
              {tips.map(t => (
                <button key={t} className="tip-chip" onClick={() => setQ(t)}>{t}</button>
              ))}
            </div>
          </>
        )}

        {/* Chat Messages */}
        <div className="chat-messages-main">
          {messages.map((m, i) => (
            <div key={i} className={`chat-msg ${m.role === 'user' ? 'user-msg' : 'ai-msg'}`}>
              <div className="msg-avatar">{m.role === 'user' ? '👤' : '🤖'}</div>
              <div className="msg-bubble">
                <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{m.text}</div>
              </div>
            </div>
          ))}
          {loading && (
            <div className="chat-msg ai-msg">
              <div className="msg-avatar">🤖</div>
              <div className="msg-bubble typing-indicator"><span /><span /><span /></div>
            </div>
          )}
        </div>

        {messages.length > 0 && (
          <button className="textbutton" style={{ marginBottom: 8 }} onClick={() => setMessages([])}>
            🔄 Clear conversation
          </button>
        )}

        <form className="askform" onSubmit={ask}>
          <input required value={q} onChange={e => setQ(e.target.value)}
            placeholder="Ask anything about your courses, projects, thesis, or career..." />
          <button className="primary" disabled={loading}>
            {loading ? 'Thinking...' : 'Ask AI'} <ArrowRight size={16} />
          </button>
        </form>
        <small className="muted">Powered by Google Gemini. Remembers up to 6 previous messages in this session.</small>
      </div>
    </div>
  );
}

// ─── Shared ───────────────────────────────────────────────────────────────────

function Empty({ title, text }) {
  return (
    <div className="empty">
      <div className="emptyicon"><BookOpen /></div>
      <b>{title}</b><p>{text}</p>
    </div>
  );
}
=======
export default App;
>>>>>>> origin/feature-notification-advisor
