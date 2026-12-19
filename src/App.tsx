import { useEffect, useState } from "react";
import { Briefcase, Users, Sparkles, LogOut, ClipboardList } from "lucide-react";
import Onboarding from "./components/Onboarding";
import JobBoard from "./components/JobBoard";
import Workspace from "./components/Workspace";
import MyTests from "./components/MyTests";
import RecruiterPanel from "./components/RecruiterPanel";
import ScorecardModal from "./components/ScorecardModal";
import {
  fetchMe,
  clearToken,
  type User,
  type Job,
  type ExamSession,
  type Scorecard,
} from "./api";

type View = "onboarding" | "jobs" | "my-tests" | "workspace" | "recruiter";

export default function App() {
  const [view, setView] = useState<View>("onboarding");
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeExam, setActiveExam] = useState<{ exam: ExamSession; job: Job } | null>(null);
  const [latestScorecard, setLatestScorecard] = useState<Scorecard | null>(null);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const me = await fetchMe();
        if (me) {
          setUser(me);
          setView(me.role === "recruiter" ? "recruiter" : "jobs");
        }
      } finally {
        setCheckingAuth(false);
      }
    };
    restoreSession();
  }, []);

  const handleLogout = () => {
    clearToken();
    setUser(null);
    setActiveExam(null);
    setLatestScorecard(null);
    setView("onboarding");
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#090d16] text-slate-400 flex items-center justify-center text-sm">
        Restoring your session...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100">
      <header className="h-16 border-b border-slate-800 bg-slate-950/80 backdrop-blur px-6 flex items-center justify-between sticky top-0 z-40">
        <button
          onClick={() =>
            setView(!user ? "onboarding" : user.role === "recruiter" ? "recruiter" : "jobs")
          }
          className="flex items-center gap-2 font-bold text-lg text-white"
        >
          <Sparkles className="w-5 h-5 text-indigo-400" />
          Skill<span className="text-indigo-400">Pulse</span>
        </button>

        <nav className="flex items-center gap-2">
          {user?.role === "candidate" && (
            <>
              <button
                onClick={() => setView("jobs")}
                className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg transition ${
                  view === "jobs"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" /> Jobs
              </button>
              <button
                onClick={() => setView("my-tests")}
                className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg transition ${
                  view === "my-tests"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                <ClipboardList className="w-3.5 h-3.5" /> My Tests
              </button>
            </>
          )}
          {user?.role === "recruiter" && (
            <button
              onClick={() => setView("recruiter")}
              className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg transition ${
                view === "recruiter"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              <Users className="w-3.5 h-3.5" /> Recruiter
            </button>
          )}
          {user && (
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-rose-300 transition"
              title={`Logout (${user.email})`}
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          )}
        </nav>
      </header>

      {view === "onboarding" && (
        <Onboarding
          onComplete={(savedUser) => {
            setUser(savedUser);
            setView(savedUser.role === "recruiter" ? "recruiter" : "jobs");
          }}
        />
      )}

      {view === "jobs" && user?.role === "candidate" && (
        <JobBoard
          user={user}
          onStartExam={(exam, job) => {
            setActiveExam({ exam, job });
            setView("workspace");
          }}
        />
      )}

      {view === "my-tests" && user?.role === "candidate" && (
        <MyTests
          candidateName={user.name}
          onResume={(exam, job) => {
            setActiveExam({ exam, job });
            setView("workspace");
          }}
        />
      )}

      {view === "workspace" && activeExam && user?.role === "candidate" && (
        <Workspace
          exam={activeExam.exam}
          job={activeExam.job}
          onScorecardReady={(card) => setLatestScorecard(card)}
        />
      )}

      {view === "recruiter" && user?.role === "recruiter" && <RecruiterPanel />}

      {latestScorecard && activeExam && user && (
        <ScorecardModal
          scorecard={latestScorecard}
          candidateName={user.name}
          jobTitle={activeExam.job.title}
          onClose={() => {
            setLatestScorecard(null);
            setView(user.role === "recruiter" ? "recruiter" : "my-tests");
          }}
        />
      )}
    </div>
  );
}