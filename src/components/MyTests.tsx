import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ClipboardList,
  Play,
  CheckCircle2,
  FileCheck2,
  Loader2,
  RefreshCw,
  Building2,
  MessageSquare,
} from "lucide-react";
import {
  fetchMyExams,
  resumeExam,
  markExamComplete,
  fetchMyScorecard,
  generateScorecard,
  type CandidateExamSummary,
  type ExamSession,
  type Job,
  type Scorecard,
} from "../api";
import ScorecardModal from "./ScorecardModal";

interface Props {
  candidateName: string;
  onResume: (exam: ExamSession, job: Job) => void;
}

export default function MyTests({ candidateName, onResume }: Props) {
  const [exams, setExams] = useState<CandidateExamSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<{
    scorecard: Scorecard;
    exam: CandidateExamSummary;
  } | null>(null);

  const loadExams = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchMyExams();
      setExams(data);
    } catch {
      setError("Could not load your tests. Make sure FastAPI is running.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExams();
  }, []);

  const handleResume = async (examId: string) => {
    setBusyId(examId);
    try {
      const data = await resumeExam(examId);
      onResume(data.exam, data.job);
    } catch {
      setError("Failed to resume this test.");
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkComplete = async (exam: CandidateExamSummary) => {
    setBusyId(exam.exam_id);
    setError("");
    try {
      await markExamComplete(exam.exam_id);
      if (exam.turns_count > 0 && exam.overall_score === null) {
        try {
          await generateScorecard(exam.exam_id);
        } catch {
          // Status is already marked complete; scorecard can be generated/viewed later
        }
      }
      await loadExams();
    } catch {
      setError("Failed to mark test as complete.");
    } finally {
      setBusyId(null);
    }
  };

  const handleViewScorecard = async (exam: CandidateExamSummary) => {
    setBusyId(exam.exam_id);
    try {
      const card = await fetchMyScorecard(exam.exam_id);
      setSelected({ scorecard: card, exam });
    } catch {
      setError("No scorecard is available for this test yet.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-indigo-400" />
            My Tests
          </h2>
          <p className="text-sm text-slate-400">
            Resume any in-progress coding test from where you left off, mark it complete, or review your scorecards.
          </p>
        </div>
        <button
          onClick={loadExams}
          className="flex items-center gap-2 text-xs px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm px-4 py-3">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
        </div>
      ) : exams.length === 0 ? (
        <div className="text-center py-16 rounded-xl border border-slate-800 bg-slate-900/50 text-slate-400 text-sm">
          You haven't started any tests yet. Head to <strong>Jobs</strong> to start a live proof-of-work exam!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {exams.map((e, idx) => {
            const isComplete = e.status === "completed";
            const isBusy = busyId === e.exam_id;

            return (
              <motion.div
                key={e.exam_id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className="rounded-xl bg-slate-900/80 border border-slate-800 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-lg font-semibold text-white">{e.job_title}</h3>
                    <span
                      className={`shrink-0 text-xs px-2.5 py-0.5 rounded-full font-medium ${
                        isComplete
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {isComplete ? "Completed" : "In Progress"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mb-3">
                    <span className="flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5" /> {e.company}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300">
                      {e.language}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5" /> {e.turns_count} voice turns
                    </span>
                  </div>

                  {e.overall_score !== null && (
                    <div className="flex items-center gap-3 text-xs bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-2">
                      <span className="text-slate-400">Score:</span>
                      <span className="font-bold text-indigo-400">
                        {Math.round(e.overall_score)}/100
                      </span>
                      <span className="text-slate-600">•</span>
                      <span className="text-slate-200">{e.recommendation}</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {!isComplete ? (
                    <>
                      <button
                        onClick={() => handleResume(e.exam_id)}
                        disabled={isBusy}
                        className="flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white transition"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                        Resume
                      </button>
                      <button
                        onClick={() => handleMarkComplete(e)}
                        disabled={isBusy}
                        className="flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 disabled:opacity-50 transition"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark Complete
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => handleViewScorecard(e)}
                      disabled={isBusy || e.overall_score === null}
                      className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white transition"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      {e.overall_score !== null ? "View Scorecard" : "Completed (No Scorecard)"}
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {selected && (
        <ScorecardModal
          scorecard={selected.scorecard}
          candidateName={candidateName}
          jobTitle={selected.exam.job_title}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}