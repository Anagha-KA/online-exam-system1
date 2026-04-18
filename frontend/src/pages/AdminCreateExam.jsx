import { useEffect, useMemo, useState } from "react";
import AdminShell from "../components/AdminShell";
import { apiClient, withAuth } from "../apiClient";
import { useAuth } from "../context/AuthContext";
import { DIFFICULTY_OPTIONS } from "./questionBankData";
import QuestionSelectorModal from "../components/QuestionSelectorModal";
import Dropdowns from "../components/Dropdowns";
import Modal from "../components/Modal";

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

export default function AdminCreateExam() {
  const { session } = useAuth();
  const token = session.token;
  const [error, setError] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showSelector, setShowSelector] = useState(false);
  const [previewQuestions, setPreviewQuestions] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [modules, setModules] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loadingModules, setLoadingModules] = useState(false);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [step, setStep] = useState(1);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [mode, setMode] = useState("auto");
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
  const estimatedCount = mode === "auto"
    ? Number(examDraft.selectionRules.counts.Easy || 0)
      + Number(examDraft.selectionRules.counts.Medium || 0)
      + Number(examDraft.selectionRules.counts.Hard || 0)
    : selectedIds.length;
  const estimatedMarks = mode === "auto"
    ? estimatedCount * Number(examDraft.marksPerQuestion || 0)
    : totalSelectedMarks;
  const isReadyToCreate = Boolean(
    examDraft.examName.trim()
    && Number(examDraft.durationMinutes) > 0
    && examDraft.moduleIds.length
    && (mode === "auto" ? estimatedCount > 0 : selectedIds.length > 0)
  );

  useEffect(() => {
    if (mode === "manual" && selectedIds.length === 0) {
      setPreviewQuestions([]);
    }
  }, [mode, selectedIds]);

  function updateExamDraft(patch) {
    setIsSubmitted(false);
    setExamDraft((prev) => ({ ...prev, ...patch }));
  }

  function updateSelectionCounts(level, value) {
    setIsSubmitted(false);
    setExamDraft((prev) => ({
      ...prev,
      selectionRules: {
        ...prev.selectionRules,
        counts: {
          ...prev.selectionRules.counts,
          [level]: Number(value)
        }
      }
    }));
  }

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

  async function handleGeneratePreview() {
    setError("");
    setIsSubmitted(false);
    if (!examDraft.moduleIds.length) {
      setError("Please select at least one module");
      return;
    }

    if (mode === "manual" && selectedIds.length === 0) {
      setError("Please select at least one question.");
      return;
    }

    setLoadingPreview(true);
    try {
      if (mode === "auto") {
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
        return;
      }

      const res = await apiClient.get("/questions", {
        ...withAuth(token),
        params: { ids: selectedIds.join(",") }
      });
      setPreviewQuestions(res.data || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoadingPreview(false);
    }
  }

  async function saveManualExam() {
    setError("");
    setIsSubmitted(false);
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
      setStep(1);
      setIsSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    }
  }

  async function createAutoExam() {
    setError("");
    setIsSubmitted(false);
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
      setSelectedIds([]);
      setStep(1);
      setIsSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    }
  }

  async function handleCreateExam() {
    if (mode === "auto") {
      await createAutoExam();
      return;
    }

    await saveManualExam();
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

  function validateStep(targetStep) {
    if (targetStep <= 1) return true;
    if (!examDraft.examName.trim()) {
      setError("Please add exam name first.");
      return false;
    }
    if (!examDraft.durationMinutes || Number(examDraft.durationMinutes) <= 0) {
      setError("Duration must be greater than 0.");
      return false;
    }
    if (targetStep >= 3 && !examDraft.moduleIds.length) {
      setError("Please select at least one module.");
      return false;
    }
    return true;
  }

  function goToStep(next) {
    setError("");
    setIsSubmitted(false);
    if (!validateStep(next)) return;
    setStep(Math.max(1, Math.min(4, next)));
  }

  function openPreviewModal() {
    setError("");
    setShowPreviewModal(true);
  }

  function resetBuilder() {
    setError("");
    setIsSubmitted(false);
    setSelectedIds([]);
    setPreviewQuestions([]);
    setStep(1);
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
  }

  return (
    <AdminShell title="Create Exam">
      {error && <div className="error">{error}</div>}
      {isSubmitted && <div className="success">Exam created successfully.</div>}

      <div className="create-exam-container">
        <div className="create-exam-shell">
        <form
          id="create-exam-form"
          className="card admin-form create-exam-form"
          onSubmit={(e) => e.preventDefault()}
        >
          <SurfaceCard className="create-exam-header-card">
            <div className="create-exam-header">
              <div>
                <span className="eyebrow">Exam Builder</span>
                <h3>Create A Balanced Exam</h3>
                <p className="muted">Create exams in a guided flow with less scrolling.</p>
              </div>
              <div className="mode-toggle mode-toggle-modern">
                <label className={`mode-pill ${mode === "auto" ? "active" : ""}`}>
                  <input type="radio" checked={mode === "auto"} onChange={() => {
                    setIsSubmitted(false);
                    setMode("auto");
                  }} />
                  Auto Generate
                </label>
                <label className={`mode-pill ${mode === "manual" ? "active" : ""}`}>
                  <input type="radio" checked={mode === "manual"} onChange={() => {
                    setIsSubmitted(false);
                    setMode("manual");
                  }} />
                  Manual Selection
                </label>
              </div>
            </div>
            <div className="create-stepper">
              {["Details", "Modules", "Settings", "Review"].map((label, idx) => {
                const n = idx + 1;
                return (
                  <button
                    key={label}
                    type="button"
                    className={`step-pill ${step === n ? "active" : ""} ${step > n ? "done" : ""}`}
                    onClick={() => goToStep(n)}
                  >
                    <span>{n}</span>{label}
                  </button>
                );
              })}
            </div>
          </SurfaceCard>

          {step === 1 && (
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
                  onChange={(e) => updateExamDraft({ examName: e.target.value })}
                />
              </InputField>
              <InputField label="Duration (minutes)">
                <input
                  type="number"
                  min="1"
                  placeholder="30"
                  value={examDraft.durationMinutes}
                  onChange={(e) => updateExamDraft({ durationMinutes: e.target.value })}
                />
              </InputField>
              <InputField label="Start Date">
                <input type="datetime-local" value={examDraft.startDate} onChange={(e) => updateExamDraft({ startDate: e.target.value })} />
              </InputField>
              <InputField label="End Date">
                <input type="datetime-local" value={examDraft.endDate} onChange={(e) => updateExamDraft({ endDate: e.target.value })} />
              </InputField>
              <div className="field-block field-span-2">
                <small className="muted">
                  Students get up to the configured duration, but the exam will auto-close at the selected end date if it comes first.
                </small>
              </div>
            </div>
          </SurfaceCard>
          )}

          {step === 2 && (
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
              onModulesChange={(values) => updateExamDraft({ moduleIds: values, topicIds: [] })}
              onTopicsChange={(values) => updateExamDraft({ topicIds: values })}
            />
          </SurfaceCard>
          )}

          {step === 3 && (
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
                  onChange={(e) => updateExamDraft({ marksPerQuestion: e.target.value })}
                />
              </InputField>
              <div className="field-block">
                <label>Randomization</label>
                <button
                  type="button"
                  className={`toggle-chip ${examDraft.randomizeQuestions ? "active" : ""}`}
                  onClick={() => updateExamDraft({ randomizeQuestions: !examDraft.randomizeQuestions })}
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
                      onChange={(e) => updateSelectionCounts(level, e.target.value)}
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
          )}

          {step === 4 && (
          <SurfaceCard>
            <SectionHeader
              title="Review & Create"
              description="Final check before creating the exam."
            />
            <div className="review-grid">
              <div className="review-item"><span>Name</span><strong>{examDraft.examName || "-"}</strong></div>
              <div className="review-item"><span>Duration</span><strong>{examDraft.durationMinutes || "-"} min</strong></div>
              <div className="review-item"><span>Modules</span><strong>{selectedModuleNames.length || 0}</strong></div>
              <div className="review-item"><span>Topics</span><strong>{selectedTopicNames.length || 0}</strong></div>
              <div className="review-item"><span>Mode</span><strong>{mode === "auto" ? "Auto Generate" : "Manual Selection"}</strong></div>
              <div className="review-item"><span>Estimated</span><strong>{estimatedCount} Q / {estimatedMarks} Marks</strong></div>
            </div>

            {mode === "auto" && (
              <div className="create-exam-actions">
                <button type="button" className="ghost action-button" onClick={handleGeneratePreview}>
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
                <div className="action-button-group">
                  <button type="button" className="ghost action-button" onClick={() => setShowSelector(true)}>
                    Select Questions
                  </button>
                  <button type="button" className="ghost action-button" onClick={handleGeneratePreview} disabled={!selectedIds.length || loadingPreview}>
                    {loadingPreview ? "Generating..." : "Generate Preview"}
                  </button>
                </div>
                <div className="action-summary">
                  <strong>{selectedIds.length}</strong>
                  <span>Selected</span>
                  <strong>{totalSelectedMarks}</strong>
                  <span>Marks</span>
                </div>
              </div>
            )}
          </SurfaceCard>
          )}

          <div className="create-exam-nav">
            <button type="button" className="ghost action-button" onClick={() => goToStep(step - 1)} disabled={step === 1}>
              Back
            </button>
            <div className="create-exam-nav-right">
              <span className="muted">Review all details before final submission in the last step.</span>
              <button type="button" className="ghost action-button" onClick={resetBuilder}>Reset</button>
              {step < 4 ? (
                <button type="button" className="action-button" onClick={() => goToStep(step + 1)}>Next</button>
              ) : (
                <button type="button" className="submit-btn create-exam-submit" onClick={handleCreateExam} disabled={!isReadyToCreate}>Create Exam</button>
              )}
            </div>
          </div>
        </form>
        </div>
      </div>

      <div className="create-summary-bar">
        <div><b>{estimatedCount}</b> Questions</div>
        <div><b>{examDraft.durationMinutes || 0}</b> min</div>
        <div><b>{mode === "auto" ? "Auto" : "Manual"}</b> Mode</div>
        <div><b>{isReadyToCreate ? "Ready" : "Incomplete"}</b></div>
        <button type="button" className="ghost" onClick={openPreviewModal} disabled={!previewQuestions.length}>Preview</button>
        <button type="button" className="submit-btn" onClick={handleCreateExam} disabled={!isReadyToCreate}>Create</button>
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
      <Modal open={showPreviewModal} title="Exam Preview" onClose={() => setShowPreviewModal(false)}>
        {!previewQuestions.length && (
          <div className="selection-empty">No preview questions available yet. Generate preview first.</div>
        )}
        {!!previewQuestions.length && (
          <div className="compact-list preview-question-list">
            {previewQuestions.map((q) => (
              <div key={q.id} className="compact-item">
                <div className="compact-item-title">{q.text}</div>
                <div className="compact-item-meta">
                  <span>{q.subject || "General"}</span>
                  <span>{q.topic || "Topic"}</span>
                  <span>{q.difficulty || "Level"}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </AdminShell>
  );
}
