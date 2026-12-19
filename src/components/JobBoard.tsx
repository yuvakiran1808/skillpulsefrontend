import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { MapPin, Building2, Code2, Loader2, RefreshCw } from "lucide-react";
import { fetchJobs, startExam, type Job, type User, type ExamSession } from "../api";

interface Props {
  user: User;
  onStartExam: (exam: ExamSession, job: Job) => void;
}

export default function JobBoard({ user, onStartExam }: Props) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [startingJobId, setStartingJobId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadJobs = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchJobs(user.target_role, user.experience_years);
      setJobs(data);
    } catch {
      setError("Failed to load jobs from hirist MCP.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, [user.target_role, user.experience_years]);

  const handleStart = async (job: Job) => {
    setStartingJobId(job.id);
    try {
      const exam = await startExam(user.id, job.id);
      onStartExam(exam, job);
    } catch {
      setError("Failed to generate project challenge. Check Divyam.AI key & backend logs.");
    } finally {
      setStartingJobId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white">
            Live Jobs for <span className="text-indigo-400">{user.target_role}</span>
          </h2>
          <p className="text-sm text-slate-400">
            Showing roles tailored for {user.experience_years} yrs experience via hirist MCP.
          </p>
        </div>
        <button
          onClick={loadJobs}
          className="flex items-center gap-2 text-xs px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Feed
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm px-4 py-3">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-400 mb-3" />
          <p className="text-sm">Querying hirist MCP for matching roles...</p>
        </div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-16 rounded-xl border border-slate-800 bg-slate-900/50">
          <p className="text-slate-400">No jobs returned. Check your hirist MCP connection.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {jobs.map((job, idx) => (
            <motion.div
              key={job.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="rounded-xl bg-slate-900/80 border border-slate-800 p-5 flex flex-col justify-between hover:border-indigo-500/50 transition"
            >
              <div>
                <h3 className="text-lg font-semibold text-white mb-1">{job.title}</h3>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mb-3">
                  <span className="flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5" /> {job.company}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {job.location}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                    {job.experience_range}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 mb-3">
                  {job.skills.slice(0, 6).map((s) => (
                    <span
                      key={s}
                      className="text-xs px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-300 border border-indigo-500/20"
                    >
                      {s}
                    </span>
                  ))}
                </div>

                <p className="text-xs text-slate-400 line-clamp-3 mb-4">
                  {job.description}
                </p>
              </div>

              <button
                onClick={() => handleStart(job)}
                disabled={startingJobId !== null}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-medium py-2.5 transition"
              >
                {startingJobId === job.id ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Generating Live Repo...
                  </>
                ) : (
                  <>
                    <Code2 className="w-4 h-4" /> Start Live Proof-of-Work Exam
                  </>
                )}
              </button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}