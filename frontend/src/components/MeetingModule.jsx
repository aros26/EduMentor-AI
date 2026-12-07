import React, { useState } from 'react';
import {
  FileText, Plus, Trash2, CheckCircle2, BrainCircuit,
  Sparkles, Calendar, Clock, AlertTriangle, Lightbulb, Send,
  MessageSquare, ChevronDown, ChevronUp, Mic, Target
} from 'lucide-react';
import { request, useData } from '../api';

export default function MeetingModule({ user }) {
  const [data, , , reload] = useData('/api/entries?kind=meeting', 0);
  const [show, setShow] = useState(false);
  const [f, setF] = useState({ title: '', content: '', due_date: '' });
  const [aiSolutions, setAiSolutions] = useState({});
  const [loadingSolution, setLoadingSolution] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [liveModal, setLiveModal] = useState(false);
  const [liveProblem, setLiveProblem] = useState('');
  const [liveMeetingTitle, setLiveMeetingTitle] = useState('');
  const [liveSolution, setLiveSolution] = useState('');
  const [liveLoading, setLiveLoading] = useState(false);
  const [chatMode, setChatMode] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  async function save(e) {
    e.preventDefault();
    await request('/api/entries', { method: 'POST', body: JSON.stringify({ ...f, kind: 'meeting' }) });
    setF({ title: '', content: '', due_date: '' });
    setShow(false);
    reload();
  }

  async function del(id) {
    if (!confirm('Delete this meeting note?')) return;
    await request('/api/entries/' + id, { method: 'DELETE' });
    reload();
  }

  async function toggle(id) {
    await request('/api/entries/' + id + '/complete', { method: 'PATCH' });
    reload();
  }

  async function solveProblem(entry) {
    setLoadingSolution(entry.id);
    try {
      const fd = new FormData();
      fd.append('problem', entry.content || entry.title);
      fd.append('meeting_title', entry.title);
      const res = await request('/api/ai/meeting/solve', { method: 'POST', body: fd });
      setAiSolutions(prev => ({ ...prev, [entry.id]: res.solution }));
    } catch (x) {
      setAiSolutions(prev => ({ ...prev, [entry.id]: '❌ ' + x.message }));
    } finally { setLoadingSolution(null); }
  }

  async function solveLiveProblem() {
    if (!liveProblem.trim()) return;
    setLiveLoading(true); setLiveSolution('');
    try {
      const fd = new FormData();
      fd.append('problem', liveProblem);
      fd.append('meeting_title', liveMeetingTitle || 'Live Meeting Session');
      const res = await request('/api/ai/meeting/solve', { method: 'POST', body: fd });
      setLiveSolution(res.solution);
    } catch (x) {
      setLiveSolution('❌ ' + x.message);
    } finally { setLiveLoading(false); }
  }

  async function sendChat() {
    if (!chatInput.trim() || chatLoading) return;
    const msg = chatInput.trim();
    setChatInput('');
    const history = chatMessages.map(m => `${m.role}: ${m.text}`).join('\n');
    setChatMessages(prev => [...prev, { role: 'You', text: msg }]);
    setChatLoading(true);
    try {
      const fd = new FormData();
      fd.append('message', msg);
      fd.append('conversation_history', history);
      fd.append('context_type', 'general');
      const res = await request('/api/ai/chat', { method: 'POST', body: fd });
      setChatMessages(prev => [...prev, { role: 'AI', text: res.reply }]);
    } catch (x) {
      setChatMessages(prev => [...prev, { role: 'AI', text: '❌ ' + x.message }]);
    } finally { setChatLoading(false); }
  }

  const quickProblems = [
    "I'm stuck on my thesis methodology",
    "I don't understand the feedback from my supervisor",
    "How should I structure my literature review?",
    "My research data doesn't support my hypothesis"
  ];

  return (
    <div className="meeting-module">
      {/* Live Problem Solver Banner */}
      <div className="ai-hero-card">
        <div className="ai-hero-left">
          <div className="ai-orb-lg"><BrainCircuit size={28} /></div>
          <div>
            <div className="eyebrow">AI-POWERED</div>
            <h2>Live Problem Solver</h2>
            <p>Raise any academic problem in your meeting — AI solves it instantly with step-by-step guidance.</p>
          </div>
        </div>
        <div className="ai-hero-actions">
          <button className="primary pulse-btn" onClick={() => setLiveModal(true)}>
            <BrainCircuit size={16} /> Ask AI Live
          </button>
          <button className="secondary" onClick={() => setChatMode(!chatMode)}>
            <MessageSquare size={16} /> {chatMode ? 'Close Chat' : 'AI Chat'}
          </button>
        </div>
      </div>

      {/* Quick Problem Chips */}
      <div className="quick-chips">
        <small className="muted">🎯 Common meeting problems:</small>
        {quickProblems.map(p => (
          <button key={p} className="chip" onClick={() => { setLiveProblem(p); setLiveModal(true); }}>
            {p}
          </button>
        ))}
      </div>

      {/* AI Chat Panel */}
      {chatMode && (
        <div className="panel chat-panel-full">
          <div className="panelhead">
            <div><h3><MessageSquare size={18} /> AI Meeting Chat</h3><p className="muted">Ask anything about your research, meetings, or academic problems.</p></div>
            <button className="secondary sm" onClick={() => { setChatMode(false); setChatMessages([]); }}>Close</button>
          </div>
          <div className="chat-messages">
            {chatMessages.length === 0 && (
              <div className="chat-empty">
                <BrainCircuit size={30} />
                <p>Start a conversation with EduMentor AI. Ask about your thesis, meeting notes, research problems...</p>
              </div>
            )}
            {chatMessages.map((m, i) => (
              <div key={i} className={`chat-msg ${m.role === 'You' ? 'user-msg' : 'ai-msg'}`}>
                <div className="msg-avatar">{m.role === 'You' ? '👤' : '🤖'}</div>
                <div className="msg-bubble">
                  <small className="msg-role">{m.role}</small>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{m.text}</p>
                </div>
              </div>
            ))}
            {chatLoading && <div className="chat-msg ai-msg"><div className="msg-avatar">🤖</div><div className="msg-bubble typing-indicator"><span /><span /><span /></div></div>}
          </div>
          <div className="chat-input-row">
            <input
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendChat()}
              placeholder="Type your question..."
            />
            <button className="primary" onClick={sendChat} disabled={chatLoading || !chatInput.trim()}>
              <Send size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Live Problem Modal */}
      {liveModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setLiveModal(false)}>
          <div className="modal-box large-modal">
            <div className="modal-head">
              <div className="ai-orb-sm"><BrainCircuit size={18} /></div>
              <div><h3>🎯 Live Meeting Problem Solver</h3><p className="muted">Describe your problem — AI gives a full solution</p></div>
              <button className="iconbtn" onClick={() => { setLiveModal(false); setLiveSolution(''); }}>✕</button>
            </div>
            <input
              placeholder="Meeting title (e.g. Thesis Supervisor Session)"
              value={liveMeetingTitle}
              onChange={e => setLiveMeetingTitle(e.target.value)}
              style={{ marginBottom: 10 }}
            />
            <textarea
              className="problem-textarea"
              placeholder="Describe your live problem in detail... (e.g. 'My supervisor says my methodology is weak but I don't know how to fix it')"
              value={liveProblem}
              onChange={e => setLiveProblem(e.target.value)}
              rows={4}
            />
            <div className="modal-actions">
              <button className="primary" onClick={solveLiveProblem} disabled={liveLoading || !liveProblem.trim()}>
                {liveLoading ? <><span className="spinner-sm" /> Solving...</> : <><Sparkles size={15} /> Get AI Solution</>}
              </button>
              <button className="secondary" onClick={() => { setLiveProblem(''); setLiveSolution(''); }}>Clear</button>
            </div>
            {liveSolution && (
              <div className="ai-solution-box">
                <div className="solution-header"><Sparkles size={15} /> <b>AI Solution</b></div>
                <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{liveSolution}</div>
                <div className="solution-footer">
                  <button className="textbutton" onClick={() => {
                    setF({ title: liveMeetingTitle || 'AI Meeting Session', content: `Problem: ${liveProblem}\n\nAI Solution:\n${liveSolution}`, due_date: '' });
                    setShow(true); setLiveModal(false); setLiveSolution('');
                  }}>
                    📋 Save as Meeting Note
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Meeting Notes Panel */}
      <div className="panel">
        <div className="panelhead">
          <div>
            <h3><FileText size={18} /> Meeting Notes & AI Solutions</h3>
            <p className="muted">Log supervisor meetings. AI can solve any problem you recorded.</p>
          </div>
          <button className="primary" onClick={() => setShow(!show)}>
            <Plus size={16} /> Add Meeting
          </button>
        </div>

        {show && (
          <form className="inlineform" onSubmit={save}>
            <label>Meeting Title
              <input required value={f.title} onChange={e => setF({ ...f, title: e.target.value })}
                placeholder="e.g. Thesis Supervisor Discussion" />
            </label>
            <label>Meeting Notes & Problems Raised
              <textarea rows={4} value={f.content} onChange={e => setF({ ...f, content: e.target.value })}
                placeholder="Write what was discussed, problems raised, action items..." />
            </label>
            <label>Date
              <input type="date" value={f.due_date} onChange={e => setF({ ...f, due_date: e.target.value })} />
            </label>
            <div className="formrow">
              <button className="primary" type="submit">Save Meeting Note</button>
              <button type="button" className="secondary" onClick={() => setShow(false)}>Cancel</button>
            </div>
          </form>
        )}

        {data.length === 0 && !show && (
          <div className="empty">
            <div className="emptyicon"><FileText /></div>
            <b>No meeting notes yet</b>
            <p>Log your supervisor meetings and use AI to solve any problems raised.</p>
          </div>
        )}

        <div className="meeting-list">
          {data.map(e => (
            <div className={`meeting-card ${e.completed ? 'completed-card' : ''}`} key={e.id}>
              <div className="meeting-top">
                <div className="meeting-icon">
                  {e.completed ? <CheckCircle2 size={18} color="var(--green)" /> : <Calendar size={18} />}
                </div>
                <div className="meeting-info">
                  <b className={e.completed ? 'strike' : ''}>{e.title}</b>
                  {e.due_date && <small className="muted"><Clock size={12} /> {e.due_date}</small>}
                </div>
                <div className="meeting-actions">
                  <button className="textbutton" onClick={() => setExpanded(expanded === e.id ? null : e.id)}>
                    {expanded === e.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    {expanded === e.id ? 'Collapse' : 'View'}
                  </button>
                  <button className="secondary sm" onClick={() => solveProblem(e)} disabled={loadingSolution === e.id}>
                    <Sparkles size={13} /> {loadingSolution === e.id ? 'Solving...' : 'AI Solve'}
                  </button>
                  <button className={`iconbtn-sm ${e.completed ? 'green' : ''}`} onClick={() => toggle(e.id)} title="Mark done">
                    <CheckCircle2 size={15} />
                  </button>
                  <button className="iconbtn danger" onClick={() => del(e.id)}><Trash2 size={15} /></button>
                </div>
              </div>

              {expanded === e.id && e.content && (
                <div className="meeting-body">
                  <p style={{ whiteSpace: 'pre-wrap' }}>{e.content}</p>
                </div>
              )}

              {aiSolutions[e.id] && (
                <div className="ai-solution-inline">
                  <div className="solution-header"><Sparkles size={13} /> <b>AI Solution</b></div>
                  <div style={{ whiteSpace: 'pre-wrap', fontSize: 13, lineHeight: 1.7 }}>{aiSolutions[e.id]}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
