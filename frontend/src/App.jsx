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

  const selectResumeFile = (file) => {
    if (!file) return;
    if (!/\.(pdf|txt)$/i.test(file.name)) {
      setUploadFile(null);
      if (fileRef.current) fileRef.current.value = "";
      setError("Choose a PDF or TXT resume file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadFile(null);
      if (fileRef.current) fileRef.current.value = "";
      setError("Resume files must be 10 MB or smaller.");
      return;
    }
    setError("");
    setUploadFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    selectResumeFile(event.dataTransfer.files[0]);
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
    <div className="analyzer-page">
      <nav className="nav-header analyzer-nav">
        <div className="container analyzer-nav-inner">
          <button className="analyzer-brand" onClick={() => setView("landing")} aria-label="ResumeAI home">
            <span className="analyzer-brand-mark" aria-hidden="true">R</span>
            <span>Resume<span>AI</span></span>
          </button>
          <div className="analyzer-nav-links" role="tablist" aria-label="Analyzer views">
            <button className={`analyzer-nav-link ${tab === "analyze" ? "active" : ""}`} onClick={() => setTab("analyze")} role="tab" aria-selected={tab === "analyze"}>New analysis</button>
            <button className={`analyzer-nav-link ${tab === "history" ? "active" : ""}`} onClick={() => setTab("history")} role="tab" aria-selected={tab === "history"}>History{history.length > 0 && <span className="history-count">{history.length}</span>}</button>
          </div>
          <button className="theme-toggle" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>
            {theme === "dark" ? "☀" : "☾"}
          </button>
        </div>
      </nav>

      <main className="container analyzer-shell animate-fade-in">
        {tab === "analyze" ? (
          <>
            <header className="analyzer-heading">
              <div>
                <div className="analyzer-eyebrow"><span className="eyebrow-dot" /> RESUME WORKSPACE</div>
                <h1>Make your next move <span>count.</span></h1>
                <p>See how your resume lines up with the role—and what to improve before you apply.</p>
              </div>
              <div className="analyzer-heading-note">
                <span className="heading-note-icon">✦</span>
                <span>ATS insights<br /><strong>in one clear report</strong></span>
              </div>
            </header>

            <div className="analysis-steps" aria-label="Analysis steps">
              <div className="analysis-step active"><span>01</span><strong>Job description</strong></div>
              <div className="step-connector" />
              <div className={`analysis-step ${jdText.trim() ? "active" : ""}`}><span>02</span><strong>Your resume</strong></div>
              <div className="step-connector" />
              <div className={`analysis-step ${result ? "active" : ""}`}><span>03</span><strong>Your insights</strong></div>
            </div>

            <section className="input-card job-card">
              <div className="input-card-heading">
                <div className="input-title-wrap">
                  <span className="input-step-number">1</span>
                  <div>
                    <h2>Start with the job description</h2>
                    <p>We’ll identify the skills and qualifications the role is looking for.</p>
                  </div>
                </div>
                <span className="field-optional">REQUIRED</span>
              </div>
              <textarea
                className="input-field analyzer-textarea"
                placeholder={"Paste the full job description here...\n\nInclude the responsibilities, requirements, and qualifications for the most useful analysis."}
                value={jdText}
                onChange={e => setJdText(e.target.value)}
                aria-label="Job description"
              />
              <div className="field-meta">
                <span>Tip: include the complete listing for more accurate results.</span>
                <span>{jdText.length.toLocaleString()} characters</span>
              </div>
            </section>

            <section className="input-card resume-card">
              <div className="input-card-heading">
                <div className="input-title-wrap">
                  <span className="input-step-number">2</span>
                  <div>
                    <h2>Add your resume</h2>
                    <p>Paste your resume or upload a file. Your choice.</p>
                  </div>
                </div>
                <div className="input-mode-switch" role="group" aria-label="Resume input method">
                  <button className={inputMode === "text" ? "selected" : ""} onClick={() => setInputMode("text")}>Paste text</button>
                  <button className={inputMode === "file" ? "selected" : ""} onClick={() => setInputMode("file")}>Upload file</button>
                </div>
              </div>
              {inputMode === "text" ? (
                <>
                  <textarea
                    className="input-field analyzer-textarea resume-textarea"
                    placeholder={"Paste your resume here...\n\nInclude your experience, skills, education, and projects."}
                    value={resumeText}
                    onChange={e => setResumeText(e.target.value)}
                    aria-label="Resume text"
                  />
                  <div className="field-meta"><span>Personal contact details are not needed for this analysis.</span><span>{resumeText.length.toLocaleString()} characters</span></div>
                </>
              ) : (
                <div
                  className={`resume-dropzone ${uploadFile ? "has-file" : ""}`}
                  onDragOver={event => event.preventDefault()}
                  onDrop={handleDrop}
                >
                  {uploadFile ? (
                    <div className="selected-file">
                      <span className="file-icon">✓</span>
                      <div className="selected-file-info"><strong>{uploadFile.name}</strong><span>{(uploadFile.size / 1024).toFixed(0)} KB · Ready to analyze</span></div>
                      <button className="remove-file" onClick={() => { setUploadFile(null); if (fileRef.current) fileRef.current.value = ""; }}>Remove</button>
                    </div>
                  ) : (
                    <label className="dropzone-content" htmlFor="resume-file">
                      <span className="upload-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4m0 0L7 9m5-5 5 5" /><path d="M20 16.5v2A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5v-2" /></svg>
                      </span>
                      <strong>Drop your resume here, or <span>browse files</span></strong>
                      <small>PDF or TXT · Up to 10 MB</small>
                      <input ref={fileRef} id="resume-file" type="file" accept=".pdf,.txt,application/pdf,text/plain" className="visually-hidden" onChange={event => selectResumeFile(event.target.files[0])} />
                    </label>
                  )}
                </div>
              )}
            </section>

            {error && <div className="analyzer-error" role="alert">{error}</div>}
            <div className="analysis-submit-row">
              <div className="submit-note"><span className="privacy-dot" />Resume content is analyzed to create a tailored match report.</div>
              <button className="analyze-submit" onClick={analyze} disabled={loading}>
                {loading ? <><span className="button-spinner" />Analyzing your resume...</> : <>Generate my report <span aria-hidden="true">→</span></>}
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
              <div className="history-empty">
                <span className="empty-icon">✦</span>
                <h2>No reports yet</h2>
                <p>Your completed resume analyses will appear here.</p>
                <button className="btn btn-primary mt-4" onClick={() => setTab("analyze")}>Start an analysis</button>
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
