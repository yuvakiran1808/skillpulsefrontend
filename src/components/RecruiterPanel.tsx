import { useEffect, useMemo, useState } from "react";
import { Users, FileCheck2, Loader2, RefreshCw, Search, RotateCcw } from "lucide-react";
import {
  fetchRecruiterCandidates,
  fetchScorecard,
  type RecruiterCandidate,
  type Scorecard,
} from "../api";
import ScorecardModal from "./ScorecardModal";

export default function RecruiterPanel() {
  const [candidates, setCandidates] = useState<RecruiterCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<{
    scorecard: Scorecard;
    candidate: RecruiterCandidate;
  } | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [verdictFilter, setVerdictFilter] = useState("all");
  const [languageFilter, setLanguageFilter] = useState("all");
  const [minScore, setMinScore] = useState<number>(0);
  const [sortBy, setSortBy] = useState<"newest" | "score_desc" | "exp_desc">("newest");

  const loadCandidates = async () => {
    setLoading(true);
    try {
      const data = await fetchRecruiterCandidates();
      setCandidates(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCandidates();
  }, []);

  const languages = useMemo(() => {
    const set = new Set(candidates.map((c) => c.language).filter(Boolean));
    return Array.from(set).sort();
  }, [candidates]);

  const filteredCandidates = useMemo(() => {
    const q = search.trim().toLowerCase();

    const result = candidates.filter((c) => {
      const matchesSearch =
        !q ||
        c.candidate_name.toLowerCase().includes(q) ||
        c.candidate_email.toLowerCase().includes(q) ||
        c.job_title.toLowerCase().includes(q);

      const matchesStatus = statusFilter === "all" || c.status === statusFilter;
      const matchesVerdict = verdictFilter === "all" || c.recommendation === verdictFilter;
      const matchesLang = languageFilter === "all" || c.language === languageFilter;
      const matchesScore =
        minScore === 0 || (c.overall_score !== null && c.overall_score >= minScore);

      return matchesSearch && matchesStatus && matchesVerdict && matchesLang && matchesScore;
    });

    return result.sort((a, b) => {
      if (sortBy === "score_desc") {
        return (b.overall_score ?? -1) - (a.overall_score ?? -1);
      }
      if (sortBy === "exp_desc") {
        return b.experience_years - a.experience_years;
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [candidates, search, statusFilter, verdictFilter, languageFilter, minScore, sortBy]);

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setVerdictFilter("all");
    setLanguageFilter("all");
    setMinScore(0);
    setSortBy("newest");
  };

  const hasActiveFilters =
    search !== "" ||
    statusFilter !== "all" ||
    verdictFilter !== "all" ||
    languageFilter !== "all" ||
    minScore > 0 ||
    sortBy !== "newest";

  const openScorecard = async (c: RecruiterCandidate) => {
    try {
      const card = await fetchScorecard(c.exam_id);
      setSelected({ scorecard: card, candidate: c });
    } catch {
      alert("Scorecard hasn't been generated for this exam yet.");
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-indigo-400" />
            Recruiter Dashboard
          </h2>
          <p className="text-sm text-slate-400">
            Review everyone who completed the live coding + voice exam and inspect evidence-backed scorecards.
          </p>
        </div>
        <button
          onClick={loadCandidates}
          className="flex items-center gap-2 text-xs px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* Filters Bar */}
      <div className="mb-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Search */}
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, or role..."
              className="w-full rounded-lg bg-slate-950 border border-slate-700 pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Status */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="in_progress">In Progress</option>
          </select>

          {/* Verdict */}
          <select
            value={verdictFilter}
            onChange={(e) => setVerdictFilter(e.target.value)}
            className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">All Verdicts</option>
            <option value="Strong Hire">Strong Hire</option>
            <option value="Hire">Hire</option>
            <option value="Consider">Consider</option>
            <option value="No Hire">No Hire</option>
            <option value="Pending">Pending</option>
          </select>

          {/* Language */}
          <select
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
            className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">All Languages</option>
            {languages.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>

          {/* Sort */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "newest" | "score_desc" | "exp_desc")}
            className="rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="newest">Sort: Newest</option>
            <option value="score_desc">Sort: Highest Score</option>
            <option value="exp_desc">Sort: Most Experience</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <label htmlFor="minScore" className="whitespace-nowrap">
              Min Score: <span className="text-indigo-400 font-semibold">{minScore}</span>
            </label>
            <input
              id="minScore"
              type="range"
              min={0}
              max={100}
              step={5}
              value={minScore}
              onChange={(e) => setMinScore(Number(e.target.value))}
              className="w-36 accent-indigo-500"
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400">
              Showing <span className="text-white font-medium">{filteredCandidates.length}</span> of{" "}
              {candidates.length} candidates
            </span>
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
        </div>
      ) : candidates.length === 0 ? (
        <div className="text-center py-16 rounded-xl border border-slate-800 bg-slate-900/50 text-slate-400 text-sm">
          No exams taken yet. Complete a live exam to see candidates appear here!
        </div>
      ) : filteredCandidates.length === 0 ? (
        <div className="text-center py-16 rounded-xl border border-slate-800 bg-slate-900/50 text-slate-400 text-sm">
          No candidates match your current filters.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/70">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950 text-slate-400 text-xs uppercase border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Role / Language</th>
                <th className="px-4 py-3">Exp</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Verdict</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredCandidates.map((c) => (
                <tr key={c.exam_id} className="hover:bg-slate-800/40 transition">
                  <td className="px-4 py-3">
                    <div className="font-medium text-white">{c.candidate_name}</div>
                    <div className="text-xs text-slate-400">{c.candidate_email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-slate-200">{c.job_title}</div>
                    <div className="text-xs text-indigo-400">{c.language}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{c.experience_years} yrs</td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        c.status === "completed"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-bold text-indigo-400">
                    {c.overall_score !== null ? `${Math.round(c.overall_score)}/100` : "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-200">{c.recommendation}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => openScorecard(c)}
                      disabled={c.overall_score === null}
                      className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white transition"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                      Scorecard
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <ScorecardModal
          scorecard={selected.scorecard}
          candidateName={selected.candidate.candidate_name}
          jobTitle={selected.candidate.job_title}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}