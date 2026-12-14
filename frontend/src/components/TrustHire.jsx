import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FaAws,
  FaCheckCircle,
  FaCode,
  FaCss3Alt,
  FaDatabase,
  FaDocker,
  FaExclamationTriangle,
  FaExternalLinkAlt,
  FaGitAlt,
  FaHtml5,
  FaJava,
  FaLinux,
  FaNodeJs,
  FaPlus,
  FaPython,
  FaReact,
  FaShieldAlt,
  FaTimesCircle,
} from "react-icons/fa";
import {
  SiExpress,
  SiGraphql,
  SiJavascript,
  SiMongodb,
  SiNextdotjs,
  SiPostgresql,
  SiRedis,
  SiTailwindcss,
  SiTypescript,
} from "react-icons/si";
import { useTrustHireAnalysis } from "../hooks/useTrustHire";
import { recordActivity } from "../utils/history";
import ConfirmDialog from "./ConfirmDialog";

const LOADING_STEPS = [
  "Reviewing job details...",
  "Checking company background...",
  "Matching required skills...",
  "Preparing your trust report...",
];

function getSkillIcon(skill) {
  const s = String(skill || "").toLowerCase();
  if (s.includes("react")) return FaReact;
  if (s.includes("next")) return SiNextdotjs;
  if (s.includes("typescript") || s === "ts") return SiTypescript;
  if (s.includes("javascript") || s === "js") return SiJavascript;
  if (s.includes("node")) return FaNodeJs;
  if (s.includes("express")) return SiExpress;
  if (s.includes("python")) return FaPython;
  if (s.includes("java") && !s.includes("script")) return FaJava;
  if (s.includes("postgres") || s.includes("sql")) return SiPostgresql;
  if (s.includes("mongo")) return SiMongodb;
  if (s.includes("redis")) return SiRedis;
  if (s.includes("tailwind")) return SiTailwindcss;
  if (s.includes("docker")) return FaDocker;
  if (s.includes("aws")) return FaAws;
  if (s.includes("git")) return FaGitAlt;
  if (s.includes("html")) return FaHtml5;
  if (s.includes("css")) return FaCss3Alt;
  if (s.includes("graphql")) return SiGraphql;
  if (s.includes("linux")) return FaLinux;
  if (s.includes("db") || s.includes("database")) return FaDatabase;
  return FaCode;
}

const SkillPill = ({ name, variant = "neutral" }) => {
  const Icon = getSkillIcon(name);
  const styles =
    variant === "matched"
      ? "bg-emerald-950/60 text-emerald-300 border-emerald-700/40"
      : variant === "missing"
      ? "bg-red-950/50 text-red-300 border-red-700/40"
      : "bg-gray-900 text-gray-200 border-gray-800";

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium ${styles}`}
    >
      <Icon className="text-xs shrink-0 opacity-90" />
      <span>{name}</span>
    </span>
  );
};

const TrustHire = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [inputType, setInputType] = useState("description");
  const [jdUrl, setJdUrl] = useState("");
  const [jdDescription, setJdDescription] = useState("");
  const [candidateSkillsText, setCandidateSkillsText] = useState("");
  const [pendingPayload, setPendingPayload] = useState(null);
  const [loadingStepIdx, setLoadingStepIdx] = useState(0);
  const [storedResult, setStoredResult] = useState(
    () => location.state?.storedResult || null
  );

  const { mutate, data: liveResult, isPending, error, reset } = useTrustHireAnalysis();
  const result = liveResult || storedResult;

  useEffect(() => {
    if (location.state?.storedResult) {
      setStoredResult(location.state.storedResult);
    }
  }, [location.state]);

  useEffect(() => {
    if (!isPending) {
      setLoadingStepIdx(0);
      return;
    }
    const timer = setInterval(() => {
      setLoadingStepIdx((prev) => (prev + 1) % LOADING_STEPS.length);
    }, 1600);
    return () => clearInterval(timer);
  }, [isPending]);

  useEffect(() => {
    if (liveResult?.success) {
      recordActivity({
        type: "trust-hire",
        analysisId: liveResult.analysisId,
        role: liveResult.job?.role,
        company: liveResult.job?.company,
        decision: liveResult.recommendation?.decision,
        score: liveResult.recommendation?.score,
        analysisResult: liveResult,
      });
    }
  }, [liveResult]);

  const parseList = (text) =>
    text
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isPending) return;
    const candidateSkills = parseList(candidateSkillsText);

    const payload =
      inputType === "url"
        ? { inputType: "url", jdUrl: jdUrl.trim() }
        : { inputType: "description", jdDescription: jdDescription.trim() };

    if (candidateSkills.length > 0) {
      payload.candidateSkills = candidateSkills;
    }

    setPendingPayload(payload);
  };

  const confirmSubmit = () => {
    if (!pendingPayload) return;
    mutate(pendingPayload);
    setPendingPayload(null);
  };

  const score = Math.max(0, Math.min(100, Number(result?.recommendation?.score ?? 0)));
  const isYes = result?.recommendation?.decision === "YES";
  const redditSources = (result?.reviews?.sources || []).filter(
    (s) => s.sourceType === "reddit_discussion"
  );
  const otherSources = (result?.reviews?.sources || []).filter(
    (s) => s.sourceType !== "reddit_discussion"
  );

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-gray-950 via-[#0b1220] to-gray-950 text-white px-4 py-6 sm:px-6 lg:px-10 flex flex-col items-center">
      <div className="w-full max-w-4xl mx-auto">
        {/* FULL-PAGE LOADING SCREEN */}
        {isPending && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="min-h-[65vh] w-full flex flex-col items-center justify-center text-center gap-6 px-4"
          >
            <div className="relative flex items-center justify-center">
              <span className="absolute h-24 w-24 rounded-full bg-emerald-500/15 animate-ping" />
              <span className="absolute h-20 w-20 rounded-full bg-blue-500/15 animate-pulse" />
              <div className="relative h-16 w-16 rounded-full bg-gray-900 border border-gray-700 flex items-center justify-center text-emerald-400">
                <FaShieldAlt className="text-2xl" />
              </div>
            </div>

            <div className="space-y-2 max-w-md">
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                Analyzing Opportunity
              </h2>
              <p className="text-xs sm:text-sm text-gray-400 min-h-[20px]">
                {LOADING_STEPS[loadingStepIdx]}
              </p>
            </div>

            <div className="w-full max-w-xs h-1.5 bg-gray-800 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-emerald-500"
                initial={{ width: "15%" }}
                animate={{ width: ["20%", "65%", "90%"] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              />
            </div>
          </motion.div>
        )}

        {/* INPUT SCREEN (hidden while loading or when result is active) */}
        {!isPending && !result && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="space-y-6"
          >
            <div className="border-b border-gray-800/70 pb-4">
              <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2.5">
                <FaShieldAlt className="text-emerald-400" />
                TrustHire AI Analyzer
              </h1>
              <p className="text-gray-400 text-xs sm:text-sm mt-1">
                Paste a job description or share a link to check company trust, role insights,
                and skill match.
              </p>
            </div>

            {/* Crisp Mode Tabs (Paste JD Text & JD Link only) */}
            <div className="flex flex-wrap gap-2">
              {[
                { id: "description", label: "Paste JD Text" },
                { id: "url", label: "JD Link (URL)" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setInputType(tab.id)}
                  className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    inputType === tab.id
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-950/40"
                      : "bg-gray-900/60 text-gray-300 hover:bg-gray-800/80"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Seamless Gradient Form */}
            <form
              onSubmit={handleSubmit}
              className="bg-gradient-to-br from-gray-900/50 via-[#0a0f1c] to-gray-900/30 rounded-xl p-5 sm:p-6 space-y-4"
            >
              {inputType === "url" && (
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-gray-200 mb-1.5">
                    Job Description URL
                  </label>
                  <input
                    type="url"
                    required
                    value={jdUrl}
                    onChange={(e) => setJdUrl(e.target.value)}
                    placeholder="https://company.com/careers/frontend-intern"
                    className="w-full bg-gray-950/80 border border-gray-800/80 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}

              {inputType === "description" && (
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-gray-200 mb-1.5">
                    Paste Full Job Description
                  </label>
                  <textarea
                    required
                    rows={6}
                    value={jdDescription}
                    onChange={(e) => setJdDescription(e.target.value)}
                    placeholder="Paste the job description or message here..."
                    className="w-full bg-gray-950/80 border border-gray-800/80 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-gray-200 mb-1.5">
                  Your Skills <span className="text-gray-500 font-normal">(Optional — for match comparison)</span>
                </label>
                <input
                  type="text"
                  value={candidateSkillsText}
                  onChange={(e) => setCandidateSkillsText(e.target.value)}
                  placeholder="React, JavaScript, Node.js, SQL"
                  className="w-full bg-gray-950/80 border border-gray-800/80 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <button
                  type="submit"
                  disabled={isPending}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 font-semibold text-sm transition cursor-pointer"
                >
                  Analyze Job &amp; Company
                </button>

                <p className="text-[11px] text-gray-500 leading-relaxed">
                  Note: Submitted details are saved in our database for future checks.
                </p>
              </div>

              {error && (
                <p className="text-xs sm:text-sm text-red-400 bg-red-950/30 border border-red-800/40 rounded-lg p-3">
                  {error?.response?.status === 429
                    ? "Daily limit reached. Please try again tomorrow."
                    : "Unable to complete analysis right now. Please try again after a moment."}
                </p>
              )}
            </form>
          </motion.div>
        )}

        {/* FULL-PAGE SEAMLESS RESULT REPORT */}
        {!isPending && result && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-8 pb-8"
          >
            {/* Report Top Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-800 pb-5">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-bold uppercase ${
                      isYes
                        ? "bg-emerald-600/20 text-emerald-300 border border-emerald-500/40"
                        : "bg-red-600/20 text-red-300 border border-red-500/40"
                    }`}
                  >
                    {isYes ? <FaCheckCircle /> : <FaTimesCircle />}
                    {result.recommendation?.decision || "REVIEW"}
                  </span>
                  <span className="text-xs text-gray-400">
                    {result.job?.stipend && result.job.stipend !== "Unspecified"
                      ? `${result.job.stipend} • `
                      : ""}
                    {result.job?.experienceRequired || "Experience Unspecified"}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {result.job?.company || "Unspecified Company"}
                </h1>
                <p className="text-sm sm:text-base text-gray-300 font-medium">
                  {result.job?.role}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setStoredResult(null);
                  reset();
                  navigate("/trust-hire", { replace: true, state: null });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-700 text-xs sm:text-sm font-semibold text-gray-200 self-start sm:self-center cursor-pointer transition"
              >
                <FaPlus className="text-xs" />
                Analyze Another
              </button>
            </div>

            {/* 1. COMPANY RESEARCH & COMMUNITY SENTIMENT FIRST */}
            <section className="space-y-4 border-b border-gray-800/80 pb-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white uppercase tracking-wide">
                  Company Research
                </h2>
                <span className="text-[11px] px-2.5 py-0.5 rounded-md bg-gray-900 border border-gray-800 text-gray-400 uppercase">
                  {result.companyResearch?.verificationStatus?.replace(/_/g, " ") || "checked"}
                </span>
              </div>

              <p className="text-sm text-gray-300 leading-relaxed">
                {result.companyResearch?.description}
              </p>

              <div className="flex flex-wrap gap-4 text-xs">
                {result.companyResearch?.officialWebsite && (
                  <a
                    href={result.companyResearch.officialWebsite}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-400 hover:underline inline-flex items-center gap-1"
                  >
                    Official Website <FaExternalLinkAlt className="text-[10px]" />
                  </a>
                )}
                {otherSources.map((src, i) => (
                  <a
                    key={i}
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-400 hover:underline inline-flex items-center gap-1"
                  >
                    Job Link <FaExternalLinkAlt className="text-[10px]" />
                  </a>
                ))}
              </div>

              {/* Public Feedback Summary */}
              <div className="pt-2 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Public Feedback Summary
                </p>
                <p className="text-sm text-gray-300 leading-relaxed">
                  {result.reviews?.overallSummary === "insufficient_data"
                    ? "No public feedback found yet."
                    : result.reviews?.overallSummary}
                </p>

                {redditSources.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {redditSources.map((src, i) => (
                      <a
                        key={i}
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-gray-900 border border-gray-800 hover:border-gray-700 text-xs text-gray-300 transition"
                      >
                        <span className="truncate max-w-[220px]">{src.summary}</span>
                        <FaExternalLinkAlt className="text-[10px] text-gray-500 shrink-0" />
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {/* Red Flags (if any) */}
              {result.companyResearch?.redFlags?.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-red-400 flex items-center gap-1.5">
                    <FaExclamationTriangle />
                    Red Flags Detected
                  </p>
                  <ul className="space-y-1 text-xs sm:text-sm text-red-300/90 list-disc list-inside">
                    {result.companyResearch.redFlags.map((flag, i) => (
                      <li key={i}>{flag}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* 2. HORIZONTAL DECISION SCORE BAR */}
            <section className="space-y-3 border-b border-gray-800/80 pb-6">
              <div className="flex items-baseline justify-between">
                <h2 className="text-base sm:text-lg font-bold text-white uppercase tracking-wide">
                  Decision Score
                </h2>
                <span className="text-lg sm:text-xl font-extrabold text-emerald-400">
                  {score}
                  <span className="text-xs text-gray-500 font-normal"> / 100</span>
                </span>
              </div>

              <div className="w-full h-3.5 rounded-full bg-gray-800 overflow-hidden flex">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${score}%` }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  className="h-full bg-emerald-500"
                />
                {!isYes && score < 100 && (
                  <div
                    style={{ width: `${100 - score}%` }}
                    className="h-full bg-red-500/35"
                  />
                )}
              </div>

              <p className="text-xs sm:text-sm text-gray-400">
                {result.recommendation?.summary}
              </p>
            </section>

            {/* 3. SKILL COMPARISON WITH ICONS */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-bold text-white uppercase tracking-wide">
                  Skill Comparison
                </h2>
                {result.skillAnalysis?.matchPercentage !== null &&
                  result.skillAnalysis?.matchPercentage !== undefined && (
                    <span className="text-sm font-bold text-emerald-400">
                      {result.skillAnalysis.matchPercentage}% Match
                    </span>
                  )}
              </div>

              {result.skillAnalysis?.status === "not_provided" ? (
                <div className="space-y-2.5">
                  <p className="text-xs text-gray-400">
                    Skills found in job description (add your skills next time to compare):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {result.job?.requiredSkills?.length ? (
                      result.job.requiredSkills.map((s, i) => (
                        <SkillPill key={i} name={s} variant="neutral" />
                      ))
                    ) : (
                      <span className="text-xs text-gray-500">
                        No specific technical skills listed in the description.
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                      Matched in Your Skills
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {result.skillAnalysis?.matchedSkills?.length ? (
                        result.skillAnalysis.matchedSkills.map((s, i) => (
                          <SkillPill key={i} name={s} variant="matched" />
                        ))
                      ) : (
                        <span className="text-xs text-gray-500">None matched</span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-red-400">
                      Missing from Your Skills
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {result.skillAnalysis?.missingSkills?.length ? (
                        result.skillAnalysis.missingSkills.map((s, i) => (
                          <SkillPill key={i} name={s} variant="missing" />
                        ))
                      ) : (
                        <span className="text-xs text-gray-500">None missing</span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </motion.div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingPayload)}
        title="Analyze This Job?"
        message="We will review the job details and generate your trust report."
        confirmLabel="Run Analysis"
        onConfirm={confirmSubmit}
        onCancel={() => setPendingPayload(null)}
      />
    </div>
  );
};

export default TrustHire;
