import React, { useState } from 'react';
import {
  FolderOpen, Upload, Download, Trash2, Sparkles, BrainCircuit,
  FileText, Film, BookOpen, Wrench, Search, Filter, Eye,
  Star, Grid, List, ArrowRight, ExternalLink
} from 'lucide-react';
import { API, request, useData } from '../api';

const FILE_ICONS = {
  'application/pdf': '📄',
  'application/vnd.ms-powerpoint': '📊',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': '📊',
  'application/msword': '📝',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '📝',
  'text/plain': '📃',
  'application/zip': '📦',
  'image/png': '🖼️',
  'image/jpeg': '🖼️',
};

function getFileIcon(contentType) {
  return FILE_ICONS[contentType] || '📁';
}

function getFileType(contentType) {
  if (!contentType) return 'File';
  if (contentType.includes('pdf')) return 'PDF';
  if (contentType.includes('powerpoint') || contentType.includes('presentation')) return 'PPT';
  if (contentType.includes('word') || contentType.includes('wordprocessingml')) return 'DOC';
  if (contentType.includes('text')) return 'TXT';
  if (contentType.includes('zip')) return 'ZIP';
  if (contentType.includes('image')) return 'IMG';
  return 'File';
}

export default function ResourcesModule({ user }) {
  const [data, , , reload] = useData('/api/resources', 0);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [msg, setMsg] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [guides, setGuides] = useState({});
  const [loadingGuide, setLoadingGuide] = useState(null);
  const [recommendations, setRecommendations] = useState(null);
  const [loadingRec, setLoadingRec] = useState(false);
  const [recTopic, setRecTopic] = useState('');
  const [recType, setRecType] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [starred, setStarred] = useState({});

  async function upload(e) {
    e.preventDefault();
    if (!file) return;
    setMsg('Uploading...');
    const fd = new FormData();
    fd.append('title', title);
    fd.append('file', file);
    try {
      await request('/api/resources', { method: 'POST', body: fd });
      setMsg('✅ Uploaded successfully!');
      setTitle(''); setFile(null); reload();
      setShowUpload(false);
      e.target.reset();
    } catch (x) { setMsg('❌ ' + x.message); }
  }

  async function del(id) {
    if (!confirm('Delete this resource?')) return;
    await request('/api/resources/' + id, { method: 'DELETE' });
    reload();
  }

  async function aiStudyResource(r) {
    setLoadingGuide(r.id);
    try {
      const fd = new FormData();
      fd.append('material_title', r.title);
      fd.append('material_description', r.filename);
      const res = await request('/api/ai/resources/summarize-material', { method: 'POST', body: fd });
      setGuides(prev => ({ ...prev, [r.id]: res.study_guide }));
    } catch (x) {
      setGuides(prev => ({ ...prev, [r.id]: '❌ ' + x.message }));
    } finally { setLoadingGuide(null); }
  }

  async function getAiRecommendations() {
    if (!recTopic.trim()) return;
    setLoadingRec(true); setRecommendations(null);
    try {
      const fd = new FormData();
      fd.append('topic', recTopic);
      fd.append('resource_type', recType);
      fd.append('level', 'undergraduate');
      const res = await request('/api/ai/resources/recommend', { method: 'POST', body: fd });
      setRecommendations(res);
    } catch (x) {
      setRecommendations({ resources: '❌ ' + x.message });
    } finally { setLoadingRec(false); }
  }

  function toggleStar(id) {
    setStarred(prev => ({ ...prev, [id]: !prev[id] }));
  }

  const filtered = data.filter(r => {
    const matchSearch = !search || r.title.toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === 'all' || getFileType(r.content_type).toLowerCase() === filterType;
    return matchSearch && matchType;
  });

  const resourceTypes = ['all', 'pdf', 'ppt', 'doc', 'txt', 'zip', 'img'];

  return (
    <div className="resources-module">
      {/* AI Resource Finder */}
      <div className="ai-resource-finder">
        <div className="finder-header">
          <div className="ai-orb-sm"><BrainCircuit size={18} /></div>
          <div>
            <h3>🔍 AI Resource Finder</h3>
            <p className="muted">AI finds PPT, PDF, Docs, Videos & tools for any topic</p>
          </div>
        </div>
        <div className="finder-controls">
          <div className="finder-input-row">
            <input
              placeholder="Enter topic (e.g. Machine Learning, React.js, Quantum Physics)"
              value={recTopic}
              onChange={e => setRecTopic(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && getAiRecommendations()}
            />
            <select value={recType} onChange={e => setRecType(e.target.value)}>
              <option value="all">All Types</option>
              <option value="ppt">PPT / Slides</option>
              <option value="pdf">PDF / Papers</option>
              <option value="docs">Docs / Notes</option>
              <option value="video">Video / Courses</option>
              <option value="tools">Tools / Software</option>
            </select>
            <button className="primary" onClick={getAiRecommendations} disabled={loadingRec || !recTopic.trim()}>
              {loadingRec ? <><span className="spinner-sm" /> Finding...</> : <><Sparkles size={14} /> Find Resources</>}
            </button>
          </div>
        </div>
        {recommendations && (
          <div className="ai-rec-result">
            <div className="rec-header">
              <Sparkles size={14} /> <b>AI Resource Recommendations: {recommendations.topic}</b>
            </div>
            <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.8, fontSize: 13 }}>
              {recommendations.resources}
            </div>
          </div>
        )}
      </div>

      {/* Resource Library */}
      <div className="panel">
        <div className="panelhead">
          <div>
            <h3><FolderOpen size={18} /> My Digital Resource Library</h3>
            <p className="muted">Your personal PPT, PDF, Docs, and study files. AI creates study guides.</p>
          </div>
          <div className="formrow" style={{ margin: 0, flexWrap: 'nowrap', gap: 8 }}>
            <button className={`iconbtn-sm ${viewMode === 'grid' ? 'active' : ''}`} onClick={() => setViewMode('grid')}><Grid size={16} /></button>
            <button className={`iconbtn-sm ${viewMode === 'list' ? 'active' : ''}`} onClick={() => setViewMode('list')}><List size={16} /></button>
            <button className="primary" onClick={() => setShowUpload(!showUpload)}>
              <Upload size={16} /> Upload
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="resource-filters">
          <div className="search-box">
            <Search size={15} />
            <input placeholder="Search resources..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="type-filters">
            {resourceTypes.map(t => (
              <button key={t} className={`filter-chip ${filterType === t ? 'active' : ''}`} onClick={() => setFilterType(t)}>
                {t.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {showUpload && (
          <form className="uploadbox" onSubmit={upload}>
            <Upload size={28} />
            <b>Upload Digital Resource</b>
            <p>PDF, PPT, DOCX, TXT, ZIP, PNG, JPG supported</p>
            <input required placeholder="Resource title" value={title} onChange={e => setTitle(e.target.value)} />
            <input required type="file" accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.zip,.png,.jpg,.jpeg"
              onChange={e => setFile(e.target.files[0])} />
            <div className="formrow">
              <button className="primary" disabled={!file}>Upload File</button>
              <button type="button" className="secondary" onClick={() => setShowUpload(false)}>Cancel</button>
            </div>
            {msg && <small className={msg.includes('✅') ? 'success-msg' : 'error'}>{msg}</small>}
          </form>
        )}

        {filtered.length === 0 ? (
          <div className="empty">
            <div className="emptyicon"><FolderOpen /></div>
            <b>{data.length === 0 ? 'No resources yet' : 'No matching resources'}</b>
            <p>{data.length === 0 ? 'Upload your study files or use AI to find resources.' : 'Try a different search or filter.'}</p>
          </div>
        ) : (
          <div className={viewMode === 'grid' ? 'resource-grid' : 'resource-list-view'}>
            {filtered.map(r => (
              <div className={viewMode === 'grid' ? 'resource-card' : 'resource-list-item'} key={r.id}>
                {viewMode === 'grid' ? (
                  <>
                    <div className="resource-icon-lg">{getFileIcon(r.content_type)}</div>
                    <div className="resource-type-badge">{getFileType(r.content_type)}</div>
                    <b className="resource-title">{r.title}</b>
                    <small className="muted resource-filename">{r.filename}</small>
                    <div className="resource-card-actions">
                      <button className={`star-btn ${starred[r.id] ? 'starred' : ''}`} onClick={() => toggleStar(r.id)}>
                        <Star size={14} />
                      </button>
                      <button className="secondary sm" onClick={() => aiStudyResource(r)} disabled={loadingGuide === r.id}>
                        <Sparkles size={12} /> {loadingGuide === r.id ? '...' : 'AI Guide'}
                      </button>
                      <a className="primary sm" href={API + r.url} target="_blank" rel="noreferrer">
                        <Download size={12} /> Open
                      </a>
                      <button className="iconbtn danger" onClick={() => del(r.id)}><Trash2 size={14} /></button>
                    </div>
                    {guides[r.id] && (
                      <div className="resource-guide">
                        <small style={{ whiteSpace: 'pre-wrap' }}>{guides[r.id]}</small>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="resource-icon-sm">{getFileIcon(r.content_type)}</div>
                    <div className="resource-info">
                      <b>{r.title}</b>
                      <small className="muted">{getFileType(r.content_type)} · {r.filename}</small>
                      {guides[r.id] && <div className="guide-preview">{guides[r.id].substring(0, 150)}...</div>}
                    </div>
                    <div className="resource-list-actions">
                      <button className="secondary sm" onClick={() => aiStudyResource(r)} disabled={loadingGuide === r.id}>
                        <Sparkles size={12} /> {loadingGuide === r.id ? '...' : 'AI'}
                      </button>
                      <a className="textbutton" href={API + r.url} target="_blank" rel="noreferrer">
                        <Download size={13} /> Download
                      </a>
                      <button className="iconbtn danger" onClick={() => del(r.id)}><Trash2 size={14} /></button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
