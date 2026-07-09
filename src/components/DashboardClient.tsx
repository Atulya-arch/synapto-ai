"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import { 
  FileText, 
  BrainCircuit, 
  CheckSquare, 
  ArrowRight, 
  Clock,
  MessageSquare,
  X,
  Send,
  Loader2,
  Sparkles,
  Flame,
  Mic,
  MicOff,
  BookOpen,
  Play,
  Pause
} from "lucide-react";

interface Note {
  id: string;
  title: string;
  summary: string | null;
  createdAt: string | Date;
}

interface Task {
  id: string;
  title: string;
  priority: string;
  completed: boolean;
}

interface DashboardClientProps {
  userName: string;
  stats: {
    notesCount: number;
    quizzesCount: number;
    pendingTasksCount: number;
    streak: number;
    mastery: number;
    xp: number;
    level: number;
    streakFreezes: number;
    prevStreak: number;
  };
  recentNotes: Note[];
  recentTasks: Task[];
}

export default function DashboardClient({ 
  userName, 
  stats, 
  recentNotes, 
  recentTasks 
}: DashboardClientProps) {
  // Localized state for dynamic animations without full page reloads
  const [localStats, setLocalStats] = useState(stats);
  const [localTasks, setLocalTasks] = useState(recentTasks);
  const [showLevelUpModal, setShowLevelUpModal] = useState<number | null>(null);

  // Achievements State & Sync Fetching
  const [activeTab, setActiveTab] = useState<"overview" | "achievements">("overview");
  const [achievements, setAchievements] = useState<any[]>([]);
  const [achievementsLoading, setAchievementsLoading] = useState(true);
  const [unlockedBadge, setUnlockedBadge] = useState<any | null>(null);

  // Phase 3 Streak Freeze & Repair Shop Modal states
  const [showStreakModal, setShowStreakModal] = useState(false);
  const [streakOpLoading, setStreakOpLoading] = useState(false);

  const handleBuyStreakFreeze = async () => {
    if (localStats.xp < 200) {
      alert("Insufficient XP. You need 200 XP to buy a Streak Freeze.");
      return;
    }
    setStreakOpLoading(true);
    try {
      const res = await fetch("/api/user/streak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "buy-freeze" }),
      });
      if (res.ok) {
        const updatedStats = await res.json();
        setLocalStats(prev => ({
          ...prev,
          xp: updatedStats.xp,
          level: updatedStats.level,
          streakFreezes: updatedStats.streakFreezes,
        }));
        window.dispatchEvent(new Event("user-stats-updated"));
        // Trigger light blue snowflake-colored confetti shower
        confetti({
          particleCount: 80,
          spread: 60,
          colors: ["#A8D5E3", "#ffffff"]
        });
      } else {
        const errData = await res.json();
        alert(errData.error || "Failed to buy streak freeze.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setStreakOpLoading(false);
    }
  };

  const handleRepairStreak = async () => {
    if (localStats.xp < 150) {
      alert("Insufficient XP. You need 150 XP to repair your streak.");
      return;
    }
    setStreakOpLoading(true);
    try {
      const res = await fetch("/api/user/streak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "repair-streak" }),
      });
      if (res.ok) {
        const updatedStats = await res.json();
        setLocalStats(prev => ({
          ...prev,
          xp: updatedStats.xp,
          level: updatedStats.level,
          streak: updatedStats.streak,
          prevStreak: updatedStats.prevStreak,
        }));
        window.dispatchEvent(new Event("user-stats-updated"));
        // Trigger high celebration confetti shower!
        confetti({
          particleCount: 150,
          spread: 80,
          colors: ["#FFD700", "#FF78AC", "#A8D5E3"]
        });
      } else {
        const errData = await res.json();
        alert(errData.error || "Failed to repair streak.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setStreakOpLoading(false);
    }
  };

  const fetchAchievements = async () => {
    try {
      const res = await fetch("/api/user/achievements");
      if (res.ok) {
        const data = await res.json();
        
        // Transition check: detect if any badge was newly unlocked in this session
        setAchievements(prev => {
          if (prev && prev.length > 0) {
            const newlyUnlocked = data.find((newBadge: any) => {
              const oldBadge = prev.find(p => p.id === newBadge.id);
              return oldBadge && !oldBadge.unlocked && newBadge.unlocked;
            });

            if (newlyUnlocked) {
              setUnlockedBadge(newlyUnlocked);
            }
          }
          return data;
        });
      }
    } catch (err) {
      console.error("Error fetching achievements:", err);
    } finally {
      setAchievementsLoading(false);
    }
  };

  useEffect(() => {
    fetchAchievements();
    window.addEventListener("user-stats-updated", fetchAchievements);
    return () => {
      window.removeEventListener("user-stats-updated", fetchAchievements);
    };
  }, []);

  // AI Daily Planner State
  const [plannerItems, setPlannerItems] = useState<Array<{ id: string; title: string; duration: string; tag: string; completed?: boolean }>>([]);
  const [plannerLoading, setPlannerLoading] = useState(true);

  useEffect(() => {
    async function fetchPlan() {
      try {
        const res = await fetch("/api/planner");
        const data = await res.json();
        if (res.ok && data.plan) {
          setPlannerItems(data.plan);
        }
      } catch (err) {
        console.error("Error fetching study plan:", err);
      } finally {
        setPlannerLoading(false);
      }
    }
    fetchPlan();
  }, []);

  // Focus Pomodoro Session States
  const [activeSession, setActiveSession] = useState<{ id: string; title: string; duration: string; tag: string } | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [showTimerModal, setShowTimerModal] = useState(false);

  const handleCompleteSession = async () => {
    if (!activeSession) return;
    
    // Trigger initial celebration confetti explosion!
    confetti({
      particleCount: 150,
      spread: 80,
      origin: { y: 0.6 }
    });

    try {
      // Find matching items from current planner list
      const otherIncompleteMatching = plannerItems.filter(item => 
        item.id === activeSession.id && 
        item.title !== activeSession.title && 
        !item.completed
      );

      const isLastSubBlock = otherIncompleteMatching.length === 0;

      // Mark this specific sub-block completed locally in UI
      setPlannerItems(prev => prev.map(item => 
        item.id === activeSession.id && item.title === activeSession.title 
          ? { ...item, completed: true } 
          : item
      ));

      if (isLastSubBlock && activeSession.id !== "1" && activeSession.id !== "2" && activeSession.id !== "3") {
        // This is the last remaining sub-block: mark the actual task as completed in DB!
        await fetch(`/api/tasks/${activeSession.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ completed: true }),
        });

        // Fetch updated user stats and tasks dynamically to refresh the UI
        const [statsRes, tasksRes] = await Promise.all([
          fetch("/api/user/stats"),
          fetch("/api/tasks")
        ]);

        if (statsRes.ok && tasksRes.ok) {
          const newStatsData = await statsRes.json();
          const newTasksData = await tasksRes.json();

          // Level Up check!
          const oldLevel = localStats.level;
          const newLevel = newStatsData.level;
          if (newLevel > oldLevel) {
            // Trigger a secondary golden confetti shower
            setTimeout(() => {
              confetti({
                particleCount: 200,
                spread: 100,
                colors: ["#A8D5E3", "#FF78AC", "#FFD700"]
              });
            }, 400);

            // Trigger level up modal
            setShowLevelUpModal(newLevel);
          }

          // Update React states dynamically
          setLocalStats(prev => ({
            ...prev,
            streak: newStatsData.streak ?? prev.streak,
            mastery: newStatsData.mastery ?? prev.mastery,
            xp: newStatsData.xp ?? prev.xp,
            level: newStatsData.level ?? prev.level,
            pendingTasksCount: Math.max(0, prev.pendingTasksCount - 1)
          }));

          setLocalTasks(newTasksData.slice(0, 5));

          // Notify global components (like Sidebar) to refresh their stats dynamically
          window.dispatchEvent(new Event("user-stats-updated"));
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTimerRunning(false);
      setActiveSession(null);
      setShowTimerModal(false);
    }
  };

  // Timer Tick Action
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (timerRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && timerRunning) {
      handleCompleteSession();
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timerRunning, timeLeft, activeSession]);

  const handleStartSession = (item: { id: string; title: string; duration: string; tag: string }) => {
    let mins = 25;
    if (item && item.duration) {
      const match = String(item.duration).match(/([0-9]+)/);
      if (match) {
        mins = parseInt(match[1]);
      }
    }
    
    setActiveSession(item);
    setTimeLeft(mins * 60);
    setTimerRunning(true);
    setShowTimerModal(true);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20";
      case "medium": return "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20";
      default: return "text-secondary dark:text-brand-teal bg-secondary/10 border-secondary/20";
    }
  };

  const getRankTitle = (level: number) => {
    if (level === 1) return "Synapse Novice";
    if (level === 2) return "Neuro-Explorer";
    if (level === 3) return "Myelin Builder";
    if (level === 4) return "Cerebral Knight";
    return "Cognitive Master";
  };

  return (
    <div className="space-y-8 relative">
      {/* Header Greeting */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Hello, <span className="bg-gradient-to-r from-brand-pink to-brand-teal dark:from-brand-pink dark:to-brand-teal bg-clip-text text-transparent">{userName || "Student"}</span>!
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">Ready for another productive learning session?</p>
        </div>
        {activeSession ? (
          <button 
            onClick={() => setShowTimerModal(true)} 
            className="flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/30 px-4 py-2 rounded-xl text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 cursor-pointer animate-pulse transition active:scale-95"
            title="Click to reopen timer overlay"
          >
            <Clock size={14} className="text-emerald-500 dark:text-emerald-400 animate-spin-slow" />
            <span>Active: {formatTime(timeLeft)}</span>
          </button>
        ) : (
          <div className="flex items-center space-x-2 bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800/80 px-4 py-2 rounded-xl text-xs text-slate-400 dark:text-zinc-500 select-none">
            <Clock size={14} className="text-slate-400 dark:text-zinc-650" />
            <span>No Active Session</span>
          </div>
        )}
      </div>

      {/* XP & Level Progress Card */}
      <div className="glass-panel p-5 rounded-2xl border border-slate-200/60 dark:border-zinc-800/80 bg-gradient-to-r from-violet-500/5 to-cyan-500/5 dark:from-violet-500/10 dark:to-cyan-500/5 flex flex-col gap-4 relative overflow-hidden">
        {/* Glow decoration */}
        <div className="absolute right-0 top-0 w-24 h-24 bg-violet-500/10 rounded-full blur-xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center space-x-4">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-500 text-white flex items-center justify-center font-bold text-lg shadow-lg shadow-violet-500/25 shrink-0">
              {localStats.level}
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-800 dark:text-white">Level {localStats.level}: {getRankTitle(localStats.level)}</h3>
              <p className="text-[10px] text-slate-500 dark:text-zinc-400 font-bold uppercase tracking-wider">Academic Progression Rank</p>
            </div>
          </div>

          <div className="flex-1 max-w-lg w-full space-y-2">
            <div className="flex justify-between text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest">
              <span>{localStats.xp % 500} / 500 XP</span>
              <span>{Math.round(((localStats.xp % 500) / 500) * 100)}% to Level {localStats.level + 1}</span>
            </div>
            <div className="h-2 w-full bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden"
              role="progressbar"
              aria-valuenow={localStats.xp % 500}
              aria-valuemin={0}
              aria-valuemax={500}
              aria-label={`${localStats.xp % 500} of 500 XP to next level`}
            >
              <div 
                className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 rounded-full transition-all duration-1000"
                style={{ width: `${((localStats.xp % 500) / 500) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Dynamic XP Rewards Breakdown Guide */}
        <div className="pt-3 border-t border-slate-200/50 dark:border-zinc-800/50 flex flex-wrap gap-x-4 gap-y-1.5 text-[10px] text-slate-500 dark:text-zinc-500 font-bold uppercase tracking-wider">
          <span className="text-violet-500 dark:text-violet-400 font-black">💡 Earn XP:</span>
          <span>🎯 Study Goal: +50 XP</span>
          <span>🧠 Active Quiz: +100 XP</span>
          <span>📝 AI Note Study: +50 XP</span>
          <span>📇 Flashcard: +10 XP (+50 AI)</span>
        </div>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
        {/* Notes Card */}
        <Link 
          href="/dashboard/notes" 
          aria-label={`${localStats.notesCount} total notes — open notes`}
          className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 flex items-center space-x-4 hover:border-primary/20 hover:scale-[1.02] active:scale-98 transition-all duration-300 cursor-pointer"
        >
          <div className="p-4 rounded-xl bg-primary/10 text-primary dark:text-brand-pink">
            <FileText size={24} />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{localStats.notesCount}</p>
            <p className="text-xs text-slate-500 dark:text-zinc-400 font-semibold uppercase tracking-wider">Total Notes</p>
          </div>
        </Link>

        {/* Quizzes Card */}
        <Link 
          href="/dashboard/quiz" 
          aria-label={`${localStats.quizzesCount} quizzes taken — open quiz`}
          className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 flex items-center space-x-4 hover:border-secondary/20 hover:scale-[1.02] active:scale-98 transition-all duration-300 cursor-pointer"
        >
          <div className="p-4 rounded-xl bg-secondary/15 text-secondary dark:text-brand-teal">
            <BrainCircuit size={24} />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{localStats.quizzesCount}</p>
            <p className="text-xs text-slate-500 dark:text-zinc-400 font-semibold uppercase tracking-wider">Quizzes Taken</p>
          </div>
        </Link>

        {/* Pending Goals Card */}
        <Link 
          href="/dashboard/tasks" 
          aria-label={`${localStats.pendingTasksCount} pending goals — open tasks`}
          className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 flex items-center space-x-4 hover:border-violet-500/20 hover:scale-[1.02] active:scale-98 transition-all duration-300 cursor-pointer"
        >
          <div className="p-4 rounded-xl bg-violet-500/10 text-violet-500 dark:text-violet-400">
            <CheckSquare size={24} />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{localStats.pendingTasksCount}</p>
            <p className="text-xs text-slate-500 dark:text-zinc-400 font-semibold uppercase tracking-wider">Pending Goals</p>
          </div>
        </Link>

        {/* Current Streak & Mastery Card (Interactive Clickable Shop Trigger) */}
        <div 
          onClick={() => setShowStreakModal(true)}
          aria-label={`${localStats.streak} day streak — click to open streak shop`}
          className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 flex items-center justify-between hover:border-amber-500/30 hover:scale-[1.02] cursor-pointer transition-all duration-300 relative overflow-hidden group"
          title="Click to open Streak Freeze Shop & Repair Shop"
        >
          <div className="flex items-center space-x-3">
            <div className="p-3 rounded-xl bg-amber-500/10 text-amber-500 dark:text-amber-400 group-hover:animate-bounce">
              <Flame size={20} fill="currentColor" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <p className="text-xl font-black text-slate-900 dark:text-white">{localStats.streak} Days</p>
                {localStats.streakFreezes > 0 && (
                  <span className="text-[9px] bg-sky-500/10 text-sky-500 dark:text-sky-400 border border-sky-500/20 px-1.5 py-0.2 rounded font-black tracking-wider flex items-center space-x-0.5" title={`${localStats.streakFreezes} active streak freeze(s)`}>
                    <span>❄️</span>
                    <span>{localStats.streakFreezes}</span>
                  </span>
                )}
                {localStats.prevStreak > 1 && (
                  <span className="text-[8px] bg-rose-500/15 text-rose-500 dark:text-rose-400 animate-pulse px-1.5 py-0.2 rounded-full font-black uppercase tracking-wider">
                    Repair
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-500 dark:text-zinc-400 font-bold uppercase tracking-wider">Current Streak (Click to Shop)</p>
            </div>
          </div>
          <div className="relative h-12 w-12 flex items-center justify-center shrink-0">
            <svg className="absolute w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="16" className="stroke-slate-100 dark:stroke-zinc-900" strokeWidth="3" fill="transparent" />
              <circle cx="18" cy="18" r="16" stroke="url(#streakGradient)" strokeWidth="3" fill="transparent" strokeDasharray="100" strokeDashoffset={100 - localStats.mastery} strokeLinecap="round" className="transition-all duration-1000" />
              <defs>
                <linearGradient id="streakGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FF78AC" />
                  <stop offset="100%" stopColor="#A8D5E3" />
                </linearGradient>
              </defs>
            </svg>
            <span className="text-[10px] font-black text-slate-900 dark:text-white">{localStats.mastery}%</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs (Overview vs Achievements Showcase) */}
      <div className="flex border-b border-slate-200 dark:border-zinc-800/80 mb-6 space-x-2" role="tablist" aria-label="Dashboard sections">
        <button
          onClick={() => setActiveTab("overview")}
          role="tab"
          aria-selected={activeTab === 'overview'}
          className={`pb-3 text-sm font-bold uppercase tracking-wider transition-all duration-200 border-b-2 px-4 cursor-pointer ${
            activeTab === "overview"
              ? "border-pink-500 text-slate-800 dark:text-white"
              : "border-transparent text-slate-400 dark:text-zinc-500 hover:text-slate-600 dark:hover:text-zinc-300"
          }`}
        >
          Study Overview
        </button>
        <button
          onClick={() => setActiveTab("achievements")}
          role="tab"
          aria-selected={activeTab === 'achievements'}
          className={`pb-3 text-sm font-bold uppercase tracking-wider transition-all duration-200 border-b-2 px-4 cursor-pointer ${
            activeTab === "achievements"
              ? "border-pink-500 text-slate-800 dark:text-white"
              : "border-transparent text-slate-400 dark:text-zinc-500 hover:text-slate-600 dark:hover:text-zinc-300"
          }`}
        >
          Achievements Showcase
        </button>
      </div>

      {activeTab === "overview" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Recent Notes (Col span 2) */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <span>Recent Notes</span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary dark:text-brand-pink">Workspaces</span>
              </h2>
              <Link href="/dashboard/notes" className="text-xs font-semibold text-secondary dark:text-brand-teal hover:underline flex items-center space-x-1">
                <span>View all notes</span>
                <ArrowRight size={12} />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {recentNotes.length > 0 ? (
                recentNotes.map((note) => (
                  <div key={note.id} className="glass-panel glass-panel-hover p-5 rounded-2xl border border-slate-200 dark:border-zinc-800/60 flex flex-col justify-between h-[160px]">
                    <div>
                      <div className="flex items-center justify-between gap-2 overflow-hidden">
                        <h3 className="font-semibold text-slate-800 dark:text-white truncate text-sm flex-1">{note.title}</h3>
                        {note.summary && note.summary !== "__analyzed__" ? (
                          <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-emerald-550/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                            Completed
                          </span>
                        ) : (
                          <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-amber-550/15 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">
                            Draft
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-zinc-400 line-clamp-3 mt-2">
                        {note.summary && note.summary !== "__analyzed__" ? note.summary.replace(/###/g, "").replace(/\*\*/g, "") : "No summary generated yet. Click to synthesize this note."}
                      </p>
                    </div>
                    <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-100 dark:border-zinc-900">
                      <span className="text-[10px] text-slate-500 dark:text-zinc-400">{new Date(note.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      <Link 
                        href={`/dashboard/notes?id=${note.id}`}
                        className="text-xs font-semibold text-secondary dark:text-brand-teal hover:text-brand-pink dark:hover:text-brand-pink"
                      >
                        Open Note
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-2 glass-panel p-10 rounded-2xl border border-dashed border-slate-300 dark:border-zinc-700 text-center flex flex-col items-center gap-4">
                  <div className="h-14 w-14 rounded-2xl bg-primary/5 border border-slate-200 dark:border-zinc-800 flex items-center justify-center">
                    <FileText size={24} className="text-slate-300 dark:text-zinc-600" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-700 dark:text-zinc-300">No notes yet</p>
                    <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1">Create your first note workspace to start learning with AI.</p>
                  </div>
                  <Link href="/dashboard/notes" className="text-xs font-semibold px-5 py-2.5 bg-primary/10 text-primary dark:bg-primary/20 dark:text-brand-pink border border-pink-200 dark:border-pink-500/20 rounded-xl hover:opacity-90 transition">
                    Create Note Workspace
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Mini Tasks List & AI Daily Planner */}
          <div className="space-y-6">
            {/* AI Daily Planner */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                  <span>Today's Optimal Plan</span>
                  <span className="text-[9px] uppercase font-extrabold px-1.5 py-0.5 rounded bg-primary/10 text-primary dark:text-brand-pink animate-pulse">AI Generated</span>
                </h2>
              </div>
              <div className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-zinc-800/60 space-y-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-brand-pink/5 to-brand-teal/5 blur-xl pointer-events-none" />

                <div className="space-y-3.5 relative z-10">
                  {plannerLoading ? (
                    <div className="space-y-3 py-2" aria-label="Loading AI study plan" aria-busy="true">
                      {[1,2,3].map(i => (
                        <div key={i} className="flex items-start gap-3 animate-pulse">
                          <div className="h-5 w-5 rounded-lg bg-slate-200 dark:bg-zinc-800 shrink-0 mt-0.5" />
                          <div className="flex-1 space-y-1.5">
                            <div className="h-3 bg-slate-200 dark:bg-zinc-800 rounded-full w-3/4" />
                            <div className="h-2.5 bg-slate-100 dark:bg-zinc-900 rounded-full w-1/2" />
                          </div>
                          <div className="h-5 w-10 bg-slate-100 dark:bg-zinc-900 rounded-lg shrink-0" />
                        </div>
                      ))}
                    </div>
                  ) : plannerItems.length > 0 ? (
                    plannerItems.map((item, idx) => (
                      <div 
                        key={`${item.id}-${idx}`}
                        className={`flex items-start justify-between ${idx + 1 < plannerItems.length ? "border-b border-slate-100 dark:border-zinc-900/60 pb-3" : ""}`}
                      >
                        <div className="flex space-x-3">
                          <div className={`h-5 w-5 rounded-lg flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5 ${
                            item.completed 
                              ? "bg-emerald-500/10 text-emerald-500" 
                              : idx % 2 === 0 
                                ? "bg-primary/10 text-primary dark:text-brand-pink" 
                                : "bg-secondary/15 text-secondary dark:text-brand-teal"
                          }`}>
                            {item.completed ? "✓" : idx + 1}
                          </div>
                          <div>
                            <p className={`text-xs font-semibold leading-relaxed ${item.completed ? "line-through text-slate-400 dark:text-zinc-500" : "text-slate-800 dark:text-white"}`}>{item.title}</p>
                            <span className="text-[9px] text-slate-500 dark:text-zinc-400 font-medium">
                              {item.duration} &bull; {item.tag}
                            </span>
                          </div>
                        </div>
                        {item.completed ? (
                          <span className="text-[9px] font-bold text-emerald-500 dark:text-emerald-400 px-2 py-0.5 bg-emerald-500/10 rounded-lg select-none">Done</span>
                        ) : (
                          <button 
                            onClick={() => handleStartSession(item)}
                            className={`text-[10px] font-bold hover:underline cursor-pointer active:scale-95 transition ${idx % 2 === 0 ? "text-primary dark:text-brand-pink" : "text-secondary dark:text-brand-teal"}`}
                          >
                            Start
                          </button>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-zinc-400 italic py-4 text-center">No optimal plan scheduled.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Study Roadmap */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Study Roadmap</h2>
                <Link href="/dashboard/tasks" className="text-xs font-semibold text-secondary dark:text-brand-teal hover:underline">
                  Manage Tasks
                </Link>
              </div>

              <div className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-zinc-800/60 space-y-4">
                {localTasks.filter(t => !t.completed).length > 0 ? (
                  <div className="divide-y divide-slate-100 dark:divide-zinc-900 space-y-3">
                    {localTasks.filter(t => !t.completed).map((task) => (
                      <div key={task.id} className="flex items-start justify-between pt-3 first:pt-0">
                        <div className="flex space-x-3 items-start overflow-hidden">
                          <div className={`h-2 w-2 rounded-full mt-1.5 shrink-0 ${task.completed ? "bg-slate-400 dark:bg-zinc-600" : "bg-brand-teal"}`} />
                          <span className={`text-xs text-slate-800 dark:text-white truncate ${task.completed ? "line-through text-slate-400 dark:text-zinc-400" : ""}`}>
                            {task.title}
                          </span>
                        </div>
                        <span className={`text-[9px] uppercase px-1.5 py-0.5 border rounded shrink-0 font-medium ${getPriorityColor(task.priority)}`}>
                          {task.priority}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10 flex flex-col items-center gap-3">
                    <div className="h-12 w-12 rounded-xl bg-secondary/5 border border-slate-200 dark:border-zinc-800 flex items-center justify-center">
                      <CheckSquare size={20} className="text-slate-300 dark:text-zinc-600" />
                    </div>
                    <p className="text-sm font-semibold text-slate-700 dark:text-zinc-300">All clear!</p>
                    <p className="text-xs text-slate-400 dark:text-zinc-500 max-w-[180px] leading-relaxed">No pending tasks. Add goals to build your study roadmap.</p>
                    <Link href="/dashboard/tasks" className="mt-1 text-xs font-semibold text-secondary dark:text-brand-teal hover:underline">
                      Add study goal →
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col space-y-1">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Achievements & Badges</h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 font-semibold tracking-wide">Track your academic milestones and claim your reputation badges as you learn.</p>
          </div>

          {achievementsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6" aria-label="Loading achievements" aria-busy="true">
              {[1,2,3,4,5,6,7,8].map(i => (
                <div key={i} className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-zinc-800/60 h-[210px] animate-pulse flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="h-10 w-10 rounded-xl bg-slate-200 dark:bg-zinc-800" />
                    <div className="h-3 bg-slate-200 dark:bg-zinc-800 rounded-full w-2/3 mt-3" />
                    <div className="h-2.5 bg-slate-100 dark:bg-zinc-900 rounded-full w-full" />
                    <div className="h-2.5 bg-slate-100 dark:bg-zinc-900 rounded-full w-3/4" />
                  </div>
                  <div className="h-7 bg-slate-200 dark:bg-zinc-800 rounded-xl w-full" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {achievements.map((item) => {
                let badgeColor = "from-violet-500 to-indigo-500 shadow-violet-500/10";
                if (item.id === "first-milestone" || item.id === "study-beast") {
                  badgeColor = "from-emerald-500 to-teal-500 shadow-emerald-500/10";
                } else if (item.id === "genius-mode" || item.id === "knowledge-mastery") {
                  badgeColor = "from-amber-500 to-orange-500 shadow-amber-500/10";
                } else if (item.id === "synapse-link" || item.id === "cognitive-sparks") {
                  badgeColor = "from-brand-pink to-violet-500 shadow-pink-500/10";
                } else if (item.id === "week-streak" || item.id === "month-streak" || item.id === "neuro-spark" || item.id.startsWith("streak-")) {
                  badgeColor = "from-rose-500 to-amber-500 shadow-orange-500/10";
                }

                return (
                  <div 
                    key={item.id} 
                    onClick={item.unlocked ? () => setUnlockedBadge({ ...item, isAlreadyClaimed: true }) : undefined}
                    className={`glass-panel p-5 rounded-2xl border transition-all duration-300 relative overflow-hidden flex flex-col justify-between h-[210px] ${
                      item.unlocked 
                        ? "border-pink-500/20 dark:border-pink-500/35 bg-gradient-to-tr from-card via-card to-pink-500/5 hover:scale-[1.03] shadow-lg cursor-pointer" 
                        : "border-slate-200/60 dark:border-zinc-800/80 bg-slate-50/50 dark:bg-zinc-900/30 opacity-70 grayscale"
                    }`}
                  >
                    {item.unlocked && (
                      <div className="absolute top-0 right-0 w-16 h-16 bg-pink-500/10 rounded-full blur-xl pointer-events-none" />
                    )}

                    <div className="space-y-3">
                      <div className={`h-11 w-11 rounded-xl bg-gradient-to-br ${badgeColor} text-white flex items-center justify-center font-extrabold text-sm shadow-md shrink-0`}>
                        {item.name[0]}
                      </div>

                      <div>
                        <h3 className="font-extrabold text-sm text-slate-800 dark:text-white tracking-tight flex items-center gap-1.5">
                          <span>{item.name}</span>
                          {item.unlocked && <span className="text-[10px] text-emerald-500 font-bold">✓</span>}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1 leading-normal font-medium">{item.description}</p>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800/50 space-y-1.5">
                      <div className="flex justify-between text-[8px] font-black text-slate-500 dark:text-zinc-400 tracking-wider">
                        <span>{item.unlocked ? "Claimed" : `${item.currentCount} / ${item.targetCount}`}</span>
                        <span className="text-violet-500 dark:text-brand-teal">+{item.rewardXp} XP</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-200/50 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div 
                          className={`h-full bg-gradient-to-r ${item.unlocked ? "from-brand-pink to-brand-teal" : "from-slate-400 to-zinc-500"} rounded-full`}
                          style={{ width: `${Math.min(100, (item.currentCount / item.targetCount) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}



      {/* Focus Session Pomodoro Timer Modal Overlay */}
      {showTimerModal && activeSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 dark:bg-black/75 backdrop-blur-md">
          <div className="w-full max-w-sm bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-6 shadow-2xl relative text-center overflow-hidden flex flex-col items-center justify-center space-y-5">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-brand-pink to-brand-teal" />
            
            <div className="w-full flex justify-between items-center text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest">
              <span>Focus Session</span>
              <button 
                onClick={() => {
                  setShowTimerModal(false);
                }} 
                className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>

            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 dark:text-white text-sm truncate max-w-[280px]">
                {activeSession.title}
              </h3>
              <span className="text-[9px] uppercase px-1.5 py-0.2 bg-brand-teal/10 border border-brand-teal/20 text-brand-teal rounded font-bold">
                {activeSession.tag}
              </span>
            </div>

            {/* Glowing Big Timer with Manual Customization Adjusters */}
            <div className="flex items-center space-x-4">
              <button
                type="button"
                onClick={() => setTimeLeft(prev => Math.max(60, prev - 300))}
                className="h-9 w-9 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs font-black text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center justify-center transition cursor-pointer"
                title="Subtract 5 minutes"
              >
                -5m
              </button>

              <div className="h-40 w-40 rounded-full border border-slate-100 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 flex flex-col items-center justify-center shadow-inner relative">
                <span className="text-3xl font-black text-slate-900 dark:text-white tracking-wider font-mono glow-text">
                  {formatTime(timeLeft)}
                </span>
                <span className="text-[8px] uppercase text-slate-400 dark:text-zinc-500 font-bold mt-1 tracking-widest">
                  {timerRunning ? "Timer Active" : "Paused"}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setTimeLeft(prev => prev + 300)}
                className="h-9 w-9 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs font-black text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center justify-center transition cursor-pointer"
                title="Add 5 minutes"
              >
                +5m
              </button>
            </div>

            {/* Controls */}
            <div className="flex items-center space-x-3 w-full">
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setShowTimerModal(false);
                  setActiveSession(null);
                }}
                className="flex-1 py-2.5 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white transition cursor-pointer"
              >
                Quit
              </button>
              
              <button
                type="button"
                onClick={() => setTimerRunning(!timerRunning)}
                className={`p-2.5 rounded-xl border flex items-center justify-center cursor-pointer transition active:scale-95 ${
                  timerRunning 
                    ? "bg-rose-500/10 border-rose-500/20 text-rose-500 hover:bg-rose-500/15" 
                    : "bg-emerald-500/10 border-emerald-500/20 text-emerald-500 hover:bg-emerald-500/15"
                }`}
              >
                {timerRunning ? <Pause size={14} /> : <Play size={14} />}
              </button>

              <button
                type="button"
                onClick={handleCompleteSession}
                className="flex-1 py-2.5 bg-gradient-to-r from-brand-pink to-brand-teal text-white rounded-xl text-xs font-bold shadow-lg shadow-primary/10 transition cursor-pointer"
              >
                Complete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Level Up Celebration Modal Overlay */}
      {showLevelUpModal !== null && (
        <div role="dialog" aria-modal="true" aria-label="Level up celebration" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="glass-panel p-8 rounded-3xl border border-pink-500/20 dark:border-pink-500/35 bg-gradient-to-tr from-card via-card to-pink-500/5 max-w-sm w-full text-center shadow-2xl relative overflow-hidden flex flex-col items-center justify-center space-y-6">
            <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />
            
            {/* Pulsing glow ring */}
            <div className="relative h-24 w-24 flex items-center justify-center">
              <div className="absolute inset-0 bg-gradient-to-tr from-brand-pink to-brand-teal rounded-full animate-ping opacity-25" />
              <div className="h-20 w-20 rounded-full bg-gradient-to-tr from-brand-pink to-brand-teal text-white flex flex-col items-center justify-center shadow-lg shadow-pink-500/20">
                <span className="text-[10px] font-black uppercase tracking-wider text-pink-100">Level</span>
                <span className="text-3xl font-black">{showLevelUpModal}</span>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white uppercase bg-gradient-to-r from-brand-pink to-brand-teal bg-clip-text text-transparent">
                Level Up!
              </h2>
              <p className="text-sm font-semibold text-slate-800 dark:text-zinc-200">
                Congratulations!
              </p>
              <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-xs leading-relaxed">
                Your cognitive network has expanded. Keep studying to unlock higher tiers of mastery!
              </p>
            </div>

            <button
              onClick={() => setShowLevelUpModal(null)}
              className="w-full py-3 bg-gradient-to-r from-brand-pink to-brand-teal text-white font-bold text-xs rounded-xl shadow-lg hover:opacity-95 transition cursor-pointer active:scale-98"
            >
              Continue Journey
            </button>
          </div>
        </div>
      )}

      {/* Leetcode-Style Badge Unlocking Modal Overlay */}
      {unlockedBadge !== null && (() => {
        let modalBadgeColor = "from-violet-500 to-indigo-650";
        let modalPingColor = "from-violet-500 to-indigo-500";
        let modalBorderColor = "border-violet-500/30 dark:border-violet-500/50";
        let modalBgGlow = "to-violet-500/10";
        let modalTextColor = "text-violet-500 dark:text-violet-400";

        if (unlockedBadge.id === "first-milestone" || unlockedBadge.id === "study-beast") {
          modalBadgeColor = "from-emerald-500 to-teal-600";
          modalPingColor = "from-emerald-500 to-teal-500";
          modalBorderColor = "border-emerald-500/30 dark:border-emerald-500/50";
          modalBgGlow = "to-emerald-500/10";
          modalTextColor = "text-emerald-500 dark:text-emerald-400";
        } else if (unlockedBadge.id === "genius-mode" || unlockedBadge.id === "knowledge-mastery") {
          modalBadgeColor = "from-amber-500 to-orange-600";
          modalPingColor = "from-amber-500 to-orange-500";
          modalBorderColor = "border-amber-500/30 dark:border-amber-500/50";
          modalBgGlow = "to-amber-500/10";
          modalTextColor = "text-amber-500 dark:text-amber-400";
        } else if (unlockedBadge.id === "synapse-link" || unlockedBadge.id === "cognitive-sparks") {
          modalBadgeColor = "from-brand-pink to-violet-600";
          modalPingColor = "from-brand-pink to-violet-500";
          modalBorderColor = "border-pink-500/30 dark:border-pink-500/50";
          modalBgGlow = "to-pink-500/10";
          modalTextColor = "text-pink-500 dark:text-brand-pink";
        } else if (unlockedBadge.id === "week-streak" || unlockedBadge.id === "month-streak" || unlockedBadge.id === "neuro-spark" || unlockedBadge.id.startsWith("streak-")) {
          modalBadgeColor = "from-rose-500 to-amber-500";
          modalPingColor = "from-rose-500 to-amber-500";
          modalBorderColor = "border-orange-500/30 dark:border-orange-500/50";
          modalBgGlow = "to-orange-500/10";
          modalTextColor = "text-orange-500 dark:text-orange-400";
        }

        return (
          <div role="dialog" aria-modal="true" aria-label={`Achievement unlocked: ${unlockedBadge?.name}`} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 dark:bg-black/90 backdrop-blur-md animate-fade-in">
            <div className={`glass-panel p-8 rounded-3xl border ${modalBorderColor} bg-gradient-to-tr from-card via-card ${modalBgGlow} max-w-sm w-full text-center shadow-2xl relative overflow-hidden flex flex-col items-center justify-center space-y-6`}>
              <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />
              
              <div className="space-y-1">
                <span className={`text-[10px] font-black uppercase tracking-widest ${modalTextColor} ${!unlockedBadge.isAlreadyClaimed ? "animate-pulse" : ""}`}>
                  {unlockedBadge.isAlreadyClaimed ? "🏆 Badge Showcase 🏆" : "🏆 Achievement Unlocked 🏆"}
                </span>
                <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white uppercase">
                  {unlockedBadge.isAlreadyClaimed ? "Milestone Unlocked!" : "Milestone Reached!"}
                </h2>
              </div>

              {/* Glowing Badge Circle */}
              <div className={`relative h-28 w-28 flex items-center justify-center ${unlockedBadge.isAlreadyClaimed ? "animate-pulse" : "animate-bounce"}`}>
                <div className={`absolute inset-0 bg-gradient-to-tr ${modalPingColor} rounded-full animate-ping opacity-25`} />
                <div className={`absolute -inset-1 bg-gradient-to-tr ${modalPingColor} rounded-full blur opacity-40 animate-pulse`} />
                <div className={`relative h-24 w-24 rounded-full bg-gradient-to-tr ${modalBadgeColor} text-white flex flex-col items-center justify-center shadow-xl shadow-pink-500/20 border-2 border-white/20`}>
                  <span className="text-3xl font-black tracking-tighter drop-shadow-md">{unlockedBadge.name[0]}</span>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-extrabold text-slate-800 dark:text-white">
                  {unlockedBadge.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-xs leading-relaxed font-semibold">
                  {unlockedBadge.description}
                </p>
                {unlockedBadge.isAlreadyClaimed && (
                  <p className="text-[10px] text-slate-400 dark:text-zinc-500 font-bold uppercase tracking-wider mt-1">
                    Earned +{unlockedBadge.rewardXp} XP &bull; Completed
                  </p>
                )}
              </div>

              <button
                onClick={() => {
                  if (!unlockedBadge.isAlreadyClaimed) {
                    confetti({
                      particleCount: 150,
                      spread: 80,
                      origin: { y: 0.6 }
                    });
                  }
                  setUnlockedBadge(null);
                }}
                className={`w-full py-3 bg-gradient-to-r ${modalBadgeColor} text-white font-bold text-xs rounded-xl shadow-lg hover:opacity-95 transition cursor-pointer active:scale-98 ${!unlockedBadge.isAlreadyClaimed ? "animate-pulse" : ""}`}
              >
                {unlockedBadge.isAlreadyClaimed ? "Awesome!" : `Claim +${unlockedBadge.rewardXp} XP Badge`}
              </button>
            </div>
          </div>
        );
      })()}

      {/* Phase 3 Streak Freeze & Repair Modal Overlay */}
      {showStreakModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="glass-panel p-6 rounded-3xl border border-slate-200 dark:border-zinc-800/80 bg-gradient-to-tr from-card via-card to-amber-500/5 max-w-md w-full shadow-2xl relative overflow-hidden flex flex-col space-y-6">
            <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />

            <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800/60 pb-3">
              <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center space-x-2">
                <span className="p-1 bg-amber-500/10 rounded-lg text-amber-500"><Flame size={16} fill="currentColor" /></span>
                <span>Streak Center</span>
              </h2>
              <button 
                type="button"
                onClick={() => setShowStreakModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-300 text-xs font-bold uppercase transition cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* Current Stats summary */}
            <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50/50 dark:bg-zinc-900/40 border border-slate-200 dark:border-zinc-800/60 rounded-2xl">
              <div className="text-center space-y-1">
                <p className="text-[10px] text-slate-500 dark:text-zinc-400 font-bold uppercase tracking-wider">Your XP Balance</p>
                <p className="text-lg font-black text-slate-900 dark:text-white">{localStats.xp} XP</p>
              </div>
              <div className="text-center space-y-1 border-l border-slate-200 dark:border-zinc-800/60">
                <p className="text-[10px] text-slate-500 dark:text-zinc-400 font-bold uppercase tracking-wider">Active Freezes</p>
                <p className="text-lg font-black text-sky-500 dark:text-sky-400 flex items-center justify-center space-x-1">
                  <span>❄️</span>
                  <span>{localStats.streakFreezes}</span>
                </p>
              </div>
            </div>

            {/* Shop items */}
            <div className="space-y-4">
              {/* Item 1: Buy Streak Freeze */}
              <div className="p-4 bg-white dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-2xl flex flex-col space-y-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center space-x-1.5">
                      <span>❄️</span>
                      <span>Streak Freeze Shield</span>
                    </h3>
                    <p className="text-[10px] text-slate-500 dark:text-zinc-400 leading-relaxed max-w-[260px]">
                      Saves your daily streak from resetting if you miss studying for a day.
                    </p>
                  </div>
                  <span className="text-[10px] font-black text-slate-800 dark:text-zinc-300 bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full">200 XP</span>
                </div>
                <button
                  type="button"
                  onClick={handleBuyStreakFreeze}
                  disabled={localStats.xp < 200 || streakOpLoading}
                  className="w-full py-2 bg-sky-500 hover:bg-sky-600 disabled:bg-slate-200 dark:disabled:bg-zinc-700 disabled:text-slate-400 dark:disabled:text-zinc-400 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center space-x-1.5 shadow-md shadow-sky-500/10 active:scale-98"
                >
                  {streakOpLoading ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <span>Buy Streak Freeze</span>
                  )}
                </button>
              </div>

              {/* Item 2: Repair Streak */}
              <div className="p-4 bg-white dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-2xl flex flex-col space-y-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center space-x-1.5">
                      <span>🔧</span>
                      <span>Streak Restoration Kit</span>
                    </h3>
                    {localStats.prevStreak > 1 ? (
                      <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold leading-relaxed max-w-[260px]">
                        Streak repair available! Restores your broken streak of {localStats.prevStreak} Days.
                      </p>
                    ) : (
                      <p className="text-[10px] text-slate-500 dark:text-zinc-400 leading-relaxed max-w-[260px]">
                        Restores a broken streak back to its previous value (only active when streak breaks).
                      </p>
                    )}
                  </div>
                  <span className="text-[10px] font-black text-slate-800 dark:text-zinc-300 bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full">150 XP</span>
                </div>
                <button
                  type="button"
                  onClick={handleRepairStreak}
                  disabled={localStats.xp < 150 || localStats.prevStreak <= 1 || streakOpLoading}
                  className="w-full py-2 bg-gradient-to-r from-amber-500 to-orange-600 disabled:from-slate-200 disabled:to-slate-300 dark:disabled:from-zinc-700 dark:disabled:to-zinc-700 disabled:text-slate-400 dark:disabled:text-zinc-400 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center space-x-1.5 shadow-md active:scale-98"
                >
                  {streakOpLoading ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <span>Repair Broken Streak</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
