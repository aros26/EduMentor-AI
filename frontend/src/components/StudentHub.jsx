import React, { useEffect, useState } from 'react';
import { request, useData } from '../api';
import { Sparkles, CalendarDays, BellRing, LibraryBig, Route, BookOpenCheck, Plus, Trash2, CheckCircle2, ExternalLink, Send, BrainCircuit, Clock3, GraduationCap } from 'lucide-react';

const tabs = [
  ['ai','AI Problem Solver',BrainCircuit],['meetings','Meeting notices',CalendarDays],
  ['reminders','Deadlines & reminders',BellRing],['resources','Digital resources',LibraryBig],
  ['thesis','Thesis roadmap',Route],['courses','AI course planner',GraduationCap]
];

export default function StudentHub({ user }) {
  const [tab,setTab]=useState('ai');
  const [data,setData]=useState({meetings:[],reminders:[],resources:[],theses:[]});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [question,setQuestion]=useState('');
  const [area,setArea]=useState('Thesis and research');
  const [answer,setAnswer]=useState('');
  const [aiMode,setAiMode]=useState('');
  const [meeting,setMeeting]=useState({title:'',agenda:'',meeting_at:'',meeting_url:'',audience:'all'});
  const [reminder,setReminder]=useState({title:'',details:'',due_at:''});
  const [resource,setResource]=useState({title:'',description:'',resource_type:'PDF',url:'',course_code:''});
  const [courseForm,setCourseForm]=useState({goals:user.target_role||user.interests||'',completed_courses:'',preferred_level:user.skill_level||'Beginner'});
  const [courseAdvice,setCourseAdvice]=useState('');
  const [courseCatalogue,setCourseCatalogue]=useState([]);
  const isTeacher=['teacher','admin'].includes(user.role);

  async function reload() {
    try { setData(await request('/api/hub/overview')); setError(''); }
    catch(e){setError(e.message);}
  }
  useEffect(()=>{reload();},[]);

  async function submit(path,body,success) {
    setBusy(true);setMessage('');setError('');
    try { await request(path,{method:'POST',body:JSON.stringify(body)});setMessage(success);await reload();return true; }
    catch(e){setError(e.message);return false;}
    finally{setBusy(false);}
  }
  async function askAI(e) {
    e.preventDefault();setBusy(true);setAnswer('');setError('');
    try {const d=await request('/api/hub/ai-help',{method:'POST',body:JSON.stringify({question,area})});setAnswer(d.answer);setAiMode(d.mode);}
    catch(e){setError(e.message);}
    finally{setBusy(false);}
  }
  async function recommendCourses(e) {
    e.preventDefault();setBusy(true);setCourseAdvice('');setError('');
    try {const d=await request('/api/hub/course-match',{method:'POST',body:JSON.stringify(courseForm)});setCourseAdvice(d.recommendation);setCourseCatalogue(d.catalogue||[]);}
    catch(e){setError(e.message);}
    finally{setBusy(false);}
  }
  async function toggleReminder(id){try{await request(`/api/hub/reminders/${id}`,{method:'PATCH'});reload();}catch(e){setError(e.message);}}
  async function remove(path){if(!confirm('Delete this item?'))return;try{await request(path,{method:'DELETE'});reload();}catch(e){setError(e.message);}}

  const now = new Date();
  const upcoming = data.reminders.filter(r=>r.status==='pending').sort((a,b)=>(a.due_at||'').localeCompare(b.due_at||''));
  return <div className="module-stack digital-hub">
    <div className="hub-hero">
      <div><span className="eyebrow">YOUR PERSONAL ACADEMIC COPILOT</span><h2>Student Success Hub</h2>
      <p>One workspace for real academic problems, thesis progress, meetings, deadlines and career-ready skills.</p></div>
      <div className="hub-hero-icon"><BrainCircuit size={34}/></div>
    </div>
    <div className="hub-stats">
      <div><b>{upcoming.length}</b><span>Open reminders</span></div>
      <div><b>{data.meetings.length}</b><span>Meeting notices</span></div>
      <div><b>{data.resources.length}</b><span>Learning resources</span></div>
      <div><b>{data.theses.length}</b><span>Thesis workspaces</span></div>
    </div>
    <div className="hub-tabs">{tabs.map(([id,label,Icon])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><Icon size={16}/>{label}</button>)}</div>
    {error&&<div className="error">{error}</div>}{message&&<div className="info-banner">{message}</div>}

    {tab==='ai'&&<div className="panel hub-panel">
      <div className="panelhead"><div><h3><Sparkles size={18}/> AI Live Problem Solver</h3><p className="muted">Describe a real problem. EduMentor uses your learning profile, thesis, enrolled courses and pending reminders as context.</p></div></div>
      <form onSubmit={askAI} className="hub-form">
        <label>Problem area<select value={area} onChange={e=>setArea(e.target.value)}><option>Thesis and research</option><option>Course concept and exam preparation</option><option>Programming and debugging</option><option>Project architecture and development</option><option>Career and skill development</option><option>Time management and study planning</option><option>General academic support</option></select></label>
        <label>What problem are you facing?<textarea required minLength={3} rows={5} value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Example: I need to select a thesis topic in AI, but I do not know how to check research gaps or plan the first month..."/></label>
        <button className="primary" disabled={busy||!question.trim()}><Send size={16}/>{busy?'Thinking...':'Get step-by-step AI solution'}</button>
      </form>
      {answer&&<div className="hub-answer"><div className="answer-head"><b><Sparkles size={16}/> EduMentor AI guidance</b><span>{aiMode==='gemini-generative'?'Gemini AI':'Guided fallback'}</span></div><div className="answer">{answer}</div><button className="secondary sm" onClick={()=>navigator.clipboard?.writeText(answer)}>Copy answer</button></div>}
      <p className="hub-disclaimer">AI output is a learning aid. Verify academic rules, facts, code and references before submitting work. Never submit AI-generated research results as real findings.</p>
    </div>}

    {tab==='meetings'&&<div className="panel">
      <div className="panelhead"><div><h3>Meeting notices & consultation sessions</h3><p className="muted">Teacher-posted thesis meetings, office hours and academic support sessions.</p></div></div>
      {isTeacher&&<form className="hub-create" onSubmit={async e=>{e.preventDefault();if(await submit('/api/hub/meetings',meeting,'Meeting notice published.'))setMeeting({title:'',agenda:'',meeting_at:'',meeting_url:'',audience:'all'});}}>
        <input required placeholder="Meeting title" value={meeting.title} onChange={e=>setMeeting({...meeting,title:e.target.value})}/>
        <input placeholder="Agenda / details" value={meeting.agenda} onChange={e=>setMeeting({...meeting,agenda:e.target.value})}/>
        <input type="datetime-local" value={meeting.meeting_at} onChange={e=>setMeeting({...meeting,meeting_at:e.target.value})}/>
        <input placeholder="Meeting link (optional)" value={meeting.meeting_url} onChange={e=>setMeeting({...meeting,meeting_url:e.target.value})}/>
        <select value={meeting.audience} onChange={e=>setMeeting({...meeting,audience:e.target.value})}><option value="all">All users</option><option value="student">Students</option><option value="teacher">Teachers</option></select>
        <button className="primary" disabled={busy}><Plus size={15}/> Publish notice</button>
      </form>}
      <div className="hub-list">{data.meetings.map(m=><article className="hub-item" key={m.id}><div className="hub-item-icon"><CalendarDays/></div><div className="hub-item-body"><b>{m.title}</b><p>{m.agenda||'Academic meeting / consultation'}</p><small><Clock3 size={13}/> {m.meeting_at?new Date(m.meeting_at).toLocaleString():'Time to be announced'} · {m.created_by_name}</small>{m.meeting_url&&<a href={m.meeting_url} target="_blank" rel="noreferrer">Join meeting <ExternalLink size={13}/></a>}</div>{(user.role==='admin'||m.created_by_name===user.name)&&<button className="iconbtn" onClick={()=>remove(`/api/hub/meetings/${m.id}`)}><Trash2 size={16}/></button>}</article>)}{!data.meetings.length&&<p className="muted">No meeting notices yet.</p>}</div>
    </div>}

    {tab==='reminders'&&<div className="panel">
      <div className="panelhead"><div><h3>Personal deadlines & digital reminders</h3><p className="muted">Track thesis submissions, registration dates, meetings and weekly goals.</p></div></div>
      <form className="hub-create" onSubmit={async e=>{e.preventDefault();if(await submit('/api/hub/reminders',reminder,'Reminder saved.'))setReminder({title:'',details:'',due_at:''});}}>
        <input required placeholder="Reminder title" value={reminder.title} onChange={e=>setReminder({...reminder,title:e.target.value})}/>
        <input placeholder="Details / next action" value={reminder.details} onChange={e=>setReminder({...reminder,details:e.target.value})}/>
        <input type="datetime-local" value={reminder.due_at} onChange={e=>setReminder({...reminder,due_at:e.target.value})}/>
        <button className="primary" disabled={busy}><Plus size={15}/> Add reminder</button>
      </form>
      <div className="hub-list">{data.reminders.map(r=><article className={`hub-item ${r.status==='done'?'is-done':''}`} key={r.id}><button className="check-circle" onClick={()=>toggleReminder(r.id)}><CheckCircle2/></button><div className="hub-item-body"><b>{r.title}</b><p>{r.details}</p><small><Clock3 size={13}/> {r.due_at?new Date(r.due_at).toLocaleString():'No due date'} · {r.status}</small></div><button className="iconbtn" onClick={()=>remove(`/api/hub/reminders/${r.id}`)}><Trash2 size={16}/></button></article>)}{!data.reminders.length&&<p className="muted">No reminders. Add your first deadline above.</p>}</div>
      <p className="hub-disclaimer">Reminders are stored in your account and shown here. Browser push notifications and background email alerts are not enabled in this release.</p>
    </div>}

    {tab==='resources'&&<div className="panel">
      <div className="panelhead"><div><h3>Digital resource library</h3><p className="muted">Share PPT, PDF, DOC, documentation, tutorials and trusted learning links.</p></div></div>
      {isTeacher&&<form className="hub-create" onSubmit={async e=>{e.preventDefault();if(await submit('/api/hub/resources',resource,'Resource published to students.'))setResource({title:'',description:'',resource_type:'PDF',url:'',course_code:''});}}>
        <input required placeholder="Resource title" value={resource.title} onChange={e=>setResource({...resource,title:e.target.value})}/>
        <input placeholder="Short description" value={resource.description} onChange={e=>setResource({...resource,description:e.target.value})}/>
        <select value={resource.resource_type} onChange={e=>setResource({...resource,resource_type:e.target.value})}>{['PDF','PPT','DOC','Video','Website','Documentation','Link'].map(t=><option>{t}</option>)}</select>
        <input required type="url" placeholder="Public / university file URL" value={resource.url} onChange={e=>setResource({...resource,url:e.target.value})}/>
        <input placeholder="Course code (optional)" value={resource.course_code} onChange={e=>setResource({...resource,course_code:e.target.value})}/>
        <button className="primary" disabled={busy}><Plus size={15}/> Publish resource</button>
      </form>}
      <div className="hub-resource-grid">{data.resources.map(r=><article className="hub-resource" key={r.id}><span>{r.resource_type}</span><h4>{r.title}</h4><p>{r.description}</p><small>{r.course_code||'General'} · {r.created_by_name}</small><a href={r.url} target="_blank" rel="noreferrer">Open resource <ExternalLink size={13}/></a>{(user.role==='admin'||r.created_by_name===user.name)&&<button className="textbutton" onClick={()=>remove(`/api/hub/resources/${r.id}`)}>Delete</button>}</article>)}{!data.resources.length&&<p className="muted">No resources published yet.</p>}</div>
      <p className="hub-disclaimer">This release stores resource links, not file uploads. Host files in your university storage or a trusted cloud drive and publish the share link.</p>
    </div>}

    {tab==='thesis'&&<div className="panel">
      <div className="panelhead"><div><h3>Digital thesis roadmap</h3><p className="muted">A practical sequence from topic selection to final defense. Track your thesis in the Thesis module.</p></div></div>
      <div className="roadmap-steps">{[['01','Choose a research area','List your interests, real-world problem and target users.'],['02','Find and validate the research gap','Read recent papers, compare methods and record what is still unsolved.'],['03','Write proposal and objectives','Define the problem, research questions, scope and measurable objectives.'],['04','Plan methodology and ethics','Choose data, participants, tools and evaluation methods. Get required approvals.'],['05','Build / collect and test','Develop the system or collect data. Keep experiment logs and version control.'],['06','Analyze and write','Report actual results, limitations, references and reproducible methods.'],['07','Review, submit and defend','Use supervisor feedback, check formatting and prepare a concise defense demo.']].map(([n,t,d])=><div className="roadmap-step" key={n}><span>{n}</span><div><b>{t}</b><p>{d}</p></div></div>)}</div>
      <h4 className="hub-subheading">Your thesis workspaces</h4>
      {data.theses.map(t=><div className="thesis-progress" key={t.id}><div><b>{t.title}</b><small>{t.status} · {t.progress}% complete</small></div><div className="progress"><i style={{width:`${t.progress}%`}}/></div></div>)}
      {!data.theses.length&&<p className="muted">Create your thesis in the Thesis module to see your progress here.</p>}
      <p className="hub-disclaimer">Roadmap is a general guide. Follow your department's official thesis handbook and supervisor instructions.</p>
    </div>}

    {tab==='courses'&&<div className="panel">
      <div className="panelhead"><div><h3>AI-based course registration planner</h3><p className="muted">Get a course shortlist based on your goals and skill level, using the courses actually listed in this portal.</p></div></div>
      <form className="hub-form" onSubmit={recommendCourses}>
        <label>Career / learning goals<textarea rows={2} value={courseForm.goals} onChange={e=>setCourseForm({...courseForm,goals:e.target.value})} placeholder="e.g. Become a backend developer and learn cloud systems"/></label>
        <label>Courses already completed<textarea rows={2} value={courseForm.completed_courses} onChange={e=>setCourseForm({...courseForm,completed_courses:e.target.value})} placeholder="List completed courses (optional)"/></label>
        <label>Current level<select value={courseForm.preferred_level} onChange={e=>setCourseForm({...courseForm,preferred_level:e.target.value})}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
        <button className="primary" disabled={busy}><Sparkles size={16}/>{busy?'Analysing catalogue...':'Generate AI course plan'}</button>
      </form>
      {courseAdvice&&<div className="hub-answer"><div className="answer-head"><b>Recommended course plan</b><span>AI-assisted</span></div><div className="answer">{courseAdvice}</div></div>}
      {courseCatalogue.length>0&&<div className="hub-course-catalogue"><h4>Live course catalogue</h4><div className="hub-resource-grid">{courseCatalogue.map(c=><article className="hub-resource" key={c.id}><span>{c.code}</span><h4>{c.title}</h4><p>{c.description||'No course description added yet.'}</p><small>{c.semester||'Semester not specified'}</small>{c.already_enrolled?<span className="hub-enrolled">Already enrolled</span>:user.role==='student'?<button className="primary sm" onClick={async()=>{try{await request(`/api/courses/${c.id}/enroll`,{method:'POST'});setCourseCatalogue(items=>items.map(x=>x.id===c.id?{...x,already_enrolled:true}:x));setMessage(`Registered in ${c.code}.`);}catch(e){setError(e.message);}}}>Register course</button>:null}</article>)}</div></div>}
      <p className="hub-disclaimer">AI suggestions are advisory. Registration is only submitted when you press Register course. Check prerequisites, seat availability, credit limits and official registration dates with your department.</p>
    </div>}
  </div>;
}
