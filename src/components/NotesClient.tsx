"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { 
  Plus, 
  Search, 
  Sparkles, 
  BrainCircuit, 
  Trash2, 
  Save, 
  Loader2, 
  BookOpen,
  ArrowRight,
  Layers,
  Paperclip,
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

interface Note {
  id: string;
  title: string;
  content: string;
  summary: string | null;
  createdAt: string;
}

interface NotesClientProps {
  initialNotes: Note[];
}

export default function NotesClient({ initialNotes }: NotesClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const noteIdParam = searchParams.get("id");

  const [notes, setNotes] = useState<Note[]>(initialNotes);
  const [activeNote, setActiveNote] = useState<Note | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Editor State
  const [editorTitle, setEditorTitle] = useState("");
  const [editorContent, setEditorContent] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false); // true = unsaved draft changes exist

  // AI Operations State
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [quizSuccessMessage, setQuizSuccessMessage] = useState("");
  const [isGeneratingCards, setIsGeneratingCards] = useState(false);
  const [cardsSuccessMessage, setCardsSuccessMessage] = useState("");
  const [isAddingSingleCard, setIsAddingSingleCard] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<{ concept: string; definition: string; suggestedQuiz: string; difficulty: string } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Debounced auto-save hook to save drafts inside localStorage.
  // This completely eliminates server load and Neon DB writes during active typing.
  useEffect(() => {
    if (!activeNote) return;

    const dbTitle = activeNote.title;
    const dbContent = activeNote.content;

    // If editor values match the clean DB state, clean up draft and set dirty to false
    if (editorTitle === dbTitle && editorContent === dbContent) {
      setIsDirty(false);
      localStorage.removeItem("note_draft_" + activeNote.id);
      return;
    }

    // Mark as dirty since draft differs from final cloud version
    setIsDirty(true);

    const delayDebounceFn = setTimeout(() => {
      const draftData = { title: editorTitle, content: editorContent };
      localStorage.setItem("note_draft_" + activeNote.id, JSON.stringify(draftData));
    }, 500); // 500ms fast debounce for local writing

    return () => clearTimeout(delayDebounceFn);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorTitle, editorContent, activeNote?.id]);

  // Only auto-select a note when a specific ?id= is in the URL (e.g. "Open Note" from dashboard).
  // Do NOT auto-select notes[0] on plain page load — that fires triggerAIAnalysis wastefully.
  useEffect(() => {
    if (noteIdParam) {
      const selected = notes.find(n => n.id === noteIdParam);
      if (selected) selectNote(selected);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noteIdParam]);



  const triggerAIAnalysis = async (noteId: string) => {
    setIsAnalyzing(true);
    try {
      const res = await fetch("/api/notes/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noteId }),
      });
      const data = await res.json();
      if (res.ok) {
        setAiAnalysis(data);
      }
    } catch (err) {
      console.error("Failed to fetch AI analysis:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Attachment & File Upload States
  const [attachments, setAttachments] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragActive, setIsDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const pollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearAttachmentPolling = () => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearAttachmentPolling();
    };
  }, []);

  const fetchAttachments = async (noteId: string) => {
    try {
      const res = await fetch(`/api/notes/${noteId}/attachments`);
      if (res.ok) {
        const data = await res.json();
        setAttachments(data);

        const hasPendingOrProcessing = data.some(
          (att: any) => att.status === "PENDING" || att.status === "PROCESSING"
        );

        if (hasPendingOrProcessing) {
          clearAttachmentPolling();
          pollingIntervalRef.current = setInterval(async () => {
            try {
              const pollRes = await fetch(`/api/notes/${noteId}/attachments`);
              if (!pollRes.ok) return;

              const pollData = await pollRes.json();
              setAttachments(pollData);

              const stillPendingOrProcessing = pollData.some(
                (att: any) => att.status === "PENDING" || att.status === "PROCESSING"
              );

              if (!stillPendingOrProcessing) {
                clearAttachmentPolling();

                if (pollData.some((att: any) => att.status === "COMPLETED")) {
                  const notesRes = await fetch("/api/notes");
                  if (notesRes.ok) {
                    const notesData = await notesRes.json();
                    setNotes(notesData);
                    const updatedNote = notesData.find((n: any) => n.id === noteId);
                    if (updatedNote) {
                      setActiveNote(updatedNote);
                      setEditorTitle(updatedNote.title);
                      setEditorContent(updatedNote.content);
                    }
                  }
                }
                return;
              }
            } catch (err) {
              clearAttachmentPolling();
            }
          }, 2500);
        } else {
          clearAttachmentPolling();
        }
      }
    } catch (err) {
      console.error("Failed to fetch attachments:", err);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await uploadFileDirect(e.dataTransfer.files[0]);
    }
  };

  const uploadFileDirect = async (file: File) => {
    if (!activeNote) return;
    
    // File validation: PDF <= 10MB, Images <= 4MB
    if (file.type === "application/pdf" && file.size > 10 * 1024 * 1024) {
      alert("PDF size exceeds 10MB limit.");
      return;
    }
    if (file.type.startsWith("image/") && file.size > 4 * 1024 * 1024) {
      alert("Image size exceeds 4MB limit.");
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("noteId", activeNote.id);

    try {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/notes/upload-attachment", true);

      // Track upload progress
      xhr.upload.addEventListener("progress", (e) => {
        if (e.lengthComputable) {
          const percent = Math.round((e.loaded / e.total) * 100);
          setUploadProgress(percent);
        }
      });

      xhr.onload = async () => {
        setUploadProgress(null);
        if (xhr.status >= 200 && xhr.status < 300) {
          const data = JSON.parse(xhr.responseText);
          setAttachments(prev => [data.attachment, ...prev]);

          // Trigger background processing pipeline
          fetch("/api/notes/process-attachment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ attachmentId: data.attachment.id, noteId: activeNote.id }),
          });

          // Start polling status for this note
          fetchAttachments(activeNote.id);
        } else {
          alert("File upload failed.");
        }
        setIsUploading(false);
      };

      xhr.onerror = () => {
        setUploadProgress(null);
        setIsUploading(false);
        alert("Upload error occurred.");
      };

      xhr.send(formData);
    } catch (err) {
      console.error("Upload error:", err);
      setUploadProgress(null);
      setIsUploading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!activeNote || !e.target.files || e.target.files.length === 0) return;
    await uploadFileDirect(e.target.files[0]);
  };

  const handleDeleteAttachment = async (attachmentId: string) => {
    if (!activeNote) return;
    const confirmDelete = confirm("Are you sure you want to delete this attachment? This will also remove the extracted content from your notes.");
    if (!confirmDelete) return;

    try {
      const res = await fetch("/api/notes/delete-attachment", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attachmentId }),
      });

      if (res.ok) {
        // Update local attachments state
        setAttachments(prev => prev.filter(att => att.id !== attachmentId));
        
        // Refresh note text in editor to pull updated stripped content
        const notesRes = await fetch("/api/notes");
        if (notesRes.ok) {
          const notesData = await notesRes.json();
          setNotes(notesData);
          const updatedNote = notesData.find((n: any) => n.id === activeNote.id);
          if (updatedNote) {
            setActiveNote(updatedNote);
            setEditorTitle(updatedNote.title);
            setEditorContent(updatedNote.content);
          }
        }
      } else {
        alert("Failed to delete attachment.");
      }
    } catch (err) {
      console.error("Delete attachment error:", err);
    }
  };

  const selectNote = (note: Note) => {
    setActiveNote(note);
    setQuizSuccessMessage("");
    setAttachments([]); // reset attachments on switch

    // Fetch this note's attachments
    fetchAttachments(note.id);

    // Check if there is a local draft saved in the browser
    const localDraft = typeof window !== "undefined" ? localStorage.getItem("note_draft_" + note.id) : null;
    if (localDraft) {
      try {
        const draft = JSON.parse(localDraft);
        setEditorTitle(draft.title);
        setEditorContent(draft.content);
        setIsDirty(true); // draft active — unsynced with AI
      } catch (err) {
        setEditorTitle(note.title);
        setEditorContent(note.content);
        setIsDirty(false);
      }
    } else {
      setEditorTitle(note.title);
      setEditorContent(note.content);
      setIsDirty(false);
    }
  };

  const handleCreateNote = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "New Concept", content: "" }),
      });
      const newNote = await res.json();
      if (res.ok) {
        setNotes(prev => [newNote, ...prev]);
        selectNote(newNote);
        router.push(`/dashboard/notes?id=${newNote.id}`);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const saveNoteOnly = async () => {
    if (!activeNote) return null;

    const res = await fetch(`/api/notes/${activeNote.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: editorTitle, content: editorContent }),
    });

    const updated = await res.json();
    if (!res.ok) {
      return null;
    }

    setNotes(prev => prev.map(n => n.id === updated.id ? updated : n));
    setActiveNote(updated);
    setIsDirty(false);
    localStorage.removeItem("note_draft_" + updated.id);

    return updated;
  };

  const handleSaveNote = async () => {
    if (!activeNote) return;
    setIsSaving(true);
    try {
      await saveNoteOnly();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteNote = async (id: string) => {
    if (!confirm("Are you sure you want to delete this workspace?")) return;

    try {
      const res = await fetch(`/api/notes/${id}`, { method: "DELETE" });
      if (res.ok) {
        localStorage.removeItem("note_draft_" + id); // delete draft on note deletion
        const remaining = notes.filter(n => n.id !== id);
        setNotes(remaining);
        if (activeNote?.id === id) {
          if (remaining.length > 0) {
            selectNote(remaining[0]);
            router.push(`/dashboard/notes?id=${remaining[0].id}`);
          } else {
            setActiveNote(null);
            router.push("/dashboard/notes");
          }
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAISummarize = async () => {
    if (!activeNote) return;
    setIsSummarizing(true);
    const updated = await saveNoteOnly();
    if (!updated) {
      setIsSummarizing(false);
      return;
    }

    try {
      const res = await fetch("/api/notes/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noteId: updated.id }),
      });
      const updatedNote = await res.json();
      if (res.ok) {
        setNotes(prev => prev.map(n => n.id === updatedNote.id ? updatedNote : n));
        setActiveNote(updatedNote);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleAIGenerateQuiz = async () => {
    if (!activeNote || isGeneratingQuiz) return;

    const generationId = crypto.randomUUID();
    setIsGeneratingQuiz(true);
    setQuizSuccessMessage("");

    try {
      if (isDirty) {
        await saveNoteOnly();
      }

      const res = await fetch("/api/quiz/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noteId: activeNote.id, generationId }),
      });
      const quiz = await res.json();
      if (res.ok) {
        setQuizSuccessMessage(`Quiz "${quiz.title}" successfully compiled!`);
      } else {
        alert("Could not generate quiz. Make sure note contains text.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const handleAIGenerateFlashcards = async () => {
    if (!activeNote) return;
    setIsGeneratingCards(true);
    setCardsSuccessMessage("");
    await handleSaveNote();

    try {
      const res = await fetch("/api/flashcards/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noteId: activeNote.id }),
      });
      const data = await res.json();
      if (res.ok) {
        setCardsSuccessMessage(`Successfully generated ${data.count} active recall flashcards!`);
      } else {
        alert("Could not generate flashcards. Make sure the note content is descriptive.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingCards(false);
    }
  };

  const handleAddSingleCard = async () => {
    if (!activeNote || !aiAnalysis) return;
    setIsAddingSingleCard(true);
    try {
      const res = await fetch("/api/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          front: aiAnalysis.concept,
          back: aiAnalysis.definition,
          noteId: activeNote.id
        }),
      });
      if (res.ok) {
        setCardsSuccessMessage(`Concept card on "${aiAnalysis.concept}" successfully added to your deck!`);
        setTimeout(() => setCardsSuccessMessage(""), 4000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAddingSingleCard(false);
    }
  };

  const filteredNotes = notes.filter(note => 
    note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    note.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="h-[calc(100vh-140px)] flex flex-col md:flex-row gap-6 overflow-hidden">
      {/* LEFT PANEL: Note List */}
      <div className="w-full md:w-80 flex flex-col shrink-0 glass-panel rounded-2xl border border-slate-200 dark:border-zinc-800/60 p-4 overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900 dark:text-white text-base">My Workspace</h2>
          <button 
            onClick={handleCreateNote}
            className="p-2 bg-gradient-to-tr from-brand-pink to-brand-teal text-white rounded-xl hover:opacity-90 active:scale-95 transition cursor-pointer"
          >
            <Plus size={16} />
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 dark:text-zinc-500">
            <Search size={14} />
          </span>
          <input
            type="text"
            placeholder="Search notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none focus:border-primary transition"
          />
        </div>

        {/* Notes Items List */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {filteredNotes.length > 0 ? (
            filteredNotes.map(note => (
              <div 
                key={note.id}
                onClick={() => selectNote(note)}
                className={`
                  p-3 rounded-xl border transition-all duration-200 cursor-pointer flex items-center justify-between group
                  ${activeNote?.id === note.id 
                    ? "bg-primary/10 dark:bg-primary/20 border-primary/20 text-primary dark:text-white" 
                    : "bg-transparent border-transparent text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5"}
                `}
              >
                <div className="overflow-hidden mr-2">
                  <p className="text-xs font-semibold truncate">{note.title}</p>
                  <p className="text-[10px] text-slate-550 dark:text-zinc-400 truncate mt-1">
                    {note.content || "Empty Note"}
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteNote(note.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-xs text-slate-500 dark:text-zinc-550">
              No notes found.
            </div>
          )}
        </div>
      </div>

      {/* MIDDLE & RIGHT PANEL: Editor & AI Toolbox */}
      {activeNote ? (
        <div className="flex-1 flex flex-col lg:flex-row gap-6 overflow-hidden">
          {/* Note Editor */}
          <div className="flex-1 flex flex-col glass-panel rounded-2xl border border-slate-200 dark:border-zinc-800/60 p-5 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-900 pb-3 mb-4 shrink-0">
              <div className="flex flex-col flex-1 mr-4 overflow-hidden">
                <input
                  type="text"
                  value={editorTitle}
                  onChange={(e) => {
                    setEditorTitle(e.target.value);
                    setIsDirty(true);
                  }}
                  className="bg-transparent text-lg font-bold text-slate-900 dark:text-white border-b border-transparent focus:border-slate-200 dark:focus:border-zinc-800 focus:outline-none py-1 w-full"
                />
                {isDirty && (
                  <span className="text-[10px] text-slate-400 dark:text-zinc-550 font-semibold mt-0.5 select-none animate-pulse">
                    Saved as local draft
                  </span>
                )}
              </div>
              <button
                onClick={handleSaveNote}
                disabled={isSaving}
                className="px-3.5 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white hover:border-slate-350 dark:hover:border-zinc-700 flex items-center space-x-1.5 transition active:scale-95 cursor-pointer shrink-0"
              >
                {isSaving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                <span>Save</span>
              </button>
            </div>

            <textarea
              value={editorContent}
              onChange={(e) => {
                setEditorContent(e.target.value);
                setIsDirty(true);
              }}
              placeholder="Start drafting your study guide, textbook concepts, or reminders..."
              className="flex-1 w-full bg-transparent text-sm text-slate-800 dark:text-zinc-200 leading-relaxed resize-none focus:outline-none pr-1"
            />

            {/* Attachment Section */}
            <div 
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`mt-4 pt-4 border-t border-slate-100 dark:border-zinc-900 shrink-0 relative transition duration-200 rounded-xl p-2 ${
                isDragActive 
                  ? "bg-secondary/5 border-2 border-dashed border-secondary dark:border-brand-teal" 
                  : "border-transparent"
              }`}
            >
              {isDragActive && (
                <div className="absolute inset-0 bg-secondary/10 dark:bg-brand-teal/5 flex items-center justify-center pointer-events-none rounded-xl z-20 backdrop-blur-[1px]">
                  <p className="text-xs font-bold text-secondary dark:text-brand-teal animate-pulse">
                    Drop file here to upload to Synapto AI...
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider flex items-center space-x-1.5">
                  <Paperclip size={12} />
                  <span>Attachments ({attachments.length})</span>
                </span>
                
                <div className="flex space-x-2">
                  {/* File Upload Button */}
                  <label className={`
                    px-2.5 py-1.5 rounded-lg text-[10px] font-bold flex items-center space-x-1 transition cursor-pointer active:scale-95 select-none
                    bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300
                    hover:text-slate-950 dark:hover:text-white hover:border-slate-350 dark:hover:border-zinc-700
                    ${isUploading ? "opacity-50 pointer-events-none" : ""}
                  `}>
                    <UploadCloud size={11} className="text-secondary dark:text-brand-teal" />
                    <span>Attach Doc</span>
                    <input
                      type="file"
                      accept="application/pdf,image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>

                  {/* Image-Only Upload Button */}
                  <label className={`
                    px-2.5 py-1.5 rounded-lg text-[10px] font-bold flex items-center space-x-1 transition cursor-pointer active:scale-95 select-none
                    bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300
                    hover:text-slate-950 dark:hover:text-white hover:border-slate-350 dark:hover:border-zinc-700
                    ${isUploading ? "opacity-50 pointer-events-none" : ""}
                  `}>
                    <UploadCloud size={11} className="text-pink-500" />
                    <span>Attach Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Upload Progress Bar */}
              {uploadProgress !== null && (
                <div className="mb-3 p-2 bg-slate-100/50 dark:bg-zinc-950/40 rounded-lg space-y-1.5">
                  <div className="flex justify-between text-[9px] font-bold text-slate-500 dark:text-zinc-400">
                    <span>Uploading attachment...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-zinc-800 rounded-full h-1 overflow-hidden">
                    <div 
                      className="bg-gradient-to-r from-brand-pink to-brand-teal h-full transition-all duration-150" 
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Attachments List */}
              {attachments.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[190px] overflow-y-auto pr-1">
                  {attachments.map((file) => {
                    const isImg = file.mimeType.startsWith("image/");
                    
                    return (
                      <div 
                        key={file.id} 
                        className="p-2.5 rounded-xl border border-slate-150 dark:border-zinc-800/80 bg-slate-50/50 dark:bg-zinc-950/20 flex flex-col gap-2 text-xs overflow-hidden"
                      >
                        <div className="flex items-center justify-between space-x-2.5 min-w-0">
                          <div className="flex items-center space-x-2 min-w-0 flex-1">
                            <FileText size={14} className={isImg ? "text-pink-500 shrink-0" : "text-red-500 shrink-0"} />
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-slate-750 dark:text-zinc-250 truncate text-[11px]">{file.fileName}</p>
                              <p className="text-[9px] text-slate-400 dark:text-zinc-500">{(file.size / 1024).toFixed(0)} KB</p>
                            </div>
                          </div>

                          {/* Status indicator & Delete action */}
                          <div className="shrink-0 flex items-center space-x-2">
                            {file.status === "PENDING" || file.status === "PROCESSING" ? (
                              <div className="flex items-center space-x-1 text-secondary dark:text-brand-teal text-[9px] font-bold">
                                <Loader2 size={10} className="animate-spin" />
                                <span>AI Processing...</span>
                              </div>
                            ) : file.status === "FAILED" ? (
                              <div className="flex items-center space-x-0.5 text-rose-500 text-[9px] font-bold">
                                <AlertCircle size={10} />
                                <span>Failed</span>
                              </div>
                            ) : (
                              <div className="flex items-center space-x-0.5 text-emerald-500 text-[9px] font-bold">
                                <CheckCircle2 size={10} />
                                <span>Merged</span>
                              </div>
                            )}

                            <button
                              onClick={() => handleDeleteAttachment(file.id)}
                              className="p-1 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded-md text-slate-400 hover:text-rose-500 transition duration-150 cursor-pointer"
                              title="Delete attachment"
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        </div>

                        {/* Image Preview Thumbnail */}
                        {isImg && (
                          <div className="relative h-20 w-full rounded-lg overflow-hidden border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-900 flex items-center justify-center group shrink-0">
                            <img src={file.url} alt={file.fileName} className="h-full w-full object-cover group-hover:scale-105 transition duration-300" />
                            <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition duration-200">
                              <a href={file.url} target="_blank" rel="noopener noreferrer" className="px-2 py-1 bg-white text-slate-900 rounded text-[9px] font-bold shadow hover:bg-slate-50">
                                View Full
                              </a>
                            </div>
                          </div>
                        )}

                        {/* PDF Download Button */}
                        {!isImg && (
                          <a 
                            href={file.url} 
                            download={file.fileName} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="w-full py-1.5 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 rounded-lg text-[9px] font-bold text-center text-slate-650 dark:text-zinc-350 block transition shrink-0"
                          >
                            Download PDF
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="border border-dashed border-slate-200 dark:border-zinc-800 rounded-xl p-5 text-center text-slate-400 dark:text-zinc-555">
                  <p className="text-[11px] font-medium leading-relaxed">No files attached yet.</p>
                  <p className="text-[9px] mt-0.5 opacity-80">Upload textbook PDFs or diagrams to parse and merge concepts.</p>
                </div>
              )}
            </div>
          </div>

          {/* AI Tools Panel */}
          <div className="w-full lg:w-80 flex flex-col shrink-0 glass-panel rounded-2xl border border-slate-200 dark:border-zinc-800/60 p-5 overflow-y-auto">
            <h3 className="font-bold text-slate-900 dark:text-white text-sm mb-4 flex items-center space-x-2">
              <Sparkles size={16} className="text-secondary dark:text-brand-teal" />
              <span>Synapto AI Toolbox</span>
            </h3>

            <div className="space-y-4">
              {isDirty && (
                <div className="p-3 text-[11px] bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 rounded-xl leading-relaxed space-y-1">
                  <p className="font-semibold">⚠️ Unsaved Draft Changes</p>
                  <p className="opacity-90">Please click the "Save" button above to sync with AI and unlock these features.</p>
                </div>
              )}

              {/* Summarize Action */}
              <button
                onClick={handleAISummarize}
                disabled={isDirty || isSummarizing || !editorContent.trim()}
                className="w-full py-3 bg-gradient-to-r from-brand-pink to-brand-teal hover:opacity-95 text-white rounded-xl text-xs font-bold shadow-lg shadow-primary/10 flex items-center justify-center space-x-2 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSummarizing ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Synthesizing...</span>
                  </>
                ) : (
                  <>
                    <BookOpen size={14} />
                    <span>AI Summarize Note</span>
                  </>
                )}
              </button>

              {/* Generate Quiz Action */}
              <button
                onClick={handleAIGenerateQuiz}
                disabled={isDirty || isGeneratingQuiz || !editorContent.trim()}
                className="w-full py-3 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-850 border border-slate-200 dark:border-zinc-800 hover:border-slate-350 dark:hover:border-zinc-700 text-slate-800 dark:text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isGeneratingQuiz ? (
                  <>
                    <Loader2 size={14} className="animate-spin text-secondary dark:text-brand-teal" />
                    <span>Compiling Quiz...</span>
                  </>
                ) : (
                  <>
                    <BrainCircuit size={14} className="text-secondary dark:text-brand-teal" />
                    <span>Generate AI Quiz</span>
                  </>
                )}
              </button>

              {/* Generate Flashcards Action */}
              <button
                onClick={handleAIGenerateFlashcards}
                disabled={isDirty || isGeneratingCards || !editorContent.trim()}
                className="w-full py-3 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-850 border border-slate-200 dark:border-zinc-800 hover:border-slate-350 dark:hover:border-zinc-700 text-slate-800 dark:text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isGeneratingCards ? (
                  <>
                    <Loader2 size={14} className="animate-spin text-secondary dark:text-brand-teal" />
                    <span>Generating Cards...</span>
                  </>
                ) : (
                  <>
                    <Layers size={14} className="text-secondary dark:text-brand-teal" />
                    <span>Generate AI Flashcards</span>
                  </>
                )}
              </button>

              {/* Notifications / Success */}
              {quizSuccessMessage && (
                <div className="p-3 text-xs bg-secondary/10 border border-secondary/20 text-secondary dark:text-brand-teal rounded-xl space-y-2">
                  <p className="font-medium">{quizSuccessMessage}</p>
                  <Link 
                    href="/dashboard/quiz"
                    className="flex items-center space-x-1 font-bold text-slate-800 dark:text-white hover:underline mt-1"
                  >
                    <span>Go to Quizzes</span>
                    <ArrowRight size={12} />
                  </Link>
                </div>
              )}

              {cardsSuccessMessage && (
                <div className="p-3 text-xs bg-secondary/10 border border-secondary/20 text-secondary dark:text-brand-teal rounded-xl space-y-2">
                  <p className="font-medium">{cardsSuccessMessage}</p>
                  <Link 
                    href="/dashboard/flashcards"
                    className="flex items-center space-x-1 font-bold text-slate-800 dark:text-white hover:underline mt-1"
                  >
                    <span>View Card Deck</span>
                    <ArrowRight size={12} />
                  </Link>
                </div>
              )}

              {/* Summary Display Box */}
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-zinc-900 space-y-3">
                <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Concept Summary</p>
                <div className="p-4 rounded-xl bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800/60 text-xs text-slate-700 dark:text-zinc-300 min-h-[120px] max-h-[220px] overflow-y-auto whitespace-pre-wrap leading-relaxed">
                  {activeNote.summary && activeNote.summary !== "__analyzed__" ? (
                    activeNote.summary
                  ) : (
                    <span className="text-slate-400 dark:text-zinc-400 italic block text-center mt-8">
                      No summary generated. Click the button above to synthesize.
                    </span>
                  )}
                </div>
              </div>

              {/* Real-time AI Analysis Card */}
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-zinc-900 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs uppercase font-extrabold tracking-wider text-slate-900 dark:text-white flex items-center space-x-1.5">
                    <Sparkles size={13} className="text-primary dark:text-brand-pink animate-pulse" />
                    <span>AI Analysis</span>
                  </h4>
                  <span className="text-[9px] uppercase px-1.5 py-0.5 bg-red-500/10 text-red-500 border border-red-500/20 rounded font-black tracking-widest animate-pulse">Live</span>
                </div>

                <div className="glass-panel p-4 rounded-xl border border-slate-200/80 dark:border-zinc-800/80 bg-slate-50/50 dark:bg-zinc-950/20 space-y-3.5">
                  {isAnalyzing ? (
                    <div className="flex flex-col items-center justify-center py-6 space-y-2">
                      <Loader2 className="animate-spin text-secondary dark:text-brand-teal" size={16} />
                      <p className="text-[10px] text-slate-400 dark:text-zinc-500 font-bold uppercase tracking-wider">Analyzing study guide...</p>
                    </div>
                  ) : aiAnalysis ? (
                    <>
                      {/* Key Concept Extract */}
                      <div className="space-y-1">
                        <span className="text-[9px] uppercase font-bold text-slate-500 dark:text-zinc-450 tracking-wider">Key Concept</span>
                        <p className="text-xs font-black text-slate-900 dark:text-white">{aiAnalysis.concept}</p>
                        <p className="text-[11px] text-slate-600 dark:text-zinc-400 leading-relaxed">
                          {aiAnalysis.definition}
                        </p>
                      </div>

                      {/* Suggested Quiz Question */}
                      <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-zinc-900/50">
                        <span className="text-[9px] uppercase font-bold text-slate-500 dark:text-zinc-450 tracking-wider">Suggested Quiz</span>
                        <p className="text-[11px] text-slate-800 dark:text-zinc-200 italic leading-relaxed">
                          "{aiAnalysis.suggestedQuiz}"
                        </p>
                      </div>

                      {/* Flashcard Builder / Add to Deck */}
                      <div className="pt-2 border-t border-slate-100 dark:border-zinc-900/50 space-y-2">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-semibold text-slate-600 dark:text-zinc-400">Difficulty</span>
                          <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-rose-500/10 text-rose-500 border border-rose-500/20">{aiAnalysis.difficulty}</span>
                        </div>
                        <button 
                          onClick={handleAddSingleCard}
                          disabled={isAddingSingleCard || !aiAnalysis?.concept?.trim()}
                          className="w-full py-2 bg-slate-950 dark:bg-zinc-800 hover:opacity-90 active:scale-95 transition text-white rounded-lg text-[10px] font-bold tracking-wide cursor-pointer flex items-center justify-center space-x-1 disabled:opacity-60"
                        >
                          {isAddingSingleCard ? (
                            <>
                              <Loader2 size={10} className="animate-spin text-white" />
                              <span>Saving to Deck...</span>
                            </>
                          ) : (
                            <span>Add to Deck</span>
                          )}
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="text-[10px] text-slate-500 dark:text-zinc-400 italic text-center py-4">Save note to analyze concepts.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 glass-panel rounded-2xl border border-dashed border-slate-300 dark:border-zinc-700 flex flex-col items-center justify-center text-center p-10 gap-5">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-brand-pink/10 to-brand-teal/10 border border-slate-200 dark:border-zinc-800 flex items-center justify-center">
            <BookOpen size={28} className="text-slate-400 dark:text-zinc-500" />
          </div>
          <div className="space-y-1.5">
            <h3 className="font-bold text-slate-800 dark:text-white text-base">
              {notes.length === 0 ? "No notes yet" : "Select a note to open it"}
            </h3>
            <p className="text-xs text-slate-400 dark:text-zinc-500 max-w-[240px] leading-relaxed">
              {notes.length === 0
                ? "Create your first note workspace to start taking AI-powered study notes."
                : "Pick any note from the list on the left — AI analysis only runs when you open one."}
            </p>
          </div>
          {notes.length === 0 ? (
            <button
              onClick={handleCreateNote}
              disabled={isSaving}
              className="px-5 py-2.5 bg-gradient-to-r from-brand-pink to-brand-teal text-white text-xs font-bold rounded-xl hover:opacity-90 active:scale-95 transition flex items-center space-x-2 cursor-pointer disabled:opacity-50"
            >
              {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              <span>Create First Note</span>
            </button>
          ) : (
            <div className="flex items-center space-x-2 text-[11px] font-semibold text-secondary dark:text-brand-teal animate-pulse">
              <ArrowRight size={14} className="rotate-180" />
              <span>Choose from your {notes.length} note{notes.length !== 1 ? "s" : ""} on the left</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
