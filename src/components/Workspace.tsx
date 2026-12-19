import { useState } from "react";
import Editor from "@monaco-editor/react";
import { motion } from "framer-motion";
import {
  Play,
  Mic,
  MicOff,
  Send,
  Terminal,
  Sparkles,
  FileCode2,
  Loader2,
  Flag,
} from "lucide-react";
import {
  runCode,
  sendInterviewTurn,
  playElevenLabsTTS,
  generateScorecard,
  type ExamSession,
  type Job,
  type Scorecard,
} from "../api";

interface ChatMsg {
  role: "ai" | "user";
  topic?: string;
  text: string;
}

interface Props {
  exam: ExamSession;
  job: Job;
  onScorecardReady: (scorecard: Scorecard) => void;
}

const getLanguageFromFilename = (filename: string): string => {
  const ext = filename.split(".").pop()?.toLowerCase() || "";
  const map: Record<string, string> = {
    py: "python",
    js: "javascript",
    jsx: "javascript",
    ts: "typescript",
    tsx: "typescript",
    java: "java",
    cpp: "cpp",
    c: "c",
    go: "go",
    rs: "rust",
    rb: "ruby",
    php: "php",
    sql: "sql",
    html: "html",
    css: "css",
    json: "json",
    sh: "shell",
  };
  return map[ext] || "plaintext";
};

export default function Workspace({ exam, job, onScorecardReady }: Props) {
  const [files, setFiles] = useState<Record<string, string>>(
    Object.keys(exam.current_files || {}).length > 0
      ? exam.current_files
      : exam.starter_files
  );
  const fileNames = Object.keys(files);
  const [activeFile, setActiveFile] = useState<string>(fileNames[0] || exam.entrypoint);

  const [terminalOutput, setTerminalOutput] = useState<string>(
    exam.last_terminal_output || "$ Ready to run. Click 'Run Code' to execute."
  );
  const [running, setRunning] = useState(false);

  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [answerInput, setAnswerInput] = useState("");
  const [interviewStarted, setInterviewStarted] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [listening, setListening] = useState(false);
  const [scoring, setScoring] = useState(false);

  const handleRun = async () => {
    setRunning(true);
    setTerminalOutput("$ Executing...");
    try {
      const res = await runCode(exam.id, files, exam.entrypoint);
      const text = [
        res.stdout ? res.stdout : "",
        res.stderr ? `\n[stderr]\n${res.stderr}` : "",
        `\n(exit code: ${res.exit_code})`,
      ]
        .join("")
        .trim();
      setTerminalOutput(text || "(No output)");
    } catch {
      setTerminalOutput("[error] Failed to execute code on backend.");
    } finally {
      setRunning(false);
    }
  };

  const handleAskAI = async (candidateAnswer: string | null) => {
    setThinking(true);
    try {
      if (candidateAnswer) {
        setMessages((prev) => [...prev, { role: "user", text: candidateAnswer }]);
        setAnswerInput("");
      }
      const turn = await sendInterviewTurn(exam.id, files, candidateAnswer);
      setMessages((prev) => [
        ...prev,
        { role: "ai", topic: turn.topic, text: turn.spoken_response },
      ]);
      setInterviewStarted(true);

      // Speak response with ElevenLabs (falls back to browser TTS)
      await playElevenLabsTTS(turn.spoken_response);

      if (turn.should_end) {
        await handleFinishAndScore();
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "ai", topic: "Error", text: "Could not reach AI interviewer. Check backend logs." },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const handleVoiceMic = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Browser speech recognition is not supported in this browser. Try Chrome!");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setAnswerInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const handleFinishAndScore = async () => {
    setScoring(true);
    try {
      const card = await generateScorecard(exam.id);
      onScorecardReady(card);
    } catch {
      alert("Failed to generate scorecard. Make sure at least 1 interview turn completed.");
    } finally {
      setScoring(false);
    }
  };

  return (
    <div className="h-[calc(100vh-64px)] grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
      {/* LEFT: Multi-Language Monaco Editor + Terminal */}
      <div className="lg:col-span-8 flex flex-col border-r border-slate-800 h-full overflow-hidden">
        {/* Task Banner */}
        <div className="bg-slate-900/90 border-b border-slate-800 px-4 py-2.5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <span className="text-xs font-semibold text-indigo-400 uppercase">
              {job.title} • {exam.language}
            </span>
            <p className="text-xs text-slate-300 truncate">{exam.task_instructions}</p>
          </div>
          <button
            onClick={handleRun}
            disabled={running}
            className="shrink-0 flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold px-3.5 py-2 transition"
          >
            {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            Run Code
          </button>
        </div>

        {/* File Tabs */}
        <div className="flex items-center gap-1 bg-slate-950 border-b border-slate-800 px-2 pt-1.5 overflow-x-auto">
          {fileNames.map((fname) => (
            <button
              key={fname}
              onClick={() => setActiveFile(fname)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-t-lg border-t border-x transition ${
                activeFile === fname
                  ? "bg-[#1e1e1e] text-white border-slate-700"
                  : "bg-slate-900/50 text-slate-400 border-transparent hover:text-slate-200"
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5 text-indigo-400" />
              {fname}
            </button>
          ))}
        </div>

        {/* Monaco Editor */}
        <div className="flex-1 min-h-0">
          <Editor
            height="100%"
            theme="vs-dark"
            language={getLanguageFromFilename(activeFile)}
            value={files[activeFile] || ""}
            onChange={(val) => setFiles((prev) => ({ ...prev, [activeFile]: val ?? "" }))}
            options={{
              fontSize: 14,
              minimap: { enabled: false },
              automaticLayout: true,
              scrollBeyondLastLine: false,
            }}
          />
        </div>

        {/* Terminal Output */}
        <div className="h-44 bg-[#0d1117] border-t border-slate-800 flex flex-col">
          <div className="flex items-center gap-2 px-3 py-1.5 border-b border-slate-800 text-xs text-slate-400">
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
            <span>Terminal Output ({exam.entrypoint})</span>
          </div>
          <pre className="flex-1 p-3 text-xs font-mono text-emerald-300 overflow-y-auto whitespace-pre-wrap">
            {terminalOutput}
          </pre>
        </div>
      </div>

      {/* RIGHT: Adaptive Voice Interviewer */}
      <div className="lg:col-span-4 flex flex-col bg-slate-950 h-full overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <span className="text-sm font-semibold text-white">AI Voice Interviewer</span>
          </div>
          <button
            onClick={handleFinishAndScore}
            disabled={scoring}
            className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500/20 transition"
          >
            {scoring ? <Loader2 className="w-3 h-3 animate-spin" /> : <Flag className="w-3 h-3" />}
            End & Score
          </button>
        </div>

        {/* Conversation Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 && (
            <div className="text-center py-10 px-4">
              <p className="text-sm text-slate-300 mb-2">
                When you've edited or tested your code, start the live voice review.
              </p>
              <p className="text-xs text-slate-500 mb-4">
                The AI reads your exact code diff and asks sharp human-like follow-ups.
              </p>
              <button
                onClick={() => handleAskAI(null)}
                disabled={thinking}
                className="rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 transition"
              >
                {thinking ? "Connecting..." : "Start Voice Interview"}
              </button>
            </div>
          )}

          {messages.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`rounded-xl p-3 text-sm ${
                m.role === "ai"
                  ? "bg-indigo-500/10 border border-indigo-500/25 text-slate-100"
                  : "bg-slate-800 text-slate-200 ml-6"
              }`}
            >
              {m.topic && (
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-indigo-400 mb-1">
                  {m.topic}
                </span>
              )}
              {m.text}
            </motion.div>
          ))}

          {thinking && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
              Analyzing your code diff...
            </div>
          )}
        </div>

        {/* Input + Mic Bar */}
        {interviewStarted && (
          <div className="p-3 border-t border-slate-800 bg-slate-900/70">
            <div className="flex items-center gap-2">
              <button
                onClick={handleVoiceMic}
                className={`p-2.5 rounded-lg border transition ${
                  listening
                    ? "bg-rose-600 border-rose-500 text-white animate-pulse"
                    : "bg-slate-800 border-slate-700 text-slate-300 hover:text-white"
                }`}
                title="Speak your answer"
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <input
                value={answerInput}
                onChange={(e) => setAnswerInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && answerInput.trim()) handleAskAI(answerInput.trim());
                }}
                placeholder="Speak or type your answer..."
                className="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={() => answerInput.trim() && handleAskAI(answerInput.trim())}
                disabled={thinking || !answerInput.trim()}
                className="p-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}