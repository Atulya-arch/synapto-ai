"use client";

import { useState } from "react";
import { 
  CheckSquare, 
  Square, 
  Trash2, 
  Plus, 
  Sparkles, 
  Loader2, 
  Calendar,
  AlertCircle,
  Tag
} from "lucide-react";

interface Task {
  id: string;
  title: string;
  completed: boolean;
  priority: string;
  dueDate: string | null;
  category: string;
  productivityTip: string | null;
}

interface TasksClientProps {
  initialTasks: Task[];
}

export default function TasksClient({ initialTasks }: TasksClientProps) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  
  // Form State
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("medium");
  const [category, setCategory] = useState("General");
  const [dueDate, setDueDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Accordion state to view AI tips
  const [expandedTipTaskId, setExpandedTipTaskId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          priority,
          category,
          dueDate: dueDate ? new Date(dueDate).toISOString() : null
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setTasks(prev => [data, ...prev]);
        setTitle("");
        setDueDate("");
        setPriority("medium");
        setCategory("General");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleComplete = async (task: Task) => {
    // Optimistic Update
    const originalTasks = [...tasks];
    const targetStatus = !task.completed;
    
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, completed: targetStatus } : t));

    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: targetStatus }),
      });
      if (!res.ok) {
        setTasks(originalTasks);
      }
    } catch (err) {
      console.error(err);
      setTasks(originalTasks);
    }
  };

  const handleDeleteTask = async (id: string) => {
    const originalTasks = [...tasks];
    setTasks(prev => prev.filter(t => t.id !== id));

    try {
      const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
      if (!res.ok) {
        setTasks(originalTasks);
      }
    } catch (err) {
      console.error(err);
      setTasks(originalTasks);
    }
  };

  const toggleTip = (taskId: string) => {
    if (expandedTipTaskId === taskId) {
      setExpandedTipTaskId(null);
    } else {
      setExpandedTipTaskId(taskId);
    }
  };

  const getPriorityBadgeColor = (p: string) => {
    switch (p) {
      case "high": return "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20";
      case "medium": return "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20";
      default: return "text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20";
    }
  };

  return (
    <div className="space-y-8">
      {/* Title Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center space-x-3">
          <CheckSquare className="text-primary dark:text-brand-pink" />
          <span>Task Planner & Roadmap</span>
        </h1>
        <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">Set academic milestones and receive customized AI productivity insights.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* LEFT COLUMN: Create Task Panel */}
        <div className="lg:col-span-1">
          <div className="glass-panel p-6 rounded-3xl border border-slate-200 dark:border-zinc-800/80 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-brand-pink to-brand-teal" />
            <h3 className="font-bold text-slate-900 dark:text-white text-sm mb-4">Log Study Goal</h3>
            
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Title */}
              <div className="space-y-1.5">
                <label htmlFor="task-title" className="font-semibold text-slate-700 dark:text-zinc-300">Goal Description</label>
                <input
                  id="task-title"
                  type="text"
                  required
                  placeholder="e.g. Solve physics textbook questions, Draft essay outline"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-xl px-3.5 py-3 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none focus:border-primary/60 transition"
                />
              </div>

              {/* Priority & Category */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="task-priority" className="font-semibold text-slate-700 dark:text-zinc-300">Priority</label>
                  <select
                    id="task-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-xl px-3.5 py-3 text-slate-800 dark:text-white focus:outline-none focus:border-primary transition cursor-pointer"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="task-category" className="font-semibold text-slate-700 dark:text-zinc-300">Category</label>
                  <select
                    id="task-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-xl px-3.5 py-3 text-slate-800 dark:text-white focus:outline-none focus:border-primary transition cursor-pointer"
                  >
                    <option value="General">General</option>
                    <option value="Exam">Exam Prep</option>
                    <option value="Revision">Revision</option>
                    <option value="Project">Project</option>
                  </select>
                </div>
              </div>

              {/* Due Date */}
              <div className="space-y-1.5">
                <label htmlFor="task-due-date" className="font-semibold text-slate-700 dark:text-zinc-300">Target Date</label>
                <div className="relative">
                  <input
                    id="task-due-date"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-xl px-3.5 py-3 text-slate-800 dark:text-white focus:outline-none focus:border-primary transition cursor-pointer"
                  />
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={isSubmitting}
                aria-label={isSubmitting ? 'Saving task...' : 'Create new study goal'}
                className="w-full py-3.5 bg-gradient-to-r from-brand-pink to-brand-teal hover:opacity-95 text-white rounded-xl font-bold shadow-lg shadow-primary/10 flex items-center justify-center space-x-2 transition disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Saving goal...</span>
                  </>
                ) : (
                  <>
                    <Plus size={14} />
                    <span>Create Goal</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* MIDDLE/RIGHT COLUMN: Task Board */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">Planner Roadmap</h3>
            <span className="text-xs text-slate-500 dark:text-zinc-400" aria-live="polite" aria-atomic="true">
              {tasks.filter(t => !t.completed).length} goals remaining
            </span>
          </div>

          <div className="space-y-3">
            {tasks.length > 0 ? (
              tasks.map((task) => (
                <div 
                  key={task.id} 
                  aria-label={task.completed ? 'Completed task' : 'Pending task'}
                  className={`
                    glass-panel rounded-2xl border p-4 transition-all duration-300
                    ${task.completed ? "border-slate-100 dark:border-zinc-900 bg-slate-50/50 dark:bg-zinc-950/20 opacity-50" : "border-slate-200 dark:border-zinc-800/60 hover:border-primary/20"}
                  `}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center space-x-3 overflow-hidden">
                      {/* Completion check */}
                      <button 
                        onClick={() => handleToggleComplete(task)}
                        aria-label={task.completed ? 'Mark as incomplete' : 'Mark as complete'}
                        className="text-slate-400 dark:text-zinc-500 hover:text-secondary dark:hover:text-brand-teal transition shrink-0 cursor-pointer"
                      >
                        {task.completed ? (
                          <CheckSquare size={18} className="text-secondary dark:text-brand-teal" />
                        ) : (
                          <Square size={18} />
                        )}
                      </button>

                      <div className="overflow-hidden">
                        <span className={`text-xs font-semibold text-slate-800 dark:text-white block truncate ${task.completed ? "line-through text-slate-400 dark:text-zinc-500" : ""}`}>
                          {task.title}
                        </span>
                        
                        {/* Meta Tags */}
                        <div className="flex items-center space-x-2 mt-1.5 text-[9px] text-slate-500 dark:text-zinc-400">
                          <span className="flex items-center space-x-0.5 font-medium">
                            <Tag size={10} className="text-slate-400 dark:text-zinc-400" />
                            <span>{task.category}</span>
                          </span>
                          {task.dueDate && (
                            <span className="flex items-center space-x-0.5">
                              <Calendar size={10} />
                              <span>{new Date(task.dueDate).toISOString().split('T')[0]}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions Panel */}
                    <div className="flex items-center space-x-2 shrink-0">
                      {/* Priority Tag */}
                      <span className={`text-[9px] uppercase font-bold px-1.5 py-0.5 border rounded ${getPriorityBadgeColor(task.priority)}`}>
                        {task.priority}
                      </span>

                      {/* AI Tip Trigger */}
                      {task.productivityTip && (
                        <button
                          onClick={() => toggleTip(task.id)}
                          className="p-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-secondary dark:hover:text-brand-teal transition cursor-pointer"
                          title="View AI productivity recommendation"
                        >
                          <Sparkles size={12} className={expandedTipTaskId === task.id ? "text-secondary dark:text-brand-teal animate-pulse" : ""} />
                        </button>
                      )}

                      {/* Delete */}
                      <button
                        onClick={() => handleDeleteTask(task.id)}
                        aria-label={`Delete task: ${task.title}`}
                        className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 dark:text-zinc-500 transition cursor-pointer"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  {/* Expanded AI Tip Block */}
                  {expandedTipTaskId === task.id && task.productivityTip && (
                    <div className="mt-3 p-3 bg-secondary/5 border border-secondary/20 rounded-xl text-[11px] text-slate-700 dark:text-zinc-300 flex items-start space-x-2 animate-fade-in">
                      <AlertCircle size={14} className="text-secondary dark:text-brand-teal shrink-0 mt-0.5" />
                      <p className="leading-relaxed">
                        <strong className="text-secondary dark:text-brand-teal font-semibold">Synapto Strategy: </strong>
                        {task.productivityTip}
                      </p>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="glass-panel p-12 rounded-3xl border border-dashed border-slate-300 dark:border-zinc-700 text-center flex flex-col items-center gap-4">
                <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-brand-pink/10 to-brand-teal/10 border border-slate-200 dark:border-zinc-800 flex items-center justify-center">
                  <CheckSquare size={28} className="text-slate-300 dark:text-zinc-600" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-white text-sm">Your roadmap is clear</h4>
                  <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1 max-w-[220px] mx-auto leading-relaxed">Use the form on the left to log your first study goal and get an AI productivity tip.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
