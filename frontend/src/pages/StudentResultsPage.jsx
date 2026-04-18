import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import BrandLogo from "../components/BrandLogo";

export default function StudentResultsPage() {
  const { session, logout } = useAuth();
  const token = session.token;

  const [exams, setExams] = useState([]);
  const [results, setResults] = useState([]);
  const [error, setError] = useState("");

  const examById = Object.fromEntries(exams.map((e) => [e.id, e]));
  const avgScore = results.length
    ? Math.round(results.reduce((sum, r) => sum + Number(r.score || 0), 0) / results.length)
    : 0;

  const sortedResults = useMemo(() => {
    return [...results].sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0));
  }, [results]);

  const lastResult = sortedResults[0] || null;
  const bestResult = results.reduce((best, r) => {
    if (!best || Number(r.score || 0) > Number(best.score || 0)) return r;
    return best;
  }, null);

  async function load() {
    try {
      const [e, r] = await Promise.all([
        api("/student/exams", { token }),
        api("/student/results", { token })
      ]);
      setExams(e);
      setResults(r);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="student-dash">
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
          <button className="active">Result</button>
        </nav>

        <button className="logout-btn" onClick={logout}>Logout</button>
      </aside>

      <main className="student-dash-main">
        <header className="student-dash-header">
          <h2>Results</h2>
          <div className="header-pill">{session.user.email}</div>
        </header>

        {error && <div className="error">{error}</div>}

        <section className="result-summary-cards">
          <article className="panel result-card">
            <span className="result-card-label">Total attempts</span>
            <strong>{results.length}</strong>
            <p className="muted">How many exams you have finished.</p>
          </article>
          <article className="panel result-card">
            <span className="result-card-label">Average score</span>
            <strong>{avgScore}</strong>
            <p className="muted">Performance across all submitted exams.</p>
          </article>
          <article className="panel result-card">
            <span className="result-card-label">Best score</span>
            <strong>{bestResult ? bestResult.score : "-"}</strong>
            <p className="muted">Your highest submitted exam score.</p>
            {bestResult && <small>{examById[bestResult.examId]?.title || bestResult.examId}</small>}
          </article>
          <article className="panel result-card">
            <span className="result-card-label">Last submission</span>
            <strong>{lastResult ? new Date(lastResult.submittedAt).toLocaleDateString("en-IN") : "-"}</strong>
            <p className="muted">Most recent exam result available.</p>
            {lastResult && <small>{examById[lastResult.examId]?.title || lastResult.examId}</small>}
          </article>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Your result history</h3>
              <p className="muted">View all exam submissions on one page.</p>
            </div>
            {lastResult && (
              <Link to={`/student/result/${lastResult.id}`} className="result-view-btn">View Latest Result</Link>
            )}
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Test Name</th>
                  <th>Score</th>
                  <th>Submitted Time (IST)</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {results.length === 0 && (
                  <tr>
                    <td colSpan="4" className="empty-cell">You have no submitted results yet.</td>
                  </tr>
                )}
                {results.map((r) => {
                  const submittedAt = r.submittedAt
                    ? new Date(r.submittedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
                    : "-";
                  return (
                    <tr key={r.id}>
                      <td>{examById[r.examId]?.title || r.examId}</td>
                      <td>{r.score}</td>
                      <td>{submittedAt}</td>
                      <td><Link to={`/student/result/${r.id}`} className="result-view-btn">View Result</Link></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>

    </div>
  );
}
