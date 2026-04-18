import { useEffect, useState } from "react";
import AdminShell from "../components/AdminShell";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { formatAttemptId } from "../utils/attemptId";

const DEFAULT_FILTERS = {
  exam: "",
  status: ""
};

export default function AdminResults() {
  const { session } = useAuth();
  const token = session.token;
  const [results, setResults] = useState([]);
  const [examOptions, setExamOptions] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  useEffect(() => {
    async function fetchResults() {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "10",
          sort: "latest"
        });

        if (search.trim()) params.set("search", search.trim());
        if (filters.exam) params.set("exam", filters.exam);
        if (filters.status) params.set("status", filters.status);

        const data = await api(`/admin/results?${params.toString()}`, { token });
        setResults(data.results || []);
        setExamOptions(data.exams || []);
        setTotalPages(data.totalPages || 1);
        setTotal(data.total || 0);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchResults();
  }, [page, search, filters, token]);

  function formatDuration(ms) {
    if (!ms && ms !== 0) return "-";
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}m ${seconds}s`;
  }

  function formatDate(value) {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString();
  }

  function updateFilter(key, value) {
    setPage(1);
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function clearFilters() {
    setPage(1);
    setSearch("");
    setFilters(DEFAULT_FILTERS);
  }

  function downloadCsv() {
    if (!results.length) return;
    const header = ["Student Name", "Student Email", "Roll Number", "Attempt ID", "Exam", "Status", "Score", "Time Taken", "Submitted At"];
    const rows = results.map((r) => [
      r.studentName || "Unknown",
      r.studentEmail || "",
      r.rollNumber || "",
      formatAttemptId(r.id),
      r.examTitle || r.examId || "",
      r.resultStatus || "",
      r.score ?? 0,
      formatDuration(r.timeTakenMs),
      formatDate(r.submittedAt)
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `results-page-${page}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <AdminShell title="Results">
      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="table-header admin-results-header">
          <div className="admin-results-title">
            <h3>Results</h3>
            <p className="muted">Latest submitted attempts appear first with search, filters, and pagination.</p>
          </div>
          <div className="row-actions admin-results-actions">
            <button className="ghost" onClick={clearFilters}>Clear Filters</button>
            <button className="ghost" onClick={downloadCsv} disabled={!results.length}>Download CSV</button>
          </div>
        </div>

        <div className="filter-row admin-results-filters">
          <div className="admin-results-toolbar">
            <div className="search-row admin-results-search">
              <input
                type="text"
                placeholder="Search by name, email, or roll no"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className="filter-controls admin-results-selects">
              <select value={filters.exam} onChange={(e) => updateFilter("exam", e.target.value)}>
                <option value="">All Exams</option>
                {examOptions.map((exam) => (
                  <option key={exam.id} value={exam.id}>{exam.title}</option>
                ))}
              </select>

              <select value={filters.status} onChange={(e) => updateFilter("status", e.target.value)}>
                <option value="">All Status</option>
                <option value="Pass">Pass</option>
                <option value="Fail">Fail</option>
              </select>
            </div>
          </div>

          <div className="admin-results-meta">
            <span className="pill-count">{total} results</span>
            <span className="muted">Showing 10 results per page</span>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Email</th>
                <th>Roll No</th>
                <th>Attempt ID</th>
                <th>Exam</th>
                <th>Status</th>
                <th>Score</th>
                <th>Time Taken</th>
                <th>Submitted At</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan="9" className="empty-cell">Loading results...</td>
                </tr>
              )}
              {!loading && results.length === 0 && (
                <tr>
                  <td colSpan="9" className="empty-cell">No results found for the current filters.</td>
                </tr>
              )}
              {!loading && results.map((r) => (
                <tr key={r.id}>
                  <td>{r.studentName || "Unknown"}</td>
                  <td>{r.studentEmail || "-"}</td>
                  <td>{r.rollNumber || "-"}</td>
                  <td className="mono">{formatAttemptId(r.id)}</td>
                  <td>{r.examTitle || r.examId}</td>
                  <td>
                    <span className={`result-badge ${(r.resultStatus || "").toLowerCase()}`}>
                      {r.resultStatus || "-"}
                    </span>
                  </td>
                  <td>{r.score ?? 0}</td>
                  <td>{formatDuration(r.timeTakenMs)}</td>
                  <td>{formatDate(r.submittedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="results-pagination">
          <span className="muted">Latest attempts first</span>
          <button className="ghost" disabled={page === 1 || loading} onClick={() => setPage((prev) => prev - 1)}>
            Prev
          </button>
          <span>Page {page} of {totalPages}</span>
          <button className="ghost" disabled={page === totalPages || loading} onClick={() => setPage((prev) => prev + 1)}>
            Next
          </button>
        </div>
      </div>
    </AdminShell>
  );
}
