import React, { useEffect, useState } from 'react';
import {
  BookOpen, LayoutDashboard, FileText, AlarmClock, FolderOpen,
  BrainCircuit, LogOut, Plus, CheckCircle2, Trash2, Upload,
  Menu, X, GraduationCap, ArrowRight, Bell, Download,
  ClipboardList, ChevronDown, ChevronUp, Eye, AlertTriangle,
  BookMarked, Send, FileCheck, Megaphone, Library, Rocket,
  Award, Shield, Sparkles
} from 'lucide-react';
import { API, request, useData } from './api';
import CoursesModule from './components/CoursesModule';
import ProjectsModule from './components/ProjectsModule';
import SkillsLearningModule from './components/SkillsLearningModule';
import AdminModule from './components/AdminModule';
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
    ['hub', 'Student Success Hub', Sparkles],
    ['courses', 'Courses', BookMarked],
    ['notices', 'Notice Board', Megaphone],
    ['materials', 'Course Materials', Library],
    ['assignments', 'Assignments', ClipboardList],
    ['projects', 'Student Projects', Rocket],
    ['ai', 'AI Assistant', BrainCircuit],
  ];

  const studentNav = [
    ['dashboard', 'Dashboard', LayoutDashboard],
    ['hub', 'Student Success Hub', Sparkles],
    ['courses', 'Courses', BookMarked],
    ['notices', 'Notices', Bell],
    ['materials', 'Course Materials', Library],
    ['assignments', 'My Assignments', ClipboardList],
    ['projects', 'Projects & Ideas', Rocket],
    ['skills', 'Skills & AI Path', Award],
    ['thesis', 'Thesis Roadmap', BookOpen],
    ['meetings', 'Meeting Notes', FileText],
    ['tasks', 'Deadlines', AlarmClock],
    ['resources', 'My Resources', FolderOpen],
    ['ai', 'AI Assistant', BrainCircuit],
  ];

  const adminNav = [
    ['dashboard', 'Dashboard', LayoutDashboard],
    ['hub', 'Student Success Hub', Sparkles],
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

  return (
    <div className="app">
      <aside className={`sidebar ${themeClass} ${menu ? 'show' : ''}`}>
        <div className="brand">
          <div className="brandicon"><GraduationCap /></div>
          <div>
            <b>EduMentor<span>-AI</span></b>
            <small>ACADEMIC & SKILL HUB</small>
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
          </div>
        </div>
      </aside>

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
            <span>{user.name}</span>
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
          {tab === 'thesis' && <Theses />}
          {tab === 'meetings' && <Entries kind="meeting" />}
          {tab === 'tasks' && <Entries kind="task" />}
          {tab === 'resources' && <MyResources />}
          {tab === 'ai' && <Assistant user={user} />}

          <footer>© 2026 EduMentor-AI <span>AI-Powered Academic, Project & Skill Platform</span></footer>
        </section>
      </main>
    </div>
  );
}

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
          <div className="eyebrow">AI-POWERED ACADEMIC PORTAL</div>
          <h1>Learn smarter.<br /><em>Build faster.</em></h1>
          <p>An intelligent university & skill development workspace — share notices, manage courses, build projects, and get personalized AI mentorship.</p>
          <div className="visualstats">
            <div><b>📢</b><small>SMART NOTICES</small></div>
            <div><b>🚀</b><small>PROJECT HUB</small></div>
            <div><b>🤖</b><small>AI MENTOR</small></div>
          </div>
        </div>
        <div className="authfoot">EduMentor-AI · Smart Learning & Skill Platform</div>
      </div>

      <div className="authform">
        <div className="formwrap">
          <div className="eyebrow">WELCOME TO EDUMENTOR-AI</div>
          <h2>{mode === 'login' ? 'Sign in to your account' : 'Create your account'}</h2>
          <p className="muted">{mode === 'login' ? 'Enter your credentials to continue.' : 'Join the EduMentor academic community.'}</p>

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
          <p className="muted">Manage your courses, notices, materials, assignments, and student projects.</p>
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
          <button onClick={() => setTab('materials')} className="quick">
            <Library /><b>Upload Material</b><small>Share course files & slides</small>
          </button>
          <button onClick={() => setTab('projects')} className="quick">
            <Rocket /><b>Student Projects</b><small>Assign & evaluate projects</small>
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="page-header">
        <div className="eyebrow">STUDENT DASHBOARD</div>
        <h1>Welcome back, {user.name.split(' ')[0]}! 🎓</h1>
        <p className="muted">Stay on top of notices, courses, assignments, projects, and AI learning roadmaps.</p>
      </div>
      <div className="statsgrid">
        {[
          ['New Notices', d.total_notices ?? 0, Bell, 'blue'],
          ['Course Materials', d.total_materials ?? 0, Library, 'purple'],
          ['Pending Assignments', d.pending_assignments ?? 0, ClipboardList, 'orange'],
          ['Active Projects', d.projects_count ?? 0, Rocket, 'green'],
        ].map(([label, val, Icon, color]) => (
          <div className="stat" key={label}>
            <div className={`staticon ${color}`}><Icon size={19} /></div>
            <div><small>{label}</small><strong>{val}</strong></div>
          </div>
        ))}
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
        <button onClick={() => setTab('notices')} className="quick">
          <Bell /><b>View Notices</b><small>Read & AI-summarize announcements</small>
        </button>
        <button onClick={() => setTab('projects')} className="quick">
          <Rocket /><b>Projects & Ideas</b><small>Build & submit projects</small>
        </button>
        <button onClick={() => setTab('skills')} className="quick">
          <Award /><b>Skills & AI Roadmap</b><small>Personalized learning path</small>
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
          <p className="muted">{isTeacherOrAdmin ? 'Post announcements for students across courses.' : 'Latest announcements from your instructors.'}</p>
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

  return (
    <div className="panel">
      <div className="panelhead">
        <div>
          <h3>📚 Course Materials</h3>
          <p className="muted">{isTeacherOrAdmin ? 'Upload files and lecture notes for your students.' : 'Download materials and generate AI study guides.'}</p>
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

      <div className="projectlist">
        {data.map(m => (
          <div key={m.id}>
            <div className="project">
              <div className="projecticon"><FileText /></div>
              <div className="projectinfo">
                <b>{m.title} <span className="pill pill-blue">{m.course_name}</span></b>
                <small>{m.description || m.filename} · by {m.teacher_name}</small>
              </div>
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
            {guides[m.id] && <div className="answer" style={{ marginBottom: 12 }}>{guides[m.id]}</div>}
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

// ─── Thesis (Student) ─────────────────────────────────────────────────────────

function Theses() {
  const [data, , , reload] = useData('/api/theses', 0);
  const [show, setShow] = useState(false);
  const [f, setF] = useState({ title: '', topic: '', status: 'Planning', progress: 0 });
  const [err, setErr] = useState('');

  async function save(e) {
    e.preventDefault();
    try {
      await request('/api/theses', { method: 'POST', body: JSON.stringify({ ...f, progress: Number(f.progress) }) });
      setShow(false); setF({ title: '', topic: '', status: 'Planning', progress: 0 }); reload();
    } catch (x) { setErr(x.message); }
  }

  async function del(id) {
    if (!confirm('Delete this thesis?')) return;
    await request('/api/theses/' + id, { method: 'DELETE' }); reload();
  }

  return (
    <>
      <div className="panel">
        <div className="panelhead">
          <div><h3>Thesis Roadmap</h3><p className="muted">Structure your research journey.</p></div>
          <button className="primary" onClick={() => setShow(!show)}><Plus size={16} /> Add Thesis</button>
        </div>
        {show && (
          <form className="inlineform" onSubmit={save}>
            <label>Title <input required value={f.title} onChange={e => setF({ ...f, title: e.target.value })} placeholder="e.g. AI-powered learning systems" /></label>
            <label>Research Topic <textarea value={f.topic} onChange={e => setF({ ...f, topic: e.target.value })} placeholder="Describe your research question..." /></label>
            <div className="formrow">
              <label>Status
                <select value={f.status} onChange={e => setF({ ...f, status: e.target.value })}>
                  {['Planning', 'Literature Review', 'Methodology', 'Development', 'Writing', 'Completed'].map(x => <option key={x}>{x}</option>)}
                </select>
              </label>
              <label>Progress (%)
                <input type="number" min="0" max="100" value={f.progress} onChange={e => setF({ ...f, progress: e.target.value })} />
              </label>
            </div>
            {err && <div className="error">{err}</div>}
            <button className="primary">Save Project</button>
          </form>
        )}
        {data.length ? data.map(t => (
          <div className="project" key={t.id}>
            <div className="projecticon"><BookOpen /></div>
            <div className="projectinfo">
              <b>{t.title}</b>
              <small>{t.status} · {t.topic}</small>
              <div className="progress"><i style={{ width: t.progress + '%' }} /></div>
            </div>
            <b className="percent">{t.progress}%</b>
            <button className="iconbtn danger" onClick={() => del(t.id)}><Trash2 size={16} /></button>
          </div>
        )) : !show && <Empty title="No thesis projects" text="Start your first research project." />}
      </div>
      <div className="hint">Tip: Break your thesis into milestones and update progress regularly.</div>
    </>
  );
}

// ─── Entries (Student) ────────────────────────────────────────────────────────

function Entries({ kind }) {
  const [data, , , reload] = useData('/api/entries?kind=' + kind, 0);
  const [show, setShow] = useState(false);
  const [f, setF] = useState({ title: '', content: '', due_date: '' });

  async function save(e) {
    e.preventDefault();
    await request('/api/entries', { method: 'POST', body: JSON.stringify({ ...f, kind }) });
    setF({ title: '', content: '', due_date: '' }); setShow(false); reload();
  }

  async function toggle(id) { await request('/api/entries/' + id + '/complete', { method: 'PATCH' }); reload(); }
  async function del(id) { await request('/api/entries/' + id, { method: 'DELETE' }); reload(); }

  return (
    <div className="panel">
      <div className="panelhead">
        <div>
          <h3>{kind === 'meeting' ? 'Meeting Notes' : 'Deadlines & Reminders'}</h3>
          <p className="muted">{kind === 'meeting' ? 'Log supervisor discussions.' : 'Track upcoming tasks.'}</p>
        </div>
        <button className="primary" onClick={() => setShow(!show)}>
          <Plus size={16} /> Add {kind === 'meeting' ? 'Meeting' : 'Task'}
        </button>
      </div>
      {show && (
        <form className="inlineform" onSubmit={save}>
          <label>Title <input required value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></label>
          <label>{kind === 'meeting' ? 'Notes & Action Points' : 'Description'}
            <textarea value={f.content} onChange={e => setF({ ...f, content: e.target.value })} />
          </label>
          {kind === 'task' && <label>Due Date <input type="date" value={f.due_date} onChange={e => setF({ ...f, due_date: e.target.value })} /></label>}
          <button className="primary">Save {kind}</button>
        </form>
      )}
      {data.length ? data.map(e => (
        <div className="entry" key={e.id}>
          <button className={`check ${e.completed ? 'checked' : ''}`} onClick={() => toggle(e.id)}><CheckCircle2 size={19} /></button>
          <div className="entrybody">
            <b className={e.completed ? 'strike' : ''}>{e.title}</b>
            {e.content && <p>{e.content}</p>}
            {e.due_date && <small>Due {e.due_date}</small>}
          </div>
          <button className="iconbtn danger" onClick={() => del(e.id)}><Trash2 size={16} /></button>
        </div>
      )) : !show && <Empty title={kind === 'meeting' ? 'No meeting notes' : 'No tasks yet'} text="Click the button above to add one." />}
    </div>
  );
}

// ─── My Resources (Student) ───────────────────────────────────────────────────

function MyResources() {
  const [data, , , reload] = useData('/api/resources', 0);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [msg, setMsg] = useState('');

  async function upload(e) {
    e.preventDefault(); if (!file) return;
    const fd = new FormData(); fd.append('title', title); fd.append('file', file);
    try {
      await request('/api/resources', { method: 'POST', body: fd });
      setMsg('✅ Uploaded!'); setTitle(''); setFile(null); reload(); e.target.reset();
    } catch (x) { setMsg('❌ ' + x.message); }
  }

  async function del(id) {
    if (!confirm('Delete this resource?')) return;
    await request('/api/resources/' + id, { method: 'DELETE' }); reload();
  }

  return (
    <div className="panel">
      <div className="panelhead">
        <div><h3>My Resource Library</h3><p className="muted">Your personal research files.</p></div>
        <FolderOpen />
      </div>
      <form className="uploadbox" onSubmit={upload}>
        <Upload size={25} /><b>Upload a Resource</b>
        <p>PDF, PPT, DOCX, TXT · Personal files for your research</p>
        <input required placeholder="Resource title" value={title} onChange={e => setTitle(e.target.value)} />
        <input required type="file" accept=".pdf,.ppt,.pptx,.doc,.docx,.txt"
          onChange={e => setFile(e.target.files[0])} />
        <button className="primary" disabled={!file}>Upload File</button>
        {msg && <small>{msg}</small>}
      </form>
      {data.map(r => (
        <div className="project" key={r.id}>
          <div className="projecticon"><FileText /></div>
          <div className="projectinfo"><b>{r.title}</b><small>{r.filename}</small></div>
          <a className="textbutton" href={API + r.url} target="_blank" rel="noreferrer">Open <ArrowRight size={14} /></a>
          <button className="iconbtn danger" onClick={() => del(r.id)}><Trash2 size={15} /></button>
        </div>
      ))}
    </div>
  );
}

// ─── AI Assistant ─────────────────────────────────────────────────────────────

function Assistant({ user }) {
  const [q, setQ] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);

  async function ask(e) {
    e.preventDefault(); setLoading(true); setAnswer('');
    try {
      const fd = new FormData(); fd.append('question', q);
      const d = await request('/api/ai/ask', { method: 'POST', body: fd });
      setAnswer(d.answer);
    } catch (x) { setAnswer('❌ ' + x.message); }
    finally { setLoading(false); }
  }

  const isTeacher = user.role === 'teacher' || user.role === 'admin';
  const tips = isTeacher
    ? ['Draft a clear project rubric for Web Development.', 'Help me write an assignment description.', 'Suggest evaluation criteria for student capstone projects.']
    : ['Recommend next skills for my target career.', 'Summarize my active projects and tasks.', 'Explain REST API architecture for my project.'];

  return (
    <div className="aiwrap">
      <div className="aibanner">
        <div className="aiorb"><BrainCircuit size={30} /></div>
        <div>
          <div className="eyebrow">YOUR AI ACADEMIC & SKILL COMPANION</div>
          <h2>Ask EduMentor AI</h2>
          <p>Get instant help with courses, projects, skill roadmaps, research, and assignments. Powered by Google Gemini.</p>
        </div>
      </div>
      <div className="panel chatpanel">
        <div className="chatintro">
          <div className="aiavatar"><BrainCircuit /></div>
          <div><b>EduMentor Assistant</b><small>Gemini AI · Ready to help · {user.role} mode</small></div>
        </div>
        <p className="muted">Try asking:</p>
        <div className="ai-tips">
          {tips.map(t => (
            <button key={t} className="tip-chip" onClick={() => setQ(t)}>{t}</button>
          ))}
        </div>
        {answer && <div className="answer">{answer}</div>}
        <form className="askform" onSubmit={ask}>
          <input required value={q} onChange={e => setQ(e.target.value)} placeholder="Ask anything about your courses, projects, or skills..." />
          <button className="primary" disabled={loading}>
            {loading ? 'Thinking...' : 'Ask AI'} <ArrowRight size={16} />
          </button>
        </form>
        <small className="muted">Powered by Google Gemini. Your courses, projects, and skills provide personalized context.</small>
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
