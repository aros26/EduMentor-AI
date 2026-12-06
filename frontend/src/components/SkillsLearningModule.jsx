import React, { useState, useEffect, useCallback } from 'react';
import {
  Sparkles, Award, BookOpen, ExternalLink, CheckCircle2,
  Compass, TrendingUp, Target, BrainCircuit
} from 'lucide-react';
import { request, useData } from '../api';

export default function SkillsLearningModule({ user, onUserUpdate, onStartIdea }) {
  const [subTab, setSubTab] = useState('personalized');
  const [skills, , , reloadSkills, loadingSkills] = useData('/api/skills', 0);
  const [recs, setRecs] = useState(null);
  const [loadingRecs, setLoadingRecs] = useState(true);
  const [catFilter, setCatFilter] = useState('All');

  const [profile, setProfile] = useState({
    interests: user.interests || '',
    skill_level: user.skill_level || 'Beginner',
    target_role: user.target_role || '',
  });
  const [profileMsg, setProfileMsg] = useState('');
  const [roadmap, setRoadmap] = useState('');
  const [roadmapMode, setRoadmapMode] = useState('');
  const [loadingRoadmap, setLoadingRoadmap] = useState(false);
  const [careerPlan, setCareerPlan] = useState('');
  const [loadingCareer, setLoadingCareer] = useState(false);
  const [careerMonths, setCareerMonths] = useState(6);

  const loadRecs = useCallback(() => {
    setLoadingRecs(true);
    request('/api/learning/recommendations')
      .then(setRecs)
      .catch(() => {})
      .finally(() => setLoadingRecs(false));
  }, []);

  useEffect(() => { loadRecs(); }, [loadRecs]);

  async function saveProfile(e) {
    e.preventDefault();
    setProfileMsg('');
    try {
      const updated = await request('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(profile),
      });
      if (onUserUpdate) onUserUpdate(updated);
      setProfileMsg('✅ Learning profile saved & recommendations updated!');
      loadRecs();
    } catch (x) {
      setProfileMsg('❌ ' + x.message);
    }
  }

  async function updateSkill(skillId, status, progress, notes = '') {
    try {
      await request(`/api/skills/${skillId}/progress`, {
        method: 'PUT',
        body: JSON.stringify({ status, progress: Number(progress), notes }),
      });
      reloadSkills();
      loadRecs();
    } catch (x) {
      alert(x.message);
    }
  }

  async function generateRoadmap() {
    setLoadingRoadmap(true);
    setRoadmap('');
    try {
      const d = await request('/api/learning/ai-roadmap', { method: 'POST' });
      setRoadmap(d.roadmap);
      setRoadmapMode(d.mode);
    } catch (x) {
      setRoadmap('❌ ' + x.message);
    } finally {
      setLoadingRoadmap(false);
    }
  }

  async function generateCareerPlan() {
    const role = (profile.target_role || '').trim() || 'Software Engineer';
    setLoadingCareer(true);
    setCareerPlan('');
    try {
      const completedNames = skills.filter(s => s.user_status === 'Completed').map(s => s.name).join(', ');
      const fd = new FormData();
      fd.append('target_role', role);
      fd.append('current_skills', completedNames || profile.interests || '');
      fd.append('timeline_months', String(careerMonths));
      const d = await request('/api/ai/skill/career-roadmap', { method: 'POST', body: fd });
      setCareerPlan(d.roadmap);
    } catch (x) {
      setCareerPlan('❌ ' + x.message);
    } finally {
      setLoadingCareer(false);
    }
  }

  const categories = ['All', ...Array.from(new Set(skills.map(s => s.category)))];
  const filteredSkills = catFilter === 'All' ? skills : skills.filter(s => s.category === catFilter);

  return (
    <div className="module-stack">
      <div className="subtabs">
        <button className={`subtab ${subTab === 'personalized' ? 'active' : ''}`} onClick={() => setSubTab('personalized')}>
          <Compass size={15} /> Personalized Learning & AI Roadmap
        </button>
        <button className={`subtab ${subTab === 'skills' ? 'active' : ''}`} onClick={() => setSubTab('skills')}>
          <Award size={15} /> Skill Explorer & Tracker ({skills.length})
        </button>
      </div>

      {subTab === 'personalized' && (
        <>
          {/* Progress & Next Activity */}
          {loadingRecs ? (
            <div className="loading-msg">Loading personalized learning plan...</div>
          ) : recs && (
            <>
              <div className="statsgrid">
                <div className="stat">
                  <div className="staticon blue"><TrendingUp size={19} /></div>
                  <div><small>Overall Progress</small><strong>{recs.stats.overall_progress}%</strong></div>
                </div>
                <div className="stat">
                  <div className="staticon green"><CheckCircle2 size={19} /></div>
                  <div><small>Completed Skills</small><strong>{recs.stats.completed_skills}</strong></div>
                </div>
                <div className="stat">
                  <div className="staticon orange"><BookOpen size={19} /></div>
                  <div><small>In Progress</small><strong>{recs.stats.in_progress_skills}</strong></div>
                </div>
                <div className="stat">
                  <div className="staticon purple"><Award size={19} /></div>
                  <div><small>Total Skills</small><strong>{recs.stats.total_skills}</strong></div>
                </div>
              </div>

              <div className="ai-highlight-box">
                <div className="ai-highlight-icon"><Target size={22} /></div>
                <div style={{ flex: 1 }}>
                  <div className="eyebrow">NEXT RECOMMENDED ACTIVITY</div>
                  <p style={{ margin: '4px 0 0', fontSize: 13 }}>{recs.next_activity}</p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button className="primary" onClick={generateRoadmap} disabled={loadingRoadmap}>
                    <BrainCircuit size={15} /> {loadingRoadmap ? 'Generating...' : 'AI Learning Roadmap'}
                  </button>
                  <select value={careerMonths} onChange={e => setCareerMonths(Number(e.target.value))} style={{ padding: '8px 10px', borderRadius: 7, border: '1px solid #dde4ef', fontSize: 11 }}>
                    <option value={3}>3 Months</option>
                    <option value={6}>6 Months</option>
                    <option value={12}>12 Months</option>
                  </select>
                  <button className="secondary" onClick={generateCareerPlan} disabled={loadingCareer}>
                    <Sparkles size={15} /> {loadingCareer ? 'Building...' : 'AI Career Plan'}
                  </button>
                </div>
              </div>

              {roadmap && (
                <div className="panel">
                  <div className="panelhead">
                    <div>
                      <h3>✨ Your Personalized AI Learning Roadmap</h3>
                      <p className="muted">Mode: {roadmapMode === 'gemini-generative' ? 'Google Gemini AI' : 'Smart Structured Plan'}</p>
                    </div>
                  </div>
                  <div className="answer">{roadmap}</div>
                </div>
              )}

              {careerPlan && (
                <div className="panel">
                  <div className="panelhead">
                    <div>
                      <h3>🎯 AI Career Gap & Month-by-Month Plan ({careerMonths} Months)</h3>
                      <p className="muted">Target Role: {profile.target_role || 'Software Engineer'}</p>
                    </div>
                  </div>
                  <div className="answer">{careerPlan}</div>
                </div>
              )}

              {/* Learning Preferences */}
              <div className="panel">
                <div className="panelhead">
                  <div>
                    <h3>🎯 Learning Interests & Goals</h3>
                    <p className="muted">Tell EduMentor AI your interests to tailor skill & project recommendations.</p>
                  </div>
                </div>
                <form className="inlineform" onSubmit={saveProfile} style={{ marginBottom: 0 }}>
                  <div className="formrow">
                    <label>Interests (comma-separated)
                      <input placeholder="e.g. Python, AI, Web Development, Databases"
                        value={profile.interests} onChange={e => setProfile({ ...profile, interests: e.target.value })} />
                    </label>
                    <label>Current Skill Level
                      <select value={profile.skill_level} onChange={e => setProfile({ ...profile, skill_level: e.target.value })}>
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                    </label>
                    <label>Target Career / Role
                      <input placeholder="e.g. Full-Stack Developer, AI Engineer"
                        value={profile.target_role} onChange={e => setProfile({ ...profile, target_role: e.target.value })} />
                    </label>
                  </div>
                  <div className="formrow" style={{ alignItems: 'center' }}>
                    <button className="primary" type="submit">Update Preferences</button>
                    {profileMsg && <small>{profileMsg}</small>}
                  </div>
                </form>
              </div>

              {/* Recommended Skills & Projects */}
              <div className="two-col">
                <div className="panel">
                  <div className="panelhead">
                    <div><h3><Sparkles size={16} /> Recommended Skills</h3><p className="muted">Based on your interests & level</p></div>
                  </div>
                  <div className="projectlist">
                    {recs.recommended_skills.map(s => (
                      <div className="project" key={s.id}>
                        <div className="projecticon"><Award size={18} /></div>
                        <div className="projectinfo">
                          <b>{s.name}</b>
                          <small>{s.category} · {s.difficulty}</small>
                        </div>
                        <button className="primary sm" onClick={() => { updateSkill(s.id, 'Learning', 25); setSubTab('skills'); }}>
                          Start
                        </button>
                      </div>
                    ))}
                    {recs.recommended_skills.length === 0 && <p className="muted">All available skills are already started or completed!</p>}
                  </div>
                </div>

                <div className="panel">
                  <div className="panelhead">
                    <div><h3>🚀 Recommended Projects</h3><p className="muted">Matched to your skill level</p></div>
                  </div>
                  <div className="projectlist">
                    {recs.recommended_projects.map(p => (
                      <div className="project" key={p.id}>
                        <div className="projecticon"><BookOpen size={18} /></div>
                        <div className="projectinfo">
                          <b>{p.title}</b>
                          <small>{p.difficulty} · {p.category_name}</small>
                        </div>
                        {onStartIdea && user.role === 'student' && (
                          <button className="secondary sm" onClick={() => onStartIdea(p)}>
                            Use Idea
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {subTab === 'skills' && (
        <div className="panel">
          <div className="panelhead">
            <div>
              <h3>💡 Technical & Professional Skills</h3>
              <p className="muted">Explore skills, access learning resources, and track your mastery.</p>
            </div>
            <div className="filter-pills">
              {categories.map(cat => (
                <button key={cat} className={`filter-pill ${catFilter === cat ? 'active' : ''}`} onClick={() => setCatFilter(cat)}>
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {loadingSkills ? (
            <div className="loading-msg">Loading skills...</div>
          ) : (
            <div className="card-grid">
              {filteredSkills.map(s => (
                <div className={`course-card ${s.user_status === 'Completed' ? 'enrolled' : ''}`} key={s.id}>
                  <div className="course-top">
                    <span className="pill pill-blue">{s.category}</span>
                    <span className={`pill ${s.difficulty === 'Beginner' ? 'pill-green' : s.difficulty === 'Intermediate' ? 'pill-orange' : 'pill-purple'}`}>
                      {s.difficulty}
                    </span>
                    {s.user_status === 'Completed' && <span className="pill pill-green">✅ Completed</span>}
                  </div>
                  <h4>{s.name}</h4>
                  <p className="muted">{s.description}</p>

                  <div className="skill-progress-wrap">
                    <div className="skill-progress-head">
                      <small>Status: <b>{s.user_status}</b></small>
                      <small><b>{s.user_progress}%</b></small>
                    </div>
                    <div className="progress"><i style={{ width: `${s.user_progress}%` }} /></div>
                  </div>

                  <div className="formrow" style={{ marginTop: 10 }}>
                    <select
                      value={s.user_status}
                      onChange={e => updateSkill(s.id, e.target.value, e.target.value === 'Completed' ? 100 : e.target.value === 'Learning' ? Math.max(s.user_progress, 25) : 0, s.user_notes)}
                    >
                      <option value="Not Started">Not Started</option>
                      <option value="Learning">Learning</option>
                      <option value="Completed">Completed</option>
                    </select>
                    <input
                      type="number" min="0" max="100"
                      style={{ maxWidth: 80 }}
                      value={s.user_progress}
                      onChange={e => updateSkill(s.id, Number(e.target.value) === 100 ? 'Completed' : Number(e.target.value) > 0 ? 'Learning' : 'Not Started', e.target.value, s.user_notes)}
                    />
                  </div>

                  {s.resources?.length > 0 && (
                    <div className="skill-resources">
                      <small className="muted" style={{ display: 'block', marginBottom: 4 }}>Learning Resources:</small>
                      {s.resources.map(r => (
                        <a key={r.id} href={r.url || '#'} target="_blank" rel="noreferrer" className="res-link">
                          <ExternalLink size={12} /> {r.title} <span className="pill pill-gray">{r.resource_type}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
