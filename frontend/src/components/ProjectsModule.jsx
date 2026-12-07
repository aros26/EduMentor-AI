import React, { useState, useEffect } from 'react';
import {
  Rocket, Plus, Trash2, Upload, Download, BrainCircuit,
  History, CheckCircle2, ClipboardCheck, Lightbulb, FileText
} from 'lucide-react';
import { API, request, useData } from '../api';

export default function ProjectsModule({ user, prefillIdea, clearPrefill }) {
  const isTeacherOrAdmin = user.role === 'teacher' || user.role === 'admin';
  const isStudent = user.role === 'student';

  const [subTab, setSubTab] = useState(isTeacherOrAdmin ? 'review' : 'my');
  const [projects, , , reloadProjects, loadingProj] = useData('/api/projects', 0);
  const [ideas, , , reloadIdeas] = useData('/api/project-ideas', 0);
  const [assignments, , , reloadAssigns] = useData('/api/project-assignments', 0);
  const [categories] = useData('/api/project-categories', 0);
  const [students, setStudents] = useState([]);

  const [diffFilter, setDiffFilter] = useState('All');
  const [showCreate, setShowCreate] = useState(false);
  const [showAssignForm, setShowAssignForm] = useState(false);
  const [selectedProj, setSelectedProj] = useState(null);
  const [mentorAdvice, setMentorAdvice] = useState({});
  const [loadingMentor, setLoadingMentor] = useState(null);
  const [projectPlans, setProjectPlans] = useState({});
  const [loadingPlan, setLoadingPlan] = useState(null);

  const [form, setForm] = useState({
    title: '', description: '', requirements: '', difficulty: 'Beginner',
    category_id: '', deadline: '', repo_url: '', live_url: '', progress: 0, status: 'Planning',
    assignment_id: null, idea_id: null
  });
  const [assignForm, setAssignForm] = useState({
    title: '', description: '', requirements: '', difficulty: 'Intermediate',
    category_id: '', deadline: '', assigned_student_id: ''
  });
  const [evalForm, setEvalForm] = useState({ score: 85, grade: 'A', teacher_feedback: '', status: 'Completed' });
  const [fileUpload, setFileUpload] = useState({ title: '', file: null });
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (isTeacherOrAdmin) {
      request('/api/students').then(setStudents).catch(() => {});
    }
  }, [isTeacherOrAdmin]);

  useEffect(() => {
    if (prefillIdea && isStudent) {
      setForm({
        title: prefillIdea.title,
        description: prefillIdea.description || '',
        requirements: prefillIdea.requirements || '',
        difficulty: prefillIdea.difficulty || 'Beginner',
        category_id: prefillIdea.category_id || '',
        deadline: '', repo_url: '', live_url: '', progress: 10, status: 'Planning',
        assignment_id: null, idea_id: prefillIdea.id
      });
      setSubTab('my');
      setShowCreate(true);
      if (clearPrefill) clearPrefill();
    }
  }, [prefillIdea, isStudent, clearPrefill]);

  async function createProject(e) {
    e.preventDefault();
    setErr('');
    try {
      const payload = {
        ...form,
        category_id: form.category_id ? Number(form.category_id) : null,
        progress: Number(form.progress),
      };
      await request('/api/projects', { method: 'POST', body: JSON.stringify(payload) });
      setShowCreate(false);
      setForm({
        title: '', description: '', requirements: '', difficulty: 'Beginner',
        category_id: '', deadline: '', repo_url: '', live_url: '', progress: 0, status: 'Planning',
        assignment_id: null, idea_id: null
      });
      setMsg('✅ Project created!');
      reloadProjects();
    } catch (x) {
      setErr(x.message);
    }
  }

  async function startFromAssignment(pa) {
    try {
      await request('/api/projects', {
        method: 'POST',
        body: JSON.stringify({
          title: pa.title,
          description: pa.description,
          requirements: pa.requirements,
          difficulty: pa.difficulty,
          category_id: pa.category_id,
          assignment_id: pa.id,
          deadline: pa.deadline,
          status: 'In Progress',
          progress: 10,
        }),
      });
      setMsg(`✅ Started assigned project "${pa.title}"!`);
      setSubTab('my');
      reloadProjects();
    } catch (x) {
      setMsg('❌ ' + x.message);
    }
  }

  async function updateProject(pid, updates) {
    try {
      const updated = await request(`/api/projects/${pid}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
      setSelectedProj(updated);
      reloadProjects();
      setMsg('✅ Project updated!');
    } catch (x) {
      setMsg('❌ ' + x.message);
    }
  }

  async function uploadFile(e, pid) {
    e.preventDefault();
    if (!fileUpload.file) return;
    const fd = new FormData();
    fd.append('title', fileUpload.title || fileUpload.file.name);
    fd.append('file', fileUpload.file);
    try {
      const updated = await request(`/api/projects/${pid}/files`, { method: 'POST', body: fd });
      setSelectedProj(updated);
      setFileUpload({ title: '', file: null });
      e.target.reset();
      reloadProjects();
      setMsg('✅ Project document uploaded!');
    } catch (x) {
      setMsg('❌ ' + x.message);
    }
  }

  async function deleteProject(pid) {
    if (!confirm('Delete this project and its files?')) return;
    await request(`/api/projects/${pid}`, { method: 'DELETE' });
    if (selectedProj?.id === pid) setSelectedProj(null);
    reloadProjects();
  }

  async function createAssignment(e) {
    e.preventDefault();
    setErr('');
    try {
      await request('/api/project-assignments', {
        method: 'POST',
        body: JSON.stringify({
          ...assignForm,
          category_id: assignForm.category_id ? Number(assignForm.category_id) : null,
          assigned_student_id: assignForm.assigned_student_id ? Number(assignForm.assigned_student_id) : null,
        }),
      });
      setShowAssignForm(false);
      setAssignForm({ title: '', description: '', requirements: '', difficulty: 'Intermediate', category_id: '', deadline: '', assigned_student_id: '' });
      reloadAssigns();
      setMsg('✅ Project assignment created!');
    } catch (x) {
      setErr(x.message);
    }
  }

  async function deleteAssignment(id) {
    if (!confirm('Delete this project assignment?')) return;
    await request(`/api/project-assignments/${id}`, { method: 'DELETE' });
    reloadAssigns();
  }

  async function evaluateProject(e, pid) {
    e.preventDefault();
    try {
      const updated = await request(`/api/projects/${pid}/evaluate`, {
        method: 'POST',
        body: JSON.stringify({ ...evalForm, score: Number(evalForm.score) }),
      });
      setSelectedProj(updated);
      reloadProjects();
      setMsg('✅ Project evaluated!');
    } catch (x) {
      setMsg('❌ ' + x.message);
    }
  }

  async function askMentor(pid) {
    setLoadingMentor(pid);
    try {
      const d = await request(`/api/projects/${pid}/ai-mentor`, { method: 'POST' });
      setMentorAdvice(prev => ({ ...prev, [pid]: d.advice }));
    } catch (x) {
      setMentorAdvice(prev => ({ ...prev, [pid]: '❌ ' + x.message }));
    } finally {
      setLoadingMentor(null);
    }
  }

  async function generateExecutionPlan(p) {
    setLoadingPlan(p.id);
    try {
      const fd = new FormData();
      fd.append('project_title', p.title);
      fd.append('project_description', p.description || p.requirements || p.title);
      fd.append('difficulty', p.difficulty || 'Intermediate');
      fd.append('deadline', p.deadline || '');
      const d = await request('/api/ai/project/ai-plan', { method: 'POST', body: fd });
      setProjectPlans(prev => ({ ...prev, [p.id]: d.plan }));
    } catch (x) {
      setProjectPlans(prev => ({ ...prev, [p.id]: '❌ ' + x.message }));
    } finally {
      setLoadingPlan(null);
    }
  }

  const filteredIdeas = diffFilter === 'All' ? ideas : ideas.filter(i => i.difficulty === diffFilter);

  return (
    <div className="module-stack">
      <div className="subtabs">
        {isStudent && (
          <button className={`subtab ${subTab === 'my' ? 'active' : ''}`} onClick={() => setSubTab('my')}>
            <Rocket size={15} /> My Projects ({projects.length})
          </button>
        )}
        {isTeacherOrAdmin && (
          <button className={`subtab ${subTab === 'review' ? 'active' : ''}`} onClick={() => setSubTab('review')}>
            <ClipboardCheck size={15} /> Review Student Projects ({projects.length})
          </button>
        )}
        <button className={`subtab ${subTab === 'assigned' ? 'active' : ''}`} onClick={() => setSubTab('assigned')}>
          <CheckCircle2 size={15} /> Project Assignments ({assignments.length})
        </button>
        <button className={`subtab ${subTab === 'ideas' ? 'active' : ''}`} onClick={() => setSubTab('ideas')}>
          <Lightbulb size={15} /> Browse Project Ideas ({ideas.length})
        </button>
      </div>

      {msg && <div className="info-banner">{msg}</div>}

      {/* MY PROJECTS (Student) or REVIEW PROJECTS (Teacher/Admin) */}
      {(subTab === 'my' || subTab === 'review') && (
        <div className="panel">
          <div className="panelhead">
            <div>
              <h3>{isStudent ? '🚀 My Projects & Submissions' : '📋 Student Project Submissions & Evaluation'}</h3>
              <p className="muted">
                {isStudent
                  ? 'Create personal projects, upload deliverables, track milestones, and get AI mentor guidance.'
                  : 'Review student project files, track progress, and provide grades and feedback.'}
              </p>
            </div>
            {isStudent && (
              <button className="primary" onClick={() => setShowCreate(!showCreate)}>
                <Plus size={16} /> New Personal Project
              </button>
            )}
          </div>

          {isStudent && showCreate && (
            <form className="inlineform" onSubmit={createProject}>
              <div className="formrow">
                <label>Project Title
                  <input required minLength={2} placeholder="e.g. Smart Attendance System"
                    value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
                </label>
                <label>Difficulty
                  <select value={form.difficulty} onChange={e => setForm({ ...form, difficulty: e.target.value })}>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </label>
                <label>Category
                  <select value={form.category_id} onChange={e => setForm({ ...form, category_id: e.target.value })}>
                    <option value="">General</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
              </div>
              <label>Description
                <textarea placeholder="What problem does this project solve?"
                  value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </label>
              <label>Requirements & Tech Stack
                <textarea placeholder="Key features, architecture, and technologies..."
                  value={form.requirements} onChange={e => setForm({ ...form, requirements: e.target.value })} />
              </label>
              <div className="formrow">
                <label>Target Deadline <input type="date" value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} /></label>
                <label>Repository URL <input placeholder="https://github.com/..." value={form.repo_url} onChange={e => setForm({ ...form, repo_url: e.target.value })} /></label>
                <label>Initial Progress (%) <input type="number" min="0" max="100" value={form.progress} onChange={e => setForm({ ...form, progress: e.target.value })} /></label>
              </div>
              {err && <div className="error">{err}</div>}
              <div className="formrow">
                <button className="primary" type="submit">Create Project</button>
                <button type="button" className="secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              </div>
            </form>
          )}

          {loadingProj ? <div className="loading-msg">Loading projects...</div> : projects.length === 0 ? (
            <div className="empty">
              <div className="emptyicon"><Rocket /></div>
              <b>No projects yet</b>
              <p>{isStudent ? 'Create a personal project or start from Project Ideas / Assignments.' : 'No student projects submitted for review yet.'}</p>
            </div>
          ) : (
            <div className="assign-list">
              {projects.map(p => {
                const open = selectedProj?.id === p.id;
                return (
                  <div className="assign-card" key={p.id}>
                    <div className="assign-top">
                      <div className="assign-info">
                        <div className="course-top" style={{ marginBottom: 6 }}>
                          <span className="pill pill-blue">{p.category_name}</span>
                          <span className={`pill ${p.difficulty === 'Beginner' ? 'pill-green' : p.difficulty === 'Intermediate' ? 'pill-orange' : 'pill-purple'}`}>{p.difficulty}</span>
                          <span className={`pill ${p.status === 'Completed' ? 'pill-green' : p.status === 'Submitted' ? 'pill-blue' : 'pill-gray'}`}>{p.status}</span>
                          {p.score !== null && <span className="pill pill-green">Score: {p.score}/100 ({p.grade})</span>}
                        </div>
                        <b>{p.title}</b>
                        <small>
                          By {p.student_name} {p.deadline && `· Deadline: ${p.deadline}`} · {p.file_count} files
                        </small>
                        {p.description && <p className="assign-desc">{p.description}</p>}
                        <div className="progress" style={{ marginTop: 8, maxWidth: 320 }}><i style={{ width: `${p.progress}%` }} /></div>
                      </div>
                      <div className="assign-actions">
                        <b className="percent">{p.progress}%</b>
                        <button className="secondary sm" onClick={() => setSelectedProj(open ? null : p)}>
                          {open ? 'Close' : 'Manage & Details'}
                        </button>
                        {(isStudent || user.role === 'admin') && (
                          <button className="iconbtn danger" onClick={() => deleteProject(p.id)}><Trash2 size={15} /></button>
                        )}
                      </div>
                    </div>

                    {open && (
                      <div className="project-detail-drawer">
                        {p.requirements && (
                          <div className="detail-block">
                            <b>Requirements:</b>
                            <p className="muted" style={{ margin: '4px 0 0', fontSize: 12 }}>{p.requirements}</p>
                          </div>
                        )}

                        {p.teacher_feedback && (
                          <div className="feedback-box">
                            <b>Teacher Evaluation ({p.score}/100 · {p.grade}):</b>
                            <p style={{ margin: '4px 0 0', fontSize: 12 }}>{p.teacher_feedback}</p>
                          </div>
                        )}

                        {/* Student Controls */}
                        {isStudent && (
                          <div className="detail-block">
                            <b>Update Status & Progress</b>
                            <div className="formrow" style={{ marginTop: 8 }}>
                              <select value={p.status} onChange={e => updateProject(p.id, { status: e.target.value, progress: e.target.value === 'Submitted' ? 100 : p.progress })}>
                                {['Planning', 'In Progress', 'Submitted', 'Under Review', 'Completed'].map(st => <option key={st} value={st}>{st}</option>)}
                              </select>
                              <input type="number" min="0" max="100" defaultValue={p.progress}
                                onBlur={e => updateProject(p.id, { progress: Number(e.target.value) })} style={{ maxWidth: 90 }} />
                              <button className="primary sm" onClick={() => updateProject(p.id, { status: 'Submitted', progress: 100 })}>
                                Submit for Review
                              </button>
                              <button className="secondary sm" onClick={() => askMentor(p.id)} disabled={loadingMentor === p.id}>
                                <BrainCircuit size={14} /> {loadingMentor === p.id ? 'Thinking...' : 'AI Project Mentor'}
                              </button>
                              <button className="secondary sm" onClick={() => generateExecutionPlan(p)} disabled={loadingPlan === p.id}>
                                <FileText size={14} /> {loadingPlan === p.id ? 'Planning...' : 'AI Sprint Plan'}
                              </button>
                            </div>
                          </div>
                        )}

                        {mentorAdvice[p.id] && (
                          <div className="answer" style={{ marginTop: 10 }}>{mentorAdvice[p.id]}</div>
                        )}

                        {projectPlans[p.id] && (
                          <div className="ai-solution-inline" style={{ marginTop: 10 }}>
                            <div className="solution-header"><b>🚀 AI Project Execution & Sprint Plan</b></div>
                            <div style={{ whiteSpace: 'pre-wrap', fontSize: 13, lineHeight: 1.7 }}>{projectPlans[p.id]}</div>
                          </div>
                        )}

                        {/* Files */}
                        <div className="detail-block">
                          <b>Project Documents & Deliverables ({p.files?.length || 0})</b>
                          {p.files?.map(f => (
                            <div className="sub-item" key={f.id}>
                              <FileText size={14} />
                              <span>{f.title}</span>
                              <a href={API + f.url} target="_blank" rel="noreferrer" className="textbutton"><Download size={13} /> Download</a>
                            </div>
                          ))}
                          {isStudent && (
                            <form className="submit-row" onSubmit={e => uploadFile(e, p.id)}>
                              <input required placeholder="Document title (e.g. SRS Report)" value={fileUpload.title}
                                onChange={e => setFileUpload({ ...fileUpload, title: e.target.value })} />
                              <input required type="file" onChange={e => setFileUpload({ ...fileUpload, file: e.target.files[0] })} />
                              <button className="primary sm" type="submit"><Upload size={13} /> Upload</button>
                            </form>
                          )}
                        </div>

                        {/* Teacher Evaluation Form */}
                        {isTeacherOrAdmin && (
                          <form className="inlineform" style={{ marginTop: 12 }} onSubmit={e => evaluateProject(e, p.id)}>
                            <b>Evaluate & Grade Project</b>
                            <div className="formrow" style={{ marginTop: 8 }}>
                              <label>Score (0-100)
                                <input type="number" min="0" max="100" required value={evalForm.score}
                                  onChange={e => setEvalForm({ ...evalForm, score: e.target.value })} />
                              </label>
                              <label>Grade
                                <input placeholder="e.g. A+" value={evalForm.grade}
                                  onChange={e => setEvalForm({ ...evalForm, grade: e.target.value })} />
                              </label>
                              <label>Status
                                <select value={evalForm.status} onChange={e => setEvalForm({ ...evalForm, status: e.target.value })}>
                                  <option value="Completed">Completed</option>
                                  <option value="Under Review">Under Review</option>
                                  <option value="In Progress">Needs Revision</option>
                                </select>
                              </label>
                            </div>
                            <label>Feedback
                              <textarea required placeholder="Provide constructive feedback..." value={evalForm.teacher_feedback}
                                onChange={e => setEvalForm({ ...evalForm, teacher_feedback: e.target.value })} />
                            </label>
                            <button className="primary sm" type="submit">Save Evaluation</button>
                          </form>
                        )}

                        {/* History */}
                        {p.history?.length > 0 && (
                          <div className="detail-block">
                            <b><History size={14} /> Project History</b>
                            <div className="history-list">
                              {p.history.slice(0, 6).map(h => (
                                <div className="history-item" key={h.id}>
                                  <span className="pill pill-gray">{h.action}</span>
                                  <span>{h.details}</span>
                                  <small>{h.actor_name} · {new Date(h.created_at).toLocaleDateString()}</small>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* PROJECT ASSIGNMENTS */}
      {subTab === 'assigned' && (
        <div className="panel">
          <div className="panelhead">
            <div>
              <h3>📌 Teacher Project Assignments</h3>
              <p className="muted">{isTeacherOrAdmin ? 'Create and assign structured projects to students.' : 'Projects assigned by your instructors.'}</p>
            </div>
            {isTeacherOrAdmin && (
              <button className="primary" onClick={() => setShowAssignForm(!showAssignForm)}>
                <Plus size={16} /> Assign Project
              </button>
            )}
          </div>

          {isTeacherOrAdmin && showAssignForm && (
            <form className="inlineform" onSubmit={createAssignment}>
              <div className="formrow">
                <label>Title <input required minLength={2} value={assignForm.title} onChange={e => setAssignForm({ ...assignForm, title: e.target.value })} /></label>
                <label>Difficulty
                  <select value={assignForm.difficulty} onChange={e => setAssignForm({ ...assignForm, difficulty: e.target.value })}>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </label>
                <label>Assign To
                  <select value={assignForm.assigned_student_id} onChange={e => setAssignForm({ ...assignForm, assigned_student_id: e.target.value })}>
                    <option value="">All Students</option>
                    {students.map(s => <option key={s.id} value={s.id}>{s.name} ({s.email})</option>)}
                  </select>
                </label>
              </div>
              <label>Description <textarea value={assignForm.description} onChange={e => setAssignForm({ ...assignForm, description: e.target.value })} /></label>
              <label>Requirements <textarea value={assignForm.requirements} onChange={e => setAssignForm({ ...assignForm, requirements: e.target.value })} /></label>
              <div className="formrow">
                <label>Category
                  <select value={assignForm.category_id} onChange={e => setAssignForm({ ...assignForm, category_id: e.target.value })}>
                    <option value="">General</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
                <label>Deadline <input type="date" value={assignForm.deadline} onChange={e => setAssignForm({ ...assignForm, deadline: e.target.value })} /></label>
              </div>
              {err && <div className="error">{err}</div>}
              <div className="formrow">
                <button className="primary" type="submit">Create Project Assignment</button>
                <button type="button" className="secondary" onClick={() => setShowAssignForm(false)}>Cancel</button>
              </div>
            </form>
          )}

          <div className="card-grid">
            {assignments.map(pa => (
              <div className="course-card" key={pa.id}>
                <div className="course-top">
                  <span className="pill pill-blue">{pa.category_name}</span>
                  <span className="pill pill-orange">{pa.difficulty}</span>
                  <span className="pill pill-gray">{pa.assigned_student_name}</span>
                </div>
                <h4>{pa.title}</h4>
                <p className="muted">{pa.description || 'No description.'}</p>
                {pa.requirements && <small className="muted" style={{ display: 'block', marginBottom: 8 }}>Req: {pa.requirements}</small>}
                <div className="course-meta">
                  <small>By {pa.teacher_name}</small>
                  {pa.deadline && <small>Due: <b>{pa.deadline}</b></small>}
                </div>
                <div className="course-actions">
                  {isStudent && (
                    <button className="primary sm" onClick={() => startFromAssignment(pa)}>Accept & Start</button>
                  )}
                  {isTeacherOrAdmin && (
                    <button className="iconbtn danger" onClick={() => deleteAssignment(pa.id)}><Trash2 size={15} /></button>
                  )}
                </div>
              </div>
            ))}
            {assignments.length === 0 && <p className="muted">No project assignments yet.</p>}
          </div>
        </div>
      )}

      {/* BROWSE PROJECT IDEAS */}
      {subTab === 'ideas' && (
        <div className="panel">
          <div className="panelhead">
            <div>
              <h3>💡 Explore Project Ideas</h3>
              <p className="muted">Discover Beginner, Intermediate, and Advanced project blueprints.</p>
            </div>
            <div className="filter-pills">
              {['All', 'Beginner', 'Intermediate', 'Advanced'].map(d => (
                <button key={d} className={`filter-pill ${diffFilter === d ? 'active' : ''}`} onClick={() => setDiffFilter(d)}>{d}</button>
              ))}
            </div>
          </div>

          <div className="card-grid">
            {filteredIdeas.map(idea => (
              <div className="course-card" key={idea.id}>
                <div className="course-top">
                  <span className="pill pill-blue">{idea.category_name}</span>
                  <span className={`pill ${idea.difficulty === 'Beginner' ? 'pill-green' : idea.difficulty === 'Intermediate' ? 'pill-orange' : 'pill-purple'}`}>
                    {idea.difficulty}
                  </span>
                  <span className="pill pill-gray">~{idea.estimated_hours}h</span>
                </div>
                <h4>{idea.title}</h4>
                <p className="muted">{idea.description}</p>
                {idea.requirements && <small className="muted" style={{ display: 'block', marginBottom: 6 }}><b>Requirements:</b> {idea.requirements}</small>}
                {idea.recommended_skills && <small className="muted" style={{ display: 'block', marginBottom: 10 }}><b>Skills:</b> {idea.recommended_skills}</small>}
                <div className="course-actions">
                  {isStudent && (
                    <button className="primary sm" onClick={() => {
                      setForm({
                        title: idea.title, description: idea.description, requirements: idea.requirements,
                        difficulty: idea.difficulty, category_id: idea.category_id || '', deadline: '',
                        repo_url: '', live_url: '', progress: 10, status: 'Planning', assignment_id: null, idea_id: idea.id
                      });
                      setSubTab('my');
                      setShowCreate(true);
                    }}>
                      Start This Project
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
