import React, { useState } from 'react';
import {
  BookMarked, Plus, Trash2, Users, CheckCircle2, ArrowRight,
  Sparkles, BrainCircuit, FileText, ChevronDown, ChevronUp, Star,
  BookOpen, Target, Calendar, Lightbulb, GraduationCap
} from 'lucide-react';
import { request, useData } from '../api';

export default function CoursesModule({ user, setTab }) {
  const [courses, , err, reload, loading] = useData('/api/courses', 0);
  const [show, setShow] = useState(false);
  const [f, setF] = useState({ code: '', title: '', semester: '', description: '' });
  const [formErr, setFormErr] = useState('');
  const [msg, setMsg] = useState('');

  // AI Course Registration
  const [showAIReg, setShowAIReg] = useState(false);
  const [regProfile, setRegProfile] = useState({ interests: user.interests || '', target: user.target_role || '', level: user.skill_level || 'Beginner', semester: '' });
  const [regAdvice, setRegAdvice] = useState('');
  const [loadingReg, setLoadingReg] = useState(false);

  // AI Syllabus Generator
  const [syllabusModal, setSyllabusModal] = useState(null);
  const [syllabusData, setSyllabusData] = useState({});
  const [loadingSyllabus, setLoadingSyllabus] = useState(null);

  // Course expansion
  const [expanded, setExpanded] = useState(null);

  const isTeacherOrAdmin = user.role === 'teacher' || user.role === 'admin';
  const isStudent = user.role === 'student';

  async function create(e) {
    e.preventDefault(); setFormErr('');
    try {
      await request('/api/courses', { method: 'POST', body: JSON.stringify(f) });
      setF({ code: '', title: '', semester: '', description: '' });
      setShow(false); reload();
    } catch (x) { setFormErr(x.message); }
  }

  async function del(id) {
    if (!confirm('Delete this course and all its materials?')) return;
    try {
      await request('/api/courses/' + id, { method: 'DELETE' });
      reload();
    } catch (x) { setMsg('❌ ' + x.message); }
  }

  async function toggleEnroll(c) {
    setMsg('');
    try {
      await request(`/api/courses/${c.id}/enroll`, { method: c.enrolled ? 'DELETE' : 'POST' });
      setMsg(c.enrolled ? `Unenrolled from ${c.code}` : `✅ Enrolled in ${c.code}!`);
      reload();
    } catch (x) { setMsg('❌ ' + x.message); }
  }

  async function getAIRegistrationAdvice() {
    setLoadingReg(true); setRegAdvice('');
    try {
      const fd = new FormData();
      fd.append('student_interests', regProfile.interests);
      fd.append('target_career', regProfile.target);
      fd.append('skill_level', regProfile.level);
      fd.append('current_semester', regProfile.semester);
      const res = await request('/api/ai/course/recommend-registration', { method: 'POST', body: fd });
      setRegAdvice(res.advice);
    } catch (x) { setRegAdvice('❌ ' + x.message); }
    finally { setLoadingReg(false); }
  }

  async function generateSyllabus(course) {
    setLoadingSyllabus(course.id);
    try {
      const fd = new FormData();
      fd.append('course_title', course.title);
      fd.append('course_code', course.code);
      fd.append('semester', course.semester);
      fd.append('description', course.description || '');
      const res = await request('/api/ai/course/generate-syllabus', { method: 'POST', body: fd });
      setSyllabusData(prev => ({ ...prev, [course.id]: res.syllabus }));
      setSyllabusModal(course);
    } catch (x) {
      setSyllabusData(prev => ({ ...prev, [course.id]: '❌ ' + x.message }));
    } finally { setLoadingSyllabus(null); }
  }

  const enrolled = courses.filter(c => c.enrolled);
  const available = courses.filter(c => !c.enrolled);

  return (
    <div className="courses-module">
      {/* Header with AI Registration button */}
      <div className="courses-header-banner">
        <div>
          <div className="eyebrow">ACADEMIC COURSE HUB</div>
          <h2>🎓 {isTeacherOrAdmin ? 'Course Management' : 'My Courses'}</h2>
          <p className="muted">
            {isTeacherOrAdmin
              ? 'Create courses with AI-generated syllabi, manage enrollments & materials.'
              : 'Enroll in courses. AI helps you pick the right ones for your career path.'}
          </p>
        </div>
        <div className="header-actions">
          {isStudent && (
            <button className="secondary" onClick={() => setShowAIReg(!showAIReg)}>
              <Sparkles size={16} /> AI Course Advisor
            </button>
          )}
          {isTeacherOrAdmin && (
            <button className="primary" onClick={() => setShow(!show)}>
              <Plus size={16} /> New Course
            </button>
          )}
        </div>
      </div>

      {/* AI Registration Advisor (Students) */}
      {isStudent && showAIReg && (
        <div className="panel ai-advisor-panel">
          <div className="panelhead">
            <div><h3><BrainCircuit size={18} /> AI Course Registration Advisor</h3>
              <p className="muted">Tell AI your interests and goals — it recommends which courses to take this semester.</p></div>
          </div>
          <div className="formrow">
            <label style={{ flex: 2 }}>Your Interests / Areas of Study
              <input placeholder="e.g. Machine Learning, Web Development, Data Science"
                value={regProfile.interests} onChange={e => setRegProfile({ ...regProfile, interests: e.target.value })} />
            </label>
            <label>Skill Level
              <select value={regProfile.level} onChange={e => setRegProfile({ ...regProfile, level: e.target.value })}>
                <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
              </select>
            </label>
          </div>
          <div className="formrow">
            <label style={{ flex: 2 }}>Target Career Role
              <input placeholder="e.g. Full Stack Developer, Data Analyst, Software Engineer"
                value={regProfile.target} onChange={e => setRegProfile({ ...regProfile, target: e.target.value })} />
            </label>
            <label>Current Semester
              <input placeholder="e.g. Spring 2027, Semester 4"
                value={regProfile.semester} onChange={e => setRegProfile({ ...regProfile, semester: e.target.value })} />
            </label>
          </div>
          <button className="primary" onClick={getAIRegistrationAdvice} disabled={loadingReg}>
            {loadingReg ? <><span className="spinner-sm" /> Analyzing...</> : <><Sparkles size={15} /> Get AI Course Recommendations</>}
          </button>
          {regAdvice && (
            <div className="ai-advice-box">
              <div className="advice-header"><Target size={14} /> <b>AI Registration Advice</b></div>
              <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.8, fontSize: 13 }}>{regAdvice}</div>
            </div>
          )}
        </div>
      )}

      {/* Syllabus Modal */}
      {syllabusModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setSyllabusModal(null)}>
          <div className="modal-box large-modal">
            <div className="modal-head">
              <div className="ai-orb-sm"><BookMarked size={18} /></div>
              <div><h3>📋 AI Course Syllabus</h3><p className="muted">{syllabusModal.code} — {syllabusModal.title}</p></div>
              <button className="iconbtn" onClick={() => setSyllabusModal(null)}>✕</button>
            </div>
            <div className="syllabus-content" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.8, fontSize: 13, maxHeight: '60vh', overflowY: 'auto' }}>
              {syllabusData[syllabusModal.id] || 'Generating...'}
            </div>
          </div>
        </div>
      )}

      {msg && <div className="info-banner">{msg}</div>}
      {err && <div className="error">{err}</div>}

      {/* Create Course Form (Teachers) */}
      {isTeacherOrAdmin && show && (
        <div className="panel">
          <form className="inlineform" onSubmit={create}>
            <div className="formrow">
              <label>Course Code
                <input required minLength={2} maxLength={30} placeholder="e.g. CS-301"
                  value={f.code} onChange={e => setF({ ...f, code: e.target.value })} />
              </label>
              <label>Semester / Term
                <input placeholder="e.g. Fall 2026"
                  value={f.semester} onChange={e => setF({ ...f, semester: e.target.value })} />
              </label>
            </div>
            <label>Course Title
              <input required minLength={2} maxLength={220} placeholder="e.g. Software Engineering & Architecture"
                value={f.title} onChange={e => setF({ ...f, title: e.target.value })} />
            </label>
            <label>Description / Course Overview
              <textarea placeholder="Course syllabus overview and objectives..."
                value={f.description} onChange={e => setF({ ...f, description: e.target.value })} />
            </label>
            {formErr && <div className="error">{formErr}</div>}
            <div className="formrow">
              <button className="primary" type="submit">Create Course</button>
              <button type="button" className="secondary" onClick={() => setShow(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Loading */}
      {loading && <div className="loading-msg">Loading courses...</div>}

      {/* Student: Enrolled Courses */}
      {isStudent && enrolled.length > 0 && (
        <div className="panel">
          <div className="panelhead">
            <div><h3><CheckCircle2 size={18} /> My Enrolled Courses ({enrolled.length})</h3></div>
          </div>
          <div className="card-grid">
            {enrolled.map(c => (
              <CourseCard key={c.id} c={c} user={user} isStudent={isStudent}
                isTeacherOrAdmin={isTeacherOrAdmin}
                onEnroll={toggleEnroll} onDelete={del}
                onSyllabus={generateSyllabus}
                loadingSyllabus={loadingSyllabus}
                setTab={setTab} />
            ))}
          </div>
        </div>
      )}

      {/* All / Available Courses */}
      <div className="panel">
        <div className="panelhead">
          <div>
            <h3><BookMarked size={18} /> {isStudent ? `Available Courses (${available.length})` : `All Courses (${courses.length})`}</h3>
            {isStudent && <p className="muted">Enroll in courses to access materials, assignments & AI syllabus.</p>}
          </div>
        </div>
        {courses.length === 0 && !loading && (
          <div className="empty">
            <div className="emptyicon"><BookMarked /></div>
            <b>No courses yet</b>
            <p>{isTeacherOrAdmin ? 'Create your first course.' : 'No courses available. Check back later.'}</p>
          </div>
        )}
        <div className="card-grid">
          {(isStudent ? available : courses).map(c => (
            <CourseCard key={c.id} c={c} user={user} isStudent={isStudent}
              isTeacherOrAdmin={isTeacherOrAdmin}
              onEnroll={toggleEnroll} onDelete={del}
              onSyllabus={generateSyllabus}
              loadingSyllabus={loadingSyllabus}
              setTab={setTab} />
          ))}
        </div>
      </div>
    </div>
  );
}

function CourseCard({ c, user, isStudent, isTeacherOrAdmin, onEnroll, onDelete, onSyllabus, loadingSyllabus, setTab }) {
  return (
    <div className={`course-card ${c.enrolled ? 'enrolled' : ''}`}>
      <div className="course-top">
        <span className="pill pill-blue">{c.code}</span>
        {c.semester && <span className="pill pill-gray">{c.semester}</span>}
        {c.enrolled && <span className="pill pill-green"><CheckCircle2 size={12} /> Enrolled</span>}
      </div>
      <h4>{c.title}</h4>
      <p className="muted">{c.description || 'No description provided.'}</p>
      <div className="course-meta">
        <small>Instructor: <b>{c.teacher_name}</b></small>
        <small><Users size={13} /> {c.enrollment_count} students</small>
      </div>
      <div className="course-actions">
        {isStudent && (
          <button className={c.enrolled ? 'secondary sm' : 'primary sm'} onClick={() => onEnroll(c)}>
            {c.enrolled ? 'Unenroll' : '+ Enroll Now'}
          </button>
        )}
        <button className="secondary sm" onClick={() => onSyllabus(c)} disabled={loadingSyllabus === c.id}>
          {loadingSyllabus === c.id ? <><span className="spinner-sm" /> ...</> : <><Sparkles size={12} /> AI Syllabus</>}
        </button>
        <button className="textbutton" onClick={() => setTab('materials')}>
          Materials <ArrowRight size={13} />
        </button>
        {(user.role === 'admin' || c.teacher_id === user.id) && (
          <button className="iconbtn danger" onClick={() => onDelete(c.id)} title="Delete course">
            <Trash2 size={15} />
          </button>
        )}
      </div>
    </div>
  );
}
