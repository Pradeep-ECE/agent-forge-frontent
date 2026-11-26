import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bot,
  Plus,
  Trash2,
  Settings2,
  Wrench,
  FileText,
  MessageSquare,
  X,
  Check,
} from "lucide-react";
import api from "../api/client";

const DEFAULT_FORM = {
  name: "",
  description: "",
  systemPrompt: "You are a helpful, accurate enterprise AI assistant.",
  model: "gemini-2.5-flash",
  temperature: 0.3,
};

export default function AgentsPage() {
  const [agents, setAgents] = useState([]);
  const [allTools, setAllTools] = useState([]);
  const [allDocs, setAllDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Create / Edit Modal
  const [showForm, setShowForm] = useState(false);
  const [editingAgent, setEditingAgent] = useState(null);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Connections Drawer (Tools + Documents for selected agent)
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [linkedToolIds, setLinkedToolIds] = useState(new Set());
  const [linkedDocIds, setLinkedDocIds] = useState(new Set());
  const [busyId, setBusyId] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [agentsRes, toolsRes, docsRes] = await Promise.all([
        api.get("/agents"),
        api.get("/tools"),
        api.get("/documents"),
      ]);
      setAgents(agentsRes.data.data || []);
      setAllTools(toolsRes.data.data || []);
      setAllDocs(docsRes.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openCreate = () => {
    setEditingAgent(null);
    setForm(DEFAULT_FORM);
    setError("");
    setShowForm(true);
  };

  const openEdit = (agent) => {
    setEditingAgent(agent);
    setForm({
      name: agent.name,
      description: agent.description || "",
      systemPrompt: agent.systemPrompt,
      model: agent.model,
      temperature: Number(agent.temperature ?? 0.3),
    });
    setError("");
    setShowForm(true);
  };

  const handleSaveAgent = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        description: form.description.trim() || null,
        temperature: Number(form.temperature),
      };
      if (editingAgent) {
        await api.patch(`/agents/${editingAgent.id}`, payload);
      } else {
        await api.post("/agents", payload);
      }
      setShowForm(false);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save agent");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAgent = async (agentId) => {
    if (!window.confirm("Delete this agent permanently?")) return;
    try {
      await api.delete(`/agents/${agentId}`);
      if (selectedAgent?.id === agentId) setSelectedAgent(null);
      await loadAll();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete agent");
    }
  };

  const openConnections = async (agent) => {
    setSelectedAgent(agent);
    try {
      const [agentToolsRes, agentDocsRes] = await Promise.all([
        api.get(`/agents/${agent.id}/tools`),
        api.get(`/agents/${agent.id}/documents`),
      ]);
      const tIds = new Set(
        (agentToolsRes.data.data || []).map((t) => t.toolId || t.id)
      );
      const dIds = new Set(
        (agentDocsRes.data.data || []).map((d) => d.documentId || d.id)
      );
      setLinkedToolIds(tIds);
      setLinkedDocIds(dIds);
    } catch (err) {
      console.error("Failed to load connections:", err);
    }
  };

  const toggleTool = async (toolId) => {
    if (!selectedAgent) return;
    setBusyId(toolId);
    try {
      if (linkedToolIds.has(toolId)) {
        await api.delete(`/agents/${selectedAgent.id}/tools/${toolId}`);
        setLinkedToolIds((prev) => {
          const next = new Set(prev);
          next.delete(toolId);
          return next;
        });
      } else {
        await api.post(`/agents/${selectedAgent.id}/tools`, {
          toolId,
          isEnabled: true,
        });
        setLinkedToolIds((prev) => new Set(prev).add(toolId));
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update tool");
    } finally {
      setBusyId(null);
    }
  };

  const toggleDocument = async (documentId) => {
    if (!selectedAgent) return;
    setBusyId(documentId);
    try {
      if (linkedDocIds.has(documentId)) {
        await api.delete(`/agents/${selectedAgent.id}/documents/${documentId}`);
        setLinkedDocIds((prev) => {
          const next = new Set(prev);
          next.delete(documentId);
          return next;
        });
      } else {
        await api.post(`/agents/${selectedAgent.id}/documents`, { documentId });
        setLinkedDocIds((prev) => new Set(prev).add(documentId));
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update document link");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Agents</h1>
          <p className="text-sm text-slate-400 mt-1">
            Configure system prompts, connect tools, and scope knowledge base documents per agent.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-lg transition cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Create Agent
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-slate-400">Loading agents...</p>
      ) : agents.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center">
          <Bot className="w-10 h-10 text-indigo-400 mx-auto mb-3" />
          <h3 className="font-semibold">No agents created yet</h3>
          <p className="text-sm text-slate-400 mt-1 mb-4">
            Create your first AI agent and attach tools or PDFs to it.
          </p>
          <button
            onClick={openCreate}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-lg cursor-pointer"
          >
            Create First Agent
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {agents.map((agent) => (
            <div
              key={agent.id}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-base text-slate-100">{agent.name}</h3>
                    <span className="inline-block mt-1 text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-indigo-300">
                      {agent.model} · temp {agent.temperature}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEdit(agent)}
                      title="Edit Agent"
                      className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition cursor-pointer"
                    >
                      <Settings2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteAgent(agent.id)}
                      title="Delete Agent"
                      className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-400 mt-3 line-clamp-2">
                  {agent.description || agent.systemPrompt}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-800 flex items-center justify-between gap-2">
                <button
                  onClick={() => openConnections(agent)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition cursor-pointer"
                >
                  <Wrench className="w-3.5 h-3.5 text-amber-400" />
                  <FileText className="w-3.5 h-3.5 text-emerald-400" />
                  Configure Tools & Docs
                </button>

                <Link
                  to={`/playground?agentId=${agent.id}`}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white transition"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> Test Chat
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Agent Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">
                {editingAgent ? "Edit Agent" : "Create New Agent"}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSaveAgent} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Agent Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="HR & Policy Assistant"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Description</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Answers employee policy questions from linked PDFs"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Model</label>
                  <select
                    value={form.model}
                    onChange={(e) => setForm({ ...form, model: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm focus:outline-none focus:border-indigo-500"
                  >
                    <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                    <option value="gemini-2.5-pro">gemini-2.5-pro</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Temperature ({form.temperature})
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="2"
                    value={form.temperature}
                    onChange={(e) => setForm({ ...form, temperature: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">System Prompt</label>
                <textarea
                  rows={4}
                  required
                  value={form.systemPrompt}
                  onChange={(e) => setForm({ ...form, systemPrompt: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-sm text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white cursor-pointer"
                >
                  {saving ? "Saving..." : editingAgent ? "Save Changes" : "Create Agent"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tools & Documents Connection Modal */}
      {selectedAgent && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-6 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h2 className="text-lg font-bold">Configure: {selectedAgent.name}</h2>
                <p className="text-xs text-slate-400">
                  Toggle tools and knowledge base documents accessible to this agent.
                </p>
              </div>
              <button
                onClick={() => setSelectedAgent(null)}
                className="text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-5">
              {/* Tools Column */}
              <div>
                <h3 className="text-sm font-semibold flex items-center gap-2 mb-3 text-amber-400">
                  <Wrench className="w-4 h-4" /> Assigned Tools
                </h3>
                <div className="space-y-2">
                  {allTools.map((tool) => {
                    const active = linkedToolIds.has(tool.id);
                    return (
                      <button
                        key={tool.id}
                        disabled={busyId === tool.id}
                        onClick={() => toggleTool(tool.id)}
                        className={`w-full text-left p-3 rounded-xl border transition flex items-start justify-between gap-2 cursor-pointer ${
                          active
                            ? "bg-amber-500/10 border-amber-500/40 text-slate-100"
                            : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-semibold">{tool.displayName || tool.name}</p>
                          <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">
                            {tool.description}
                          </p>
                        </div>
                        <div
                          className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center shrink-0 ${
                            active ? "bg-amber-500 text-slate-950" : "border border-slate-700"
                          }`}
                        >
                          {active && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Documents Column */}
              <div>
                <h3 className="text-sm font-semibold flex items-center gap-2 mb-3 text-emerald-400">
                  <FileText className="w-4 h-4" /> Linked Knowledge Docs
                </h3>
                {allDocs.length === 0 ? (
                  <p className="text-xs text-slate-400 bg-slate-950 border border-slate-800 rounded-xl p-4">
                    No documents uploaded yet. Upload PDFs in the{" "}
                    <Link to="/documents" className="text-indigo-400 underline">
                      Knowledge Base
                    </Link>{" "}
                    tab first.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {allDocs.map((doc) => {
                      const active = linkedDocIds.has(doc.id);
                      return (
                        <button
                          key={doc.id}
                          disabled={busyId === doc.id}
                          onClick={() => toggleDocument(doc.id)}
                          className={`w-full text-left p-3 rounded-xl border transition flex items-start justify-between gap-2 cursor-pointer ${
                            active
                              ? "bg-emerald-500/10 border-emerald-500/40 text-slate-100"
                              : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
                          }`}
                        >
                          <div>
                            <p className="text-xs font-semibold">{doc.title}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {doc.sourceType?.toUpperCase()} · {doc.chunkCount} chunks
                            </p>
                          </div>
                          <div
                            className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center shrink-0 ${
                              active ? "bg-emerald-500 text-slate-950" : "border border-slate-700"
                            }`}
                          >
                            {active && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}