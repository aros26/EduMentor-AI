import React, { useState } from 'react';
import {
  BookOpen, Plus, Trash2, Sparkles, BrainCircuit,
  Map, ChevronDown, ChevronUp, Target, FileText,
  TrendingUp, CheckSquare, ArrowRight, Lightbulb, Edit3
} from 'lucide-react';
import { request, useData } from '../api';

const PHASES = [
  { label: 'Planning', icon: '📋', color: 'blue' },
  { label: 'Literature Review', icon: '📚', color: 'purple' },
  { label: 'Methodology', icon: '🔬', color: 'orange' },
  { label: 'Development', icon: '💻', color: 'green' },
  { label: 'Writing', icon: '✍️', color: 'teal' },
  { label: 'Completed', icon: '🏆', color: 'gold' },
];

export default function ThesisModule() {
  const [data, , , reload] = useData('/api/theses', 0);
  const [show, setShow] = useState(false);
  const [f, setF] = useState({ title: '', topic: '', status: 'Planning', progress: 0 });
  const [err, setErr] = useState('');
  const [roadmaps, setRoadmaps] = useState({});
  const [loadingRoadmap, setLoadingRoadmap] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [chapterModal, setChapterModal] = useState(null);
  const [chapterName, setChapterName] = useState('');
  const [customChapter, setCustomChapter] = useState('');
  const [chapterOutline, setChapterOutline] = useState('');
  const [loadingChapter, setLoadingChapter] = useState(false);

  async function save(e) {
    e.preventDefault(); setErr('');
    try {
      await request('/api/theses', { method: 'POST', body: JSON.stringify({ ...f, progress: Number(f.progress) }) });
      setShow(false); setF({ title: '', topic: '', status: 'Planning', progress: 0 }); reload();
    } catch (x) { setErr(x.message); }
  }

  async function updateThesis(thesis, updates) {
    try {
      await request('/api/theses/' + thesis.id, {
        method: 'PUT',
        body: JSON.stringify({
          title: thesis.title,
          topic: thesis.topic,
          status: updates.status ?? thesis.status,
          progress: Number(updates.progress ?? thesis.progress),
        })
      });
      reload();
    } catch (x) { setErr(x.message); }
  }

  async function del(id) {
    if (!confirm('Delete this thesis?')) return;
    await request('/api/theses/' + id, { method: 'DELETE' }); reload();
  }

  async function generateRoadmap(thesis) {
    setLoadingRoadmap(thesis.id);
    try {
      const fd = new FormData();
      fd.append('thesis_title', thesis.title);
      fd.append('research_topic', thesis.topic || thesis.title);
      fd.append('current_status', thesis.status);
      fd.append('current_progress', thesis.progress);
      const res = await request('/api/ai/thesis/roadmap', { method: 'POST', body: fd });
      setRoadmaps(prev => ({ ...prev, [thesis.id]: res.roadmap }));
      setExpanded(thesis.id);
    } catch (x) {
      setRoadmaps(prev => ({ ...prev, [thesis.id]: '❌ ' + x.message }));
    } finally { setLoadingRoadmap(null); }
  }

  async function generateChapterOutline() {
    const targetChapter = chapterName === 'custom' ? customChapter.trim() : chapterName.trim();
    if (!targetChapter || !chapterModal) return;
    setLoadingChapter(true); setChapterOutline('');
    try {
      const fd = new FormData();
      fd.append('thesis_title', chapterModal.title);
      fd.append('chapter_name', targetChapter);
      const res = await request('/api/ai/thesis/chapter-outline', { method: 'POST', body: fd });
      setChapterOutline(res.outline);
    } catch (x) {
      setChapterOutline('❌ ' + x.message);
    } finally { setLoadingChapter(false); }
  }

  function getPhaseConfig(status) {
    return PHASES.find(p => p.label === status) || PHASES[0];
  }

  const CHAPTERS = [
    'Chapter 1: Introduction',
    'Chapter 2: Literature Review',
    'Chapter 3: Research Methodology',
    'Chapter 4: Implementation / Results',
    'Chapter 5: Discussion & Analysis',
    'Chapter 6: Conclusion & Future Work',
  ];

  return (
    <div className="thesis-module">
      {/* Hero Banner */}
      <div className="thesis-hero">
        <div className="thesis-hero-left">
          <div className="ai-orb-lg"><BookOpen size={26} /></div>
          <div>
            <div className="eyebrow">AI-POWERED THESIS MANAGEMENT</div>
            <h2>Digital Thesis Roadmap</h2>
            <p>AI generates your complete thesis roadmap, chapter outlines, and actionable milestones.</p>
          </div>
        </div>
        <div>
          <button className="primary" onClick={() => setShow(!show)}>
            <Plus size={16} /> New Thesis
          </button>
        </div>
      </div>

      {/* Phase Progress Overview */}
      <div className="phase-overview">
        {PHASES.map(phase => {
          const count = data.filter(t => t.status === phase.label).length;
          return (
            <div key={phase.label} className={`phase-pill ${count > 0 ? 'phase-active' : ''}`}>
              <span className="phase-icon">{phase.icon}</span>
              <span className="phase-label">{phase.label}</span>
              {count > 0 && <span className="phase-count">{count}</span>}
            </div>
          );
        })}
      </div>

      {/* Add Thesis Form */}
      {show && (
        <div className="panel">
          <form className="inlineform" onSubmit={save}>
            <label>Thesis Title
              <input required value={f.title} onChange={e => setF({ ...f, title: e.target.value })}
                placeholder="e.g. AI-Powered Learning Systems for Higher Education" />
            </label>
            <label>Research Topic / Abstract
              <textarea rows={3} value={f.topic} onChange={e => setF({ ...f, topic: e.target.value })}
                placeholder="Describe your research question, scope, and approach..." />
            </label>
            <div className="formrow">
              <label>Current Phase
                <select value={f.status} onChange={e => setF({ ...f, status: e.target.value })}>
                  {PHASES.map(p => <option key={p.label} value={p.label}>{p.icon} {p.label}</option>)}
                </select>
              </label>
              <label>Progress (%)
                <div className="progress-input-row">
                  <input type="range" min="0" max="100" value={f.progress}
                    onChange={e => setF({ ...f, progress: e.target.value })} />
                  <span className="progress-val">{f.progress}%</span>
                </div>
              </label>
            </div>
            {err && <div className="error">{err}</div>}
            <div className="formrow">
              <button className="primary" type="submit">Create Thesis</button>
              <button type="button" className="secondary" onClick={() => setShow(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Chapter Outline Modal */}
      {chapterModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setChapterModal(null)}>
          <div className="modal-box large-modal">
            <div className="modal-head">
              <div className="ai-orb-sm"><FileText size={18} /></div>
              <div><h3>📄 AI Chapter Outline</h3><p className="muted">{chapterModal.title}</p></div>
              <button className="iconbtn" onClick={() => { setChapterModal(null); setChapterOutline(''); }}>✕</button>
            </div>
            <select value={chapterName} onChange={e => setChapterName(e.target.value)} style={{ marginBottom: 10 }}>
              <option value="">Select chapter...</option>
              {CHAPTERS.map(c => <option key={c} value={c}>{c}</option>)}
              <option value="custom">Custom chapter...</option>
            </select>
            {chapterName === 'custom' && (
              <input placeholder="Enter chapter name..." value={customChapter}
                onChange={e => setCustomChapter(e.target.value)} style={{ marginBottom: 10 }} />
            )}
            <div className="modal-actions">
              <button className="primary" onClick={generateChapterOutline}
                disabled={loadingChapter || !(chapterName === 'custom' ? customChapter.trim() : chapterName)}>
                {loadingChapter ? <><span className="spinner-sm" /> Generating...</> : <><Sparkles size={15} /> Generate Outline</>}
              </button>
            </div>
            {chapterOutline && (
              <div className="ai-solution-box">
                <div className="solution-header"><Sparkles size={13} /> <b>Chapter Outline</b></div>
                <div style={{ whiteSpace: 'pre-wrap', fontSize: 13, lineHeight: 1.8 }}>{chapterOutline}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Thesis Cards */}
      {data.length === 0 && !show && (
        <div className="panel">
          <div className="empty">
            <div className="emptyicon"><BookOpen /></div>
            <b>No thesis projects yet</b>
            <p>Start your first research project and let AI guide you through the entire journey.</p>
          </div>
        </div>
      )}

      <div className="thesis-cards">
        {data.map(t => {
          const phase = getPhaseConfig(t.status);
          const isExpanded = expanded === t.id;
          return (
            <div className={`thesis-card phase-${phase.color}`} key={t.id}>
              <div className="thesis-card-top">
                <div className="thesis-phase-badge">{phase.icon} {t.status}</div>
                <div className="thesis-card-actions">
                  <button className="iconbtn-sm" onClick={() => setExpanded(isExpanded ? null : t.id)}>
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                  <button className="iconbtn danger" onClick={() => del(t.id)}><Trash2 size={16} /></button>
                </div>
              </div>

              <h4 className="thesis-title">{t.title}</h4>
              {t.topic && <p className="thesis-topic muted">{t.topic.substring(0, 120)}{t.topic.length > 120 ? '...' : ''}</p>}

              {/* Progress Bar */}
              <div className="progress-wrap">
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: t.progress + '%', background: `var(--${phase.color}, var(--blue))` }} />
                </div>
                <span className="percent">{t.progress}%</span>
              </div>

              {/* Quick Phase & Progress Update */}
              <div className="formrow" style={{ gap: 8 }}>
                <select value={t.status} onChange={e => updateThesis(t, { status: e.target.value, progress: e.target.value === 'Completed' ? 100 : t.progress })} style={{ fontSize: 11, padding: '6px 8px' }}>
                  {PHASES.map(p => <option key={p.label} value={p.label}>{p.icon} {p.label}</option>)}
                </select>
                <input type="number" min="0" max="100" defaultValue={t.progress}
                  onBlur={e => updateThesis(t, { progress: e.target.value })}
                  style={{ maxWidth: 72, fontSize: 11, padding: '6px 8px' }} title="Update progress %" />
              </div>

              {/* Action Buttons */}
              <div className="thesis-actions">
                <button className="primary sm" onClick={() => generateRoadmap(t)} disabled={loadingRoadmap === t.id}>
                  {loadingRoadmap === t.id ? <><span className="spinner-sm" /> Loading...</> : <><Map size={13} /> AI Roadmap</>}
                </button>
                <button className="secondary sm" onClick={() => { setChapterModal(t); setChapterName(''); setCustomChapter(''); setChapterOutline(''); }}>
                  <FileText size={13} /> Chapter Outline
                </button>
              </div>

              {/* Roadmap Expansion */}
              {isExpanded && roadmaps[t.id] && (
                <div className="roadmap-box">
                  <div className="roadmap-header"><Map size={14} /> <b>AI Thesis Roadmap</b></div>
                  <div style={{ whiteSpace: 'pre-wrap', fontSize: 13, lineHeight: 1.8 }}>{roadmaps[t.id]}</div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="hint">
        💡 Tip: Use AI Roadmap to get a week-by-week plan, and Chapter Outline to structure each chapter. Update your progress regularly.
      </div>
    </div>
  );
}
