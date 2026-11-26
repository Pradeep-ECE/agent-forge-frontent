import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bot, FileText, Wrench, MessageSquare, ArrowRight, Plus } from "lucide-react";
import api from "../api/client";

export default function OverviewPage() {
  const [stats, setStats] = useState({ agents: [], documents: [], tools: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOverview() {
      try {
        const [agentsRes, docsRes, toolsRes] = await Promise.all([
          api.get("/agents"),
          api.get("/documents"),
          api.get("/tools"),
        ]);
        setStats({
          agents: agentsRes.data.data || [],
          documents: docsRes.data.data || [],
          tools: toolsRes.data.data || [],
        });
      } catch (err) {
        console.error("Failed to load overview:", err);
      } finally {
        setLoading(false);
      }
    }
    loadOverview();
  }, []);

  const cards = [
    {
      label: "Active Agents",
      value: stats.agents.filter((a) => a.isActive).length,
      total: `${stats.agents.length} total`,
      icon: Bot,
      color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
      to: "/agents",
    },
    {
      label: "Knowledge Documents",
      value: stats.documents.length,
      total: "Vector-indexed",
      icon: FileText,
      color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
      to: "/documents",
    },
    {
      label: "Available Tools",
      value: stats.tools.length,
      total: "Allowlisted runtime",
      icon: Wrench,
      color: "text-amber-400 bg-amber-500/10 border-amber-500/20",
      to: "/tools",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Workspace Overview</h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage your autonomous agents, knowledge bases, and tool connections.
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/agents"
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-lg transition"
          >
            <Plus className="w-4 h-4" /> New Agent
          </Link>
          <Link
            to="/playground"
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-medium rounded-lg transition"
          >
            <MessageSquare className="w-4 h-4" /> Open Playground
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {cards.map(({ label, value, total, icon: Icon, color, to }) => (
          <Link
            key={label}
            to={to}
            className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-5 transition group"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`p-2.5 rounded-lg border ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-slate-300 transition" />
            </div>
            <p className="text-3xl font-bold">{loading ? "—" : value}</p>
            <div className="flex items-center justify-between mt-1">
              <span className="text-sm text-slate-300 font-medium">{label}</span>
              <span className="text-xs text-slate-500">{total}</span>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Agents Quick List */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold">Recent Agents</h2>
          <Link to="/agents" className="text-xs text-indigo-400 hover:text-indigo-300">
            View all →
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-slate-400">Loading agents...</p>
        ) : stats.agents.length === 0 ? (
          <p className="text-sm text-slate-400">
            No agents yet. Click <span className="text-indigo-400">New Agent</span> to create your first one.
          </p>
        ) : (
          <div className="divide-y divide-slate-800">
            {stats.agents.slice(0, 5).map((agent) => (
              <div key={agent.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-100">{agent.name}</p>
                  <p className="text-xs text-slate-400 line-clamp-1">
                    {agent.description || agent.systemPrompt}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 font-mono">
                    {agent.model}
                  </span>
                  <Link
                    to={`/playground?agentId=${agent.id}`}
                    className="text-xs px-3 py-1.5 rounded-lg bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600/30 font-medium transition"
                  >
                    Chat
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}