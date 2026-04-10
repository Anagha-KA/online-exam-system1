import { useEffect, useMemo, useState } from "react";
import AdminShell from "../components/AdminShell";
import { apiClient, withAuth } from "../apiClient";
import { useAuth } from "../context/AuthContext";
import { DIFFICULTY_OPTIONS } from "./questionBankData";
import QuestionSelectorModal from "../components/QuestionSelectorModal";
import Dropdowns from "../components/Dropdowns";

function SurfaceCard({ className = "", children }) {
  return <section className={`create-exam-section ${className}`.trim()}>{children}</section>;
}

function SectionHeader({ title, description }) {
  return (
    <div className="section-head">
      <h4>{title}</h4>
      {description && <p className="muted">{description}</p>}
    </div>
  );
}

function InputField({ label, className = "", children }) {
  return (
    <div className={`field-block ${className}`.trim()}>
      <label>{label}</label>
      {children}
    </div>
  );
}

function SidebarPreview({
  mode,
  previewQuestions,
  selectedIds,
  totalSelectedMarks,
  selectedModuleNames,
  selectedTopicNames,
  counts,
  marksPerQuestion,
  randomizeQuestions
}) {
  const estimatedCount = mode === "auto"
    ? Number(counts.Easy || 0) + Number(counts.Medium || 0) + Number(counts.Hard || 0)
    : selectedIds.length;

  return (
    <div className="card compact-side-card create-exam-preview-card">
      <div className="compact-card-head">
        <div>
          <span className="eyebrow">Live Preview</span>
          <h3>Exam Preview</h3>
          <p className="muted">Track the current configuration before you save the exam.</p>
        </div>
      </div>

      <div className="preview-kpis">
        <div className="preview-kpi">
          <span>Total Questions</span>
          <strong>{mode === "auto" ? estimatedCount : selectedIds.length}</strong>
        </div>
        <div className="preview-kpi">
          <span>Total Marks</span>
          <strong>{mode === "auto" ? estimatedCount * Number(marksPerQuestion || 0) : totalSelectedMarks}</strong>
        </div>
      </div>

      <div className="preview-meta-block">
        <div className="preview-meta-title">Selected Modules</div>
        {selectedModuleNames.length ? (
          <div className="selection-chips">
            {selectedModuleNames.map((name) => (
              <span key={name} className="selection-chip selected-chip static-chip">{name}</span>
            ))}
          </div>
        ) : (
          <div className="selection-empty">Choose at least one module to build your exam.</div>
        )}
      </div>

      <div className="preview-meta-block">
        <div className="preview-meta-title">Topic Filter</div>
        {selectedTopicNames.length ? (
          <div className="selection-chips">
            {selectedTopicNames.map((name) => (
              <span key={name} className="selection-chip topic-selected-chip static-chip">{name}</span>
            ))}
          </div>
        ) : (
          <p className="muted compact-footnote">All questions from the selected modules are currently eligible.</p>
        )}
      </div>

      <div className="preview-meta-grid">
        <div className="preview-mini-card">
          <span>Mode</span>
          <strong>{mode === "auto" ? "Auto Generate" : "Manual Selection"}</strong>
        </div>
        <div className="preview-mini-card">
          <span>Randomize</span>
          <strong>{randomizeQuestions ? "Enabled" : "Disabled"}</strong>
        </div>
      </div>

      <div className="preview-meta-block">
        <div className="preview-meta-title">Question Snapshot</div>
        {previewQuestions.length === 0 ? (
          <div className="selection-empty">Generate a preview or manually select questions to see a live snapshot here.</div>
        ) : (
          <div className="compact-list">
            {previewQuestions.slice(0, 4).map((q) => (
              <div key={q.id} className="compact-item">
                <div className="compact-item-title">{q.text}</div>
                <div className="compact-item-meta">
                  <span>{q.subject}</span>
                  <span>{q.topic}</span>
                  <span>{q.difficulty}</span>
                </div>
              </div>
            ))}
            {previewQuestions.length > 4 && (
              <div className="muted compact-footnote">Showing 4 of {previewQuestions.length} preview questions.</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminCreateExam() {
  const { session } = useAuth();
  const token = session.token;
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [mode, setMode] = useState("auto");
  const [showSelector, setShowSelector] = useState(false);
  const [previewQuestions, setPreviewQuestions] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [modules, setModules] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loadingModules, setLoadingModules] = useState(false);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [examDraft, setExamDraft] = useState({
    examName: "",
    moduleIds: [],
    topicIds: [],
    durationMinutes: 30,
    startDate: "",
    endDate: "",
    marksPerQuestion: 1,
    randomizeQuestions: true,
    selectionRules: { counts: { Easy: 5, Medium: 3, Hard: 2 } }
  });

  const selectedModuleNames = useMemo(
    () => modules.filter((item) => examDraft.moduleIds.includes(item._id)).map((item) => item.name),
    [modules, examDraft.moduleIds]
  );

  const selectedTopicNames = useMemo(
    () => topics.filter((item) => examDraft.topicIds.includes(item._id)).map((item) => item.name),
    [topics, examDraft.topicIds]
  );

  const totalSelectedMarks = useMemo(
    () => previewQuestions.reduce((sum, q) => sum + (q.marks || 0), 0),
    [previewQuestions]
  );

  const totalSelectedQuestions = previewQuestions.length;

  useEffect(() => {
    if (mode === "manual" && selectedIds.length === 0) {
      setPreviewQuestions([]);
    }
  }, [mode, selectedIds]);

  useEffect(() => {
    setLoadingModules(true);
    apiClient
      .get("/modules", withAuth(token))
      .then((res) => setModules(res.data || []))
      .finally(() => setLoadingModules(false));
  }, []);

  useEffect(() => {
    if (!examDraft.moduleIds.length) {
      setTopics([]);
      return;
    }
    setLoadingTopics(true);
    apiClient
      .get("/topics", { ...withAuth(token), params: { moduleIds: examDraft.moduleIds.join(",") } })
      .then((res) => setTopics(res.data || []))
      .finally(() => setLoadingTopics(false));
  }, [examDraft.moduleIds]);

  async function generatePreview() {
    setError("");
    setSuccess("");
    if (!examDraft.moduleIds.length) {
      setError("Please select at least one module");
      return;
    }
    setLoadingPreview(true);
    try {
      const payload = {
        name: examDraft.examName,
        duration: Number(examDraft.durationMinutes),
        moduleIds: examDraft.moduleIds,
        topicIds: examDraft.topicIds,
        marksPerQuestion: Number(examDraft.marksPerQuestion || 1),
        randomizeQuestions: examDraft.randomizeQuestions,
        easyCount: Number(examDraft.selectionRules.counts.Easy || 0),
        mediumCount: Number(examDraft.selectionRules.counts.Medium || 0),
        hardCount: Number(examDraft.selectionRules.counts.Hard || 0),
        preview: true
      };
      const res = await apiClient.post("/exams/auto-generate", payload, withAuth(token));
      setPreviewQuestions(res.data.questions || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoadingPreview(false);
    }
  }

  async function saveAutoExam(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      if (!examDraft.examName.trim()) {
        setError("Exam name is required.");
        return;
      }
      if (!examDraft.durationMinutes || Number(examDraft.durationMinutes) <= 0) {
        setError("Duration must be greater than 0.");
        return;
      }
      if (!examDraft.moduleIds.length) {
        setError("Please select at least one module");
        return;
      }
      const payload = {
        name: examDraft.examName,
        duration: Number(examDraft.durationMinutes),
        moduleIds: examDraft.moduleIds,
        topicIds: examDraft.topicIds,
        marksPerQuestion: Number(examDraft.marksPerQuestion || 1),
        randomizeQuestions: examDraft.randomizeQuestions,
        easyCount: Number(examDraft.selectionRules.counts.Easy || 0),
        mediumCount: Number(examDraft.selectionRules.counts.Medium || 0),
        hardCount: Number(examDraft.selectionRules.counts.Hard || 0),
        startDate: examDraft.startDate || null,
        endDate: examDraft.endDate || null
      };
      await apiClient.post("/exams/auto-generate", payload, withAuth(token));
      setExamDraft({
        examName: "",
        moduleIds: [],
        topicIds: [],
        durationMinutes: 30,
        startDate: "",
        endDate: "",
        marksPerQuestion: 1,
        randomizeQuestions: true,
        selectionRules: { counts: { Easy: 5, Medium: 3, Hard: 2 } }
      });
      setPreviewQuestions([]);
      setSuccess("Exam created successfully.");
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    }
  }

  async function saveManualExam(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      if (!examDraft.examName.trim()) {
        setError("Exam name is required.");
        return;
      }
      if (!examDraft.durationMinutes || Number(examDraft.durationMinutes) <= 0) {
        setError("Duration must be greater than 0.");
        return;
      }
      if (!examDraft.moduleIds.length) {
        setError("Please select at least one module");
        return;
      }
      if (selectedIds.length === 0) {
        setError("Please select at least one question.");
        return;
      }
      const payload = {
        name: examDraft.examName,
        duration: Number(examDraft.durationMinutes),
        selectedQuestions: selectedIds,
        marksPerQuestion: Number(examDraft.marksPerQuestion || 1),
        randomizeQuestions: examDraft.randomizeQuestions,
        startDate: examDraft.startDate || null,
        endDate: examDraft.endDate || null
      };
      await apiClient.post("/exams/manual", payload, withAuth(token));
      setSelectedIds([]);
      setPreviewQuestions([]);
      setExamDraft({
        examName: "",
        moduleIds: [],
        topicIds: [],
        durationMinutes: 30,
        startDate: "",
        endDate: "",
        marksPerQuestion: 1,
        randomizeQuestions: true,
        selectionRules: { counts: { Easy: 5, Medium: 3, Hard: 2 } }
      });
      setSuccess("Exam created successfully.");
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    }
  }

  async function loadSelectedQuestions(ids) {
    if (!ids.length) {
      setPreviewQuestions([]);
      return;
    }
    const res = await apiClient.get("/questions", {
      ...withAuth(token),
      params: { ids: ids.join(",") }
    });
    setPreviewQuestions(res.data || []);
  }

  return (
    <AdminShell title="Create Exam">
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <div className="create-exam-container">
        <div className="create-exam-shell">
        <form className="card admin-form create-exam-form" onSubmit={mode === "auto" ? saveAutoExam : saveManualExam}>
          <SurfaceCard className="create-exam-header-card">
            <div className="create-exam-header">
            <div>
              <span className="eyebrow">Exam Builder</span>
              <h3>Create A Balanced Exam</h3>
              <p className="muted">Build auto-generated or manually curated exams with clearer module and topic controls.</p>
            </div>
            <div className="mode-toggle mode-toggle-modern">
              <label className={`mode-pill ${mode === "auto" ? "active" : ""}`}>
                <input type="radio" checked={mode === "auto"} onChange={() => setMode("auto")} />
                Auto Generate
              </label>
              <label className={`mode-pill ${mode === "manual" ? "active" : ""}`}>
                <input type="radio" checked={mode === "manual"} onChange={() => setMode("manual")} />
                Manual Selection
              </label>
            </div>
            </div>
          </SurfaceCard>

          <SurfaceCard>
            <SectionHeader
              title="Exam Details"
              description="Define the exam name, duration, and availability window."
            />
            <div className="create-exam-grid">
              <InputField label="Exam Name" className="field-span-2">
                <input
                  placeholder="Example: Mixed Assessment - Round 1"
                  value={examDraft.examName}
                  onChange={(e) => setExamDraft({ ...examDraft, examName: e.target.value })}
                />
              </InputField>
              <InputField label="Duration (minutes)">
                <input
                  type="number"
                  min="1"
                  placeholder="30"
                  value={examDraft.durationMinutes}
                  onChange={(e) => setExamDraft({ ...examDraft, durationMinutes: e.target.value })}
                />
              </InputField>
              <InputField label="Start Date">
                <input type="datetime-local" value={examDraft.startDate} onChange={(e) => setExamDraft({ ...examDraft, startDate: e.target.value })} />
              </InputField>
              <InputField label="End Date">
                <input type="datetime-local" value={examDraft.endDate} onChange={(e) => setExamDraft({ ...examDraft, endDate: e.target.value })} />
              </InputField>
            </div>
          </SurfaceCard>

          <SurfaceCard>
            <SectionHeader
              title="Module & Topic Selection"
              description="Select one or more modules to create a diverse and balanced exam. You can optionally filter by topics to refine your question set."
            />
            <Dropdowns
              modules={modules}
              topics={topics}
              moduleIds={examDraft.moduleIds}
              topicIds={examDraft.topicIds}
              loadingModules={loadingModules}
              loadingTopics={loadingTopics}
              onModulesChange={(values) => setExamDraft({ ...examDraft, moduleIds: values, topicIds: [] })}
              onTopicsChange={(values) => setExamDraft({ ...examDraft, topicIds: values })}
            />
          </SurfaceCard>

          <SurfaceCard>
            <SectionHeader
              title="Question Configuration"
              description="Tune the difficulty mix, marks, and how questions should be assembled."
            />
            <div className="create-exam-grid config-grid">
              <InputField label="Marks Per Question">
                <input
                  type="number"
                  min="1"
                  value={examDraft.marksPerQuestion}
                  onChange={(e) => setExamDraft({ ...examDraft, marksPerQuestion: e.target.value })}
                />
              </InputField>
              <div className="field-block">
                <label>Randomization</label>
                <button
                  type="button"
                  className={`toggle-chip ${examDraft.randomizeQuestions ? "active" : ""}`}
                  onClick={() => setExamDraft({ ...examDraft, randomizeQuestions: !examDraft.randomizeQuestions })}
                >
                  {examDraft.randomizeQuestions ? "Randomize Question Order" : "Keep Current Order"}
                </button>
              </div>
              <div className="field-block field-span-2">
                <label>Question Count By Difficulty</label>
                {mode === "auto" ? (
                  <div className="count-grid difficulty-grid">
                {DIFFICULTY_OPTIONS.map((level) => (
                  <div key={level} className={`count-field difficulty-card difficulty-${level.toLowerCase()}`}>
                    <label>
                      <span className="difficulty-dot" />
                      {level}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={examDraft.selectionRules.counts[level] ?? 0}
                      onChange={(e) => setExamDraft({
                        ...examDraft,
                        selectionRules: {
                          ...examDraft.selectionRules,
                          counts: { ...examDraft.selectionRules.counts, [level]: Number(e.target.value) }
                        }
                      })}
                    />
                  </div>
                ))}
                  </div>
                ) : (
                  <div className="selection-empty">
                    Manual mode lets the admin choose the exact questions instead of using difficulty counts.
                  </div>
                )}
              </div>
            </div>
          </SurfaceCard>

          <SurfaceCard>
            <SectionHeader
              title="Actions"
              description="Preview the generated set or hand-pick questions before saving the exam."
            />

            {mode === "auto" && (
              <div className="create-exam-actions">
                <button type="button" className="ghost action-button" onClick={generatePreview}>
                  {loadingPreview ? "Generating..." : "Generate Preview"}
                </button>
                <div className="action-summary">
                  <strong>{totalSelectedQuestions}</strong>
                  <span>Questions</span>
                  <strong>{totalSelectedMarks}</strong>
                  <span>Marks</span>
                </div>
              </div>
            )}

            {mode === "manual" && (
              <div className="create-exam-actions">
                <button type="button" className="ghost action-button" onClick={() => setShowSelector(true)}>
                  Select Questions
                </button>
                <div className="action-summary">
                  <strong>{selectedIds.length}</strong>
                  <span>Selected</span>
                  <strong>{totalSelectedMarks}</strong>
                  <span>Marks</span>
                </div>
              </div>
            )}

            <div className="create-exam-actions footer-actions">
              <button
                type="button"
                className="ghost action-button"
                onClick={() => {
                  setError("");
                  setSuccess("");
                  setSelectedIds([]);
                  setPreviewQuestions([]);
                  setExamDraft({
                    examName: "",
                    moduleIds: [],
                    topicIds: [],
                    durationMinutes: 30,
                    startDate: "",
                    endDate: "",
                    marksPerQuestion: 1,
                    randomizeQuestions: true,
                    selectionRules: { counts: { Easy: 5, Medium: 3, Hard: 2 } }
                  });
                }}
              >
                Reset
              </button>
              <button type="submit" className="submit-btn create-exam-submit">Save Exam</button>
            </div>
          </SurfaceCard>
        </form>

        <div className="create-exam-side">
          <SidebarPreview
            mode={mode}
            previewQuestions={previewQuestions}
            selectedIds={selectedIds}
            totalSelectedMarks={totalSelectedMarks}
            selectedModuleNames={selectedModuleNames}
            selectedTopicNames={selectedTopicNames}
            counts={examDraft.selectionRules.counts}
            marksPerQuestion={examDraft.marksPerQuestion}
            randomizeQuestions={examDraft.randomizeQuestions}
          />
        </div>
        </div>
      </div>

      <QuestionSelectorModal
        open={showSelector}
        token={token}
        moduleIds={examDraft.moduleIds}
        topicIds={examDraft.topicIds}
        selectedIds={selectedIds}
        onClose={() => setShowSelector(false)}
        onConfirm={(ids) => {
          setSelectedIds(ids);
          setShowSelector(false);
          loadSelectedQuestions(ids);
        }}
      />
    </AdminShell>
  );
}
