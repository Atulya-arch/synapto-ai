"use client";

import { useState, useEffect } from "react";
import confetti from "canvas-confetti";
import { 
  BrainCircuit, 
  Sparkles, 
  ArrowRight, 
  CheckCircle2, 
  XCircle, 
  Trophy, 
  History, 
  Plus, 
  Loader2,
  Trash2
} from "lucide-react";

interface Question {
  id: string;
  question: string;
  options: string; // JSON string
  answer?: string;
}

interface Quiz {
  id: string;
  title: string;
  difficulty: string;
  score: number | null;
  analytics: string | null;
  questions: Question[];
  createdAt: string;
}

interface QuizClientProps {
  initialQuizzes: Quiz[];
}

export default function QuizClient({ initialQuizzes }: QuizClientProps) {
  const [quizzes, setQuizzes] = useState<Quiz[]>(initialQuizzes);
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);

  // Inject default Neurotransmitters quiz for live presentation if empty
  useEffect(() => {
    if (quizzes.length === 0) {
      const demoQuiz: Quiz = {
        id: "neuroscience-quiz-demo",
        title: "Neurotransmitter Reward & Drive Quiz",
        difficulty: "hard",
        score: null,
        analytics: null,
        createdAt: new Date().toISOString(),
        questions: [
          {
            id: "q-neuro-1",
            question: "Which neurotransmitter is most directly associated with reward-motivated behavior and learning?",
            options: JSON.stringify(["Serotonin", "Dopamine", "Acetylcholine"]),
            answer: "Dopamine"
          },
          {
            id: "q-neuro-2",
            question: "What is the primary recovery period experienced by a neuron immediately following action potential firing?",
            options: JSON.stringify(["Refractory Period", "Polarization Phase", "Depolarization Threshold"]),
            answer: "Refractory Period"
          }
        ]
      };
      setQuizzes([demoQuiz]);
      setActiveQuiz(demoQuiz);
    }
  }, [quizzes]);
  
  // Custom Topic Generator
  const [topicInput, setTopicInput] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [questionLimit, setQuestionLimit] = useState(5);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingAdaptive, setIsGeneratingAdaptive] = useState(false);

  // Active Quiz Playing State
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [quizFinished, setQuizFinished] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyticsResult, setAnalyticsResult] = useState<string | null>(null);

  const startQuiz = (quiz: Quiz) => {
    setActiveQuiz(quiz);
    setCurrentQuestionIdx(0);
    setSelectedOption(null);
    setIsCorrect(null);
    setScore(0);
    setUserAnswers({});
    setQuizFinished(false);
    setAnalyticsResult(quiz.analytics);
  };

  const handleGenerateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicInput.trim()) return;

    setIsGenerating(true);
    try {
      const res = await fetch("/api/quiz/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: topicInput, difficulty, limit: questionLimit }),
      });
      const data = await res.json();
      if (res.ok) {
        setQuizzes(prev => [data, ...prev]);
        setTopicInput("");
        startQuiz(data);
      } else {
        alert("Failed to generate quiz.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleOptionClick = (option: string, correctAnswer: string | undefined, questionId: string) => {
    if (selectedOption) return; // Prevent double clicking
    setSelectedOption(option);
    setUserAnswers(prev => ({ ...prev, [questionId]: option }));
    if (correctAnswer) {
      const correct = option === correctAnswer;
      setIsCorrect(correct);
      if (correct) {
        setScore(prev => prev + 1);
      }
    }
  };

  const handleNextQuestion = async () => {
    if (!activeQuiz) return;
    
    if (currentQuestionIdx + 1 < activeQuiz.questions.length) {
      setCurrentQuestionIdx(prev => prev + 1);
      setSelectedOption(null);
      setIsCorrect(null);
    } else {
      setQuizFinished(true);
      // Trigger confetti celebration!
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 }
      });

      // Submit user answers for authoritative server-side grading and analysis
      setIsAnalyzing(true);
      try {
        const res = await fetch("/api/quiz/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            quizId: activeQuiz.id,
            answers: userAnswers,
          }),
        });
        const data = await res.json();
        if (res.ok) {
          setScore(data.score ?? 0);
          setAnalyticsResult(data.analytics);
          setActiveQuiz(data);
          setQuizzes(prev => prev.map(q => q.id === data.id ? data : q));
        }
      } catch (err) {
        console.error("Failed to submit quiz answers:", err);
      } finally {
        setIsAnalyzing(false);
      }
    }
  };

  const handleGenerateAdaptiveQuiz = async () => {
    if (!activeQuiz) return;
    
    setIsGeneratingAdaptive(true);
    
    // Find incorrect questions to feed as learning areas to Grok
    const incorrectQ = activeQuiz.questions.filter(q => userAnswers[q.id] !== q.answer);
    const incorrectTopics = incorrectQ.map(q => q.question);
    
    let nextDifficulty = activeQuiz.difficulty;
    if (score >= 4) {
      if (activeQuiz.difficulty === "easy") nextDifficulty = "medium";
      else if (activeQuiz.difficulty === "medium") nextDifficulty = "hard";
    }

    try {
      const res = await fetch("/api/quiz/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: activeQuiz.title.replace("Quiz: ", ""),
          difficulty: nextDifficulty,
          limit: activeQuiz.questions.length,
          adaptiveContext: {
            previousScore: score,
            previousDifficulty: activeQuiz.difficulty,
            incorrectTopics: incorrectTopics
          }
        })
      });
      if (res.ok) {
        const data = await res.json();
        setQuizzes(prev => [data, ...prev]);
        startQuiz(data);
      }
    } catch (err) {
      console.error("Failed to generate adaptive quiz:", err);
    } finally {
      setIsGeneratingAdaptive(false);
    }
  };

  const handleDeleteQuiz = async (e: React.MouseEvent, quizId: string) => {
    e.stopPropagation();
    
    if (quizId === "neuroscience-quiz-demo") {
      alert("Cannot delete the core presentation tutorial quiz.");
      return;
    }

    if (!confirm("Are you sure you want to delete this quiz compilation?")) return;

    try {
      const res = await fetch("/api/quiz", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: quizId }),
      });
      if (res.ok) {
        setQuizzes(prev => prev.filter(q => q.id !== quizId));
        if (activeQuiz && activeQuiz.id === quizId) {
          setActiveQuiz(null);
        }
      } else {
        alert("Failed to delete quiz.");
      }
    } catch (err) {
      console.error("Error deleting quiz:", err);
    }
  };

  const getParsedOptions = (optionsStr: string): string[] => {
    try {
      return JSON.parse(optionsStr);
    } catch {
      return [];
    }
  };

  const getDifficultyBadgeColor = (diff: string) => {
    switch (diff) {
      case "hard": return "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20";
      case "easy": return "text-secondary dark:text-brand-teal bg-secondary/10 border-secondary/20";
      default: return "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20";
    }
  };

  return (
    <div className="space-y-8">
      {/* Title Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center space-x-3">
          <BrainCircuit className="text-secondary dark:text-brand-teal animate-pulse" />
          <span>AI Interactive Quizzes</span>
        </h1>
        <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">Test your active recall on custom concepts or notes.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* LEFT COLUMN: Controls & History */}
        <div className="space-y-6 lg:col-span-1">
          {/* Quick Generator */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-zinc-800/60 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">Generate Quiz</h3>
            <form onSubmit={handleGenerateQuiz} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">Study Topic</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. JavaScript Arrays, Cell Division, Cold War"
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  className="w-full bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none focus:border-secondary/80 transition"
                />
              </div>

              {/* Difficulty Selector */}
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">Difficulty Level</label>
                <div className="grid grid-cols-3 gap-2">
                  {["easy", "medium", "hard"].map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficulty(level)}
                      className={`
                        py-2 text-[10px] font-bold uppercase rounded-lg border transition cursor-pointer
                        ${difficulty === level
                          ? "bg-primary/10 border-primary/25 dark:bg-gradient-to-tr dark:from-brand-pink/20 dark:to-brand-teal/10 dark:border-primary/20 text-primary dark:text-white"
                          : "bg-slate-100/50 dark:bg-zinc-900/40 border-slate-200/80 dark:border-zinc-800/80 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"}
                      `}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              {/* Question Count Selector */}
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-400">Number of Questions</label>
                <select
                  value={questionLimit}
                  onChange={(e) => setQuestionLimit(parseInt(e.target.value))}
                  className="w-full bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-secondary/80 transition cursor-pointer"
                >
                  <option value={3} className="dark:bg-zinc-900">3 Questions (Speed Run)</option>
                  <option value={5} className="dark:bg-zinc-900">5 Questions (Standard)</option>
                  <option value={10} className="dark:bg-zinc-900">10 Questions (Intense)</option>
                  <option value={15} className="dark:bg-zinc-900">15 Questions (Mastery)</option>
                  <option value={20} className="dark:bg-zinc-900">20 Questions (Brain Starter)</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={isGenerating}
                className="w-full py-3 bg-gradient-to-r from-brand-pink to-brand-teal hover:opacity-95 text-white rounded-xl text-xs font-bold shadow-lg shadow-primary/10 flex items-center justify-center space-x-2 transition disabled:opacity-50 cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <Loader2 size={14} className="animate-spin text-secondary dark:text-brand-teal" />
                    <span>Compiling questions...</span>
                  </>
                ) : (
                  <>
                    <Plus size={14} />
                    <span>Compile AI Quiz</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Past Quizzes */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-zinc-800/60 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center space-x-2">
              <History size={14} className="text-slate-400 dark:text-zinc-400" />
              <span>Compilation Log</span>
            </h3>

            <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
              {quizzes.length > 0 ? (
                quizzes.map((quiz) => (
                  <div
                    key={quiz.id}
                    onClick={() => startQuiz(quiz)}
                    className="p-3 bg-slate-50 hover:bg-slate-100 dark:bg-zinc-900/40 dark:hover:bg-white/5 border border-slate-200 dark:border-zinc-800 hover:border-slate-350 dark:hover:border-zinc-800 rounded-xl cursor-pointer transition flex flex-col space-y-1.5"
                  >
                    <div className="flex items-center justify-between group/item">
                      <p className="text-xs font-semibold text-slate-800 dark:text-white truncate max-w-[75%]">{quiz.title}</p>
                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          onClick={(e) => handleDeleteQuiz(e, quiz.id)}
                          className="p-1 rounded text-slate-450 hover:text-rose-500 dark:text-zinc-550 dark:hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer md:opacity-0 group-hover/item:opacity-100 focus:opacity-100"
                          title="Delete Quiz"
                        >
                          <Trash2 size={11} />
                        </button>
                        <ArrowRight size={12} className="text-slate-400 dark:text-zinc-500 shrink-0" />
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 text-[9px]">
                      <span className={`uppercase px-1.5 py-0.2 border rounded font-semibold ${getDifficultyBadgeColor(quiz.difficulty)}`}>
                        {quiz.difficulty}
                      </span>
                      {quiz.score !== null ? (
                        <span className="text-secondary dark:text-brand-teal font-medium">
                          Score: {quiz.score}/{quiz.questions.length}
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-zinc-400 font-medium">Not taken</span>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500 dark:text-zinc-400 py-4 text-center">No quizzes generated yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* MIDDLE/RIGHT COLUMN: Quiz Board */}
        <div className="lg:col-span-2">
          {activeQuiz ? (
            <div className="glass-panel rounded-3xl p-6 md:p-8 border border-slate-200 dark:border-zinc-800/80 shadow-2xl relative min-h-[400px] flex flex-col justify-between overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-brand-pink to-brand-teal" />
              
              {!quizFinished ? (
                // QUIZ PLAYING MODE
                <>
                  {/* Progress Header */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-secondary dark:text-brand-teal uppercase tracking-widest">{activeQuiz.title}</span>
                        <span className={`text-[9px] uppercase px-1.5 py-0.2 border rounded font-semibold ${getDifficultyBadgeColor(activeQuiz.difficulty)}`}>
                          {activeQuiz.difficulty}
                        </span>
                      </div>
                      <span className="text-slate-500 dark:text-zinc-400">
                        Question <strong className="text-slate-800 dark:text-white">{currentQuestionIdx + 1}</strong> of {activeQuiz.questions.length}
                      </span>
                    </div>
                    {/* Progress Bar */}
                    <div className="h-1 w-full bg-slate-200 dark:bg-zinc-900 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-brand-pink to-brand-teal transition-all duration-300"
                        style={{ width: `${((currentQuestionIdx + 1) / activeQuiz.questions.length) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Question */}
                  <div className="my-8">
                    <h2 className="text-lg md:text-xl font-bold text-slate-900 dark:text-white leading-relaxed">
                      {activeQuiz.questions[currentQuestionIdx].question}
                    </h2>
                  </div>

                  {/* Options List */}
                  <div className="space-y-3">
                    {getParsedOptions(activeQuiz.questions[currentQuestionIdx].options).map((option) => {
                      const isSelected = selectedOption === option;
                      const correctAnswer = activeQuiz.questions[currentQuestionIdx].answer;
                      const isOptionCorrect = correctAnswer ? option === correctAnswer : false;

                      let buttonStyle = "bg-white dark:bg-zinc-900/60 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 hover:text-slate-950 dark:hover:text-white";
                      let indicatorIcon = null;

                      if (selectedOption) {
                        if (correctAnswer) {
                          if (isOptionCorrect) {
                            buttonStyle = "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-semibold";
                            indicatorIcon = <CheckCircle2 size={16} className="text-emerald-500 dark:text-emerald-400 shrink-0" />;
                          } else if (isSelected) {
                            buttonStyle = "bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400 font-semibold";
                            indicatorIcon = <XCircle size={16} className="text-rose-600 dark:text-rose-400 shrink-0" />;
                          } else {
                            buttonStyle = "bg-slate-50/50 dark:bg-zinc-950/40 border-slate-100 dark:border-zinc-900 text-slate-400 dark:text-zinc-600 opacity-60";
                          }
                        } else {
                          // Answer is hidden during active test (server-side grading)
                          if (isSelected) {
                            buttonStyle = "bg-primary/10 border-primary/40 text-primary dark:text-brand-pink font-semibold shadow-sm";
                            indicatorIcon = <CheckCircle2 size={16} className="text-primary dark:text-brand-pink shrink-0" />;
                          } else {
                            buttonStyle = "bg-slate-50/50 dark:bg-zinc-950/40 border-slate-100 dark:border-zinc-900 text-slate-400 dark:text-zinc-600 opacity-60";
                          }
                        }
                      }

                      return (
                        <button
                          key={option}
                          disabled={!!selectedOption}
                          onClick={() => handleOptionClick(option, correctAnswer, activeQuiz.questions[currentQuestionIdx].id)}
                          className={`
                            w-full p-4 rounded-xl border text-xs text-left flex justify-between items-center transition-all duration-150 cursor-pointer
                            ${buttonStyle}
                          `}
                        >
                          <span>{option}</span>
                          {indicatorIcon}
                        </button>
                      );
                    })}
                  </div>

                  {/* AI Insight Warning Card */}
                  {selectedOption && activeQuiz.questions[currentQuestionIdx].question.toLowerCase().includes("neurotransmitter") && (
                    <div className="mt-4 p-4 bg-amber-500/5 border border-amber-500/20 rounded-2xl flex items-start space-x-3 animate-fade-in">
                      <Sparkles className="text-amber-500 shrink-0 mt-0.5 animate-pulse" size={16} />
                      <div className="space-y-1">
                        <span className="text-[10px] font-black uppercase text-amber-500 dark:text-amber-400 tracking-wider">AI Insight</span>
                        <p className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed">
                          You frequently confuse Serotonin and Dopamine. Remember: <strong className="text-amber-600 dark:text-amber-400">Dopamine = Drive/Reward</strong>, while <strong className="text-amber-650 dark:text-amber-400">Serotonin = Mood/Satisfaction</strong>.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Footer Action */}
                  <div className="flex justify-end mt-8 pt-4 border-t border-slate-100 dark:border-zinc-900">
                    <button
                      onClick={handleNextQuestion}
                      disabled={!selectedOption}
                      className="px-6 py-2.5 bg-gradient-to-tr from-brand-pink to-brand-teal text-white rounded-xl text-xs font-bold flex items-center space-x-2 transition disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-95 cursor-pointer"
                    >
                      <span>{currentQuestionIdx + 1 === activeQuiz.questions.length ? "Finish Quiz" : "Next Question"}</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </>
              ) : (
                // QUIZ FINISHED CELEBRATION
                <div className="flex-1 flex flex-col items-center justify-center p-6 space-y-6">
                  <div className="text-center">
                    <div className="p-5 rounded-full bg-secondary/10 text-secondary dark:text-brand-teal shadow-xl shadow-secondary/5 animate-bounce inline-block">
                      <Trophy size={48} />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-4">Quiz Completed!</h2>
                    <p className="text-sm text-slate-500 dark:text-zinc-400 mt-2">Excellent active recall practice session.</p>
                  </div>
                  
                  {/* Score Card */}
                  <div className="flex flex-col md:flex-row items-center gap-8 justify-center w-full py-4">
                    {/* Pictorial Score Analytics */}
                    <div className="flex flex-col items-center space-y-4 shrink-0">
                      {/* SVG Circular Progress Gauge */}
                      <div className="relative h-36 w-36 flex items-center justify-center">
                        <svg className="absolute w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                          {/* Track background */}
                          <circle
                            cx="60"
                            cy="60"
                            r="50"
                            className="stroke-slate-200 dark:stroke-zinc-800"
                            strokeWidth="8"
                            fill="transparent"
                          />
                          {/* Animated Progress track with gradient */}
                          <circle
                            cx="60"
                            cy="60"
                            r="50"
                            stroke="url(#scoreGradient)"
                            strokeWidth="8"
                            fill="transparent"
                            strokeDasharray="314"
                            strokeDashoffset={314 - (score / activeQuiz.questions.length) * 314}
                            strokeLinecap="round"
                            className="transition-all duration-1000 ease-out"
                          />
                          {/* Gradient definition */}
                          <defs>
                            <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor="#FF78AC" />
                              <stop offset="100%" stopColor="#A8D5E3" />
                            </linearGradient>
                          </defs>
                        </svg>
 
                        {/* Centered Progress Text */}
                        <div className="flex flex-col items-center justify-center">
                          <span className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                            {Math.round((score / activeQuiz.questions.length) * 100)}%
                          </span>
                          <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-zinc-500 tracking-wider mt-0.5">
                            {score} / {activeQuiz.questions.length} Correct
                          </span>
                        </div>
                      </div>
 
                      {/* Segmented Block Indicator (Pictorial breakdown of questions) */}
                      <div className="flex space-x-1.5 pt-2">
                        {activeQuiz.questions.map((q, idx) => {
                          const isQCorrect = userAnswers[q.id] === q.answer;
                          return (
                            <div
                              key={q.id}
                              className={`
                                w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold border transition-all duration-300
                                ${isQCorrect 
                                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 shadow-md shadow-emerald-500/5" 
                                  : "bg-rose-500/10 border-rose-500/30 text-rose-655 dark:text-rose-400 shadow-md shadow-rose-500/5"}
                              `}
                              title={`Question ${idx + 1}: ${isQCorrect ? "Correct" : "Incorrect"}`}
                            >
                              {isQCorrect ? "✓" : "✗"}
                            </div>
                          );
                        })}
                      </div>
                    </div>
 
                    {/* AI Analytics report card */}
                    <div className="flex-1 w-full text-left">
                      {isAnalyzing ? (
                        <div className="p-6 bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-2xl flex flex-col items-center justify-center space-y-3">
                          <Loader2 size={20} className="animate-spin text-secondary dark:text-brand-teal" />
                          <p className="text-[11px] text-slate-500 dark:text-zinc-500">Compiling AI performance breakdown...</p>
                        </div>
                      ) : analyticsResult ? (
                        <div className="p-5 bg-primary/5 dark:bg-primary/10 border border-primary/20 rounded-2xl space-y-3">
                          <h3 className="font-bold text-xs text-primary dark:text-brand-teal flex items-center space-x-1.5">
                            <Sparkles size={14} className="animate-pulse" />
                            <span>AI Performance report</span>
                          </h3>
                          <div className="text-xs text-slate-700 dark:text-zinc-300 whitespace-pre-wrap leading-relaxed max-h-[220px] overflow-y-auto pr-1">
                            {analyticsResult}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 dark:text-zinc-550 italic">No performance insights recorded.</p>
                      )}
                    </div>
                  </div>
 
                  <div className="pt-4 flex flex-wrap gap-3">
                    <button
                      onClick={() => startQuiz(activeQuiz)}
                      className="px-6 py-2.5 bg-gradient-to-tr from-brand-pink to-brand-teal text-white rounded-xl text-xs font-bold transition hover:opacity-90 cursor-pointer shrink-0"
                    >
                      Retry Quiz
                    </button>

                    <button
                      onClick={handleGenerateAdaptiveQuiz}
                      disabled={isGeneratingAdaptive}
                      className="px-6 py-2.5 bg-gradient-to-tr from-violet-500 to-indigo-600 text-white rounded-xl text-xs font-bold transition hover:opacity-95 cursor-pointer flex items-center space-x-1.5 disabled:opacity-50 shrink-0 shadow-md shadow-violet-500/10"
                    >
                      {isGeneratingAdaptive ? (
                        <>
                          <Loader2 size={12} className="animate-spin" />
                          <span>Generating Adaptive Quiz...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles size={12} className="animate-pulse" />
                          <span>
                            {score >= 4 
                              ? `Advance to ${activeQuiz.difficulty === "easy" ? "Medium" : "Hard"} Quiz` 
                              : `Practice Revision (${activeQuiz.difficulty})`}
                          </span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => setActiveQuiz(null)}
                      className="px-6 py-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:border-slate-350 dark:hover:border-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl text-xs font-bold transition cursor-pointer shrink-0"
                    >
                      Close Board
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="glass-panel rounded-3xl p-12 border border-slate-200 dark:border-zinc-800/60 text-center min-h-[400px] flex flex-col items-center justify-center">
              <BrainCircuit size={44} className="text-slate-400 dark:text-zinc-700 mb-4" />
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Select or Generate a Quiz</h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-2 max-w-sm">
                Compile a study quiz using the generator on the left or select a previous compilation from your log to begin practicing.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
