import React, { useState, useEffect } from 'react';
import {
  AlarmClock, Plus, Trash2, CheckCircle2, Sparkles,
  BrainCircuit, AlertTriangle, Clock, Calendar,
  Target, Zap, TrendingUp, Bell, ChevronDown, ChevronUp
} from 'lucide-react';
import { request, useData } from '../api';

export default function DeadlineModule({ user }) {
  const [data, , , reload] = useData('/api/entries?kind=task', 0);
  const [show, setShow] = useState(false);
  const [f, setF] = useState({ title: '', content: '', due_date: '' });
  const [analysis, setAnalysis] = useState(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [reminderTexts, setReminderTexts] = useState({});
  const [loadingReminder, setLoadingReminder] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');

  async function save(e) {
    e.preventDefault();
    await request('/api/entries', { method: 'POST', body: JSON.stringify({ ...f, kind: 'task' }) });
    setF({ title: '', content: '', due_date: '' });
    setShow(false);
    reload();
  }

  async function del(id) {
    if (!confirm('Delete this task?')) return;
    await request('/api/entries/' + id, { method: 'DELETE' });
    reload();
  }

  async function toggle(id) {
    await request('/api/entries/' + id + '/complete', { method: 'PATCH' });
    reload();
  }

  async function analyzeDeadlines() {
    setLoadingAnalysis(true); setAnalysis(null);
    try {
      const res = await request('/api/ai/deadline/analyze', { method: 'POST' });
      setAnalysis(res);
    } catch (x) {
      setAnalysis({ analysis: '❌ ' + x.message, priority_list: [] });
    } finally { setLoadingAnalysis(false); }
  }

  async function generateReminder(task) {
    setLoadingReminder(task.id);
    try {
      const fd = new FormData();
      fd.append('task_title', task.title);
      fd.append('due_date', task.due_date || '');
      fd.append('task_type', 'task');
      const res = await request('/api/ai/deadline/reminder-text', { method: 'POST', body: fd });
      setReminderTexts(prev => ({ ...prev, [task.id]: res.reminder_text }));
    } catch (x) {
      setReminderTexts(prev => ({ ...prev, [task.id]: '❌ ' + x.message }));
    } finally { setLoadingReminder(null); }
  }

  function getDaysLeft(due_date) {
    if (!due_date) return null;
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const due = new Date(due_date);
      const diff = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
      return diff;
    } catch { return null; }
  }

  function getUrgencyClass(daysLeft, completed) {
    if (completed) return 'urgency-done';
    if (daysLeft === null) return 'urgency-normal';
    if (daysLeft < 0) return 'urgency-overdue';
    if (daysLeft <= 2) return 'urgency-critical';
    if (daysLeft <= 7) return 'urgency-soon';
    return 'urgency-normal';
  }

  function getUrgencyLabel(daysLeft, completed) {
    if (completed) return '✅ Done';
    if (daysLeft === null) return '📅 No due date';
    if (daysLeft < 0) return `⚠️ ${Math.abs(daysLeft)}d overdue`;
    if (daysLeft === 0) return '🔴 Due today!';
    if (daysLeft === 1) return '🔴 Due tomorrow!';
    if (daysLeft <= 7) return `🟡 ${daysLeft}d left`;
    return `🟢 ${daysLeft}d left`;
  }

  const filteredData = data.filter(t => {
    if (filterStatus === 'pending') return !t.completed;
    if (filterStatus === 'done') return t.completed;
    return true;
  });

  const pendingCount = data.filter(t => !t.completed).length;
  const overdueCount = data.filter(t => !t.completed && getDaysLeft(t.due_date) < 0).length;
  const urgentCount = data.filter(t => !t.completed && getDaysLeft(t.due_date) >= 0 && getDaysLeft(t.due_date) <= 2).length;

  return (
    <div className="deadline-module">
      {/* Stats Row */}
      <div className="deadline-stats">
        <div className="dstat red">
          <AlertTriangle size={20} />
          <div><b>{overdueCount}</b><small>Overdue</small></div>
        </div>
        <div className="dstat orange">
          <Zap size={20} />
          <div><b>{urgentCount}</b><small>Urgent (≤2d)</small></div>
        </div>
        <div className="dstat blue">
          <Clock size={20} />
          <div><b>{pendingCount}</b><small>Total Pending</small></div>
        </div>
        <div className="dstat green">
          <CheckCircle2 size={20} />
          <div><b>{data.length - pendingCount}</b><small>Completed</small></div>
        </div>
      </div>

      {/* AI Analysis Card */}
      <div className="ai-analysis-card">
        <div className="ai-analysis-left">
          <div className="ai-orb-lg"><BrainCircuit size={26} /></div>
          <div>
            <div className="eyebrow">AI DEADLINE MANAGER</div>
            <h3>Smart Priority Analyzer</h3>
            <p>AI analyzes all your deadlines and tells you exactly what to focus on today.</p>
          </div>
        </div>
        <button className="primary" onClick={analyzeDeadlines} disabled={loadingAnalysis}>
          {loadingAnalysis ? <><span className="spinner-sm" /> Analyzing...</> : <><Sparkles size={15} /> Analyze My Deadlines</>}
        </button>
      </div>

      {analysis && (
        <div className="panel analysis-panel">
          <div className="panelhead">
            <div><h3>📊 AI Deadline Analysis</h3></div>
            <small className="muted">Total pending: {analysis.total_pending}</small>
          </div>
          <div className="analysis-text" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>
            {analysis.analysis}
          </div>
        </div>
      )}

      {/* Deadline List Panel */}
      <div className="panel">
        <div className="panelhead">
          <div>
            <h3><AlarmClock size={18} /> Deadlines & Smart Reminders</h3>
            <p className="muted">AI generates personalized reminders. Click the bell to get one.</p>
          </div>
          <div className="formrow" style={{ margin: 0, flexWrap: 'nowrap', gap: 8 }}>
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ maxWidth: 130 }}>
              <option value="all">All Tasks</option>
              <option value="pending">Pending</option>
              <option value="done">Completed</option>
            </select>
            <button className="primary" onClick={() => setShow(!show)}>
              <Plus size={16} /> Add Task
            </button>
          </div>
        </div>

        {show && (
          <form className="inlineform" onSubmit={save}>
            <label>Task Title
              <input required value={f.title} onChange={e => setF({ ...f, title: e.target.value })}
                placeholder="e.g. Submit Chapter 2 Draft" />
            </label>
            <div className="formrow">
              <label style={{ flex: 2 }}>Description / Notes
                <input value={f.content} onChange={e => setF({ ...f, content: e.target.value })}
                  placeholder="What needs to be done..." />
              </label>
              <label>Due Date
                <input type="date" value={f.due_date} onChange={e => setF({ ...f, due_date: e.target.value })} />
              </label>
            </div>
            <div className="formrow">
              <button className="primary" type="submit">Add Task</button>
              <button type="button" className="secondary" onClick={() => setShow(false)}>Cancel</button>
            </div>
          </form>
        )}

        {filteredData.length === 0 && !show && (
          <div className="empty">
            <div className="emptyicon"><AlarmClock /></div>
            <b>{filterStatus === 'done' ? 'No completed tasks' : 'No pending tasks!'}</b>
            <p>{filterStatus === 'done' ? 'Complete tasks to see them here.' : 'Great job! Add tasks to track your deadlines.'}</p>
          </div>
        )}

        <div className="task-list">
          {filteredData.map(task => {
            const daysLeft = getDaysLeft(task.due_date);
            const urgencyClass = getUrgencyClass(daysLeft, task.completed);
            const urgencyLabel = getUrgencyLabel(daysLeft, task.completed);
            return (
              <div className={`task-card ${urgencyClass}`} key={task.id}>
                <div className="task-top">
                  <button
                    className={`check-btn ${task.completed ? 'checked' : ''}`}
                    onClick={() => toggle(task.id)}
                  >
                    <CheckCircle2 size={20} />
                  </button>
                  <div className="task-info">
                    <b className={task.completed ? 'strike' : ''}>{task.title}</b>
                    <div className="task-meta">
                      <span className={`urgency-badge ${urgencyClass}`}>{urgencyLabel}</span>
                      {task.due_date && <small><Calendar size={11} /> {task.due_date}</small>}
                    </div>
                  </div>
                  <div className="task-actions">
                    {task.content && (
                      <button className="iconbtn-sm" onClick={() => setExpanded(expanded === task.id ? null : task.id)}>
                        {expanded === task.id ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                      </button>
                    )}
                    <button
                      className="secondary sm"
                      onClick={() => generateReminder(task)}
                      disabled={loadingReminder === task.id}
                      title="Generate AI Reminder"
                    >
                      <Bell size={13} /> {loadingReminder === task.id ? '...' : 'Remind'}
                    </button>
                    <button className="iconbtn danger" onClick={() => del(task.id)}><Trash2 size={15} /></button>
                  </div>
                </div>

                {expanded === task.id && task.content && (
                  <div className="task-body"><p>{task.content}</p></div>
                )}

                {reminderTexts[task.id] && (
                  <div className="reminder-box">
                    <Bell size={13} /> <span style={{ fontStyle: 'italic' }}>{reminderTexts[task.id]}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
