"use client";

import { useState } from "react";
import { 
  Sparkles, 
  X, 
  Loader2, 
  Mic, 
  MessageSquare,
  Send
} from "lucide-react";

export default function GlobalChat() {
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<Array<{ sender: "user" | "ai"; text: string }>>([
    { sender: "ai", text: "Hi! I am Synapto, your study companion. Ask me any conceptual question or let me help you with notes/tasks!" }
  ]);
  const [chatLoading, setChatLoading] = useState(false);
  const [socraticMode, setSocraticMode] = useState(false);
  const [isDictating, setIsDictating] = useState(false);

  const runVoiceSimulation = () => {
    setIsDictating(true);
    setChatInput("");
    const text = "How do synapses transmit signals?";
    let currentText = "";
    let index = 0;
    const interval = setInterval(() => {
      if (index < text.length) {
        currentText += text[index];
        setChatInput(currentText);
        index++;
      } else {
        clearInterval(interval);
        setIsDictating(false);
      }
    }, 40);
  };

  const handleSimulateVoice = () => {
    if (isDictating) return;

    // Check for native browser Speech Recognition API
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.lang = "en-US";
        recognition.interimResults = false;

        recognition.onstart = () => {
          setIsDictating(true);
          setChatInput("Listening...");
        };

        recognition.onerror = (e: any) => {
          console.error("Speech recognition error type:", e.error);
          setIsDictating(false);
          setChatInput("");
          // Fallback to letter-by-letter typing simulation
          runVoiceSimulation();
        };

        recognition.onend = () => {
          setIsDictating(false);
        };

        recognition.onresult = (event: any) => {
          const resultText = event.results[0][0].transcript;
          setChatInput(resultText);
        };

        recognition.start();
      } catch (err) {
        console.error("Failed to start speech recognition:", err);
        runVoiceSimulation();
      }
    } else {
      // Fallback if browser doesn't support Web Speech API
      runVoiceSimulation();
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const userMsg = chatInput;
    setChatMessages(prev => [...prev, { sender: "user", text: userMsg }]);
    setChatInput("");
    setChatLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg, socratic: socraticMode }),
      });
      const data = await res.json();
      if (res.ok) {
        setChatMessages(prev => [...prev, { sender: "ai", text: data.response }]);
      } else {
        setChatMessages(prev => [...prev, { sender: "ai", text: "Sorry, I had an error answering that. Please try again." }]);
      }
    } catch (err) {
      console.error(err);
      setChatMessages(prev => [...prev, { sender: "ai", text: "Network error. Please try again later." }]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {chatOpen ? (
        <div className="w-80 sm:w-96 h-[480px] glass-panel rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl flex flex-col justify-between overflow-hidden glow-purple">
          {/* Chat Header */}
          <div className="p-4 bg-gradient-to-r from-brand-pink to-brand-teal text-white flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sparkles size={16} className="animate-spin-slow" />
              <span className="font-bold text-sm">Synapto AI Assistant</span>
            </div>
            <button onClick={() => setChatOpen(false)} className="hover:opacity-85 text-white cursor-pointer">
              <X size={18} />
            </button>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
            {chatMessages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`
                  max-w-[85%] rounded-2xl px-4 py-2.5 leading-relaxed
                  ${msg.sender === "user" 
                    ? "bg-primary text-white rounded-tr-none" 
                    : "bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-800 dark:text-zinc-100 rounded-tl-none"}
                `}>
                  {msg.text}
                </div>
              </div>
            ))}
            
            {/* Presets and Analogy chips */}
            {chatMessages.length === 1 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button 
                  type="button"
                  onClick={() => {
                    setChatMessages(prev => [
                      ...prev, 
                      { sender: "user", text: "Yes please, use an analogy to explain Action Potential." },
                      { sender: "ai", text: "Think of Action Potential like flushing a toilet: it's all or nothing. Once triggered, it fires completely with the same intensity every time, and then it needs a refractory recovery period before it can fire again." }
                    ]);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary dark:text-brand-pink border border-primary/20 text-[10px] font-semibold transition cursor-pointer"
                >
                  💡 toilet analogy: Action Potential
                </button>
              </div>
            )}

            {chatLoading && (
              <div className="flex justify-start">
                <div className="bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl rounded-tl-none px-4 py-2.5 flex items-center space-x-1.5">
                  <Loader2 size={12} className="animate-spin text-secondary dark:text-brand-teal" />
                  <span className="text-[10px] text-slate-500 dark:text-zinc-400">Synapto is thinking...</span>
                </div>
              </div>
            )}
          </div>

          {/* Mode Selectors & Voice Control */}
          <div className="px-3 py-1.5 bg-slate-100/50 dark:bg-zinc-900/60 border-t border-slate-200 dark:border-zinc-800/80 flex items-center justify-between text-[10px]">
            <div className="flex items-center space-x-1.5">
              <button
                type="button"
                onClick={() => setSocraticMode(!socraticMode)}
                className={`px-2 py-0.5 rounded-md font-bold uppercase transition border cursor-pointer ${socraticMode ? "bg-primary/20 border-primary/40 text-primary dark:text-brand-pink" : "bg-transparent border-slate-300 dark:border-zinc-700 text-slate-500 dark:text-zinc-400"}`}
              >
                Socratic Mode {socraticMode ? "ON" : "OFF"}
              </button>
            </div>
            <div className="flex items-center space-x-1">
              {socraticMode && (
                <span className="text-[8px] font-extrabold uppercase text-primary dark:text-brand-pink animate-pulse mr-1">Tutor Active</span>
              )}
              <button
                type="button"
                onClick={handleSimulateVoice}
                disabled={isDictating}
                className={`p-1 rounded-md border transition cursor-pointer ${isDictating ? "bg-red-500/10 border-red-500/30 text-red-500 animate-pulse" : "bg-transparent border-slate-300 dark:border-zinc-700 text-slate-500 dark:text-zinc-400 hover:text-primary"}`}
                title="Voice dictation simulation"
              >
                <Mic size={12} />
              </button>
            </div>
          </div>

          {/* Chat Input */}
          <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-200 dark:border-zinc-800/80 bg-slate-50 dark:bg-zinc-900/40 flex items-center space-x-2">
            <input
              type="text"
              placeholder="Ask Synapto AI a question..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              disabled={isDictating}
              className="flex-1 bg-white dark:bg-zinc-950/80 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-primary transition disabled:opacity-60"
            />
            <button 
              type="submit" 
              className="p-2 bg-gradient-to-tr from-brand-pink to-brand-teal text-white rounded-xl hover:opacity-90 active:scale-95 transition cursor-pointer"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setChatOpen(true)}
          className="p-4 rounded-full bg-gradient-to-tr from-brand-pink to-brand-teal text-white hover:scale-105 shadow-2xl active:scale-95 transition-all flex items-center justify-center glow-purple relative group cursor-pointer"
        >
          <MessageSquare size={24} />
          <span className="absolute -top-10 right-0 scale-0 group-hover:scale-100 transition-all bg-slate-950 dark:bg-zinc-900 text-[10px] font-semibold text-white px-2 py-1 border border-slate-800 dark:border-zinc-800 rounded-lg whitespace-nowrap">
            Chat with Synapto AI
          </span>
        </button>
      )}
    </div>
  );
}
