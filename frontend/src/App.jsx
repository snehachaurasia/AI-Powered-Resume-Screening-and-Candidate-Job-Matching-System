import { useCallback, useEffect, useRef, useState } from "react";
import { renderAsync } from "docx-preview";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  FileText,
  Users,
  Sparkles,
  CircleCheck,
  CircleAlert,
  ArrowUpRight,
  ShieldCheck,
  LoaderCircle,
  ArrowLeft,
  Search,
  Eye,
  EyeOff,
  X,
  RefreshCw,
  LogOut,
} from "lucide-react";

// ==========================================
// REUSABLE COMPONENTS
// ==========================================

function RequirementList({ title, items }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <h3 className="font-semibold text-slate-800 mb-3">{title}</h3>
      {Array.isArray(items) && items.length > 0 ? (
        <ul className="space-y-2">
          {items.map((item, index) => (
            <li key={`${item}-${index}`} className="flex gap-2 text-sm text-slate-600">
              <CircleCheck size={16} className="text-green-600 shrink-0 mt-0.5" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-400">
          No information identified in the job description.
        </p>
      )}
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="flex justify-between items-center">
        <span className="text-sm text-slate-500">{title}</span>
        <div className={`p-2 rounded-xl ${color}`}>
          <Icon size={20} />
        </div>
      </div>
      <h3 className="text-3xl font-bold text-slate-900 mt-5">{value}</h3>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    Completed: "bg-green-100 text-green-700",
    Processing: "bg-blue-100 text-blue-700",
    Uploaded: "bg-amber-100 text-amber-700",
    Failed: "bg-red-100 text-red-700",
    Draft: "bg-slate-100 text-slate-700",
    Ready: "bg-blue-100 text-blue-700",
    Screening: "bg-purple-100 text-purple-700",
    "Evidence Found": "bg-green-100 text-green-700",
    "Partial Evidence": "bg-amber-100 text-amber-700",
    "Needs Verification": "bg-red-100 text-red-700",
  };

  return (
    <span
      className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${
        styles[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status || "Unknown"}
    </span>
  );
}

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// ==========================================
// MAIN APPLICATION
// ==========================================

function App() {
  // GENERAL STATES
  const [apiStatus, setApiStatus] = useState("Checking");
  const [activePage, setActivePage] = useState("Dashboard");

  // EMPLOYER AUTHENTICATION
  const [token, setToken] = useState(() => sessionStorage.getItem("employerToken") || "");
  const [loginUsername, setLoginUsername] = useState("employer");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  // DASHBOARD STATES
  const [dashboardStats, setDashboardStats] = useState({
    totalScreenings: 0,
    totalCandidates: 0,
    resumesProcessed: 0,
    shortlistReviews: 0,
  });

  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState("");

  // JOB SCREENING STATES
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [requirements, setRequirements] = useState(null);
  const [savingJob, setSavingJob] = useState(false);
  const [saveJobError, setSaveJobError] = useState("");
  const [savedJobId, setSavedJobId] = useState("");

  // RESUME UPLOAD STATES
  const [resumeFiles, setResumeFiles] = useState([]);
  const [uploadingResumes, setUploadingResumes] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadResult, setUploadResult] = useState(null);

  // CANDIDATE STATES
  const [candidateJobId, setCandidateJobId] = useState("");
  const [candidates, setCandidates] = useState([]);
  const [candidateLoading, setCandidateLoading] = useState(false);
  const [candidateError, setCandidateError] = useState("");
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [resumePreview, setResumePreview] = useState({ open: false, loading: false, arrayBuffer: null, pdfUrl: "", fileName: "", error: "" });
  const resumeDocumentRef = useRef(null);

  // SCREENING HISTORY STATES
  const [screeningHistory, setScreeningHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  // ==========================================
  // EMPLOYER AUTHENTICATION HELPERS
  // ==========================================

  const logout = useCallback(() => {
    sessionStorage.removeItem("employerToken");
    setToken("");
    setLoginPassword("");
    setLoginError("");
    setActivePage("Dashboard");
    setCandidates([]);
    setSelectedCandidate(null);
    setScreeningHistory([]);
  }, []);

  const authFetch = useCallback(async (url, options = {}) => {
    const currentToken = sessionStorage.getItem("employerToken") || token;
    const headers = {
      ...(options.headers || {}),
      ...(currentToken ? { Authorization: `Bearer ${currentToken}` } : {}),
    };

    const response = await fetch(url, { ...options, headers });

    if (response.status === 401) {
      logout();
      throw new Error("Your login session has expired. Please log in again.");
    }

    return response;
  }, [token, logout]);

  async function handleLogin(event) {
    event.preventDefault();
    setLoginError("");

    if (!loginUsername.trim() || !loginPassword) {
      setLoginError("Enter your username and password.");
      return;
    }

    setLoginLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: loginUsername.trim(),
          password: loginPassword,
        }),
      });
      const result = await response.json();

      if (!response.ok || !result.success || !result.token) {
        throw new Error(result.message || "Login failed. Please try again.");
      }

      sessionStorage.setItem("employerToken", result.token);
      setToken(result.token);
      setLoginPassword("");
      setLoginError("");
    } catch (err) {
      setLoginError(err.message || "Unable to log in. Please try again.");
    } finally {
      setLoginLoading(false);
    }
  }

  // ==========================================
  // CHECK BACKEND CONNECTION
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    async function checkBackend() {
      try {
        const response = await fetch(`${API_URL}/api/health`);

        if (!response.ok) {
          throw new Error("Backend unavailable");
        }

        const data = await response.json();

        if (!cancelled) {
          setApiStatus(data.success ? "Connected" : "Disconnected");
        }
      } catch (err) {
        console.error("Backend connection:", err);

        if (!cancelled) {
          setApiStatus("Disconnected");
        }
      }
    }

    checkBackend();

    return () => {
      cancelled = true;
    };
  }, []);

  // ==========================================
  // LOAD DASHBOARD STATISTICS
  // ==========================================

  async function loadDashboardStats() {
    if (!token) return;
    setStatsLoading(true);
    setStatsError("");

    try {
      const response = await authFetch(`${API_URL}/api/dashboard/stats`);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load dashboard statistics."
        );
      }

      setDashboardStats({
        totalScreenings: result.data?.totalScreenings ?? 0,
        totalCandidates: result.data?.totalCandidates ?? 0,
        resumesProcessed: result.data?.resumesProcessed ?? 0,
        shortlistReviews: result.data?.shortlistReviews ?? 0,
      });
    } catch (err) {
      console.error("Dashboard statistics error:", err);
      setStatsError(
        err.message || "Unable to load dashboard statistics."
      );
    } finally {
      setStatsLoading(false);
    }
  }

  // Initial statistics loading
  useEffect(() => {
    // Do not fetch protected dashboard data until an employer is logged in.
    // The login screen is shown while token is empty, so no loading-state
    // update is needed here.
    if (!token) return;

    let cancelled = false;

    async function fetchInitialStats() {
      try {
        const response = await authFetch(`${API_URL}/api/dashboard/stats`);
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load dashboard statistics."
          );
        }

        if (!cancelled) {
          setDashboardStats({
            totalScreenings: result.data?.totalScreenings ?? 0,
            totalCandidates: result.data?.totalCandidates ?? 0,
            resumesProcessed: result.data?.resumesProcessed ?? 0,
            shortlistReviews: result.data?.shortlistReviews ?? 0,
          });

          setStatsError("");
        }
      } catch (err) {
        console.error("Dashboard statistics error:", err);

        if (!cancelled) {
          setStatsError(
            err.message || "Unable to load dashboard statistics."
          );
        }
      } finally {
        if (!cancelled) {
          setStatsLoading(false);
        }
      }
    }

    fetchInitialStats();

    return () => {
      cancelled = true;
    };
  }, [token, authFetch]);
// ==========================================
// LOAD SCREENING HISTORY
// ==========================================

const loadScreeningHistory = useCallback(async () => {
  if (!token) return;
  setHistoryLoading(true);
  setHistoryError("");

  try {
    const response = await authFetch(`${API_URL}/api/dashboard/history`);
    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || "Unable to load screening history."
      );
    }

    setScreeningHistory(
      Array.isArray(result.data) ? result.data : []
    );
  } catch (err) {
    console.error("Screening history error:", err);

    setHistoryError(
      err.message || "Unable to load screening history."
    );
  } finally {
    setHistoryLoading(false);
  }
}, [token, authFetch]);

// Load history whenever the user opens Screening History
useEffect(() => {
  if (!token || activePage !== "Screening History") return;

  let cancelled = false;

  async function fetchHistory() {
    setHistoryLoading(true);
    setHistoryError("");

    try {
      const response = await authFetch(`${API_URL}/api/dashboard/history`);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load screening history."
        );
      }

      if (!cancelled) {
        setScreeningHistory(
          Array.isArray(result.data) ? result.data : []
        );
      }
    } catch (err) {
      console.error("Screening history error:", err);

      if (!cancelled) {
        setHistoryError(
          err.message || "Unable to load screening history."
        );
      }
    } finally {
      if (!cancelled) {
        setHistoryLoading(false);
      }
    }
  }

  fetchHistory();

  return () => {
    cancelled = true;
  };
}, [activePage, token, authFetch]);
  // ==========================================
  // NAVIGATION
  // ==========================================

  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "New Screening", icon: BriefcaseBusiness },
    { name: "Candidates", icon: Users },
    { name: "Screening History", icon: FileText },
  ];

  // ==========================================
  // EXTRACT JOB REQUIREMENTS
  // ==========================================

  async function handleExtractRequirements(event) {
    event.preventDefault();

    setError("");
    setRequirements(null);
    setSaveJobError("");
    setSavedJobId("");
    setResumeFiles([]);
    setUploadError("");
    setUploadResult(null);

    if (jobDescription.trim().length < 30) {
      setError(
        "Please enter a job description of at least 30 characters."
      );
      return;
    }

    setLoading(true);

    try {
      const response = await authFetch(`${API_URL}/api/jobs/extract`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jobDescription: jobDescription.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to extract job requirements."
        );
      }

      setRequirements(result.data);
    } catch (err) {
      console.error("Job extraction error:", err);
      setError(
        err.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  // ==========================================
  // SAVE JOB
  // ==========================================

  async function handleSaveJob() {
    if (!requirements) {
      setSaveJobError(
        "Please extract the job requirements first."
      );
      return;
    }

    setSaveJobError("");
    setSavingJob(true);

    try {
      const response = await authFetch(`${API_URL}/api/jobs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jobDescription: jobDescription.trim(),
          requirements: {
            job_title: requirements.job_title,

            required_skills: Array.isArray(
              requirements.required_skills
            )
              ? requirements.required_skills
              : [],

            preferred_skills: Array.isArray(
              requirements.preferred_skills
            )
              ? requirements.preferred_skills
              : [],

            minimum_experience_years:
              requirements.minimum_experience_years ?? null,

            experience_requirements: Array.isArray(
              requirements.experience_requirements
            )
              ? requirements.experience_requirements
              : [],

            education_requirements: Array.isArray(
              requirements.education_requirements
            )
              ? requirements.education_requirements
              : [],

            responsibilities: Array.isArray(
              requirements.responsibilities
            )
              ? requirements.responsibilities
              : [],

            other_requirements: Array.isArray(
              requirements.other_requirements
            )
              ? requirements.other_requirements
              : [],
          },
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to save the job."
        );
      }

      const newJobId = result.data?.jobId;

      if (!newJobId) {
        throw new Error("The server did not return a Job ID.");
      }

      setSavedJobId(String(newJobId));
      setCandidateJobId(String(newJobId));

      await loadDashboardStats();
    } catch (err) {
      console.error("Job saving error:", err);
      setSaveJobError(
        err.message || "Unable to save the job."
      );
    } finally {
      setSavingJob(false);
    }
  }

  // ==========================================
  // UPLOAD MULTIPLE RESUMES
  // ==========================================

  async function handleUploadResumes(event) {
    event.preventDefault();

    setUploadError("");
    setUploadResult(null);

    if (!savedJobId) {
      setUploadError(
        "Please save the job before uploading resumes."
      );
      return;
    }

    if (resumeFiles.length === 0) {
      setUploadError(
        "Please select at least one PDF or DOCX resume."
      );
      return;
    }

    if (resumeFiles.length > 20) {
      setUploadError(
        "You can upload a maximum of 20 resumes at a time."
      );
      return;
    }

    const invalidFile = resumeFiles.find((file) => {
      const extension = file.name.split(".").pop().toLowerCase();

      return (
        !["pdf", "docx"].includes(extension) ||
        file.size > 10 * 1024 * 1024
      );
    });

    if (invalidFile) {
      setUploadError(
        `${invalidFile.name} is invalid. Only PDF/DOCX files up to 10 MB each are allowed.`
      );
      return;
    }

    setUploadingResumes(true);

    try {
      const formData = new FormData();

      formData.append("jobId", savedJobId);

      resumeFiles.forEach((file) => {
        formData.append("resumes", file);
      });

      const response = await authFetch(
        `${API_URL}/api/resumes/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Resume upload failed."
        );
      }

      setUploadResult(result);
      setResumeFiles([]);

      event.target.reset();

      await loadDashboardStats();
    } catch (err) {
      console.error("Resume upload error:", err);
      setUploadError(
        err.message || "Unable to upload resumes."
      );
    } finally {
      setUploadingResumes(false);
    }
  }

  // ==========================================
  // LOAD CANDIDATES
  // ==========================================

  async function handleLoadCandidates(event) {
    event.preventDefault();

    setCandidateError("");
    setCandidates([]);
    setSelectedCandidate(null);

    const jobId = candidateJobId.trim();

    if (!jobId) {
      setCandidateError("Please enter a valid Job ID.");
      return;
    }

    setCandidateLoading(true);

    try {
      const response = await authFetch(
        `${API_URL}/api/candidates/job/${encodeURIComponent(jobId)}`
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load candidates."
        );
      }

      setCandidates(
        Array.isArray(result.candidates)
          ? result.candidates
          : []
      );
    } catch (err) {
      console.error("Candidate loading error:", err);

      setCandidateError(
        err.message || "Unable to connect to the backend."
      );
    } finally {
      setCandidateLoading(false);
    }
  }

  // ==========================================
  // REFRESH CANDIDATES
  // ==========================================

  async function handleRefreshCandidates() {
    if (!candidateJobId.trim()) return;

    setCandidateError("");
    setCandidateLoading(true);
    setSelectedCandidate(null);

    try {
      const response = await authFetch(
        `${API_URL}/api/candidates/job/${encodeURIComponent(
          candidateJobId.trim()
        )}`
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to refresh candidates."
        );
      }

      setCandidates(
        Array.isArray(result.candidates)
          ? result.candidates
          : []
      );
    } catch (err) {
      console.error("Refresh error:", err);

      setCandidateError(
        err.message || "Refresh failed."
      );
    } finally {
      setCandidateLoading(false);
    }
  }

  // Release the temporary PDF URL when the preview changes or closes.
  useEffect(() => {
    if (!resumePreview.pdfUrl) return;
    return () => URL.revokeObjectURL(resumePreview.pdfUrl);
  }, [resumePreview.pdfUrl]);

  // Render the uploaded DOCX with page breaks and Word-like layout.
  useEffect(() => {
    if (!resumePreview.open || !resumePreview.arrayBuffer || !resumeDocumentRef.current) return;

    const container = resumeDocumentRef.current;
    container.innerHTML = "";

    renderAsync(resumePreview.arrayBuffer, container, undefined, {
      className: "docx-preview",
      inWrapper: true,
      ignoreWidth: false,
      ignoreHeight: false,
      ignoreFonts: false,
      breakPages: true,
      ignoreLastRenderedPageBreak: false,
      experimental: false,
      trimXmlDeclaration: true,
      useBase64URL: true,
      renderHeaders: true,
      renderFooters: true,
      renderFootnotes: true,
      renderEndnotes: true,
    }).catch((error) => {
      console.error("DOCX preview rendering failed:", error);
    });

    return () => {
      container.innerHTML = "";
    };
  }, [resumePreview.open, resumePreview.arrayBuffer]);

  // ==========================================
  // VIEW ORIGINAL RESUME
  // ==========================================

  async function handleViewOriginalResume(candidate) {
    if (!candidate?._id || !candidate?.resumeFileName) {
      setCandidateError("Original resume is not available for this candidate.");
      return;
    }

    const fileName = candidate.resumeFileName;
    const isDocx = fileName.toLowerCase().endsWith(".docx");

    setResumePreview({
      open: true,
      loading: true,
      arrayBuffer: null,
      pdfUrl: "",
      fileName,
      error: "",
    });

    try {
      const resumeUrl = `${API_URL}/api/resumes/${encodeURIComponent(candidate._id)}/resume`;
      const response = await authFetch(resumeUrl);

      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.message || "Unable to open the original resume.");
      }

      const blob = await response.blob();

      // Render DOCX with page layout support instead of converting it to plain HTML.
      if (isDocx) {
        const arrayBuffer = await blob.arrayBuffer();
        setResumePreview({
          open: true,
          loading: false,
          arrayBuffer,
          pdfUrl: "",
          fileName,
          error: "",
        });
      } else {
        // Display PDF inside the existing preview modal; no new tab or pop-up is needed.
        const pdfUrl = URL.createObjectURL(blob);
        setResumePreview({
          open: true,
          loading: false,
          arrayBuffer: null,
          pdfUrl,
          fileName,
          error: "",
        });
      }
    } catch (err) {
      setResumePreview({
        open: true,
        loading: false,
        arrayBuffer: null,
        pdfUrl: "",
        fileName,
        error: err.message || "Unable to preview the original resume.",
      });
    }
  }

  // ==========================================
  // OPEN CANDIDATES FROM HISTORY
  // ==========================================

  function handleViewHistoryCandidates(job) {
    if (!job?._id) {
      setHistoryError("Job ID is not available.");
      return;
    }

    setCandidateJobId(String(job._id));
    setCandidates([]);
    setSelectedCandidate(null);
    setCandidateError("");
    setActivePage("Candidates");
  }

  // ==========================================
  // CANDIDATE STATISTICS
  // ==========================================

  const completedCandidates = candidates.filter(
    (candidate) =>
      candidate.processingStatus === "Completed"
  ).length;

  const failedCandidates = candidates.filter(
    (candidate) =>
      candidate.processingStatus === "Failed"
  ).length;

  const processingCandidates = candidates.filter(
    (candidate) =>
      candidate.processingStatus === "Processing"
  ).length;

  // ==========================================
  // RENDER
  // ==========================================

  if (!token) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-5">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="flex items-center gap-3 mb-7">
            <div className="rounded-xl bg-indigo-100 p-3 text-indigo-700">
              <Sparkles size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">TalentMatch AI</h1>
              <p className="text-sm text-slate-500">Employer workspace</p>
            </div>
          </div>

          <h2 className="text-xl font-semibold text-slate-900">Employer Login</h2>
          <p className="mt-1 mb-6 text-sm text-slate-500">Sign in to access the resume screening dashboard.</p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="employer-username" className="mb-1 block text-sm font-medium text-slate-700">Username</label>
              <input
                id="employer-username"
                type="text"
                autoComplete="username"
                value={loginUsername}
                onChange={(event) => setLoginUsername(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                placeholder="Enter employer username"
                required
              />
            </div>
            <div>
              <label htmlFor="employer-password" className="mb-1 block text-sm font-medium text-slate-700">Password</label>
              <div className="relative">
              <input
                id="employer-password"
                type={showLoginPassword ? "text" : "password"}
                autoComplete="current-password"
                value={loginPassword}
                onChange={(event) => setLoginPassword(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-11 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                placeholder="Enter employer password"
                required
              />
              <button
                type="button"
                onClick={() => setShowLoginPassword((visible) => !visible)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-indigo-600"
                aria-label={showLoginPassword ? "Hide password" : "Show password"}
                title={showLoginPassword ? "Hide password" : "Show password"}
              >
                {showLoginPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
              </div>
            </div>

            {loginError && (
              <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loginLoading && <LoaderCircle size={17} className="animate-spin" />}
              {loginLoading ? "Signing in..." : "Sign In"}
            </button>
          </form>
          <p className="mt-5 text-center text-xs text-slate-400">Authorized employer access only</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 md:flex">

      {/* SIDEBAR */}

      <aside className="w-full bg-white border-r border-slate-200 md:w-64 md:min-h-screen">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 text-white p-2 rounded-xl">
              <Sparkles size={23} />
            </div>

            <div>
              <h1 className="font-bold text-lg text-slate-900">
                TalentMatch AI
              </h1>
              <p className="text-xs text-slate-500">
                Intelligent Recruitment
              </p>
            </div>
          </div>
        </div>

        <nav className="p-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-3 mb-4">
            Workspace
          </p>

          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.name;

            return (
              <button
                key={item.name}
                type="button"
                onClick={() => {
                  setActivePage(item.name);
                  setSelectedCandidate(null);
                  setCandidateError("");
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Icon size={19} />
                {item.name}
              </button>
            );
          })}

        </nav>

        <div className="hidden md:block p-4 mt-8">
          <div className="bg-indigo-50 rounded-2xl p-4">
            <Sparkles className="text-indigo-600 mb-2" />

            <h3 className="font-semibold text-sm">
              AI-Powered Screening
            </h3>

            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Find relevant candidates through evidence-based resume analysis.
            </p>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="flex-1 min-w-0 p-5 md:p-8">

        {/* HEADER */}

        <header className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
          <div>
            <p className="text-sm text-slate-500">
              Employer Workspace
            </p>

            <h2 className="text-2xl font-bold text-slate-900 mt-1">
              {activePage}
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              {activePage === "Dashboard"
                ? "Manage your recruitment screening process."
                : activePage === "New Screening"
                ? "Create a new AI-powered screening session."
                : activePage === "Candidates"
                ? "Review candidate profiles and matching evidence."
                : activePage === "Screening History"
                ? "View your previous screening sessions and their results."
                : "Review your previous screening sessions and their results."}
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
          <span
            className={`flex items-center gap-2 px-3 py-2 rounded-full text-xs font-semibold w-fit ${
              apiStatus === "Connected"
                ? "bg-green-100 text-green-700"
                : apiStatus === "Checking"
                ? "bg-amber-100 text-amber-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {apiStatus === "Connected" ? (
              <CircleCheck size={15} />
            ) : (
              <CircleAlert size={15} />
            )}

            Backend: {apiStatus}
          </span>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogOut size={16} />
            Logout
          </button>
          </div>
        </header>

        {/* ====================================== */}
        {/* DASHBOARD */}
        {/* ====================================== */}

        {activePage === "Dashboard" && (
          <>
            <section className="mt-8 bg-gradient-to-r from-indigo-700 to-violet-600 rounded-2xl p-6 md:p-8 text-white">
              <div className="max-w-2xl">
                <span className="text-xs uppercase tracking-wider text-indigo-200 font-semibold">
                  AI Recruitment Assistant
                </span>

                <h2 className="text-2xl md:text-3xl font-bold mt-3">
                  Smarter Resume Screening Starts Here
                </h2>

                <p className="text-indigo-100 text-sm mt-3 leading-relaxed">
                  Enter your job requirements, upload multiple resumes,
                  and discover how closely each candidate matches your role.
                </p>

                <button
                  type="button"
                  onClick={() => setActivePage("New Screening")}
                  className="mt-6 bg-white text-indigo-700 px-5 py-3 rounded-xl text-sm font-semibold flex items-center gap-2 hover:bg-indigo-50"
                >
                  Start New Screening
                  <ArrowUpRight size={17} />
                </button>
              </div>
            </section>

            <section className="mt-8">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <h3 className="font-bold text-lg text-slate-900">
                  Overview
                </h3>

                <button
                  type="button"
                  onClick={loadDashboardStats}
                  disabled={statsLoading}
                  className="flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800 disabled:opacity-50"
                >
                  <RefreshCw
                    size={16}
                    className={statsLoading ? "animate-spin" : ""}
                  />
                  Refresh Statistics
                </button>
              </div>

              {statsError && (
                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <span>{statsError}</span>

                  <button
                    type="button"
                    onClick={loadDashboardStats}
                    className="font-semibold underline"
                  >
                    Try Again
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <StatCard
                  title="Total Screenings"
                  value={statsLoading ? "..." : dashboardStats.totalScreenings}
                  icon={BriefcaseBusiness}
                  color="bg-blue-100 text-blue-700"
                />

                <StatCard
                  title="Resumes Processed"
                  value={statsLoading ? "..." : dashboardStats.resumesProcessed}
                  icon={FileText}
                  color="bg-purple-100 text-purple-700"
                />

                <StatCard
                  title="Candidates"
                  value={statsLoading ? "..." : dashboardStats.totalCandidates}
                  icon={Users}
                  color="bg-green-100 text-green-700"
                />

                <StatCard
                  title="Shortlist Reviews"
                  value={statsLoading ? "..." : dashboardStats.shortlistReviews}
                  icon={ShieldCheck}
                  color="bg-orange-100 text-orange-700"
                />
              </div>
            </section>

            {!statsLoading &&
              !statsError &&
              dashboardStats.totalScreenings === 0 && (
                <section className="mt-8 bg-white border border-slate-200 rounded-2xl p-8 text-center">
                  <FileText
                    size={30}
                    className="mx-auto text-indigo-600"
                  />

                  <h3 className="text-lg font-bold mt-5 text-slate-900">
                    No screening sessions yet
                  </h3>

                  <p className="text-sm text-slate-500 max-w-md mx-auto mt-2">
                    Start your first screening session by entering a job
                    description and uploading candidate resumes.
                  </p>

                  <button
                    type="button"
                    onClick={() => setActivePage("New Screening")}
                    className="mt-5 bg-indigo-600 text-white px-5 py-3 rounded-xl text-sm font-semibold hover:bg-indigo-700"
                  >
                    Create First Screening
                  </button>
                </section>
              )}
          </>
        )}

        {/* ====================================== */}
        {/* NEW SCREENING */}
        {/* ====================================== */}

        {activePage === "New Screening" && (
          <section className="mt-8 max-w-5xl">
            <button
              type="button"
              onClick={() => setActivePage("Dashboard")}
              className="flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600 mb-6"
            >
              <ArrowLeft size={17} />
              Back to Dashboard
            </button>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-indigo-100 text-indigo-700 p-3 rounded-xl">
                  <BriefcaseBusiness size={24} />
                </div>

                <div>
                  <h3 className="text-xl font-bold text-slate-900">
                    Create New Screening
                  </h3>

                  <p className="text-sm text-slate-500">
                    Start by providing the job description.
                  </p>
                </div>
              </div>

              <form onSubmit={handleExtractRequirements}>
                <label
                  htmlFor="jobDescription"
                  className="block text-sm font-semibold text-slate-700 mb-2"
                >
                  Job Description
                </label>

                <textarea
                  id="jobDescription"
                  value={jobDescription}
                  onChange={(event) =>
                    setJobDescription(event.target.value)
                  }
                  placeholder="Paste the complete job description here, including required skills, preferred skills, experience, education and responsibilities..."
                  rows={12}
                  maxLength={20000}
                  className="w-full border border-slate-300 rounded-xl p-4 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-y"
                  required
                />

                <div className="flex justify-between text-xs text-slate-400 mt-2">
                  <span>
                    Minimum 30 characters · Maximum 20,000
                  </span>

                  <span>{jobDescription.length}/20,000</span>
                </div>

                {error && (
                  <div className="mt-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm flex gap-2">
                    <CircleAlert size={18} className="shrink-0" />
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || apiStatus !== "Connected"}
                  className="mt-6 bg-indigo-600 text-white px-6 py-3 rounded-xl text-sm font-semibold flex items-center gap-2 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <LoaderCircle size={18} className="animate-spin" />
                      Extracting Requirements...
                    </>
                  ) : (
                    <>
                      <Sparkles size={18} />
                      Extract Requirements
                    </>
                  )}
                </button>

                {apiStatus !== "Connected" && (
                  <p className="text-xs text-amber-600 mt-3">
                    Waiting for backend connection. Please check that your
                    backend server is running.
                  </p>
                )}
              </form>
            </div>

            {/* EXTRACTED REQUIREMENTS */}

            {requirements && (
              <div className="mt-8 space-y-5">
                <div className="bg-green-50 border border-green-200 rounded-xl p-5">
                  <div className="flex items-center gap-2 text-green-700 font-semibold">
                    <CircleCheck size={20} />
                    Requirements extracted successfully!
                  </div>

                  <p className="text-sm text-green-700 mt-1">
                    Please review the extracted information before
                    confirming the job requirements.
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs uppercase text-slate-400 font-semibold">
                    Detected Job Title
                  </p>

                  <h3 className="text-xl font-bold text-slate-900 mt-2">
                    {requirements.job_title || "Not identified"}
                  </h3>

                  <p className="text-sm text-slate-600 mt-3">
                    Minimum Experience:{" "}
                    {requirements.minimum_experience_years !== null &&
                    requirements.minimum_experience_years !== undefined
                      ? `${requirements.minimum_experience_years} years`
                      : "Not specified"}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <RequirementList
                    title="Required Skills"
                    items={requirements.required_skills}
                  />

                  <RequirementList
                    title="Preferred Skills"
                    items={requirements.preferred_skills}
                  />

                  <RequirementList
                    title="Experience Requirements"
                    items={requirements.experience_requirements}
                  />

                  <RequirementList
                    title="Education Requirements"
                    items={requirements.education_requirements}
                  />

                  <RequirementList
                    title="Responsibilities"
                    items={requirements.responsibilities}
                  />

                  <RequirementList
                    title="Other Requirements"
                    items={requirements.other_requirements}
                  />
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
                  Human review required: verify the extracted requirements
                  before using them to screen candidates.
                </div>

                {saveJobError && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
                    {saveJobError}
                  </div>
                )}

                {/* SAVED JOB */}

                {savedJobId ? (
                  <div className="space-y-5">
                    <div className="bg-green-50 border border-green-200 rounded-xl p-5">
                      <div className="flex items-center gap-2 text-green-700 font-semibold">
                        <CircleCheck size={19} />
                        Job saved successfully!
                      </div>

                      <p className="text-sm text-green-700 mt-2">
                        Your reviewed job requirements have been saved
                        to the database.
                      </p>

                      <p className="text-sm font-semibold text-slate-800 mt-3 break-all">
                        Job ID: {savedJobId}
                      </p>
                    </div>

                    {/* RESUME UPLOAD */}

                    <div className="bg-white border border-slate-200 rounded-xl p-6">
                      <div className="flex items-center gap-3 mb-5">
                        <div className="bg-indigo-100 text-indigo-700 p-3 rounded-xl">
                          <FileText size={23} />
                        </div>

                        <div>
                          <h3 className="font-bold text-slate-900">
                            Upload Candidate Resumes
                          </h3>

                          <p className="text-sm text-slate-500">
                            Select multiple PDF or DOCX resumes for this job.
                          </p>
                        </div>
                      </div>

                      <form onSubmit={handleUploadResumes}>
                        <label
                          htmlFor="resumeFiles"
                          className="block text-sm font-semibold text-slate-700 mb-2"
                        >
                          Select Resume Files
                        </label>

                        <input
                          id="resumeFiles"
                          type="file"
                          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                          multiple
                          onChange={(event) => {
                            const newlySelectedFiles = Array.from(event.target.files || []);

                            setUploadError("");
                            setUploadResult(null);

                            setResumeFiles((previousFiles) => {
                              const combinedFiles = [...previousFiles];

                              newlySelectedFiles.forEach((newFile) => {
                                const alreadySelected = combinedFiles.some(
                                  (existingFile) =>
                                    existingFile.name === newFile.name &&
                                    existingFile.size === newFile.size &&
                                    existingFile.lastModified === newFile.lastModified
                                );

                                if (!alreadySelected) {
                                  combinedFiles.push(newFile);
                                }
                              });

                              if (combinedFiles.length > 20) {
                                setUploadError("You can select a maximum of 20 resumes at a time.");
                                return combinedFiles.slice(0, 20);
                              }

                              return combinedFiles;
                            });

                            // Clear the picker so the same file can be selected again if needed.
                            event.target.value = "";
                          }}
                          className="w-full border border-slate-300 rounded-xl p-3 text-sm"
                        />

                        <p className="text-xs text-slate-500 mt-2">
                          PDF and DOCX only · Maximum 20 files · Maximum
                          10 MB per file
                        </p>

                        {resumeFiles.length > 0 && (
                          <div className="mt-4 bg-slate-50 rounded-xl p-4">
                            <p className="text-sm font-semibold text-slate-700 mb-3">
                              Selected Files ({resumeFiles.length})
                            </p>

                            <ul className="space-y-2">
                              {resumeFiles.map((file, index) => (
                                <li
                                  key={`${file.name}-${index}`}
                                  className="flex justify-between gap-3 text-sm text-slate-600"
                                >
                                  <span className="break-all">
                                    {file.name}
                                  </span>

                                  <div className="flex shrink-0 items-center gap-3">
                                    <span>
                                      {(file.size / (1024 * 1024)).toFixed(2)} MB
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setResumeFiles((currentFiles) =>
                                          currentFiles.filter((_, fileIndex) => fileIndex !== index)
                                        );
                                        setUploadError("");
                                      }}
                                      className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                      aria-label={`Remove ${file.name}`}
                                      title="Remove file"
                                    >
                                      <X size={16} />
                                    </button>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {uploadError && (
                          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                            {uploadError}
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={
                            uploadingResumes ||
                            resumeFiles.length === 0 ||
                            apiStatus !== "Connected"
                          }
                          className="mt-5 bg-indigo-600 text-white px-6 py-3 rounded-xl text-sm font-semibold flex items-center gap-2 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {uploadingResumes ? (
                            <>
                              <LoaderCircle
                                size={18}
                                className="animate-spin"
                              />
                              Processing Resumes...
                            </>
                          ) : (
                            <>
                              <FileText size={18} />
                              Upload and Process Resumes
                            </>
                          )}
                        </button>
                      </form>

                      {/* UPLOAD RESULTS */}

                      {uploadResult && (
                        <div className="mt-6 border border-slate-200 rounded-xl p-5">
                          <h4 className="font-bold text-slate-900">
                            Resume Processing Results
                          </h4>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                            <div className="bg-slate-50 rounded-lg p-3">
                              <p className="text-xs text-slate-500">
                                Total Files
                              </p>

                              <p className="text-xl font-bold text-slate-900">
                                {uploadResult.summary?.totalFiles ??
                                  uploadResult.totalFiles ??
                                  0}
                              </p>
                            </div>

                            <div className="bg-green-50 rounded-lg p-3">
                              <p className="text-xs text-green-700">
                                Successful
                              </p>

                              <p className="text-xl font-bold text-green-800">
                                {uploadResult.summary?.successfulFiles ??
                                  uploadResult.successfulFiles ??
                                  0}
                              </p>
                            </div>

                            <div className="bg-red-50 rounded-lg p-3">
                              <p className="text-xs text-red-700">
                                Failed
                              </p>

                              <p className="text-xl font-bold text-red-800">
                                {uploadResult.summary?.failedFiles ??
                                  uploadResult.failedFiles ??
                                  0}
                              </p>
                            </div>
                          </div>

                          {Array.isArray(uploadResult.results) && (
                            <div className="mt-4 space-y-2">
                              {uploadResult.results.map((item, index) => (
                                <div
                                  key={index}
                                  className="flex flex-col sm:flex-row sm:justify-between gap-2 border-b border-slate-100 py-2 text-sm"
                                >
                                  <span className="text-slate-700 break-all">
                                    {item.fileName ||
                                      item.filename ||
                                      `File ${index + 1}`}
                                  </span>

                                  <StatusBadge
                                    status={
                                      item.success
                                        ? "Completed"
                                        : "Failed"
                                    }
                                  />
                                </div>
                              ))}
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setCandidateJobId(savedJobId);
                              setActivePage("Candidates");
                              setUploadResult(null);
                            }}
                            className="mt-5 bg-indigo-600 text-white px-5 py-3 rounded-xl text-sm font-semibold hover:bg-indigo-700"
                          >
                            View Screening Results
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleSaveJob}
                    disabled={
                      savingJob || apiStatus !== "Connected"
                    }
                    className="bg-green-600 text-white px-6 py-3 rounded-xl text-sm font-semibold flex items-center gap-2 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {savingJob ? (
                      <>
                        <LoaderCircle
                          size={18}
                          className="animate-spin"
                        />
                        Saving Job...
                      </>
                    ) : (
                      <>
                        <CircleCheck size={18} />
                        Confirm & Save Job
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {/* ====================================== */}
        {/* CANDIDATES PAGE */}
        {/* ====================================== */}

        {activePage === "Candidates" && (
          <section className="mt-8 space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Candidate Screening Results
                  </h3>

                  <p className="text-sm text-slate-500 mt-1">
                    Enter a Job ID to retrieve its screened candidates.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleRefreshCandidates}
                  disabled={
                    candidateLoading || !candidateJobId.trim()
                  }
                  className="flex items-center justify-center gap-2 border border-slate-300 px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw size={16} />
                  Refresh
                </button>
              </div>

              <form
                onSubmit={handleLoadCandidates}
                className="mt-5 flex flex-col sm:flex-row gap-3"
              >
                <div className="flex-1 relative">
                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="text"
                    value={candidateJobId}
                    onChange={(event) =>
                      setCandidateJobId(event.target.value)
                    }
                    placeholder="Enter Job ID"
                    className="w-full border border-slate-300 rounded-xl pl-11 pr-4 py-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={candidateLoading}
                  className="bg-indigo-600 text-white px-6 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 hover:bg-indigo-700 disabled:opacity-50"
                >
                  {candidateLoading ? (
                    <>
                      <LoaderCircle
                        size={18}
                        className="animate-spin"
                      />
                      Loading...
                    </>
                  ) : (
                    <>
                      <Search size={18} />
                      Load Candidates
                    </>
                  )}
                </button>
              </form>

              {candidateError && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex gap-2">
                  <CircleAlert size={18} className="shrink-0" />
                  {candidateError}
                </div>
              )}
            </div>

            {/* CANDIDATE STATISTICS */}

            {candidates.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <StatCard
                  title="Total Candidates"
                  value={candidates.length}
                  icon={Users}
                  color="bg-indigo-100 text-indigo-700"
                />

                <StatCard
                  title="Completed"
                  value={completedCandidates}
                  icon={CircleCheck}
                  color="bg-green-100 text-green-700"
                />

                <StatCard
                  title="Processing"
                  value={processingCandidates}
                  icon={LoaderCircle}
                  color="bg-blue-100 text-blue-700"
                />

                <StatCard
                  title="Failed"
                  value={failedCandidates}
                  icon={CircleAlert}
                  color="bg-red-100 text-red-700"
                />
              </div>
            )}

            {/* CANDIDATE LIST */}

            {candidates.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-slate-200">
                  <h3 className="font-bold text-slate-900">
                    Candidate List
                  </h3>

                  <p className="text-sm text-slate-500 mt-1">
                    Candidates are ranked using the preliminary
                    evidence-based matching score.
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-4">Rank</th>
                        <th className="px-5 py-4">Candidate</th>
                        <th className="px-5 py-4">Resume</th>
                        <th className="px-5 py-4">Match Score</th>
                        <th className="px-5 py-4">Status</th>
                        <th className="px-5 py-4">Action</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {candidates.map((candidate) => (
                        <tr
                          key={candidate._id}
                          className="hover:bg-slate-50"
                        >
                          <td className="px-5 py-4">
                            <span className="font-bold text-indigo-700">
                              {candidate.rank ?? "—"}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <p className="font-semibold text-sm text-slate-800">
                              {candidate.candidateName ||
                                "Name not identified"}
                            </p>
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-500">
                            {candidate.resumeFileName || "Not available"}
                          </td>

                          <td className="px-5 py-4">
                            <span className="font-bold text-slate-900">
                              {typeof candidate.matchScore === "number"
                                ? `${candidate.matchScore.toFixed(2)}%`
                                : "—"}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <StatusBadge
                              status={candidate.processingStatus}
                            />
                          </td>

                          <td className="px-5 py-4">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedCandidate(candidate)
                              }
                              className="flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                            >
                              <Eye size={16} />
                              View Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {!candidateLoading &&
              !candidateError &&
              candidates.length === 0 && (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
                  <Users
                    size={35}
                    className="mx-auto text-slate-300"
                  />

                  <h3 className="font-bold text-slate-800 mt-4">
                    No candidates loaded
                  </h3>

                  <p className="text-sm text-slate-500 mt-2">
                    Enter a valid Job ID above to view its candidate
                    screening results.
                  </p>
                </div>
              )}

            {/* CANDIDATE DETAILS */}

            {selectedCandidate && (
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase font-semibold text-indigo-600">
                      Candidate Profile
                    </p>

                    <h3 className="text-xl font-bold text-slate-900 mt-2">
                      {selectedCandidate.candidateName ||
                        "Name not identified"}
                    </h3>

                    <p className="text-sm text-slate-500 mt-1">
                      {selectedCandidate.resumeFileName ||
                        "Resume file not available"}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleViewOriginalResume(selectedCandidate)
                      }
                      disabled={
                        !selectedCandidate._id ||
                        !selectedCandidate.resumeFileName
                      }
                      className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Eye size={17} />
                      View Original Resume
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedCandidate(null)}
                      className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"
                      aria-label="Close candidate details"
                    >
                      <X size={20} />
                    </button>
                  </div>
                </div>

                <div className="p-6 space-y-7">
                  {/* SCORE, RANK AND STATUS */}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-indigo-50 rounded-xl p-4">
                      <p className="text-xs text-indigo-600 font-semibold">
                        MATCH SCORE
                      </p>

                      <p className="text-2xl font-bold text-indigo-800 mt-2">
                        {typeof selectedCandidate.matchScore === "number"
                          ? `${selectedCandidate.matchScore.toFixed(2)}%`
                          : "Not available"}
                      </p>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-4">
                      <p className="text-xs text-slate-500 font-semibold">
                        RANK
                      </p>

                      <p className="text-2xl font-bold text-slate-800 mt-2">
                        {selectedCandidate.rank ?? "Not ranked"}
                      </p>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-4">
                      <p className="text-xs text-slate-500 font-semibold">
                        PROCESSING STATUS
                      </p>

                      <div className="mt-3">
                        <StatusBadge
                          status={selectedCandidate.processingStatus}
                        />
                      </div>
                    </div>
                  </div>

                  {selectedCandidate.processingError && (
                    <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
                      {selectedCandidate.processingError}
                    </div>
                  )}

                  {/* PROFESSIONAL SUMMARY */}

                  <div>
                    <h4 className="font-bold text-slate-900 mb-2">
                      Professional Summary
                    </h4>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {selectedCandidate.professionalSummary ||
                        "No professional summary was identified."}
                    </p>
                  </div>

                  {/* TECHNICAL SKILLS */}

                  <div>
                    <h4 className="font-bold text-slate-900 mb-3">
                      Technical Skills
                    </h4>

                    {selectedCandidate.skills?.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {selectedCandidate.skills.map((skill, index) => (
                          <span
                            key={`${skill}-${index}`}
                            className="px-3 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-sm"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400">
                        No skills identified.
                      </p>
                    )}
                  </div>

                  {/* EDUCATION */}

                  <div>
                    <h4 className="font-bold text-slate-900 mb-3">
                      Education
                    </h4>

                    {selectedCandidate.education?.length > 0 ? (
                      <div className="space-y-3">
                        {selectedCandidate.education.map(
                          (education, index) => (
                            <div
                              key={index}
                              className="bg-slate-50 rounded-xl p-4"
                            >
                              {typeof education === "string" ? (
                                <p className="text-sm text-slate-700">
                                  {education}
                                </p>
                              ) : (
                                <>
                                  <p className="font-semibold text-sm text-slate-800">
                                    {education.qualification ||
                                      "Qualification not identified"}
                                  </p>

                                  <p className="text-sm text-slate-600 mt-1">
                                    {education.institution ||
                                      "Institution not identified"}
                                  </p>

                                  {education.specialization && (
                                    <p className="text-xs text-slate-500 mt-1">
                                      Specialization: {education.specialization}
                                    </p>
                                  )}

                                  {education.graduation_year && (
                                    <p className="text-xs text-slate-500 mt-1">
                                      Graduation Year: {education.graduation_year}
                                    </p>
                                  )}
                                </>
                              )}
                            </div>
                          )
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400">
                        No education information identified.
                      </p>
                    )}
                  </div>

                  {/* WORK EXPERIENCE */}

                  <div>
                    <h4 className="font-bold text-slate-900 mb-3">
                      Work Experience
                    </h4>

                    {selectedCandidate.workExperience?.length > 0 ? (
                      <div className="space-y-3">
                        {selectedCandidate.workExperience.map(
                          (work, index) => (
                            <div
                              key={index}
                              className="bg-slate-50 rounded-xl p-4"
                            >
                              <p className="font-semibold text-sm text-slate-800">
                                {work.jobTitle ||
                                  "Job title not identified"}
                              </p>

                              <p className="text-sm text-slate-600 mt-1">
                                {work.company ||
                                  "Company not identified"}
                              </p>

                              {work.duration && (
                                <p className="text-xs text-slate-500 mt-1">
                                  Duration: {work.duration}
                                </p>
                              )}

                              {work.responsibilities && (
                                <p className="text-sm text-slate-600 mt-2">
                                  {Array.isArray(work.responsibilities)
                                    ? work.responsibilities.join("; ")
                                    : work.responsibilities}
                                </p>
                              )}
                            </div>
                          )
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400">
                        No work experience information identified.
                      </p>
                    )}
                  </div>

                  {/* PROJECTS */}

                  <div>
                    <h4 className="font-bold text-slate-900 mb-3">
                      Projects
                    </h4>

                    {selectedCandidate.projects?.length > 0 ? (
                      <div className="space-y-3">
                        {selectedCandidate.projects.map(
                          (project, index) => (
                            <div
                              key={index}
                              className="bg-slate-50 rounded-xl p-4"
                            >
                              <p className="font-semibold text-sm text-slate-800">
                                {typeof project === "string"
                                  ? project
                                  : project.name || "Project"}
                              </p>

                              {typeof project === "object" &&
                                project.description && (
                                  <p className="text-sm text-slate-600 mt-2">
                                    {project.description}
                                  </p>
                                )}
                            </div>
                          )
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400">
                        No projects identified.
                      </p>
                    )}
                  </div>

                  {/* CERTIFICATIONS */}

                  <div>
                    <h4 className="font-bold text-slate-900 mb-3">
                      Certifications
                    </h4>

                    {selectedCandidate.certifications?.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {selectedCandidate.certifications.map(
                          (certification, index) => (
                            <span
                              key={index}
                              className="px-3 py-2 bg-purple-50 text-purple-700 rounded-lg text-sm"
                            >
                              {typeof certification === "string"
                                ? certification
                                : certification.name || "Certification"}
                            </span>
                          )
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400">
                        No certifications identified.
                      </p>
                    )}
                  </div>

                  {/* MATCHING SKILLS */}

                  <div>
                    <h4 className="font-bold text-slate-900 mb-3">
                      Matching Skills
                    </h4>

                    {selectedCandidate.matchingSkills?.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {selectedCandidate.matchingSkills.map(
                          (skill, index) => (
                            <span
                              key={index}
                              className="px-3 py-2 bg-green-50 text-green-700 rounded-lg text-sm"
                            >
                              {skill}
                            </span>
                          )
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400">
                        No directly matched required skills identified.
                      </p>
                    )}
                  </div>

                  {/* UNVERIFIED SKILLS */}

                  <div>
                    <h4 className="font-bold text-slate-900 mb-3">
                      Skills Requiring Verification
                    </h4>

                    {selectedCandidate.unverifiedSkills?.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {selectedCandidate.unverifiedSkills.map(
                          (skill, index) => (
                            <span
                              key={index}
                              className="px-3 py-2 bg-amber-50 text-amber-700 rounded-lg text-sm"
                            >
                              {skill}
                            </span>
                          )
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400">
                        No additional skills requiring verification.
                      </p>
                    )}
                  </div>

                  {/* REQUIREMENT EVIDENCE */}

                  <div>
                    <h4 className="font-bold text-slate-900 mb-3">
                      Requirement Evidence Analysis
                    </h4>

                    {selectedCandidate.evidence?.length > 0 ? (
                      <div className="space-y-3">
                        {selectedCandidate.evidence.map(
                          (item, index) => (
                            <div
                              key={index}
                              className="border border-slate-200 rounded-xl p-4"
                            >
                              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                                <p className="font-semibold text-sm text-slate-800">
                                  {item.requirement || "Requirement"}
                                </p>

                                <StatusBadge status={item.status} />
                              </div>

                              {item.resumeEvidence && (
                                <div className="mt-3">
                                  <p className="text-xs font-semibold text-slate-500">
                                    RESUME EVIDENCE
                                  </p>

                                  <p className="text-sm text-slate-600 mt-1">
                                    {item.resumeEvidence}
                                  </p>
                                </div>
                              )}

                              {item.explanation && (
                                <div className="mt-3">
                                  <p className="text-xs font-semibold text-slate-500">
                                    EXPLANATION
                                  </p>

                                  <p className="text-sm text-slate-600 mt-1">
                                    {item.explanation}
                                  </p>
                                </div>
                              )}
                            </div>
                          )
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400">
                        No requirement evidence is available.
                      </p>
                    )}
                  </div>

                  {/* SCORE BREAKDOWN */}

                  {selectedCandidate.scoreBreakdown && (
                    <div>
                      <h4 className="font-bold text-slate-900 mb-3">
                        Score Breakdown
                      </h4>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {Object.entries(
                          selectedCandidate.scoreBreakdown
                        ).map(([category, score]) => (
                          <div
                            key={category}
                            className="bg-slate-50 rounded-xl p-4"
                          >
                            <p className="text-xs text-slate-500 capitalize">
                              {category}
                            </p>

                            <p className="text-lg font-bold text-slate-800 mt-1">
                              {score === null || score === undefined
  ? "N/A"
  : typeof score === "number"
    ? score.toFixed(2)
    : score}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* HUMAN REVIEW NOTICE */}

                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                    <div className="flex gap-2 text-amber-800 font-semibold text-sm">
                      <ShieldCheck size={19} className="shrink-0" />
                      Human Review Required
                    </div>

                    <p className="text-sm text-amber-800 mt-2 leading-relaxed">
                      The match score and ranking are preliminary
                      decision-support information. Review the original
                      resume and verify the evidence before making any
                      recruitment decision. This system does not
                      automatically hire or reject candidates.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ====================================== */}
        {/* SCREENING HISTORY */}
        {/* ====================================== */}

        {activePage === "Screening History" && (
          <section className="mt-8 space-y-6">

            {/* HISTORY HEADER */}

            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Previous Screening Sessions
                  </h3>

                  <p className="text-sm text-slate-500 mt-1">
                    View saved jobs, resume processing statistics and
                    previously screened candidates.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={loadScreeningHistory}
                  disabled={historyLoading}
                  className="flex items-center justify-center gap-2 bg-indigo-600 text-white px-4 py-3 rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
                >
                  <RefreshCw
                    size={16}
                    className={historyLoading ? "animate-spin" : ""}
                  />

                  Refresh History
                </button>
              </div>
            </div>

            {/* HISTORY ERROR */}

            {historyError && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <span>{historyError}</span>

                <button
                  type="button"
                  onClick={loadScreeningHistory}
                  className="font-semibold underline"
                >
                  Try Again
                </button>
              </div>
            )}

            {/* LOADING */}

            {historyLoading && (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                <LoaderCircle
                  size={35}
                  className="mx-auto text-indigo-600 animate-spin"
                />

                <p className="text-sm text-slate-500 mt-4">
                  Loading screening history...
                </p>
              </div>
            )}

            {/* EMPTY HISTORY */}

            {!historyLoading &&
              !historyError &&
              screeningHistory.length === 0 && (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
                  <FileText
                    size={38}
                    className="mx-auto text-slate-300"
                  />

                  <h3 className="font-bold text-slate-800 mt-4">
                    No Screening History Found
                  </h3>

                  <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto">
                    Your saved screening sessions will appear here.
                    Create a new screening to get started.
                  </p>

                  <button
                    type="button"
                    onClick={() => setActivePage("New Screening")}
                    className="mt-5 bg-indigo-600 text-white px-5 py-3 rounded-xl text-sm font-semibold hover:bg-indigo-700"
                  >
                    Create New Screening
                  </button>
                </div>
              )}

            {/* HISTORY TABLE */}

            {!historyLoading && screeningHistory.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-slate-200">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-slate-900">
                        Screening Records
                      </h3>

                      <p className="text-sm text-slate-500 mt-1">
                        Total sessions: {screeningHistory.length}
                      </p>
                    </div>

                    <span className="text-xs text-slate-400">
                      Sorted by latest screening first
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-4">Job Title</th>
                        <th className="px-5 py-4">Created Date</th>
                        <th className="px-5 py-4">Job Status</th>
                        <th className="px-5 py-4">Total Resumes</th>
                        <th className="px-5 py-4">Processed</th>
                        <th className="px-5 py-4">Failed</th>
                        <th className="px-5 py-4">Action</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {screeningHistory.map((job) => (
                        <tr
                          key={job._id}
                          className="hover:bg-slate-50"
                        >
                          <td className="px-5 py-4">
                            <p className="font-semibold text-sm text-slate-800">
                              {job.jobTitle || "Untitled Job"}
                            </p>

                            <p className="text-xs text-slate-400 mt-1 break-all">
                              ID: {job._id}
                            </p>
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-600 whitespace-nowrap">
                            {job.createdAt
                              ? new Date(job.createdAt).toLocaleDateString(
                                  "en-IN",
                                  {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                  }
                                )
                              : "Not available"}
                          </td>

                          <td className="px-5 py-4">
                            <StatusBadge status={job.status} />
                          </td>

                          <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                            {job.totalCandidates ?? 0}
                          </td>

                          <td className="px-5 py-4">
                            <span className="text-sm font-semibold text-green-700">
                              {job.processedCandidates ?? 0}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <span className="text-sm font-semibold text-red-700">
                              {job.failedCandidates ?? 0}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <button
                              type="button"
                              onClick={() =>
                                handleViewHistoryCandidates(job)
                              }
                              className="flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800 whitespace-nowrap"
                            >
                              <Eye size={16} />
                              View Candidates
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}

        {resumePreview.open && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 p-3 sm:p-6 flex items-center justify-center">
            <div className="bg-white w-full max-w-5xl h-[92vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
                <div className="min-w-0">
                  <h2 className="font-bold text-slate-900">Original Resume Preview</h2>
                  <p className="text-xs text-slate-500 truncate">{resumePreview.fileName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setResumePreview({ open: false, loading: false, arrayBuffer: null, pdfUrl: "", fileName: "", error: "" })}
                  className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
                  aria-label="Close resume preview"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 sm:p-8 bg-slate-100">
                {resumePreview.loading ? (
                  <div className="h-full flex items-center justify-center gap-3 text-slate-600">
                    <LoaderCircle className="animate-spin" size={22} />
                    Preparing resume preview...
                  </div>
                ) : resumePreview.error ? (
                  <p className="text-sm text-red-600 bg-red-50 rounded-xl p-4">{resumePreview.error}</p>
                ) : resumePreview.pdfUrl ? (
                  <iframe
                    src={resumePreview.pdfUrl}
                    title={`PDF resume preview: ${resumePreview.fileName}`}
                    className="w-full h-full min-h-[65vh] rounded-lg bg-white border border-slate-200"
                  />
                ) : (
                  <div
                    ref={resumeDocumentRef}
                    className="docx-resume-render-area mx-auto"
                  />
                )}
              </div>
            </div>
          </div>
        )}

        <style>{`
          .docx-resume-render-area .docx-wrapper {
            background: transparent !important;
            padding: 0 !important;
          }
          .docx-resume-render-area .docx-wrapper > section.docx {
            margin: 0 auto 24px !important;
            box-shadow: 0 1px 5px rgba(15, 23, 42, 0.16);
            background: white;
          }
        `}</style>

        {/* FOOTER */}

        <footer className="mt-8 text-center text-xs text-slate-400">
          TalentMatch AI · AI-Powered Resume Screening System
        </footer>
      </main>
    </div>
  );
}

export default App;