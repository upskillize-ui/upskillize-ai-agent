"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// ── Types ──────────────────────────────────────────────
type Question = {
  question: string;
  options: string[];
  correct_answer: string;
  explanation: string;
  topic: string;
  difficulty: string;
};

type ResultItem = {
  question_number: number;
  question: string;
  student_answer: string;
  correct_answer: string;
  is_correct: boolean;
  explanation: string;
};

type EvalResult = {
  score: number;
  correct_count: number;
  total_questions: number;
  results: ResultItem[];
  weak_areas: { topic: string; score: number; mastery: string }[];
  feedback: string;
  trend: { trend: string; improvement: number };
};

type Phase = "setup" | "loading" | "test" | "result";

const AGENT_URL = process.env.NEXT_PUBLIC_AGENT_URL || "http://localhost:8000";
const SECRET_KEY =
  process.env.NEXT_PUBLIC_AGENT_SECRET_KEY || "dev-key-change-this";

// ── Score Ring ─────────────────────────────────────────
function ScoreRing({ pct }: { pct: number }) {
  const color = pct >= 80 ? "#22c55e" : pct >= 60 ? "#f59e0b" : "#ef4444";
  const r = 52,
    c = 2 * Math.PI * r;
  const dash = (pct / 100) * c;
  return (
    <svg width={124} height={124} viewBox="0 0 124 124">
      <circle
        cx={62}
        cy={62}
        r={r}
        fill="none"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth={10}
      />
      <circle
        cx={62}
        cy={62}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={10}
        strokeDasharray={`${dash} ${c}`}
        strokeLinecap="round"
        transform="rotate(-90 62 62)"
        style={{ transition: "stroke-dasharray 1.2s cubic-bezier(.4,0,.2,1)" }}
      />
      <text
        x={62}
        y={56}
        textAnchor="middle"
        fill="white"
        style={{
          fontFamily: "'DM Serif Display', serif",
          fontWeight: 700,
          fontSize: 26,
        }}
      >
        {pct}%
      </text>
      <text
        x={62}
        y={73}
        textAnchor="middle"
        fill="rgba(255,255,255,0.45)"
        fontSize={11}
        style={{ fontFamily: "sans-serif", letterSpacing: 2 }}
      >
        SCORE
      </text>
    </svg>
  );
}

// ── Toast ──────────────────────────────────────────────
function Toast({
  msg,
  type,
  onClose,
}: {
  msg: string;
  type: "ok" | "err";
  onClose: () => void;
}) {
  return (
    <div
      style={{
        position: "fixed",
        bottom: 24,
        right: 24,
        zIndex: 999,
        background: type === "ok" ? "#14532d" : "#450a0a",
        border: `1px solid ${type === "ok" ? "#16a34a" : "#b91c1c"}`,
        color: "white",
        borderRadius: 12,
        padding: "12px 18px",
        fontSize: 13,
        fontWeight: 500,
        maxWidth: 320,
        display: "flex",
        alignItems: "center",
        gap: 10,
        boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
        animation: "slideUp 0.3s ease",
      }}
    >
      <span>{type === "ok" ? "✅" : "❌"}</span>
      <span style={{ flex: 1 }}>{msg}</span>
      <button
        onClick={onClose}
        style={{
          background: "none",
          border: "none",
          color: "rgba(255,255,255,0.5)",
          cursor: "pointer",
          fontSize: 16,
        }}
      >
        ✕
      </button>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────
export default function Home() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState("5");
  const [difficulty, setDifficulty] = useState("medium");
  const [studentId] = useState(
    `student_${Math.random().toString(36).slice(2, 8)}`,
  );

  const [questions, setQuestions] = useState<Question[]>([]);
  const [testId, setTestId] = useState("");
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [result, setResult] = useState<EvalResult | null>(null);

  const [toast, setToast] = useState<{
    msg: string;
    type: "ok" | "err";
  } | null>(null);
  const showToast = (msg: string, type: "ok" | "err" = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  // ── Generate questions ──
  async function handleGenerate() {
    if (!topic.trim()) return showToast("Please enter a topic", "err");
    setPhase("loading");
    try {
      const res = await fetch(`${AGENT_URL}/api/generate-mcq`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${SECRET_KEY}`,
        },
        body: JSON.stringify({
          topic: topic.trim(),
          count: parseInt(count),
          difficulty,
          student_id: studentId,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || `HTTP ${res.status}`);
      }
      const data = await res.json();
      setQuestions(data.questions);
      setTestId(data.test_id);
      setAnswers({});
      setPhase("test");
      showToast(`✨ ${data.count} questions ready!`);
    } catch (e: unknown) {
      showToast(
        e instanceof Error ? e.message : "Failed to connect to agent",
        "err",
      );
      setPhase("setup");
    }
  }

  // ── Submit answers ──
  async function handleSubmit() {
    setPhase("loading");
    const answerList = questions.map((_, i) => ({
      selected_option: answers[i] || "",
      time_spent: 30,
    }));
    try {
      const res = await fetch(`${AGENT_URL}/api/submit-answers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${SECRET_KEY}`,
        },
        body: JSON.stringify({
          test_id: testId,
          student_id: studentId,
          answers: answerList,
          time_taken: questions.length * 30,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setResult(data);
      setPhase("result");
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : "Submit failed", "err");
      setPhase("test");
    }
  }

  function reset() {
    setPhase("setup");
    setTopic("");
    setQuestions([]);
    setAnswers({});
    setResult(null);
  }

  const answered = Object.keys(answers).length;
  const pct = result ? Math.round(result.score) : 0;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@300;400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #080c14; color: #e2e8f0; font-family: 'DM Sans', sans-serif; min-height: 100vh; }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        .fade-in { animation: fadeIn 0.4s ease forwards; }
        .option-btn:hover { border-color: #6366f1 !important; background: rgba(99,102,241,0.08) !important; }
        input[type=number]::-webkit-inner-spin-button { opacity: 1; }
      `}</style>

      {/* Ambient background */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          pointerEvents: "none",
          zIndex: 0,
          background:
            "radial-gradient(ellipse 80% 60% at 50% -10%, rgba(99,102,241,0.15) 0%, transparent 70%)",
        }}
      />

      <div
        style={{
          position: "relative",
          zIndex: 1,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "32px 16px",
        }}
      >
        {/* ── LOADING SCREEN ── */}
        {phase === "loading" && (
          <div className="fade-in" style={{ textAlign: "center" }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: "50%",
                border: "3px solid rgba(99,102,241,0.2)",
                borderTopColor: "#6366f1",
                animation: "spin 0.8s linear infinite",
                margin: "0 auto 20px",
              }}
            />
            <div
              style={{
                fontFamily: "'DM Serif Display', serif",
                fontSize: 22,
                color: "#a5b4fc",
              }}
            >
              Thinking...
            </div>
            <div style={{ fontSize: 13, color: "#475569", marginTop: 8 }}>
              Claude is generating your questions
            </div>
          </div>
        )}

        {/* ── SETUP SCREEN ── */}
        {phase === "setup" && (
          <div className="fade-in" style={{ width: "100%", maxWidth: 520 }}>
            {/* Header */}
            <div style={{ textAlign: "center", marginBottom: 40 }}>
              <div
                style={{
                  fontSize: 13,
                  letterSpacing: 3,
                  color: "#6366f1",
                  textTransform: "uppercase",
                  fontWeight: 600,
                  marginBottom: 12,
                }}
              >
                AI Learning Agent
              </div>
              <h1
                style={{
                  fontFamily: "'DM Serif Display', serif",
                  fontSize: 42,
                  lineHeight: 1.15,
                  background: "linear-gradient(135deg, #e2e8f0 30%, #818cf8)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  marginBottom: 12,
                }}
              >
                Test Your Knowledge
              </h1>
              <p style={{ color: "#64748b", fontSize: 15, lineHeight: 1.6 }}>
                Enter any topic and get AI-generated multiple choice questions
                instantly.
              </p>
            </div>

            {/* Card */}
            <div
              style={{
                background: "rgba(15,20,35,0.8)",
                border: "1px solid rgba(99,102,241,0.2)",
                borderRadius: 20,
                padding: 32,
                backdropFilter: "blur(12px)",
                boxShadow: "0 24px 64px rgba(0,0,0,0.4)",
              }}
            >
              <div style={{ marginBottom: 20 }}>
                <Label
                  htmlFor="topic"
                  style={{
                    color: "#94a3b8",
                    fontSize: 11,
                    letterSpacing: 1.5,
                    textTransform: "uppercase",
                    marginBottom: 8,
                    display: "block",
                  }}
                >
                  Topic
                </Label>
                <Input
                  id="topic"
                  placeholder="e.g. banking fundamentals, python, product strategy"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 10,
                    color: "#e2e8f0",
                    fontSize: 14,
                    height: 44,
                  }}
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 16,
                  marginBottom: 24,
                }}
              >
                <div>
                  <Label
                    style={{
                      color: "#94a3b8",
                      fontSize: 11,
                      letterSpacing: 1.5,
                      textTransform: "uppercase",
                      marginBottom: 8,
                      display: "block",
                    }}
                  >
                    Questions
                  </Label>
                  <Input
                    type="number"
                    min="1"
                    max="20"
                    value={count}
                    onChange={(e) => setCount(e.target.value)}
                    style={{
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: 10,
                      color: "#e2e8f0",
                      fontSize: 14,
                      height: 44,
                    }}
                  />
                </div>
                <div>
                  <Label
                    style={{
                      color: "#94a3b8",
                      fontSize: 11,
                      letterSpacing: 1.5,
                      textTransform: "uppercase",
                      marginBottom: 8,
                      display: "block",
                    }}
                  >
                    Difficulty
                  </Label>
                  <Select value={difficulty} onValueChange={setDifficulty}>
                    <SelectTrigger
                      style={{
                        background: "rgba(255,255,255,0.04)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: 10,
                        color: "#e2e8f0",
                        fontSize: 14,
                        height: 44,
                        width: "100%",
                      }}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent
                      style={{
                        background: "#0f1623",
                        border: "1px solid rgba(255,255,255,0.1)",
                        color: "#e2e8f0",
                      }}
                    >
                      <SelectItem value="easy">🟢 Easy</SelectItem>
                      <SelectItem value="medium">🟡 Medium</SelectItem>
                      <SelectItem value="hard">🔴 Hard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button
                onClick={handleGenerate}
                disabled={!topic.trim()}
                style={{
                  width: "100%",
                  height: 48,
                  borderRadius: 12,
                  fontSize: 15,
                  fontWeight: 600,
                  background: topic.trim()
                    ? "linear-gradient(135deg, #4f46e5, #7c3aed)"
                    : "rgba(255,255,255,0.06)",
                  border: "none",
                  color: "white",
                  cursor: topic.trim() ? "pointer" : "not-allowed",
                  transition: "all 0.2s",
                  letterSpacing: 0.3,
                }}
              >
                ✨ Generate Test
              </Button>
            </div>

            {/* Footer hint */}
            <p
              style={{
                textAlign: "center",
                color: "#334155",
                fontSize: 12,
                marginTop: 20,
              }}
            >
              Powered by Claude AI · Questions generated from your topic in
              seconds
            </p>
          </div>
        )}

        {/* ── TEST SCREEN ── */}
        {phase === "test" && (
          <div className="fade-in" style={{ width: "100%", maxWidth: 680 }}>
            {/* Header */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 24,
              }}
            >
              <div>
                <h2
                  style={{
                    fontFamily: "'DM Serif Display', serif",
                    fontSize: 24,
                    color: "#e2e8f0",
                  }}
                >
                  {topic}
                </h2>
                <p style={{ fontSize: 13, color: "#475569", marginTop: 3 }}>
                  {questions.length} questions · {difficulty}
                </p>
              </div>
              <button
                onClick={reset}
                style={{
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 8,
                  color: "#64748b",
                  padding: "6px 14px",
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                Exit
              </button>
            </div>

            {/* Progress */}
            <div style={{ marginBottom: 28 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 12,
                  color: "#475569",
                  marginBottom: 6,
                }}
              >
                <span>
                  {answered}/{questions.length} answered
                </span>
                <span style={{ color: "#6366f1", fontWeight: 600 }}>
                  {Math.round((answered / questions.length) * 100)}%
                </span>
              </div>
              <Progress
                value={(answered / questions.length) * 100}
                style={{ height: 6, background: "rgba(255,255,255,0.08)" }}
              />
            </div>

            {/* Questions */}
            {questions.map((q, i) => {
              const selected = answers[i];
              return (
                <div
                  key={i}
                  style={{
                    background: selected
                      ? "rgba(99,102,241,0.06)"
                      : "rgba(15,20,35,0.7)",
                    border: `1px solid ${selected ? "rgba(99,102,241,0.3)" : "rgba(255,255,255,0.07)"}`,
                    borderRadius: 16,
                    padding: 24,
                    marginBottom: 16,
                    transition: "all 0.2s",
                    boxShadow: selected
                      ? "0 0 0 3px rgba(99,102,241,0.1)"
                      : "none",
                  }}
                >
                  <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        background: selected
                          ? "#4f46e5"
                          : "rgba(255,255,255,0.08)",
                        color: selected ? "white" : "#64748b",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 12,
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {selected ? "✓" : i + 1}
                    </span>
                    {q.topic && (
                      <span
                        style={{
                          fontSize: 11,
                          padding: "3px 10px",
                          borderRadius: 99,
                          background: "rgba(99,102,241,0.15)",
                          color: "#818cf8",
                          fontWeight: 600,
                        }}
                      >
                        {q.topic}
                      </span>
                    )}
                  </div>
                  <p
                    style={{
                      fontSize: 15,
                      fontWeight: 500,
                      color: "#e2e8f0",
                      lineHeight: 1.65,
                      marginBottom: 14,
                    }}
                  >
                    {q.question}
                  </p>
                  <div
                    style={{ display: "flex", flexDirection: "column", gap: 8 }}
                  >
                    {q.options.map((opt, j) => {
                      const isSelected = selected === opt;
                      return (
                        <button
                          key={j}
                          className="option-btn"
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [i]: opt }))
                          }
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 12,
                            padding: "11px 14px",
                            borderRadius: 10,
                            cursor: "pointer",
                            border: `1.5px solid ${isSelected ? "#6366f1" : "rgba(255,255,255,0.08)"}`,
                            background: isSelected
                              ? "rgba(99,102,241,0.15)"
                              : "rgba(255,255,255,0.02)",
                            color: isSelected ? "#a5b4fc" : "#94a3b8",
                            textAlign: "left",
                            width: "100%",
                            transition: "all 0.15s",
                          }}
                        >
                          <span
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: 7,
                              flexShrink: 0,
                              background: isSelected
                                ? "#4f46e5"
                                : "rgba(255,255,255,0.06)",
                              color: isSelected ? "white" : "#475569",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            {String.fromCharCode(65 + j)}
                          </span>
                          <span style={{ fontSize: 13 }}>{opt}</span>
                          {isSelected && (
                            <span
                              style={{ marginLeft: "auto", color: "#6366f1" }}
                            >
                              ✓
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Submit bar */}
            <div
              style={{
                position: "sticky",
                bottom: 16,
                display: "flex",
                gap: 12,
                alignItems: "center",
                paddingBottom: 32,
              }}
            >
              <Button
                onClick={handleSubmit}
                disabled={answered === 0}
                style={{
                  padding: "13px 32px",
                  borderRadius: 12,
                  fontSize: 14,
                  fontWeight: 600,
                  background:
                    answered > 0
                      ? "linear-gradient(135deg, #4f46e5, #7c3aed)"
                      : "rgba(255,255,255,0.06)",
                  border: "none",
                  color: "white",
                  cursor: answered > 0 ? "pointer" : "not-allowed",
                  boxShadow:
                    answered > 0 ? "0 4px 20px rgba(99,102,241,0.3)" : "none",
                }}
              >
                Submit Test ({answered}/{questions.length})
              </Button>
              {answered < questions.length && (
                <span style={{ fontSize: 12, color: "#334155" }}>
                  {questions.length - answered} unanswered
                </span>
              )}
            </div>
          </div>
        )}

        {/* ── RESULT SCREEN ── */}
        {phase === "result" && result && (
          <div className="fade-in" style={{ width: "100%", maxWidth: 680 }}>
            {/* Score hero */}
            <div
              style={{
                borderRadius: 20,
                padding: "32px 36px",
                marginBottom: 24,
                background: "linear-gradient(135deg, #0d0f1a, #1a1f35)",
                border: "1px solid rgba(99,102,241,0.2)",
                boxShadow: "0 24px 64px rgba(0,0,0,0.5)",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: -60,
                  right: -60,
                  width: 220,
                  height: 220,
                  borderRadius: "50%",
                  background: `radial-gradient(circle, ${pct >= 80 ? "rgba(34,197,94,0.15)" : pct >= 60 ? "rgba(245,158,11,0.15)" : "rgba(239,68,68,0.15)"}, transparent)`,
                }}
              />
              <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
                <ScoreRing pct={pct} />
                <div>
                  <div
                    style={{
                      fontFamily: "'DM Serif Display', serif",
                      fontSize: 30,
                      color: "white",
                      marginBottom: 6,
                    }}
                  >
                    {result.correct_count}/{result.total_questions} Correct
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      color: "rgba(255,255,255,0.4)",
                      marginBottom: 12,
                    }}
                  >
                    {result.trend?.trend !== "need more data"
                      ? `Trend: ${result.trend?.trend}`
                      : "First attempt"}
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {result.weak_areas?.length === 0 && (
                      <span
                        style={{
                          fontSize: 11,
                          padding: "3px 10px",
                          borderRadius: 99,
                          background: "rgba(34,197,94,0.2)",
                          color: "#4ade80",
                          fontWeight: 600,
                        }}
                      >
                        🎉 No weak areas!
                      </span>
                    )}
                    {result.weak_areas?.map((w, i) => (
                      <span
                        key={i}
                        style={{
                          fontSize: 11,
                          padding: "3px 10px",
                          borderRadius: 99,
                          background: "rgba(239,68,68,0.15)",
                          color: "#fca5a5",
                          fontWeight: 600,
                        }}
                      >
                        📚 {w.topic}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Feedback */}
            <div
              style={{
                background: "rgba(15,20,35,0.8)",
                border: "1px solid rgba(255,255,255,0.07)",
                borderRadius: 16,
                padding: 24,
                marginBottom: 20,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  marginBottom: 14,
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    background: "linear-gradient(135deg, #4f46e5, #7c3aed)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 16,
                  }}
                >
                  🤖
                </div>
                <div>
                  <div
                    style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}
                  >
                    Feedback
                  </div>
                  <div style={{ fontSize: 11, color: "#475569" }}>
                    Personalized assessment
                  </div>
                </div>
              </div>
              <div
                style={{
                  fontSize: 13,
                  lineHeight: 1.8,
                  color: "#94a3b8",
                  background: "rgba(255,255,255,0.02)",
                  borderRadius: 10,
                  padding: 16,
                  border: "1px solid rgba(255,255,255,0.05)",
                  whiteSpace: "pre-line",
                }}
              >
                {result.feedback}
              </div>
            </div>

            {/* Question review */}
            <div
              style={{
                fontFamily: "'DM Serif Display', serif",
                fontSize: 18,
                color: "#e2e8f0",
                marginBottom: 14,
              }}
            >
              Question Review
            </div>
            {result.results?.map((r, i) => (
              <div
                key={i}
                style={{
                  background: "rgba(15,20,35,0.7)",
                  border: `1.5px solid ${r.is_correct ? "rgba(34,197,94,0.25)" : "rgba(239,68,68,0.25)"}`,
                  borderRadius: 14,
                  marginBottom: 12,
                  overflow: "hidden",
                }}
              >
                <div style={{ padding: "16px 18px" }}>
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      alignItems: "center",
                      marginBottom: 10,
                    }}
                  >
                    <span style={{ fontSize: 15 }}>
                      {r.is_correct ? "✅" : "❌"}
                    </span>
                    <span style={{ fontSize: 12, color: "#475569" }}>
                      Q{r.question_number}
                    </span>
                  </div>
                  <p
                    style={{
                      fontSize: 14,
                      color: "#e2e8f0",
                      lineHeight: 1.6,
                      marginBottom: 10,
                    }}
                  >
                    {r.question}
                  </p>
                  <div
                    style={{ display: "flex", flexDirection: "column", gap: 6 }}
                  >
                    {/* User answer */}
                    {r.student_answer && (
                      <div
                        style={{
                          padding: "8px 12px",
                          borderRadius: 8,
                          fontSize: 13,
                          border: `1.5px solid ${r.is_correct ? "rgba(34,197,94,0.4)" : "rgba(239,68,68,0.4)"}`,
                          background: r.is_correct
                            ? "rgba(34,197,94,0.08)"
                            : "rgba(239,68,68,0.08)",
                          color: r.is_correct ? "#4ade80" : "#f87171",
                        }}
                      >
                        {r.is_correct ? "✅" : "❌"} Your answer:{" "}
                        {r.student_answer}
                      </div>
                    )}
                    {/* Correct answer (if wrong) */}
                    {!r.is_correct && (
                      <div
                        style={{
                          padding: "8px 12px",
                          borderRadius: 8,
                          fontSize: 13,
                          border: "1.5px solid rgba(34,197,94,0.4)",
                          background: "rgba(34,197,94,0.08)",
                          color: "#4ade80",
                        }}
                      >
                        ✅ Correct: {r.correct_answer}
                      </div>
                    )}
                  </div>
                </div>
                {r.explanation && (
                  <div
                    style={{
                      padding: "10px 18px",
                      borderTop: `1px solid ${r.is_correct ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)"}`,
                      background: "rgba(0,0,0,0.2)",
                      fontSize: 12,
                      color: "#64748b",
                      lineHeight: 1.6,
                    }}
                  >
                    💡 {r.explanation}
                  </div>
                )}
              </div>
            ))}

            {/* Retry */}
            <div
              style={{
                display: "flex",
                gap: 12,
                marginTop: 24,
                paddingBottom: 40,
              }}
            >
              <Button
                onClick={reset}
                style={{
                  padding: "12px 28px",
                  borderRadius: 12,
                  fontSize: 14,
                  fontWeight: 600,
                  background: "linear-gradient(135deg, #4f46e5, #7c3aed)",
                  border: "none",
                  color: "white",
                  cursor: "pointer",
                }}
              >
                🔄 Try Another Topic
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <Toast
          msg={toast.msg}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </>
  );
}
