import React, { useState } from 'react';
import { BookMarked, Plus, Trash2, Users, CheckCircle2, ArrowRight } from 'lucide-react';
import { request, useData } from '../api';

export default function CoursesModule({ user, setTab }) {
  const [courses, , err, reload, loading] = useData('/api/courses', 0);
  const [show, setShow] = useState(false);
  const [f, setF] = useState({ code: '', title: '', semester: '', description: '' });
  const [formErr, setFormErr] = useState('');
  const [msg, setMsg] = useState('');

  const isTeacherOrAdmin = user.role === 'teacher' || user.role === 'admin';
  const isStudent = user.role === 'student';

  async function create(e) {
    e.preventDefault();
    setFormErr('');
    try {
      await request('/api/courses', { method: 'POST', body: JSON.stringify(f) });
      setF({ code: '', title: '', semester: '', description: '' });
      setShow(false);
      reload();
    } catch (x) {
      setFormErr(x.message);
    }
  }

  async function del(id) {
    if (!confirm('Delete this course?')) return;
    try {
      await request('/api/courses/' + id, { method: 'DELETE' });
      reload();
    } catch (x) {
      setMsg('❌ ' + x.message);
    }
  }

  async function toggleEnroll(c) {
    setMsg('');
    try {
      await request(`/api/courses/${c.id}/enroll`, { method: c.enrolled ? 'DELETE' : 'POST' });
      setMsg(c.enrolled ? `Unenrolled from ${c.code}` : `✅ Enrolled in ${c.code}!`);
      reload();
    } catch (x) {
      setMsg('❌ ' + x.message);
    }
  }

  return (
    <div className="panel">
      <div className="panelhead">
        <div>
          <h3>🎓 Academic Courses</h3>
          <p className="muted">
            {isTeacherOrAdmin
              ? 'Create and manage courses for notices, materials, and assignments.'
              : 'Browse available courses, enroll, and access course materials.'}
          </p>
        </div>
        {isTeacherOrAdmin && (
          <button className="primary" onClick={() => setShow(!show)}>
            <Plus size={16} /> New Course
          </button>
        )}
      </div>

      {msg && <div className="info-banner">{msg}</div>}
      {err && <div className="error">{err}</div>}

      {isTeacherOrAdmin && show && (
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
          <label>Description
            <textarea placeholder="Course syllabus overview and objectives..."
              value={f.description} onChange={e => setF({ ...f, description: e.target.value })} />
          </label>
          {formErr && <div className="error">{formErr}</div>}
          <div className="formrow">
            <button className="primary" type="submit">Create Course</button>
            <button type="button" className="secondary" onClick={() => setShow(false)}>Cancel</button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="loading-msg">Loading courses...</div>
      ) : courses.length === 0 ? (
        <div className="empty">
          <div className="emptyicon"><BookMarked /></div>
          <b>No courses yet</b>
          <p>{isTeacherOrAdmin ? 'Create your first course to organize materials and notices.' : 'No courses available yet.'}</p>
        </div>
      ) : (
        <div className="card-grid">
          {courses.map(c => (
            <div className={`course-card ${c.enrolled ? 'enrolled' : ''}`} key={c.id}>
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
                  <button className={c.enrolled ? 'secondary sm' : 'primary sm'} onClick={() => toggleEnroll(c)}>
                    {c.enrolled ? 'Unenroll' : 'Enroll Now'}
                  </button>
                )}
                <button className="textbutton" onClick={() => setTab('materials')}>
                  Materials <ArrowRight size={13} />
                </button>
                {(user.role === 'admin' || c.teacher_id === user.id) && (
                  <button className="iconbtn danger" onClick={() => del(c.id)} title="Delete course">
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
