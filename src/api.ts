export const API_BASE = "http://127.0.0.1:8000";
export const TOKEN_KEY = "livework_token";

export interface User {
  id: string;
  name: string;
  email: string;
  role: "candidate" | "recruiter";
  target_role: string;
  experience_years: number;
}

export interface Job {
  id: string;
  hirist_job_id?: string | null;
  title: string;
  company: string;
  location: string;
  experience_range: string;
  salary_range?: string | null;
  skills: string[];
  description: string;
}

export interface ExamSession {
  id: string;
  user_id: string;
  job_id: string;
  language: string;
  task_instructions: string;
  entrypoint: string;
  starter_files: Record<string, string>;
  current_files: Record<string, string>;
  last_terminal_output: string;
  status: string;
}

export interface CandidateExamSummary {
  exam_id: string;
  job_id: string;
  job_title: string;
  company: string;
  location: string;
  language: string;
  status: string;
  turns_count: number;
  overall_score: number | null;
  recommendation: string;
  created_at: string;
}

export interface RunResult {
  stdout: string;
  stderr: string;
  exit_code: number;
}

export interface InterviewTurnResponse {
  turn_id: string;
  turn_number: number;
  topic: string;
  spoken_response: string;
  should_end: boolean;
  reason_to_end: string;
}

export interface RubricItem {
  criterion: string;
  score: number;
  code_evidence: string;
  transcript_quote: string;
}

export interface Scorecard {
  id: string;
  exam_id: string;
  overall_score: number;
  code_score: number;
  reasoning_score: number;
  recommendation: string;
  rubric_breakdown: RubricItem[];
  strengths: string[];
  gaps: string[];
  next_round_questions: string[];
  created_at: string;
}

export interface RecruiterCandidate {
  exam_id: string;
  candidate_name: string;
  candidate_email: string;
  experience_years: number;
  job_title: string;
  company: string;
  language: string;
  status: string;
  overall_score: number | null;
  recommendation: string;
  created_at: string;
}

// ---------- Auth / Token Helpers ----------
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = getToken();
  return token ? { ...extra, Authorization: `Bearer ${token}` } : extra;
}

export async function createUser(payload: {
  name: string;
  email: string;
  role: "candidate" | "recruiter";
  target_role: string;
  experience_years: number;
}): Promise<User> {
  const res = await fetch(`${API_BASE}/api/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to save user");
  const data = await res.json();
  if (data.token) {
    localStorage.setItem(TOKEN_KEY, data.token);
  }
  return data.user ?? data;
}

export async function fetchMe(): Promise<User | null> {
  const token = getToken();
  if (!token) return null;

  const res = await fetch(`${API_BASE}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    clearToken();
    return null;
  }
  return res.json();
}

// ---------- Jobs ----------
export async function fetchJobs(role: string, exp: number): Promise<Job[]> {
  const params = new URLSearchParams({ role, exp: String(exp) });
  const res = await fetch(`${API_BASE}/api/jobs?${params.toString()}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Failed to fetch jobs");
  return res.json();
}

// ---------- Exam & Runner ----------
export async function startExam(user_id: string, job_id: string): Promise<ExamSession> {
  const res = await fetch(`${API_BASE}/api/exams/start`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ user_id, job_id }),
  });
  if (!res.ok) throw new Error("Failed to start exam");
  return res.json();
}

export async function runCode(
  exam_id: string,
  files: Record<string, string>,
  entrypoint?: string
): Promise<RunResult> {
  const res = await fetch(`${API_BASE}/api/exams/run`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ exam_id, files, entrypoint }),
  });
  if (!res.ok) throw new Error("Failed to run code");
  return res.json();
}

// ---------- Candidate's Own Tests ----------
export async function fetchMyExams(): Promise<CandidateExamSummary[]> {
  const res = await fetch(`${API_BASE}/api/my-exams`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Failed to fetch your exams");
  return res.json();
}

export async function resumeExam(
  exam_id: string
): Promise<{ exam: ExamSession; job: Job }> {
  const res = await fetch(`${API_BASE}/api/exams/${exam_id}/resume`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Failed to resume exam");
  return res.json();
}

export async function markExamComplete(
  exam_id: string
): Promise<{ exam_id: string; status: string }> {
  const res = await fetch(`${API_BASE}/api/exams/${exam_id}/complete`, {
    method: "POST",
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Failed to mark exam as complete");
  return res.json();
}

export async function fetchMyScorecard(exam_id: string): Promise<Scorecard> {
  const res = await fetch(`${API_BASE}/api/my-exams/${exam_id}/scorecard`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Scorecard not ready yet");
  return res.json();
}

// ---------- Interview & TTS (with browser voice fallback) ----------
export async function sendInterviewTurn(
  exam_id: string,
  files: Record<string, string>,
  candidate_answer: string | null
): Promise<InterviewTurnResponse> {
  const res = await fetch(`${API_BASE}/api/interview/turn`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ exam_id, files, candidate_answer }),
  });
  if (!res.ok) throw new Error("Failed to process interview turn");
  return res.json();
}

export async function playElevenLabsTTS(text: string): Promise<void> {
  try {
    const res = await fetch(`${API_BASE}/api/tts`, {
      method: "POST",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ text }),
    });
    if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    await audio.play();
  } catch {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  }
}

// ---------- Scorecards & Recruiter ----------
export async function generateScorecard(exam_id: string): Promise<Scorecard> {
  const res = await fetch(`${API_BASE}/api/scorecards/generate/${exam_id}`, {
    method: "POST",
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Failed to generate scorecard");
  return res.json();
}

export async function fetchRecruiterCandidates(): Promise<RecruiterCandidate[]> {
  const res = await fetch(`${API_BASE}/api/recruiter/candidates`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Failed to fetch candidates");
  return res.json();
}

export async function fetchScorecard(exam_id: string): Promise<Scorecard> {
  const res = await fetch(`${API_BASE}/api/recruiter/scorecard/${exam_id}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Scorecard not ready");
  return res.json();
}