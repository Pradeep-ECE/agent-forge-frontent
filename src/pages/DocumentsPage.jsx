import { useEffect, useRef, useState } from "react";
import {
  FileText,
  Upload,
  Sparkles,
  Trash2,
  Search,
  FilePlus2,
  Loader2,
  Layers,
} from "lucide-react";
import api from "../api/client";
import { useUploadGuard } from "../context/UploadGuardContext";
import ConfirmModal from "../components/ConfirmModal";
import Toast from "../components/Toast";

export default function DocumentsPage() {
  const { startUploadGuard, stopUploadGuard } = useUploadGuard();

  const [documents, setDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);

  // Ingest Mode: "file" | "text"
  const [mode, setMode] = useState("file");
  const [selectedFile, setSelectedFile] = useState(null);
  const [title, setTitle] = useState("");
  const [rawContent, setRawContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Semantic Search Tester state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Custom Confirm Modal & Toast state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  const fileInputRef = useRef(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchDocuments = async () => {
    try {
      const res = await api.get("/documents");
      setDocuments(res.data.data || []);
    } catch (err) {
      showToast("Failed to load documents", "error");
    } finally {
      setLoadingDocs(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(file.name);
    }
  };

  const handleIngest = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (mode === "file" && !selectedFile) {
      showToast("Please select a PDF, DOCX, TXT, or MD file first", "error");
      return;
    }

    if (mode === "text" && (!title.trim() || !rawContent.trim())) {
      showToast("Title and content are required", "error");
      return;
    }

    const controller = new AbortController();
    setSubmitting(true);
    startUploadGuard(controller);

    try {
      if (mode === "file") {
        const formData = new FormData();
        formData.append("file", selectedFile);
        if (title.trim()) {
          formData.append("title", title.trim());
        }

        await api.post("/documents/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
          signal: controller.signal,
        });

        setSelectedFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
      } else {
        await api.post(
          "/documents",
          {
            title: title.trim(),
            content: rawContent.trim(),
          },
          { signal: controller.signal }
        );
        setRawContent("");
      }

      setTitle("");
      await fetchDocuments();
      showToast("Document uploaded and indexed with 768-dim embeddings!");
    } catch (err) {
      if (err.name === "CanceledError" || err.code === "ERR_CANCELED") {
        return;
      }
      showToast(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Failed to ingest document",
        "error"
      );
    } finally {
      setSubmitting(false);
      stopUploadGuard();
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim() || searching) return;

    setSearching(true);
    setHasSearched(true);
    try {
      const res = await api.post("/documents/search", {
        query: searchQuery.trim(),
        topK: 5,
      });
      setSearchResults(res.data.data || []);
    } catch (err) {
      showToast(
        err.response?.data?.message || "Semantic search failed",
        "error"
      );
    } finally {
      setSearching(false);
    }
  };

  const confirmDeleteDocument = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/documents/${deleteTarget.id}`);
      setDeleteTarget(null);
      await fetchDocuments();
      showToast("Document deleted");
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to delete document",
        "error"
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Knowledge Base</h1>
        <p className="text-sm text-slate-400 mt-1">
          Upload PDF, DOCX, TXT, or Markdown files to generate 768-dim Gemini embeddings for RAG.
        </p>
      </div>

      {/* Ingest Document Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2">
            <Upload className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-semibold">Ingest Document</h2>
          </div>

          <div className="inline-flex rounded-lg bg-slate-950 p-1 border border-slate-800">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setMode("file")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                mode === "file"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Upload File
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setMode("text")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                mode === "text"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Paste Text
            </button>
          </div>
        </div>

        <form onSubmit={handleIngest} className="space-y-4">
          {mode === "file" ? (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">
                Select File (.pdf, .docx, .txt, .md — Max 5 MB)
              </label>
              <div
                onClick={() => !submitting && fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center transition ${
                  submitting
                    ? "border-amber-500/40 bg-amber-500/5 cursor-not-allowed"
                    : "border-slate-800 hover:border-indigo-500/60 bg-slate-950/60 cursor-pointer"
                }`}
              >
                <FilePlus2 className="w-8 h-8 text-indigo-400 mx-auto mb-2" />
                {selectedFile ? (
                  <div>
                    <p className="text-sm font-semibold text-slate-100">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {(selectedFile.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-medium text-slate-200">
                      Click to choose a document
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Supports PDF, Word DOCX, Markdown, Plain Text
                    </p>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown"
                  onChange={handleFileChange}
                  disabled={submitting}
                  className="hidden"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">
                Document Text Content
              </label>
              <textarea
                rows={5}
                value={rawContent}
                onChange={(e) => setRawContent(e.target.value)}
                disabled={submitting}
                placeholder="Paste knowledge base text, SOPs, product documentation, or notes..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              {mode === "file" ? "Custom Title (Optional)" : "Document Title"}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={submitting}
              placeholder={
                mode === "file"
                  ? "Defaults to uploaded filename"
                  : "e.g., Engineering Onboarding Guide"
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Chunking & Generating 768-dim Embeddings...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                Upload & Index Document
              </>
            )}
          </button>
        </form>
      </div>

      {/* Semantic Vector Search Tester */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-5 h-5 text-indigo-400" />
          <h2 className="text-base font-semibold">Semantic Vector Search Tester</h2>
        </div>
        <p className="text-xs text-slate-400 mb-4">
          Test cosine similarity retrieval across your indexed workspace documents.
        </p>

        <form onSubmit={handleSearch} className="flex gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Ask a semantic search query to inspect top matching chunks..."
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={!searchQuery.trim() || searching}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-sm font-medium text-slate-100 flex items-center gap-2 transition cursor-pointer"
          >
            <Search className="w-4 h-4" />
            {searching ? "Searching..." : "Search"}
          </button>
        </form>

        {hasSearched && (
          <div className="mt-4 space-y-2.5">
            {searchResults.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                No matching chunks found above similarity threshold.
              </p>
            ) : (
              searchResults.map((chunk, idx) => (
                <div
                  key={chunk.id || idx}
                  className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-indigo-300">
                      {chunk.documentTitle || "Document Chunk"}
                    </span>
                    {typeof chunk.score === "number" && (
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                        score: {chunk.score.toFixed(3)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {chunk.content}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Indexed Documents List */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-semibold">
              Indexed Documents ({documents.length})
            </h2>
          </div>
        </div>

        {loadingDocs ? (
          <p className="text-xs text-slate-400">Loading documents...</p>
        ) : documents.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            No documents uploaded yet. Upload a file or paste text above to get started.
          </p>
        ) : (
          <div className="divide-y divide-slate-800">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="py-3.5 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-100 truncate">
                    {doc.title}
                  </p>
                  <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-500">
                    <span className="font-mono">{doc.id.slice(0, 8)}...</span>
                    {typeof doc.chunkCount === "number" && (
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <Layers className="w-3 h-3" /> {doc.chunkCount} chunks
                      </span>
                    )}
                    {doc.createdAt && (
                      <span>
                        {new Date(doc.createdAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setDeleteTarget(doc)}
                  title="Delete Document"
                  className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Custom Delete Modal & Toast */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Document?"
        message={`Permanently delete "${deleteTarget?.title}" and all its indexed vector chunks?`}
        confirmLabel="Delete Document"
        loading={deleting}
        onConfirm={confirmDeleteDocument}
        onCancel={() => setDeleteTarget(null)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}