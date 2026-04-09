export default function Dropdowns({
  modules,
  topics,
  moduleId,
  topicId,
  onModuleChange,
  onTopicChange,
  loadingModules,
  loadingTopics
}) {
  return (
    <div className="row-actions">
      <div>
        <label>Module</label>
        <select value={moduleId || ""} onChange={(e) => onModuleChange(e.target.value)}>
          <option value="">{loadingModules ? "Loading..." : "Select Module"}</option>
          {modules.map((m) => (
            <option key={m._id} value={m._id}>{m.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label>Topic</label>
        <select value={topicId || ""} onChange={(e) => onTopicChange(e.target.value)}>
          <option value="">{loadingTopics ? "Loading..." : "All Topics (Optional)"}</option>
          {topics.map((t) => (
            <option key={t._id} value={t._id}>{t.name}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
