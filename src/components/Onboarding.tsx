import { useState } from "react";
import { motion } from "framer-motion";
import { Briefcase, Sparkles, ArrowRight } from "lucide-react";
import { createUser, type User } from "../api";

interface Props {
  onComplete: (user: User) => void;
}

export default function Onboarding({ onComplete }: Props) {
  const [accountRole, setAccountRole] = useState<"candidate" | "recruiter">("candidate");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [targetRole, setTargetRole] = useState("Python Backend Developer");
  const [exp, setExp] = useState(2);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const user = await createUser({
        name,
        email,
        role: accountRole,
        target_role: accountRole === "candidate" ? targetRole : "Recruiter",
        experience_years: accountRole === "candidate" ? Number(exp) : 0,
      });
      onComplete(user);
    } catch {
      setError("Could not connect to backend. Make sure FastAPI is running on port 8000.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg rounded-2xl bg-slate-900/80 border border-slate-800 p-8 shadow-2xl backdrop-blur"
      >
        <div className="flex items-center gap-2 text-indigo-400 text-sm font-medium mb-3">
          <Sparkles className="w-4 h-4" />
          <span>No PDF resumes. Just real code & voice.</span>
        </div>

        <h1 className="text-3xl font-bold text-white mb-2">
          Welcome to <span className="text-indigo-400">SkillPulse AI</span>
        </h1>
        <p className="text-slate-400 text-sm mb-6">
          {accountRole === "candidate"
            ? "Tell us what role you're targeting and we'll pull live jobs from hirist MCP and spin up a realistic coding interview."
            : "Sign in as a recruiter to review completed coding exams and evidence-backed scorecards."}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-950 border border-slate-800">
            {(["candidate", "recruiter"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setAccountRole(r)}
                className={`py-2 text-xs font-semibold rounded-lg transition ${
                  accountRole === r
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {r === "candidate" ? "I'm a Candidate" : "I'm a Recruiter"}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Full Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Rahul Sharma"
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rahul@example.com"
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          {accountRole === "candidate" && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1">Target Role</label>
                <div className="relative">
                  <Briefcase className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                  <input
                    required
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="Python, Java, React..."
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 pl-9 pr-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Experience (yrs)</label>
                <input
                  required
                  type="number"
                  min={0}
                  max={40}
                  value={exp}
                  onChange={(e) => setExp(Number(e.target.value))}
                  className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          )}

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-semibold py-2.5 transition"
          >
            {loading
              ? "Saving profile..."
              : accountRole === "candidate"
              ? "Find Matching Hirist Jobs"
              : "Open Recruiter Dashboard"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </motion.div>
    </div>
  );
}