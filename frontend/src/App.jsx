import { useEffect, useRef, useState } from "react";
import LandingPage from "./LandingPage";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

async function request(path, options = {}) {
  const res = await fetch(`${API}${path}`, options);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.detail || "Request failed");
  }
  return res.json();
}

function Gauge({ score, label = "Match", size = 120 }) {
  const r = 54;
  const circumference = 2 * Math.PI * r;
  const arc = circumference * 0.75;
  const filled = (score / 100) * arc;
  const color = score >= 75 ? "var(--success)" : score >= 50 ? "var(--warning)" : "var(--danger)";
  return (
    <div style={{ position: "relative", width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width={size} height={size} viewBox="0 0 120 120" style={{ position: "absolute" }}>
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--border)" strokeWidth="8" strokeDasharray={`${arc} ${circumference - arc}`} strokeLinecap="round" strokeDashoffset={circumference * 0.125} transform="rotate(-225 60 60)" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="8" strokeDasharray={`${filled} ${circumference - filled}`} strokeLinecap="round" strokeDashoffset={circumference * 0.125} transform="rotate(-225 60 60)" />
      </svg>
      <div className="text-center" style={{ lineHeight: 1.1 }}>
        <div className="font-bold" style={{ color, fontSize: size > 90 ? "1.8rem" : "1.1rem" }}>{score}%</div>
        <div className="uppercase-label" style={{ fontSize: "9px" }}>{label}</div>
      </div>
    </div>
  );
}

function Chip({ label, type }) {
  return <span className={`chip ${type || ""}`}>{label}</span>;
}

function MetricCard({ label, value, detail }) {
  return (
    <div className="card" style={{ padding: "1.25rem" }}>
      <div className="uppercase-label mb-2">{label}</div>
      <div className="text-2xl font-bold">{value}</div>
      {detail && <div className="text-xs text-tertiary mt-1">{detail}</div>}
    </div>
  );
}

function ReportView({ result }) {
  if (!result) return null;
  const checks = result.formatting_checks || {};
  return (
    <div className="animate-fade-in">
      <div className="card flex items-center gap-8 mb-6" style={{ flexWrap: "wrap" }}>
        <Gauge score={result.score} />
        <div style={{ flex: 1, minWidth: "240px" }}>
          <h2 className="text-xl mb-4">Resume Analysis</h2>
          <div className="grid grid-4 gap-4">
            <MetricCard label="Technical" value={`${result.tech_score}%`} />
            <MetricCard label="Soft skills" value={`${result.soft_score}%`} />
            <MetricCard label="ATS format" value={`${result.ats_score}%`} />
            <MetricCard label="Experience" value={`${result.experience_years || 0}+ yrs`} />
          </div>
        </div>
      </div>

      <div className="grid grid-3 mb-6">
        <div className="card">
          <div className="uppercase-label mb-4">Matched ({(result.matched_skills || []).length})</div>
          <div className="flex flex-wrap gap-2">{(result.matched_skills || []).map(s => <Chip key={s} label={s} type="match" />)}</div>
        </div>
        <div className="card">
          <div className="uppercase-label mb-4">Missing ({(result.missing_skills || []).length})</div>
          <div className="flex flex-wrap gap-2">{(result.missing_skills || []).map(s => <Chip key={s} label={s} type="missing" />)}</div>
        </div>
        <div className="card">
          <div className="uppercase-label mb-4">Extra skills ({(result.extra_skills || []).length})</div>
          <div className="flex flex-wrap gap-2">{(result.extra_skills || []).map(s => <Chip key={s} label={s} />)}</div>
        </div>
      </div>

      <div className="grid grid-2 mb-6">
        <div className="card">
          <div className="uppercase-label mb-4">Content quality</div>
          <MetricCard label="Impact language" value={`${result.impact_score || 0}%`} detail={`${result.action_verbs_count || 0} action verbs detected`} />
          <div className="mt-4"><MetricCard label="Readability" value={`${result.readability_score || 0}%`} detail={`${result.word_count || 0} words`} /></div>
        </div>
        <div className="card">
          <div className="uppercase-label mb-4">ATS formatting checks</div>
          {Object.entries(checks).map(([name, passed]) => (
            <div key={name} className="flex items-center justify-between mb-3">
              <span className="text-sm text-secondary" style={{ textTransform: "capitalize" }}>{name.replaceAll("_", " ")}</span>
              <span className="chip" style={passed ? { color: "var(--success)", borderColor: "var(--success)" } : { color: "var(--danger)", borderColor: "var(--danger)" }}>
                {passed ? "Passed" : "Improve"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {(result.recommendations || []).length > 0 && (
        <div className="card mb-6">
          <div className="uppercase-label mb-4">Priority recommendations</div>
          {(result.recommendations || []).map((item, index) => (
            <div key={index} className="flex gap-3 mb-3">
              <span className="chip match">{index + 1}</span>
              <span className="text-sm text-secondary">{item}</span>
            </div>
          ))}
        </div>
      )}

      {(result.recommended_courses || []).length > 0 && (
        <div className="card">
          <div className="uppercase-label mb-4">Upskilling suggestions</div>
          <div className="flex flex-wrap gap-2">
            {result.recommended_courses.map(course => (
              <a key={course.skill} className="chip" href={course.course_url} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
                Learn {course.skill}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [view, setView] = useState("landing");
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "light");
  const [tab, setTab] = useState("analyze");
  const [resumeText, setResumeText] = useState("");
  const [jdText, setJdText] = useState("");
  const [uploadFile, setUploadFile] = useState(null);
  const [inputMode, setInputMode] = useState("text");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef();

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("theme", next);
  };

  const analyze = async () => {
    setError("");
    if (!jdText.trim()) return setError("Please enter a job description.");
    if (inputMode === "text" && !resumeText.trim()) return setError("Please enter your resume text.");
    if (inputMode === "file" && !uploadFile) return setError("Please select a resume file.");
    setLoading(true);
    setResult(null);
    try {
      let data;
      if (inputMode === "file") {
        const form = new FormData();
        form.append("job_description", jdText);
        form.append("file", uploadFile);
        data = await request("/analyze/upload", { method: "POST", body: form });
      } else {
        data = await request("/analyze/text", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resume_text: resumeText, job_description: jdText }),
        });
      }
      setResult(data);
      setHistory(prev => [{ ...data, created_at: new Date().toISOString() }, ...prev].slice(0, 20));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (view === "landing") {
    return <LandingPage setView={setView} theme={theme} toggleTheme={toggleTheme} />;
  }

  return (
    <div style={{ minHeight: "100vh" }}>
      <nav className="nav-header">
        <div className="container flex items-center justify-between" style={{ height: "64px" }}>
          <button className="nav-logo" onClick={() => setView("landing")} style={{ background: "none", border: 0, cursor: "pointer" }}>
            <div className="nav-logo-icon">R</div>
            ResumeAI
          </button>
          <div className="flex gap-2">
            <button className={`btn btn-ghost ${tab === "analyze" ? "active" : ""}`} onClick={() => setTab("analyze")}>Analyze</button>
            <button className={`btn btn-ghost ${tab === "history" ? "active" : ""}`} onClick={() => setTab("history")}>History</button>
          </div>
          <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">{theme === "dark" ? "☀" : "☾"}</button>
        </div>
      </nav>

      <main className="container mt-8 animate-fade-in" style={{ maxWidth: "960px" }}>
        {tab === "analyze" ? (
          <>
            <div className="mb-8 text-center">
              <h1 className="text-3xl">Resume Intelligence</h1>
              <p className="text-secondary mt-2">Job matching, ATS readiness, content quality, and skill-gap analysis.</p>
            </div>
            <div className="grid grid-cols-2 mb-6">
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg">Your Resume</h2>
                  <div className="flex gap-2">
                    <button className={`btn btn-ghost text-xs ${inputMode === "text" ? "active" : ""}`} onClick={() => setInputMode("text")}>Text</button>
                    <button className={`btn btn-ghost text-xs ${inputMode === "file" ? "active" : ""}`} onClick={() => setInputMode("file")}>File</button>
                  </div>
                </div>
                {inputMode === "text" ? (
                  <textarea className="input-field" placeholder="Paste your resume..." value={resumeText} onChange={e => setResumeText(e.target.value)} />
                ) : (
                  <div onClick={() => fileRef.current.click()} className={`upload-zone ${uploadFile ? "has-file" : ""}`}>
                    <span className="font-medium">{uploadFile ? uploadFile.name : "Select PDF or TXT file"}</span>
                    <input ref={fileRef} type="file" accept=".pdf,.txt" hidden onChange={e => setUploadFile(e.target.files[0])} />
                  </div>
                )}
              </div>
              <div className="card">
                <h2 className="text-lg mb-4">Job Description</h2>
                <textarea className="input-field" style={{ minHeight: "170px" }} placeholder="Paste the job description..." value={jdText} onChange={e => setJdText(e.target.value)} />
              </div>
            </div>
            {error && <div className="mb-6 text-sm" style={{ color: "var(--danger)", textAlign: "center" }}>{error}</div>}
            <div className="flex justify-center mb-12">
              <button className="btn btn-primary" style={{ padding: "0.75rem 2.5rem" }} onClick={analyze} disabled={loading}>
                {loading ? "Analyzing..." : "Run Complete Analysis"}
              </button>
            </div>
            {result && <div className="pb-12"><ReportView result={result} /></div>}
          </>
        ) : (
          <>
            <div className="mb-8">
              <h1 className="text-3xl">Analysis History</h1>
              <p className="text-secondary mt-2">Recent reports in this browser session.</p>
            </div>
            {history.length === 0 ? (
              <div className="card text-center py-16">
                <p className="text-secondary">No reports yet.</p>
              </div>
            ) : history.map((item, index) => (
              <div key={index} className="card flex items-center gap-6 mb-4" style={{ flexWrap: "wrap" }}>
                <Gauge score={item.score} size={84} />
                <div style={{ flex: 1 }}>
                  <div className="text-sm text-secondary mb-2">ATS {item.ats_score}% · Technical {item.tech_score}% · Soft skills {item.soft_score}%</div>
                  <div className="flex flex-wrap gap-2">
                    {(item.matched_skills || []).slice(0, 5).map(skill => <Chip key={skill} label={skill} type="match" />)}
                  </div>
                </div>
                <button className="btn btn-secondary" onClick={() => setResult(item)}>View report</button>
              </div>
            ))}
            {history.length > 0 && result && <div className="mt-8 pb-12"><ReportView result={result} /></div>}
          </>
        )}
      </main>
    </div>
  );
}
