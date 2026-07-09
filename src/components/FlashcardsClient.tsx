"use client";

import { useState, useEffect } from "react";
import { 
  Sparkles, 
  Layers, 
  Trash2, 
  Edit3, 
  Plus, 
  Search, 
  RotateCw, 
  ArrowLeft, 
  ArrowRight, 
  Check, 
  X,
  FileText,
  AlertCircle,
  Loader2
} from "lucide-react";

interface Flashcard {
  id: string;
  front: string;
  back: string;
  category: string;
  noteId: string | null;
  createdAt: string;
}

interface FlashcardsClientProps {
  initialFlashcards: Flashcard[];
}

export default function FlashcardsClient({ initialFlashcards }: FlashcardsClientProps) {
  const [flashcards, setFlashcards] = useState<Flashcard[]>(initialFlashcards);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Custom Card Creator State
  const [newFront, setNewFront] = useState("");
  const [newBack, setNewBack] = useState("");
  const [newCategory, setNewCategory] = useState("General");
  const [isAdding, setIsAdding] = useState(false);
  
  // Active Review State
  const [reviewMode, setReviewMode] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  
  // Card Editor modal State
  const [editingCard, setEditingCard] = useState<Flashcard | null>(null);
  const [editFront, setEditFront] = useState("");
  const [editBack, setEditBack] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Success / Error triggers
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Keyboard navigation for Review Mode
  useEffect(() => {
    if (!reviewMode || flashcards.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        setIsFlipped(prev => !prev);
      } else if (e.code === "ArrowRight") {
        handleNextCard();
      } else if (e.code === "ArrowLeft") {
        handlePrevCard();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [reviewMode, currentIndex, flashcards.length]);

  const handleCreateCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;

    setIsAdding(true);
    setMessage("");
    setErrorMessage("");

    try {
      const res = await fetch("/api/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ front: newFront, back: newBack, category: newCategory }),
      });
      const newCard = await res.json();
      if (res.ok) {
        setFlashcards(prev => [newCard, ...prev]);
        setNewFront("");
        setNewBack("");
        setNewCategory("General");
        setMessage("Flashcard successfully added to your deck!");
        setTimeout(() => setMessage(""), 3000);
      } else {
        setErrorMessage(newCard.error || "Failed to create flashcard.");
      }
    } catch (err) {
      console.error(err);
      setErrorMessage("Connection failure.");
    } finally {
      setIsAdding(false);
    }
  };

  const handleUpdateCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCard || !editFront.trim() || !editBack.trim()) return;

    setIsSavingEdit(true);
    try {
      const res = await fetch(`/api/flashcards/${editingCard.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ front: editFront, back: editBack, category: editCategory }),
      });
      const updated = await res.json();
      if (res.ok) {
        setFlashcards(prev => prev.map(c => c.id === updated.id ? updated : c));
        setEditingCard(null);
        setMessage("Flashcard updated successfully!");
        setTimeout(() => setMessage(""), 3000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteCard = async (id: string) => {
    if (!confirm("Are you sure you want to delete this flashcard?")) return;

    try {
      const res = await fetch(`/api/flashcards/${id}`, { method: "DELETE" });
      if (res.ok) {
        setFlashcards(prev => prev.filter(c => c.id !== id));
        // Reset review index if deleted card changes bounds
        if (currentIndex >= flashcards.length - 1 && currentIndex > 0) {
          setCurrentIndex(prev => prev - 1);
        }
        setMessage("Flashcard deleted.");
        setTimeout(() => setMessage(""), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleNextCard = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex(prev => (prev + 1) % flashcards.length);
    }, 150);
  };

  const handlePrevCard = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex(prev => (prev - 1 + flashcards.length) % flashcards.length);
    }, 150);
  };

  const filteredCards = flashcards.filter(card => {
    const matchesSearch = card.front.toLowerCase().includes(searchQuery.toLowerCase()) ||
      card.back.toLowerCase().includes(searchQuery.toLowerCase()) ||
      card.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All" || card.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categoriesList = ["All", ...Array.from(new Set(flashcards.map(c => c.category)))];

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center space-x-2">
            <Layers className="text-primary dark:text-brand-pink" />
            <span>Active Recall Deck</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Toggle study mode, flip cards, and review concepts using spatial spaced repetition.
          </p>
        </div>

        {flashcards.length > 0 && (
          <button
            onClick={() => {
              setReviewMode(!reviewMode);
              setCurrentIndex(0);
              setIsFlipped(false);
            }}
            className="px-5 py-2.5 bg-gradient-to-r from-brand-pink to-brand-teal text-white rounded-xl text-xs font-bold shadow-lg shadow-primary/10 transition active:scale-95 cursor-pointer flex items-center space-x-2"
          >
            <span>{reviewMode ? "Exit Study Mode" : "Start Active Review"}</span>
            <RotateCw size={12} className={reviewMode ? "animate-spin" : ""} />
          </button>
        )}
      </div>

      {message && (
        <div className="p-3.5 text-xs rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-medium">
          {message}
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 text-xs rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 font-medium flex items-center space-x-1.5">
          <AlertCircle size={14} />
          <span>{errorMessage}</span>
        </div>
      )}

      {reviewMode && flashcards.length > 0 ? (
        /* STUDY REVIEW SCREEN: 3D Flippable card deck display */
        <div className="max-w-xl mx-auto space-y-6 pt-4">
          <div className="flex justify-between items-center text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest px-2">
            <span>Progress</span>
            <span>{currentIndex + 1} / {flashcards.length} Cards</span>
          </div>

          {/* Interactive Card wrapper */}
          <div 
            onClick={() => setIsFlipped(!isFlipped)}
            className="w-full h-80 relative cursor-pointer"
            style={{ perspective: "1000px" }}
          >
            <div 
              className="w-full h-full duration-500 transform transition-transform"
              style={{ 
                transformStyle: "preserve-3d",
                transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)"
              }}
            >
              {/* Front Face (Concept/Question) */}
              <div 
                className="absolute inset-0 w-full h-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-8 flex flex-col justify-between shadow-xl"
                style={{ backfaceVisibility: "hidden" }}
              >
                <div className="flex justify-between items-start">
                  <span className="text-[10px] uppercase font-bold text-primary dark:text-brand-pink tracking-widest">Question / Concept</span>
                  <Sparkles size={16} className="text-slate-300 dark:text-zinc-600" />
                </div>
                <div className="flex-1 flex items-center justify-center text-center">
                  <p className="text-base font-extrabold text-slate-900 dark:text-white leading-relaxed max-w-sm">
                    {flashcards[currentIndex].front}
                  </p>
                </div>
                <p className="text-[10px] text-center text-slate-400 dark:text-zinc-500 font-medium uppercase tracking-wider">Click card or press Space to reveal answer</p>
              </div>

              {/* Back Face (Answer/Explanation) */}
              <div 
                className="absolute inset-0 w-full h-full bg-gradient-to-tr from-slate-950 to-zinc-900 border border-slate-800 dark:border-zinc-800 rounded-3xl p-8 flex flex-col justify-between shadow-xl"
                style={{ 
                  backfaceVisibility: "hidden", 
                  transform: "rotateY(180deg)"
                }}
              >
                <div className="flex justify-between items-start">
                  <span className="text-[10px] uppercase font-bold text-brand-teal tracking-widest">Correct Answer</span>
                  <Layers size={16} className="text-zinc-700" />
                </div>
                <div className="flex-1 flex items-center justify-center text-center overflow-y-auto px-2">
                  <p className="text-xs font-semibold text-zinc-200 leading-relaxed max-w-sm">
                    {flashcards[currentIndex].back}
                  </p>
                </div>
                <p className="text-[10px] text-center text-zinc-500 font-medium uppercase tracking-wider">Click card or press Space to flip back</p>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex justify-between items-center pt-2">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                handlePrevCard();
              }}
              className="p-3 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white transition active:scale-95 cursor-pointer"
            >
              <ArrowLeft size={16} />
            </button>

            {/* Simulated retention logs */}
            <div className="flex items-center space-x-2">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setMessage("Marked for review again!");
                  setTimeout(() => setMessage(""), 2000);
                  handleNextCard();
                }}
                className="flex items-center space-x-1 px-4 py-2 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-xs font-bold hover:bg-rose-500/15 transition active:scale-95 cursor-pointer"
              >
                <X size={12} />
                <span>Review Again</span>
              </button>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setMessage("Concept mastered! Nice job!");
                  setTimeout(() => setMessage(""), 2000);
                  handleNextCard();
                }}
                className="flex items-center space-x-1 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-xl text-xs font-bold hover:bg-emerald-500/15 transition active:scale-95 cursor-pointer"
              >
                <Check size={12} />
                <span>Mastered</span>
              </button>
            </div>

            <button 
              onClick={(e) => {
                e.stopPropagation();
                handleNextCard();
              }}
              className="p-3 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white transition active:scale-95 cursor-pointer"
            >
              <ArrowRight size={16} />
            </button>
          </div>

          <p className="text-[10px] text-slate-400 dark:text-zinc-500 text-center font-medium">
            💡 Keyboard Shortcuts: Space to flip | Left/Right arrows to skip cards.
          </p>
        </div>
      ) : (
        /* MANAGE DECK MODE: Grid list + Manual Creator options */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* LEFT: Manual Flashcard Creator */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-zinc-800/60 self-start space-y-4">
            <div className="flex items-center space-x-2">
              <Plus className="text-secondary dark:text-brand-teal" size={18} />
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">Add Custom Flashcard</h3>
            </div>

            <form onSubmit={handleCreateCard} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">Front (Question / Concept)</label>
                <textarea
                  required
                  placeholder="e.g. What is Neuroplasticity?"
                  value={newFront}
                  onChange={(e) => setNewFront(e.target.value)}
                  className="w-full h-20 bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none focus:border-secondary transition resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">Back (Answer / Definition)</label>
                <textarea
                  required
                  placeholder="e.g. The brain's ability to adapt and reorganize connections dynamically."
                  value={newBack}
                  onChange={(e) => setNewBack(e.target.value)}
                  className="w-full h-24 bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none focus:border-secondary transition resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">Topic / Category</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Neuroscience, Math, History"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none focus:border-secondary transition"
                />
              </div>

              <button
                type="submit"
                disabled={isAdding}
                className="w-full py-2.5 bg-gradient-to-r from-brand-pink to-brand-teal hover:opacity-95 text-white rounded-xl text-xs font-bold shadow-lg shadow-primary/10 flex items-center justify-center space-x-2 transition disabled:opacity-50 cursor-pointer"
              >
                {isAdding ? <Loader2 size={12} className="animate-spin text-white" /> : <Plus size={12} />}
                <span>Add to Deck</span>
              </button>
            </form>
          </div>

          {/* RIGHT: Deck Cards List Grid */}
          <div className="lg:col-span-2 space-y-4">
            
            {/* Search */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 dark:text-zinc-500">
                <Search size={14} />
              </span>
              <input
                type="text"
                placeholder="Search flashcards in your deck..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800/80 rounded-xl pl-9 pr-4 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none focus:border-primary transition"
              />
            </div>

            {/* Category Filter Chips */}
            {categoriesList.length > 1 && (
              <div className="flex items-center space-x-1.5 overflow-x-auto pb-1.5 pr-2 no-scrollbar">
                {categoriesList.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`
                      px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase transition shrink-0 cursor-pointer border
                      ${selectedCategory === cat
                        ? "bg-primary/10 border-primary/20 text-primary dark:text-brand-pink"
                        : "bg-white dark:bg-zinc-900/60 border-slate-250 dark:border-zinc-800/80 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"}
                    `}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            {filteredCards.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredCards.map((card) => (
                  <div 
                    key={card.id} 
                    className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-zinc-800/60 flex flex-col justify-between min-h-[160px]"
                  >
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-[8px] uppercase px-1.5 py-0.2 bg-primary/10 border border-primary/20 text-primary dark:text-brand-pink rounded font-bold">
                          {card.category}
                        </span>
                        {card.noteId && (
                          <span className="text-[8px] text-slate-400 dark:text-zinc-500 flex items-center space-x-0.5">
                            <FileText size={8} />
                            <span>AI Gen</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-bold text-slate-800 dark:text-white leading-relaxed line-clamp-2">
                        Q: {card.front}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-2 line-clamp-3 leading-relaxed">
                        A: {card.back}
                      </p>
                    </div>

                    <div className="flex justify-end items-center space-x-2 mt-4 pt-3 border-t border-slate-100 dark:border-zinc-900/60">
                      <button 
                        onClick={() => {
                          setEditingCard(card);
                          setEditFront(card.front);
                          setEditBack(card.back);
                          setEditCategory(card.category);
                        }}
                        className="p-1.5 bg-slate-100/80 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-white rounded-lg transition cursor-pointer"
                        title="Edit flashcard"
                      >
                        <Edit3 size={12} />
                      </button>
                      <button 
                        onClick={() => handleDeleteCard(card.id)}
                        className="p-1.5 bg-rose-500/10 hover:bg-rose-500/15 text-rose-500 rounded-lg transition cursor-pointer"
                        title="Delete flashcard"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="glass-panel p-12 rounded-2xl text-center border border-slate-200 dark:border-zinc-800/60">
                <Layers size={36} className="text-slate-400 dark:text-zinc-600 mx-auto mb-3 animate-bounce" />
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  {searchQuery ? "No matches found for your query." : "Your Active Recall Deck is empty."}
                </p>
                {!searchQuery && (
                  <p className="text-[10px] text-slate-400 dark:text-zinc-500 mt-1 max-w-xs mx-auto">
                    Create custom cards on the left or open a workspace note to generate cards automatically.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Editing Dialog Modal */}
      {editingCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 dark:bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-brand-pink to-brand-teal" />
            
            <h3 className="font-bold text-slate-900 dark:text-white text-base mb-4">Edit Study Card</h3>
            
            <form onSubmit={handleUpdateCard} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">Front (Question)</label>
                <textarea
                  required
                  value={editFront}
                  onChange={(e) => setEditFront(e.target.value)}
                  className="w-full h-20 bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-secondary transition resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">Back (Answer)</label>
                <textarea
                  required
                  value={editBack}
                  onChange={(e) => setEditBack(e.target.value)}
                  className="w-full h-24 bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-secondary transition resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">Topic / Category</label>
                <input
                  type="text"
                  required
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-secondary transition"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCard(null)}
                  className="px-4 py-2 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-4 py-2 bg-gradient-to-r from-brand-pink to-brand-teal text-white rounded-xl text-xs font-bold shadow-lg shadow-primary/10 transition disabled:opacity-50 cursor-pointer"
                >
                  {isSavingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
