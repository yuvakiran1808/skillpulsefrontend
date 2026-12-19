import { motion } from "framer-motion";
import { X, CheckCircle2, AlertTriangle, MessageSquareQuote, Code } from "lucide-react";
import type { Scorecard } from "../api";

interface Props {
  scorecard: Scorecard;
  candidateName?: string;
  jobTitle?: string;
  onClose: () => void;
}

export default function ScorecardModal({ scorecard, candidateName, jobTitle, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-700 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between mb-5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              Evidence-Backed Scorecard
            </span>
            <h2 className="text-2xl font-bold text-white mt-0.5">
              {candidateName || "Candidate Evaluation"}
            </h2>
            {jobTitle && <p className="text-sm text-slate-400">{jobTitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-center">
            <p className="text-xs text-slate-400">Overall</p>
            <p className="text-2xl font-bold text-indigo-400">{Math.round(scorecard.overall_score)}/100</p>
          </div>
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-center">
            <p className="text-xs text-slate-400">Code Score</p>
            <p className="text-2xl font-bold text-emerald-400">{scorecard.code_score}</p>
          </div>
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-center">
            <p className="text-xs text-slate-400">Reasoning</p>
            <p className="text-2xl font-bold text-amber-400">{scorecard.reasoning_score}</p>
          </div>
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-center">
            <p className="text-xs text-slate-400">Verdict</p>
            <p className="text-base font-bold text-white mt-1">{scorecard.recommendation}</p>
          </div>
        </div>

        {/* Rubric Evidence */}
        <h3 className="text-sm font-semibold text-white mb-3">Rubric Breakdown & Evidence Trace</h3>
        <div className="space-y-3 mb-6">
          {scorecard.rubric_breakdown.map((item, i) => (
            <div key={i} className="rounded-xl bg-slate-950/70 border border-slate-800 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-white text-sm">{item.criterion}</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                  {item.score} / 10
                </span>
              </div>
              <div className="text-xs text-slate-300 bg-slate-900 rounded-lg p-2.5 mb-2 font-mono flex gap-2">
                <Code className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span className="break-all">{item.code_evidence}</span>
              </div>
              <div className="text-xs text-slate-300 italic flex gap-2">
                <MessageSquareQuote className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                <span>"{item.transcript_quote}"</span>
              </div>
            </div>
          ))}
        </div>

        {/* Strengths & Gaps */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
          <div className="rounded-xl bg-emerald-500/5 border border-emerald-500/20 p-4">
            <h4 className="text-xs font-semibold text-emerald-400 uppercase mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Strengths
            </h4>
            <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
              {scorecard.strengths.map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          </div>
          <div className="rounded-xl bg-amber-500/5 border border-amber-500/20 p-4">
            <h4 className="text-xs font-semibold text-amber-400 uppercase mb-2 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" /> Areas to Probe
            </h4>
            <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
              {scorecard.gaps.map((g, i) => <li key={i}>{g}</li>)}
            </ul>
          </div>
        </div>

        {/* Next Round Questions */}
        <div className="rounded-xl bg-slate-950 border border-slate-800 p-4">
          <h4 className="text-xs font-semibold text-slate-300 uppercase mb-2">Recommended Next-Round Questions</h4>
          <ul className="space-y-1 text-xs text-slate-400 list-disc pl-4">
            {scorecard.next_round_questions.map((q, i) => <li key={i}>{q}</li>)}
          </ul>
        </div>
      </motion.div>
    </div>
  );
}