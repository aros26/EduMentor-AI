
import { useEffect, useState } from "react";
import "./App.css";

const API = "http://127.0.0.1:8000";
const STUDENT_ID = "student101";

const departments = [
  "Undecided", "CSE", "SWE", "EEE", "Civil Engineering",
  "BBA", "Data Science", "Information Technology",
  "Cyber Security", "Mechanical Engineering"
];

const skillOptions = [
  "Python", "C", "C++", "Java", "JavaScript", "Problem Solving",
  "Communication", "Leadership", "Teamwork", "Mathematics",
  "Web Development", "Database Management", "Machine Learning"
];

const interestOptions = [
  "Artificial Intelligence", "Robotics", "Software Development",
  "Cybersecurity", "Data Science", "Web Development",
  "Mobile App Development", "Networking", "Research",
  "Business", "Graphic Design", "Cloud Computing"
];

const subjectOptions = [
  "Mathematics", "Physics", "Chemistry", "ICT",
  "Programming", "Statistics", "Biology", "Business Studies"
];

function App() {
  const [page, setPage] = useState("advisor");

  // Demo role selector. This is not real authentication.
  const [userRole, setUserRole] = useState("student");

  // Theme
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("edumentor-theme") || "dark";
    } catch {
      return "dark";
    }
  });

  // Advisor states
  const [department, setDepartment] = useState("Undecided");
  const [skills, setSkills] = useState(["Python", "Problem Solving"]);
  const [interests, setInterests] = useState(["Artificial Intelligence"]);
  const [subjects, setSubjects] = useState(["Mathematics", "Programming"]);
  const [customSkill, setCustomSkill] = useState("");
  const [customInterest, setCustomInterest] = useState("");
  const [academic, setAcademic] = useState("");
  const [career, setCareer] = useState("");
  const [workType, setWorkType] = useState(
    "Research and Software Development"
  );
  const [loading, setLoading] = useState(false);
  const [recommendation, setRecommendation] = useState(null);
  const [error, setError] = useState("");

  // Notification states
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationError, setNotificationError] = useState("");

  // Announcement states
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [studentIds, setStudentIds] = useState(STUDENT_ID);

  // Reminder states
  const [reminderTitle, setReminderTitle] = useState("");
  const [reminderMessage, setReminderMessage] = useState("");
  const [reminderType, setReminderType] = useState("meeting");
  const [reminderStudentIds, setReminderStudentIds] = useState(STUDENT_ID);

  const [sending, setSending] = useState(false);
  const [sendMessage, setSendMessage] = useState("");
  const [sendError, setSendError] = useState("");

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);

    try {
      localStorage.setItem("edumentor-theme", theme);
    } catch {
      // Theme works for the current session.
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((current) =>
      current === "dark" ? "light" : "dark"
    );
  };

  const toggleItem = (item, list, setter) => {
    setter(
      list.includes(item)
        ? list.filter((value) => value !== item)
        : [...list, item]
    );
  };

  const addCustom = (value, setter, list, listSetter) => {
    const cleanValue = value.trim();

    if (
      cleanValue &&
      !list.some(
        (item) => item.toLowerCase() === cleanValue.toLowerCase()
      )
    ) {
      listSetter([...list, cleanValue]);
    }

    setter("");
  };

  // Load student notifications
  const loadNotifications = async () => {
    try {
      setNotificationError("");

      const response = await fetch(
        `${API}/notifications/${STUDENT_ID}`
      );

      if (!response.ok) {
        throw new Error("Could not load notifications");
      }

      const data = await response.json();

      setNotifications(data.notifications || []);
      setUnreadCount(data.unread_count ?? 0);
    } catch {
      setNotificationError(
        "Notifications could not be loaded. Check that the backend is running."
      );
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  // Mark one notification as read
  const markAsRead = async (id) => {
    try {
      const response = await fetch(
        `${API}/notifications/${id}/read`,
        { method: "PATCH" }
      );

      if (!response.ok) {
        throw new Error("Could not update notification");
      }

      await loadNotifications();
    } catch {
      setNotificationError(
        "Could not mark notification as read."
      );
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      const response = await fetch(
        `${API}/notifications/${STUDENT_ID}/read-all`,
        { method: "PATCH" }
      );

      if (!response.ok) {
        throw new Error("Could not update notifications");
      }

      await loadNotifications();
    } catch {
      setNotificationError(
        "Could not mark all notifications as read."
      );
    }
  };

  // Delete notification
  const deleteNotification = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this notification?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API}/notifications/${id}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        throw new Error("Could not delete notification");
      }

      await loadNotifications();
    } catch {
      setNotificationError(
        "Could not delete notification."
      );
    }
  };

  // Convert comma-separated student IDs into an array
  const getStudentIdList = (value) => {
    return value
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);
  };

  // Send announcement
  const sendAnnouncement = async (event) => {
    event.preventDefault();

    const selectedStudents = getStudentIdList(studentIds);

    if (selectedStudents.length === 0) {
      setSendError("Please enter at least one Student ID.");
      return;
    }

    setSending(true);
    setSendMessage("");
    setSendError("");

    try {
      const response = await fetch(
        `${API}/notifications/announcement`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            sender_id: "mentor101",
            sender_role: "mentor",
            title: announcementTitle,
            message: announcementMessage,
            notification_type: "announcement",
            student_ids: selectedStudents
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Announcement could not be sent."
        );
      }

      setSendMessage(
        `Announcement sent successfully to ${data.total_notifications} student(s)!`
      );

      setAnnouncementTitle("");
      setAnnouncementMessage("");

      await loadNotifications();
    } catch (err) {
      setSendError(err.message);
    } finally {
      setSending(false);
    }
  };

  // Send mentor reminder
  const sendMentorReminder = async (event) => {
    event.preventDefault();

    const selectedStudents = getStudentIdList(
      reminderStudentIds
    );

    if (selectedStudents.length === 0) {
      setSendError("Please enter at least one Student ID.");
      return;
    }

    setSending(true);
    setSendMessage("");
    setSendError("");

    try {
      const response = await fetch(
        `${API}/notifications/mentor-reminder`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            mentor_id: "mentor101",
            title: reminderTitle,
            message: reminderMessage,
            reminder_type: reminderType,
            student_ids: selectedStudents,
            related_id: ""
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Reminder could not be sent."
        );
      }

      setSendMessage(
        `Reminder sent successfully to ${data.total_notifications} student(s)!`
      );

      setReminderTitle("");
      setReminderMessage("");

      await loadNotifications();
    } catch (err) {
      setSendError(err.message);
    } finally {
      setSending(false);
    }
  };

  // Generate AI recommendation
  const generateRecommendation = async (event) => {
    event.preventDefault();

    setLoading(true);
    setError("");
    setRecommendation(null);

    try {
      const response = await fetch(
        `${API}/advisor/recommend`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            student_id: STUDENT_ID,
            current_department: department,
            skills,
            interests,
            academic_background: academic,
            career_goal: career,
            favorite_subjects: subjects,
            preferred_work_type: workType
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Recommendation request failed"
        );
      }

      setRecommendation(data.recommendation);
    } catch (err) {
      setError(
        err.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const ChipGroup = ({ items, selected, onToggle }) => (
    <div className="chip-list">
      {items.map((item) => (
        <button
          type="button"
          key={item}
          className={`chip ${
            selected.includes(item) ? "selected" : ""
          }`}
          onClick={() => onToggle(item)}
        >
          {selected.includes(item) ? "✓ " : "+ "}
          {item}
        </button>
      ))}
    </div>
  );

  return (
    <div className="app-shell">

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">E</div>
          <div>
            <h2>EduMentor<span>AI</span></h2>
            <small>SMART ACADEMIC GUIDE</small>
          </div>
        </div>

        <div className="side-label">WORKSPACE</div>

        <button
          className={`nav-item ${
            page === "advisor" ? "active" : ""
          }`}
          onClick={() => setPage("advisor")}
        >
          <span>✦</span> AI Major Advisor
        </button>

        <button
          className={`nav-item ${
            page === "notifications" ? "active" : ""
          }`}
          onClick={() => {
            setPage("notifications");
            loadNotifications();
          }}
        >
          <span>♧</span> Notifications
          {unreadCount > 0 && (
            <b className="nav-count">{unreadCount}</b>
          )}
        </button>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">✧</div>
            <strong>Need guidance?</strong>
            <p>
              Let AI help you plan your academic future.
            </p>
            <button onClick={() => setPage("advisor")}>
              Explore Advisor →
            </button>
          </div>

          <div className="profile-mini">
            <div className="avatar">
              {userRole === "student" ? "S" : "M"}
            </div>
            <div>
              <strong>
                {userRole === "student" ? "Student" : "Mentor"}
              </strong>
              <small>
                {userRole === "student"
                  ? "Student Account"
                  : "Mentor Demo Account"}
              </small>
            </div>
            <span className="online-dot"></span>
          </div>
        </div>
      </aside>

      {/* Main Area */}
      <main className="main-area">

        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span>
            {page === "advisor"
              ? "AI Major Advisor"
              : "Notifications"}
          </div>

          <div className="topbar-actions">

            <button
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
            >
              {theme === "dark" ? "☀️" : "🌙"}
              <span>
                {theme === "dark" ? "Light Mode" : "Dark Mode"}
              </span>
            </button>

            <button
              className="top-notification"
              onClick={() => {
                setPage("notifications");
                loadNotifications();
              }}
              aria-label="Open notifications"
            >
              ♧
              {unreadCount > 0 && <i>{unreadCount}</i>}
            </button>

          </div>
        </header>

        {/* AI Advisor Page */}
        {page === "advisor" ? (
          <div className="content">

            <section className="welcome-banner">
              <div className="welcome-copy">
                <div className="eyebrow">
                  <span></span>
                  YOUR PERSONAL AI ACADEMIC GUIDE
                </div>

                <h1>
                  Discover the right path<br />
                  for your <em>future.</em>
                </h1>

                <p>
                  Tell us about yourself. Our AI will help you explore majors
                  that match your skills, interests and ambitions.
                </p>

                <div className="banner-points">
                  <span>✦ Personalized guidance</span>
                  <span>✦ Career-focused insights</span>
                </div>
              </div>

              <div className="banner-art">
                <div className="orbit orbit-one"></div>
                <div className="orbit orbit-two"></div>
                <div className="art-circle">✦</div>
                <div className="float-card float-top">
                  ✧ AI Powered
                </div>
                <div className="float-card float-bottom">
                  Your future starts here ↗
                </div>
              </div>

              <div className="banner-glow"></div>
            </section>

            <div className="section-heading">
              <div>
                <span className="section-kicker">
                  LET'S GET TO KNOW YOU
                </span>
                <h2>Build your student profile</h2>
                <p>
                  Complete the information below to get your personalized
                  recommendations.
                </p>
              </div>

              <div className="step-badge">
                <span>01</span> PROFILE DETAILS
              </div>
            </div>

            <form onSubmit={generateRecommendation}>

              <section className="form-card">
                <div className="card-heading">
                  <div className="card-icon purple">♙</div>
                  <div>
                    <h3>Academic Background</h3>
                    <p>
                      Start with your current academic information.
                    </p>
                  </div>
                </div>

                <div className="form-grid">
                  <label className="field">
                    <span>Current Department <b>*</b></span>
                    <select
                      value={department}
                      onChange={(e) =>
                        setDepartment(e.target.value)
                      }
                    >
                      {departments.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                    <small>
                      Select your current department or choose Undecided.
                    </small>
                  </label>

                  <label className="field">
                    <span>Academic Background <b>*</b></span>
                    <input
                      required
                      value={academic}
                      onChange={(e) =>
                        setAcademic(e.target.value)
                      }
                      placeholder="e.g. CSE student, strong in mathematics..."
                    />
                    <small>
                      Tell us about your studies and academic strengths.
                    </small>
                  </label>
                </div>
              </section>

              <section className="form-card">
                <div className="card-heading">
                  <div className="card-icon blue">⌘</div>
                  <div>
                    <h3>Your Skills</h3>
                    <p>
                      Choose the skills you already have. You can add your own too.
                    </p>
                  </div>
                </div>

                <ChipGroup
                  items={skillOptions}
                  selected={skills}
                  onToggle={(item) =>
                    toggleItem(item, skills, setSkills)
                  }
                />

                <div className="custom-add">
                  <input
                    value={customSkill}
                    onChange={(e) =>
                      setCustomSkill(e.target.value)
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustom(
                          customSkill,
                          setCustomSkill,
                          skills,
                          setSkills
                        );
                      }
                    }}
                    placeholder="Add another skill..."
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addCustom(
                        customSkill,
                        setCustomSkill,
                        skills,
                        setSkills
                      )
                    }
                  >
                    + Add Skill
                  </button>
                </div>

                <div className="selected-summary">
                  Selected: {skills.length} skills
                </div>
              </section>

              <section className="form-card">
                <div className="card-heading">
                  <div className="card-icon orange">♡</div>
                  <div>
                    <h3>Your Interests</h3>
                    <p>
                      What topics or fields excite you the most?
                    </p>
                  </div>
                </div>

                <ChipGroup
                  items={interestOptions}
                  selected={interests}
                  onToggle={(item) =>
                    toggleItem(item, interests, setInterests)
                  }
                />

                <div className="custom-add">
                  <input
                    value={customInterest}
                    onChange={(e) =>
                      setCustomInterest(e.target.value)
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustom(
                          customInterest,
                          setCustomInterest,
                          interests,
                          setInterests
                        );
                      }
                    }}
                    placeholder="Add your own interest..."
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addCustom(
                        customInterest,
                        setCustomInterest,
                        interests,
                        setInterests
                      )
                    }
                  >
                    + Add Interest
                  </button>
                </div>

                <div className="selected-summary">
                  Selected: {interests.length} interests
                </div>
              </section>

              <section className="form-card">
                <div className="card-heading">
                  <div className="card-icon green">▤</div>
                  <div>
                    <h3>Favorite Subjects</h3>
                    <p>
                      Which subjects do you enjoy studying?
                    </p>
                  </div>
                </div>

                <ChipGroup
                  items={subjectOptions}
                  selected={subjects}
                  onToggle={(item) =>
                    toggleItem(item, subjects, setSubjects)
                  }
                />
              </section>

              <section className="form-card">
                <div className="card-heading">
                  <div className="card-icon pink">◎</div>
                  <div>
                    <h3>Career Goals & Work Preferences</h3>
                    <p>
                      Help us understand where you want to go.
                    </p>
                  </div>
                </div>

                <div className="form-grid">
                  <label className="field">
                    <span>Career Goal <b>*</b></span>
                    <input
                      required
                      value={career}
                      onChange={(e) =>
                        setCareer(e.target.value)
                      }
                      placeholder="e.g. Become an AI Engineer"
                    />
                  </label>

                  <label className="field">
                    <span>Preferred Work Type</span>
                    <select
                      value={workType}
                      onChange={(e) =>
                        setWorkType(e.target.value)
                      }
                    >
                      <option>
                        Research and Software Development
                      </option>
                      <option>Practical and Project Work</option>
                      <option>Business and Management</option>
                      <option>Creative and Design Work</option>
                      <option>Teaching and Education</option>
                      <option>Not specified</option>
                    </select>
                  </label>
                </div>
              </section>

              {error && (
                <div className="error-message">⚠ {error}</div>
              )}

              <div className="submit-row">
                <div>
                  <strong>
                    Ready to discover your path?
                  </strong>
                  <p>
                    Our AI will analyze your profile and suggest suitable majors.
                  </p>
                </div>

                <button
                  className="generate-btn"
                  type="submit"
                  disabled={loading}
                >
                  {loading
                    ? "Analyzing your profile..."
                    : "✦ Generate AI Recommendations →"}
                </button>
              </div>
            </form>

            {/* Advisor Results */}
            {recommendation && (
              <section className="results-section">
                <div className="results-title">
                  <span className="section-kicker">
                    YOUR PERSONALIZED RESULTS
                  </span>
                  <h2>AI Major Recommendations ✦</h2>
                  <p>
                    {recommendation.profile_analysis}
                  </p>
                </div>

                <div className="recommendation-grid">
                  {(recommendation.recommendations || []).map(
                    (item, index) => (
                      <article
                        className="recommendation-card"
                        key={index}
                      >
                        <div className="rank-row">
                          <span>
                            RECOMMENDATION #{item.rank || index + 1}
                          </span>
                          <b>
                            {item.suitability || "Suggested"}
                          </b>
                        </div>

                        <h3>{item.major}</h3>
                        <p>{item.reason}</p>

                        <div className="result-block">
                          <strong>Required Skills</strong>
                          <ul>
                            {(item.required_skills || []).map(
                              (x, i) => <li key={i}>{x}</li>
                            )}
                          </ul>
                        </div>

                        <div className="result-block">
                          <strong>Skill Gaps</strong>
                          <ul>
                            {(item.skill_gaps || []).map(
                              (x, i) => <li key={i}>{x}</li>
                            )}
                          </ul>
                        </div>

                        <div className="result-block">
                          <strong>Learning Roadmap</strong>
                          <ol>
                            {(item.learning_roadmap || []).map(
                              (x, i) => <li key={i}>{x}</li>
                            )}
                          </ol>
                        </div>

                        <div className="result-block">
                          <strong>Career Opportunities</strong>
                          <ul>
                            {(item.career_opportunities || []).map(
                              (x, i) => <li key={i}>{x}</li>
                            )}
                          </ul>
                        </div>

                        {item.advantages?.length > 0 && (
                          <div className="result-block">
                            <strong>Advantages</strong>
                            <ul>
                              {item.advantages.map(
                                (x, i) => <li key={i}>{x}</li>
                              )}
                            </ul>
                          </div>
                        )}

                        {item.challenges?.length > 0 && (
                          <div className="result-block">
                            <strong>Challenges</strong>
                            <ul>
                              {item.challenges.map(
                                (x, i) => <li key={i}>{x}</li>
                              )}
                            </ul>
                          </div>
                        )}
                      </article>
                    )
                  )}
                </div>

                {recommendation.final_suggestion && (
                  <div className="final-suggestion">
                    <strong>✦ AI Final Suggestion</strong>
                    <p>
                      {recommendation.final_suggestion}
                    </p>
                  </div>
                )}
              </section>
            )}
          </div>

        ) : (

          /* Notification Page */
          <div className="content">

            <div className="section-heading notification-heading">
              <div>
                <span className="section-kicker">
                  STAY UPDATED
                </span>
                <h2>
                  {userRole === "student"
                    ? "Your Notifications"
                    : "Mentor Notification Center"}
                </h2>
                <p>
                  {userRole === "student"
                    ? "Keep track of important reminders, announcements and updates."
                    : "Send announcements and important reminders to students."}
                </p>
              </div>

              {userRole === "student" && unreadCount > 0 && (
                <button
                  className="mark-all-btn"
                  onClick={markAllAsRead}
                >
                  ✓ Mark all as read
                </button>
              )}
            </div>

            {/* Demo Role Selector */}
            <section className="form-card">
              <div className="card-heading">
                <div className="card-icon purple">♙</div>
                <div>
                  <h3>Demo Account View</h3>
                  <p>
                    Switch between Student and Mentor to test the notification features.
                  </p>
                </div>
              </div>

              <div className="custom-add">
                <button
                  type="button"
                  className={userRole === "student" ? "selected" : ""}
                  onClick={() => {
                    setUserRole("student");
                    setSendMessage("");
                    setSendError("");
                    loadNotifications();
                  }}
                >
                  Student View
                </button>

                <button
                  type="button"
                  className={userRole === "mentor" ? "selected" : ""}
                  onClick={() => {
                    setUserRole("mentor");
                    setSendMessage("");
                    setSendError("");
                  }}
                >
                  Mentor / Teacher View
                </button>
              </div>

              <small>
                Demo only: actual role access must be protected by backend authentication.
              </small>
            </section>

            {/* Mentor Forms */}
            {userRole === "mentor" ? (
              <>
                <section className="form-card">
                  <div className="card-heading">
                    <div className="card-icon blue">✉</div>
                    <div>
                      <h3>Send Announcement</h3>
                      <p>
                        Send an important announcement to one or more students.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={sendAnnouncement}>
                    <div className="form-grid">
                      <label className="field">
                        <span>Announcement Title *</span>
                        <input
                          required
                          minLength={3}
                          maxLength={100}
                          value={announcementTitle}
                          onChange={(e) =>
                            setAnnouncementTitle(e.target.value)
                          }
                          placeholder="e.g. Class Schedule Update"
                        />
                      </label>

                      <label className="field">
                        <span>Student IDs *</span>
                        <input
                          required
                          value={studentIds}
                          onChange={(e) =>
                            setStudentIds(e.target.value)
                          }
                          placeholder="student101, student102"
                        />
                        <small>
                          Separate multiple Student IDs with commas.
                        </small>
                      </label>
                    </div>

                    <label className="field">
                      <span>Announcement Message *</span>
                      <textarea
                        required
                        minLength={5}
                        maxLength={500}
                        rows={4}
                        value={announcementMessage}
                        onChange={(e) =>
                          setAnnouncementMessage(e.target.value)
                        }
                        placeholder="Write your announcement here..."
                      />
                    </label>

                    <button
                      className="generate-btn"
                      type="submit"
                      disabled={sending}
                    >
                      {sending
                        ? "Sending..."
                        : "✉ Send Announcement"}
                    </button>
                  </form>
                </section>

                <section className="form-card">
                  <div className="card-heading">
                    <div className="card-icon orange">◷</div>
                    <div>
                      <h3>Send Mentor Reminder</h3>
                      <p>
                        Notify students about meetings, tasks and deadlines.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={sendMentorReminder}>
                    <div className="form-grid">
                      <label className="field">
                        <span>Reminder Title *</span>
                        <input
                          required
                          minLength={3}
                          maxLength={100}
                          value={reminderTitle}
                          onChange={(e) =>
                            setReminderTitle(e.target.value)
                          }
                          placeholder="e.g. Project Meeting"
                        />
                      </label>

                      <label className="field">
                        <span>Reminder Type *</span>
                        <select
                          value={reminderType}
                          onChange={(e) =>
                            setReminderType(e.target.value)
                          }
                        >
                          <option value="meeting">Meeting</option>
                          <option value="task">Task</option>
                          <option value="deadline">Deadline</option>
                        </select>
                      </label>

                      <label className="field">
                        <span>Student IDs *</span>
                        <input
                          required
                          value={reminderStudentIds}
                          onChange={(e) =>
                            setReminderStudentIds(e.target.value)
                          }
                          placeholder="student101, student102"
                        />
                        <small>
                          Separate multiple Student IDs with commas.
                        </small>
                      </label>
                    </div>

                    <label className="field">
                      <span>Reminder Message *</span>
                      <textarea
                        required
                        minLength={5}
                        maxLength={500}
                        rows={4}
                        value={reminderMessage}
                        onChange={(e) =>
                          setReminderMessage(e.target.value)
                        }
                        placeholder="Write reminder details here..."
                      />
                    </label>

                    <button
                      className="generate-btn"
                      type="submit"
                      disabled={sending}
                    >
                      {sending
                        ? "Sending..."
                        : "◷ Send Reminder"}
                    </button>
                  </form>
                </section>

                {sendMessage && (
                  <div className="success-message">
                    ✓ {sendMessage}
                  </div>
                )}

                {sendError && (
                  <div className="error-message">
                    ⚠ {sendError}
                  </div>
                )}
              </>

            ) : (

              /* Student Notification View */
              <>
                <div className="notification-summary">
                  <div>
                    <span className="summary-icon">♧</span>
                    <div>
                      <strong>{notifications.length}</strong>
                      <small>Total notifications</small>
                    </div>
                  </div>

                  <div>
                    <span className="summary-icon unread-icon">✦</span>
                    <div>
                      <strong>{unreadCount}</strong>
                      <small>Unread notifications</small>
                    </div>
                  </div>
                </div>

                {notificationError && (
                  <div className="error-message">
                    {notificationError}
                  </div>
                )}

                <div className="notification-list">
                  {notifications.length === 0 ? (
                    <div className="empty-state">
                      <div>♧</div>
                      <h3>You're all caught up!</h3>
                      <p>
                        New reminders and announcements will appear here.
                      </p>
                    </div>
                  ) : (
                    notifications.map((item) => (
                      <article
                        className={`notification-item ${
                          item.is_read ? "" : "unread"
                        }`}
                        key={item._id}
                      >
                        <div className="notification-symbol">
                          ✦
                        </div>

                        <div className="notification-body">
                          <div className="notification-meta">
                            <strong>{item.title}</strong>

                            {!item.is_read && (
                              <span className="unread-label">
                                NEW
                              </span>
                            )}
                          </div>

                          <p>{item.message}</p>

                          <small>
                            {item.notification_type || "Notification"}
                            {" · "}
                            {item.created_at
                              ? new Date(
                                  item.created_at
                                ).toLocaleString()
                              : "Recently"}
                          </small>

                          {item.sender_role && (
                            <small>
                              Sent by: {item.sender_role}
                            </small>
                          )}
                        </div>

                        <div className="notification-actions">
                          {!item.is_read && (
                            <button
                              className="read-btn"
                              onClick={() =>
                                markAsRead(item._id)
                              }
                            >
                              Mark as read
                            </button>
                          )}

                          <button
                            type="button"
                            className="delete-notification-btn"
                            onClick={() =>
                              deleteNotification(item._id)
                            }
                          >
                            Delete
                          </button>
                        </div>
                      </article>
                    ))
                  )}
                </div>

                <button
                  className="refresh-btn"
                  onClick={loadNotifications}
                >
                  ↻ Refresh Notifications
                </button>
              </>
            )}
          </div>
        )}

        <footer className="footer">
          © 2026 EduMentor AI · Your academic journey, guided by intelligence.
        </footer>

      </main>
    </div>
  );
}

export default App;
