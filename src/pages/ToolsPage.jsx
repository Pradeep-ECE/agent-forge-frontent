import { useEffect, useState } from "react";
import { Wrench, ShieldCheck, Bot, Check, Plus } from "lucide-react";
import api from "../api/client";

export default function ToolsPage() {
  const [tools, setTools] = useState([]);
  const [agents, setAgents] = useState([]);
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [assignedToolIds, setAssignedToolIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [busyToolId, setBusyToolId] = useState(null);

  useEffect(() => {
    async function init() {
      try {
        const [toolsRes, agentsRes] = await Promise.all([
          api.get("/tools"),
          api.get("/agents"),
        ]);
        const tList = toolsRes.data.data || [];
        const aList = agentsRes.data.data || [];
        setTools(tList);
        setAgents(aList);
        if (aList.length > 0) {
          setSelectedAgentId(aList[0].id);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (!selectedAgentId) return;
    api
      .get(`/agents/${selectedAgentId}/tools`)
      .then((res) => {
        const ids = new Set((res.data.data || []).map((t) => t.toolId || t.id));
        setAssignedToolIds(ids);
      })
      .catch(console.error);
  }, [selectedAgentId]);

  const handleToggleAssign = async (toolId) => {
    if (!selectedAgentId) return;
    setBusyToolId(toolId);
    try {
      if (assignedToolIds.has(toolId)) {
        await api.delete(`/agents/${selectedAgentId}/tools/${toolId}`);
        setAssignedToolIds((prev) => {
          const next = new Set(prev);
          next.delete(toolId);
          return next;
        });
      } else {
        await api.post(`/agents/${selectedAgentId}/tools`, {
          toolId,
          isEnabled: true,
        });
        setAssignedToolIds((prev) => new Set(prev).add(toolId));
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update tool assignment");
    } finally {
      setBusyToolId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tool Marketplace</h1>
          <p className="text-sm text-slate-400 mt-1">
            Allowlisted, schema-validated platform tools ready to attach to your agents.
          </p>
        </div>

        {agents.length > 0 && (
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl">
            <Bot className="w-4 h-4 text-indigo-400" />
            <span className="text-xs text-slate-400">Target Agent:</span>
            <select
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
              className="bg-transparent text-xs font-medium text-slate-100 focus:outline-none"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id} className="bg-slate-900">
                  {a.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-slate-400">Loading platform tools...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {tools.map((tool) => {
            const isConnected = assignedToolIds.has(tool.id);
            return (
              <div
                key={tool.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400">
                      <Wrench className="w-5 h-5" />
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                      <ShieldCheck className="w-3 h-3 text-emerald-400" />
                      {tool.category || "builtin"}
                    </span>
                  </div>

                  <h3 className="font-semibold text-base text-slate-100">
                    {tool.displayName || tool.name}
                  </h3>
                  <p className="text-[11px] font-mono text-indigo-400 mt-0.5">{tool.name}</p>
                  <p className="text-xs text-slate-400 mt-2.5 leading-relaxed">
                    {tool.description}
                  </p>
                </div>

                {selectedAgentId && (
                  <button
                    disabled={busyToolId === tool.id}
                    onClick={() => handleToggleAssign(tool.id)}
                    className={`mt-5 w-full py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      isConnected
                        ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25"
                        : "bg-indigo-600 hover:bg-indigo-500 text-white"
                    }`}
                  >
                    {isConnected ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Connected to Agent
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" /> Connect to Agent
                      </>
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}