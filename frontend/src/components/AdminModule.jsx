import React, { useState, useEffect, useCallback } from 'react';
import { Shield, Users, FolderKanban, Award, Activity, Plus, Trash2 } from 'lucide-react';
import { request, useData } from '../api';

export default function AdminModule({ user }) {
  const [subTab, setSubTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [users, , , reloadUsers] = useData('/api/admin/users', 0);
  const [categories, , , reloadCats] = useData('/api/project-categories', 0);
  const [skills, , , reloadSkills] = useData('/api/skills', 0);
  const [assignments, , , reloadAssigns] = useData('/api/project-assignments', 0);

  const [catForm, setCatForm] = useState({ name: '', description: '' });
  const [skillForm, setSkillForm] = useState({ name: '', category: 'Programming Languages', description: '', difficulty: 'Beginner' });
  const [resForm, setResForm] = useState({ skill_id: '', title: '', resource_type: 'Article', url: '', description: '' });
  const [msg, setMsg] = useState('');

  const loadOverview = useCallback(() => {
    request('/api/admin/overview').then(setOverview).catch(() => {});
  }, []);

  useEffect(() => { loadOverview(); }, [loadOverview]);

  async function updateUser(uid, updates) {
    setMsg('');
    try {
      await request(`/api/admin/users/${uid}`, { method: 'PATCH', body: JSON.stringify(updates) });
      reloadUsers();
      loadOverview();
      setMsg('✅ User updated.');
    } catch (x) { setMsg('❌ ' + x.message); }
  }

  async function addCategory(e) {
    e.preventDefault(); setMsg('');
    try {
      await request('/api/project-categories', { method: 'POST', body: JSON.stringify(catForm) });
      setCatForm({ name: '', description: '' });
      reloadCats(); loadOverview();
      setMsg('✅ Category added.');
    } catch (x) { setMsg('❌ ' + x.message); }
  }

  async function delCategory(id) {
    if (!confirm('Delete this category?')) return;
    await request(`/api/project-categories/${id}`, { method: 'DELETE' });
    reloadCats(); loadOverview();
  }

  async function addSkill(e) {
    e.preventDefault(); setMsg('');
    try {
      await request('/api/skills', { method: 'POST', body: JSON.stringify(skillForm) });
      setSkillForm({ name: '', category: 'Programming Languages', description: '', difficulty: 'Beginner' });
      reloadSkills(); loadOverview();
      setMsg('✅ Skill added.');
    } catch (x) { setMsg('❌ ' + x.message); }
  }

  async function delSkill(id) {
    if (!confirm('Delete this skill?')) return;
    await request(`/api/skills/${id}`, { method: 'DELETE' });
    reloadSkills(); loadOverview();
  }

  async function addResource(e) {
    e.preventDefault(); setMsg('');
    try {
      await request('/api/skills/resources', {
        method: 'POST',
        body: JSON.stringify({ ...resForm, skill_id: Number(resForm.skill_id) }),
      });
      setResForm({ skill_id: '', title: '', resource_type: 'Article', url: '', description: '' });
      reloadSkills();
      setMsg('✅ Learning resource added.');
    } catch (x) { setMsg('❌ ' + x.message); }
  }

  async function delAssignment(id) {
    if (!confirm('Delete this project assignment?')) return;
    await request(`/api/project-assignments/${id}`, { method: 'DELETE' });
    reloadAssigns(); loadOverview();
  }

  return (
    <div className="module-stack">
      <div className="subtabs">
        <button className={`subtab ${subTab === 'overview' ? 'active' : ''}`} onClick={() => setSubTab('overview')}>
          <Activity size={15} /> Overview & Activity
        </button>
        <button className={`subtab ${subTab === 'users' ? 'active' : ''}`} onClick={() => setSubTab('users')}>
          <Users size={15} /> Users ({users.length})
        </button>
        <button className={`subtab ${subTab === 'categories' ? 'active' : ''}`} onClick={() => setSubTab('categories')}>
          <FolderKanban size={15} /> Categories & Assignments
        </button>
        <button className={`subtab ${subTab === 'skills' ? 'active' : ''}`} onClick={() => setSubTab('skills')}>
          <Award size={15} /> Skills & Resources
        </button>
      </div>

      {msg && <div className="info-banner">{msg}</div>}

      {subTab === 'overview' && overview && (
        <>
          <div className="statsgrid">
            <div className="stat"><div className="staticon blue"><Users size={19} /></div><div><small>Students</small><strong>{overview.students_count}</strong></div></div>
            <div className="stat"><div className="staticon purple"><Shield size={19} /></div><div><small>Teachers</small><strong>{overview.teachers_count}</strong></div></div>
            <div className="stat"><div className="staticon green"><FolderKanban size={19} /></div><div><small>Student Projects</small><strong>{overview.projects_count}</strong></div></div>
            <div className="stat"><div className="staticon orange"><Award size={19} /></div><div><small>Skills Catalog</small><strong>{overview.skills_count}</strong></div></div>
          </div>

          <div className="panel">
            <div className="panelhead">
              <div><h3>📊 Recent Project Activities</h3><p className="muted">Live audit trail of student submissions, updates, and evaluations.</p></div>
            </div>
            <div className="history-list">
              {overview.recent_activities.map(a => (
                <div className="history-item" key={a.id}>
                  <span className="pill pill-blue">{a.action}</span>
                  <span><b>{a.actor_name}</b> (Project #{a.project_id}): {a.details}</span>
                  <small>{new Date(a.created_at).toLocaleString()}</small>
                </div>
              ))}
              {overview.recent_activities.length === 0 && <p className="muted">No project activity recorded yet.</p>}
            </div>
          </div>
        </>
      )}

      {subTab === 'users' && (
        <div className="panel">
          <div className="panelhead">
            <div><h3>👥 Manage Students, Teachers & Admins</h3><p className="muted">Control roles and account access across the platform.</p></div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td><b>{u.name}</b></td>
                    <td>{u.email}</td>
                    <td>
                      <select value={u.role} disabled={u.id === user.id} onChange={e => updateUser(u.id, { role: e.target.value })}>
                        <option value="student">student</option>
                        <option value="teacher">teacher</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td>
                      <span className={`pill ${u.is_active ? 'pill-green' : 'pill-gray'}`}>
                        {u.is_active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td>
                      {u.id !== user.id && (
                        <button className="secondary sm" onClick={() => updateUser(u.id, { is_active: !u.is_active })}>
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'categories' && (
        <div className="two-col">
          <div className="panel">
            <div className="panelhead"><div><h3>🗂️ Project Categories</h3><p className="muted">Organize project blueprints and assignments.</p></div></div>
            <form className="inlineform" onSubmit={addCategory}>
              <input required placeholder="Category name" value={catForm.name} onChange={e => setCatForm({ ...catForm, name: e.target.value })} />
              <input placeholder="Description" value={catForm.description} onChange={e => setCatForm({ ...catForm, description: e.target.value })} />
              <button className="primary sm" type="submit"><Plus size={14} /> Add Category</button>
            </form>
            <div className="projectlist">
              {categories.map(c => (
                <div className="project" key={c.id}>
                  <div className="projectinfo"><b>{c.name}</b><small>{c.description}</small></div>
                  <button className="iconbtn danger" onClick={() => delCategory(c.id)}><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panelhead"><div><h3>📌 All Project Assignments</h3><p className="muted">Monitor and moderate teacher project assignments.</p></div></div>
            <div className="projectlist">
              {assignments.map(a => (
                <div className="project" key={a.id}>
                  <div className="projectinfo">
                    <b>{a.title}</b>
                    <small>{a.difficulty} · By {a.teacher_name} · For {a.assigned_student_name}</small>
                  </div>
                  <button className="iconbtn danger" onClick={() => delAssignment(a.id)}><Trash2 size={15} /></button>
                </div>
              ))}
              {assignments.length === 0 && <p className="muted">No project assignments created yet.</p>}
            </div>
          </div>
        </div>
      )}

      {subTab === 'skills' && (
        <div className="two-col">
          <div className="panel">
            <div className="panelhead"><div><h3>💡 Manage Skills</h3><p className="muted">Add or remove skills in the learning catalog.</p></div></div>
            <form className="inlineform" onSubmit={addSkill}>
              <input required placeholder="Skill name" value={skillForm.name} onChange={e => setSkillForm({ ...skillForm, name: e.target.value })} />
              <div className="formrow">
                <input placeholder="Category" value={skillForm.category} onChange={e => setSkillForm({ ...skillForm, category: e.target.value })} />
                <select value={skillForm.difficulty} onChange={e => setSkillForm({ ...skillForm, difficulty: e.target.value })}>
                  <option value="Beginner">Beginner</option><option value="Intermediate">Intermediate</option><option value="Advanced">Advanced</option>
                </select>
              </div>
              <input placeholder="Description" value={skillForm.description} onChange={e => setSkillForm({ ...skillForm, description: e.target.value })} />
              <button className="primary sm" type="submit"><Plus size={14} /> Add Skill</button>
            </form>
            <div className="projectlist">
              {skills.map(s => (
                <div className="project" key={s.id}>
                  <div className="projectinfo"><b>{s.name}</b><small>{s.category} · {s.difficulty} · {s.resources?.length || 0} resources</small></div>
                  <button className="iconbtn danger" onClick={() => delSkill(s.id)}><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panelhead"><div><h3>📚 Add Learning Resource</h3><p className="muted">Attach curated articles, videos, or docs to a skill.</p></div></div>
            <form className="inlineform" onSubmit={addResource}>
              <label>Skill
                <select required value={resForm.skill_id} onChange={e => setResForm({ ...resForm, skill_id: e.target.value })}>
                  <option value="">Select skill...</option>
                  {skills.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
              <label>Resource Title <input required placeholder="e.g. FastAPI Official Docs" value={resForm.title} onChange={e => setResForm({ ...resForm, title: e.target.value })} /></label>
              <div className="formrow">
                <label>Type
                  <select value={resForm.resource_type} onChange={e => setResForm({ ...resForm, resource_type: e.target.value })}>
                    <option value="Article">Article</option><option value="Video">Video</option><option value="Course">Course</option>
                    <option value="Documentation">Documentation</option><option value="Practice">Practice</option>
                  </select>
                </label>
                <label>URL <input placeholder="https://..." value={resForm.url} onChange={e => setResForm({ ...resForm, url: e.target.value })} /></label>
              </div>
              <button className="primary sm" type="submit"><Plus size={14} /> Add Resource</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
