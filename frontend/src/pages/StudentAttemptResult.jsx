import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { formatAttemptId } from "../utils/attemptId";
import BrandLogo from "../components/BrandLogo";

function formatTime(ms) {
  if (!ms || ms < 1000) return "00:00";
  const totalSeconds = Math.round(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function formatDateTime(dateString) {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
}

function getGradeLabel(percent) {
  if (percent >= 90) return "Outstanding";
  if (percent >= 75) return "Excellent";
  if (percent >= 60) return "Strong";
  if (percent >= 45) return "Satisfactory";
  return "Needs improvement";
}

function getPerformanceNote(percent) {
  if (percent >= 90) return "You performed at the top tier of the course.";
  if (percent >= 75) return "Great work — keep this momentum going.";
  if (percent >= 60) return "Good result. Focus on the weaker areas to improve.";
  if (percent >= 45) return "A fair attempt. Review incorrect questions and try again.";
  return "Take time to review the concepts and attempt the next exam with confidence.";
}

export default function StudentAttemptResult() {
  const { session, logout } = useAuth();
  const token = session.token;
  const { attemptId } = useParams();

  const [attempt, setAttempt] = useState(null);
  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadResult() {
      try {
        const data = await api(`/student/attempts/${attemptId}`, { token });
        setAttempt(data.attempt);
        setExam(data.exam);
        setQuestions(data.questions);
      } catch (err) {
        setError(err.message);
      }
    }

    loadResult();
  }, [attemptId, token]);

  const totalScore = useMemo(
    () => questions.reduce((sum, q) => sum + Number(q.marks || 1), 0),
    [questions]
  );

  const details = attempt?.details || [];
  const totalQuestions = questions.length;
  const correctCount = details.filter((d) => d.correct).length;
  const unattemptedCount = details.filter((d) => {
    const received = d.received;
    if (received === null || received === undefined) return true;
    if (Array.isArray(received) && received.length === 0) return true;
    if (typeof received === "object" && Object.keys(received).length === 0) return true;
    return false;
  }).length;
  const incorrectCount = Math.max(0, totalQuestions - correctCount - unattemptedCount);
  const scorePercent = totalScore ? Math.round((Number(attempt?.score || 0) / totalScore) * 100) : 0;
  const gradeLabel = getGradeLabel(scorePercent);
  const performanceNote = getPerformanceNote(scorePercent);
  const submittedAtText = formatDateTime(attempt?.submittedAt);

  const timeTakenMs = attempt?.startedAt && attempt?.submittedAt
    ? Math.max(0, new Date(attempt.submittedAt).getTime() - new Date(attempt.startedAt).getTime())
    : null;

  if (!attempt && !error) {
    return (
      <div className="student-dash">
        <main className="student-dash-main">
          <div className="panel">Loading exam result...</div>
        </main>
      </div>
    );
  }

  return (
    <div className="student-dash result-page">
      <aside className="student-dash-sidebar">
        <div className="brand-row">
          <BrandLogo compact />
        </div>

        <div className="profile-mini">
          <div className="avatar">{session.user.email.slice(0, 1).toUpperCase()}</div>
          <div>
            <b>{session.user.email}</b>
            <small>Student</small>
          </div>
        </div>

        <nav className="menu-list">
          <Link to="/student">Dashboard</Link>
          <Link to="/student/exams">Exam</Link>
          <Link to="/student/results">Result</Link>
        </nav>

        <button className="logout-btn" onClick={logout}>Logout</button>
      </aside>

      <main className="student-dash-main">
        <header className="student-dash-header">
          <h2>Exam Result</h2>
          <div className="header-pill">{session.user.email}</div>
        </header>

        {error && <div className="error">{error}</div>}

        {attempt && (
          <>
            <section className="panel result-hero">
              <div className="result-hero-info">
                <span className="result-badge">{exam?.title || attempt.examId}</span>
                <div className="hero-heading">
                  <div>
                    <h1>{scorePercent}%</h1>
                    <div className="result-grade">{gradeLabel}</div>
                  </div>
                  <p className="hero-text">{performanceNote}</p>
                </div>

                <div className="hero-metrics">
                  <div className="hero-metric">
                    <span>Score</span>
                    <strong>{attempt.score}/{totalScore}</strong>
                  </div>
                  <div className="hero-metric">
                    <span>Questions</span>
                    <strong>{totalQuestions}</strong>
                  </div>
                  <div className="hero-metric">
                    <span>Correct</span>
                    <strong>{correctCount}</strong>
                  </div>
                  <div className="hero-metric">
                    <span>Time used</span>
                    <strong>{formatTime(timeTakenMs)}</strong>
                  </div>
                </div>
              </div>

              <div className="result-hero-chart">
                <div className="result-score-ring" style={{ "--percent": `${scorePercent}%` }}>
                  <div className="ring-inner">
                    <div className="ring-value">{scorePercent}%</div>
                    <small className="ring-label">Score rate</small>
                  </div>
                </div>
              </div>
            </section>

            <section className="result-summary-grid">
              <article className="panel stat-card">
                <span>Total questions</span>
                <strong>{totalQuestions}</strong>
                <p className="muted">Total questions in this exam.</p>
              </article>
              <article className="panel stat-card">
                <span>Correct answers</span>
                <strong>{correctCount}</strong>
                <p className="muted">Answered correctly.</p>
              </article>
              <article className="panel stat-card">
                <span>Incorrect answers</span>
                <strong>{incorrectCount}</strong>
                <p className="muted">Missed or incorrect responses.</p>
              </article>
              <article className="panel stat-card">
                <span>Unanswered</span>
                <strong>{unattemptedCount}</strong>
                <p className="muted">Questions left blank.</p>
              </article>
            </section>

            <section className="chart-grid result-details-grid">
              <article className="chart-card panel">
                <h3>Question Breakdown</h3>
                <div className="bar-list">
                  <div className="bar-row">
                    <span>Correct</span>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${totalQuestions ? Math.round((correctCount / totalQuestions) * 100) : 0}%`, background: "linear-gradient(135deg, #2ad57f, #0d956e)" }} />
                    </div>
                    <strong>{correctCount}</strong>
                  </div>
                  <div className="bar-row">
                    <span>Incorrect</span>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${totalQuestions ? Math.round((incorrectCount / totalQuestions) * 100) : 0}%`, background: "linear-gradient(135deg, #ff7b72, #d8414c)" }} />
                    </div>
                    <strong>{incorrectCount}</strong>
                  </div>
                  <div className="bar-row">
                    <span>Unanswered</span>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${totalQuestions ? Math.round((unattemptedCount / totalQuestions) * 100) : 0}%`, background: "linear-gradient(135deg, #8f91ab, #5c617d)" }} />
                    </div>
                    <strong>{unattemptedCount}</strong>
                  </div>
                </div>
              </article>

              <article className="chart-card panel">
                <h3>Exam Details</h3>
                <div className="attempt-info-list">
                  <div>
                    <strong>{exam?.title || attempt.examId}</strong>
                    <div className="muted">Exam name</div>
                  </div>
                  <div>
                    <strong>{formatAttemptId(attempt?.id)}</strong>
                    <div className="muted">Attempt ID</div>
                  </div>
                  <div>
                    <strong>{exam?.durationMinutes ?? "-"} min</strong>
                    <div className="muted">Duration</div>
                  </div>
                  <div>
                    <strong>{formatTime(timeTakenMs)}</strong>
                    <div className="muted">Time taken</div>
                  </div>
                  <div>
                    <strong>{submittedAtText}</strong>
                    <div className="muted">Submitted</div>
                  </div>
                </div>
              </article>

            </section>

            <div className="result-actions">
              <Link to="/student" className="ghost">Back to dashboard</Link>
              <Link to="/student/results">See all results</Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
