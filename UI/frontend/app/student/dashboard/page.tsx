// app/student/dashboard/page.tsx
"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import {
  BookOpen,
  Brain,
  Clock,
  Target,
  Trophy,
  TrendingUp,
  Sparkles,
  Award,
  BarChart3,
  ChevronRight,
  CheckCircle2,
  XCircle,
} from "lucide-react";

interface Question {
  question: string;
  options: string[];
  correct_answer: string;
  explanation: string;
  topic: string;
  difficulty: string;
}

interface TestResult {
  score: number;
  correct_count: number;
  total_questions: number;
  feedback: string;
  weak_areas: Array<{ topic: string; score: number }>;
}
export default function StudentDashboard() {
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState("5");
  const [difficulty, setDifficulty] = useState("medium");
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentTestId, setCurrentTestId] = useState("");
  const [answers, setAnswers] = useState<string[]>([]);
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [activeTab, setActiveTab] = useState("generate");
  const [showFeedback, setShowFeedback] = useState(false);

  const topics = [
    "Banking Fundamentals",
    "Risk Management",
    "Financial Modeling",
    "Product Strategy",
    "Python Programming",
    "Data Science",
    "Investment Analysis",
    "Corporate Banking",
    "Trade Finance",
    "Portfolio Management",
  ];

  const stats = {
    testsTaken: 24,
    averageScore: 78,
    studyStreak: 12,
    weakAreas: 3,
    recentTopics: [
      { name: "Banking Fundamentals", score: 85 },
      { name: "Risk Management", score: 62 },
      { name: "Financial Modeling", score: 71 },
      { name: "Product Strategy", score: 94 },
    ],
  };
  const generateTest = async () => {
    if (!topic) {
      alert("Please select a topic");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_AGENT_URL}/api/generate-mcq`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_AGENT_SECRET_KEY}`,
          },
          body: JSON.stringify({
            topic: topic.toLowerCase(),
            count: parseInt(count),
            difficulty,
            student_id: "student123",
          }),
        },
      );

      if (!response.ok) throw new Error("Failed to generate test");

      const data = await response.json();
      setQuestions(data.questions);
      setCurrentTestId(data.test_id);
      setAnswers(new Array(data.questions.length).fill(""));
      setActiveTab("take-test");
      setShowFeedback(true);
      setTimeout(() => setShowFeedback(false), 3000);
    } catch (error) {
      alert("Failed to generate questions. Make sure your agent is running.");
    } finally {
      setLoading(false);
    }
  };

  const submitTest = async () => {
    if (answers.some((a) => !a)) {
      alert("Please answer all questions");
      return;
    }

    setLoading(true);
    try {
      const formattedAnswers = answers.map((selected_option) => ({
        selected_option,
        time_spent: 30,
      }));

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_AGENT_URL}/api/submit-answers`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_AGENT_SECRET_KEY}`,
          },
          body: JSON.stringify({
            test_id: currentTestId,
            student_id: "student123",
            answers: formattedAnswers,
            time_taken: answers.length * 30,
          }),
        },
      );

      if (!response.ok) throw new Error("Failed to submit test");

      const result = await response.json();
      setTestResult(result);
      setActiveTab("results");
    } catch (error) {
      alert("Failed to submit test");
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="w-8 h-8 text-blue-600" />
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Upskillize AI
              </h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <span className="font-semibold">
                  Streak: {stats.studyStreak} days
                </span>
              </div>
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 flex items-center justify-center text-white font-bold">
                JS
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Welcome back, John! 👋</h2>
          <p className="text-gray-600">
            Ready to test your knowledge and track your progress?
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 mb-1">Tests Taken</p>
                  <p className="text-3xl font-bold">{stats.testsTaken}</p>
                </div>
                <BookOpen className="w-12 h-12 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 mb-1">Average Score</p>
                  <p className="text-3xl font-bold">{stats.averageScore}%</p>
                </div>
                <Trophy className="w-12 h-12 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100 mb-1">Study Streak</p>
                  <p className="text-3xl font-bold">{stats.studyStreak}d</p>
                </div>
                <Award className="w-12 h-12 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-orange-100 mb-1">Areas to Improve</p>
                  <p className="text-3xl font-bold">{stats.weakAreas}</p>
                </div>
                <Target className="w-12 h-12 opacity-50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Success Message */}
        {showFeedback && (
          <Alert className="mb-6 bg-green-50 border-green-200">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertTitle className="text-green-800">
              Test Generated Successfully!
            </AlertTitle>
            <AlertDescription className="text-green-700">
              Your {difficulty} test with {count} questions about {topic} is
              ready.
            </AlertDescription>
          </Alert>
        )}
        {/* Main Content */}
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-6"
        >
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="generate">Generate Test</TabsTrigger>
            <TabsTrigger value="take-test" disabled={questions.length === 0}>
              Take Test
            </TabsTrigger>
            <TabsTrigger value="results" disabled={!testResult}>
              Results
            </TabsTrigger>
          </TabsList>

          {/* Generate Test Tab */}
          <TabsContent value="generate">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-blue-600" />
                      Create Custom Test
                    </CardTitle>
                    <CardDescription>
                      Generate AI-powered questions from your Upskillize course
                      materials
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="topic">Topic</Label>
                        <Select value={topic} onValueChange={setTopic}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a topic" />
                          </SelectTrigger>
                          <SelectContent>
                            {topics.map((t) => (
                              <SelectItem key={t} value={t.toLowerCase()}>
                                {t}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="count">Number of Questions</Label>
                        <Input
                          id="count"
                          type="number"
                          min="1"
                          max="20"
                          value={count}
                          onChange={(e) => setCount(e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="difficulty">Difficulty</Label>
                        <Select
                          value={difficulty}
                          onValueChange={setDifficulty}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select difficulty" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="easy">Easy</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="hard">Hard</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <Button
                      onClick={generateTest}
                      disabled={loading || !topic}
                      className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                    >
                      {loading ? "Generating..." : "Generate Test"}
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Recent Performance Sidebar */}
              <div className="lg:col-span-1">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-blue-600" />
                      Recent Performance
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {stats.recentTopics.map((item, i) => (
                      <div key={i}>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm">{item.name}</span>
                          <span
                            className={`text-sm font-medium ${
                              item.score >= 70
                                ? "text-green-600"
                                : "text-orange-600"
                            }`}
                          >
                            {item.score}%
                          </span>
                        </div>
                        <Progress value={item.score} className="h-2" />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
          {/* Take Test Tab */}
          <TabsContent value="take-test">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-blue-600" />
                  Test: {topic} ({questions.length} questions)
                </CardTitle>
                <CardDescription>
                  Answer all questions carefully. You can review your answers
                  before submitting.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {questions.map((q, index) => (
                  <div
                    key={index}
                    className="border rounded-lg p-4 hover:shadow-md transition"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <span className="font-medium text-lg">
                        Question {index + 1}
                      </span>
                      <span
                        className={`px-2 py-1 rounded text-xs font-semibold ${
                          q.difficulty === "easy"
                            ? "bg-green-100 text-green-700"
                            : q.difficulty === "medium"
                              ? "bg-yellow-100 text-yellow-700"
                              : "bg-red-100 text-red-700"
                        }`}
                      >
                        {q.difficulty.toUpperCase()}
                      </span>
                    </div>
                    <p className="mb-4 text-gray-700">{q.question}</p>
                    <div className="space-y-2">
                      {q.options.map((opt, optIndex) => (
                        <label
                          key={optIndex}
                          className={`flex items-center p-3 rounded-lg border cursor-pointer transition ${
                            answers[index] === opt
                              ? "border-blue-500 bg-blue-50"
                              : "hover:border-gray-300 hover:bg-gray-50"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q${index}`}
                            value={opt}
                            checked={answers[index] === opt}
                            onChange={(e) => {
                              const newAnswers = [...answers];
                              newAnswers[index] = e.target.value;
                              setAnswers(newAnswers);
                            }}
                            className="w-4 h-4 text-blue-600"
                          />
                          <span className="ml-3">{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}

                <Button
                  onClick={submitTest}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                >
                  {loading ? "Submitting..." : "Submit Test"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
          {/* Results Tab */}
          <TabsContent value="results">
            {testResult && (
              <div className="space-y-6">
                {/* Score Overview */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="bg-gradient-to-br from-blue-600 to-blue-700 text-white">
                    <CardContent className="pt-6 text-center">
                      <Trophy className="w-12 h-12 mx-auto mb-2 opacity-80" />
                      <p className="text-4xl font-bold mb-1">
                        {testResult.score}%
                      </p>
                      <p className="text-blue-100">Overall Score</p>
                    </CardContent>
                  </Card>

                  <Card className="bg-gradient-to-br from-green-600 to-green-700 text-white">
                    <CardContent className="pt-6 text-center">
                      <CheckCircle2 className="w-12 h-12 mx-auto mb-2 opacity-80" />
                      <p className="text-4xl font-bold mb-1">
                        {testResult.correct_count}/{testResult.total_questions}
                      </p>
                      <p className="text-green-100">Correct Answers</p>
                    </CardContent>
                  </Card>

                  <Card className="bg-gradient-to-br from-purple-600 to-purple-700 text-white">
                    <CardContent className="pt-6 text-center">
                      <Clock className="w-12 h-12 mx-auto mb-2 opacity-80" />
                      <p className="text-4xl font-bold mb-1">30s</p>
                      <p className="text-purple-100">Avg Time/Question</p>
                    </CardContent>
                  </Card>
                </div>

                {/* AI Feedback */}
                <Card className="border-l-4 border-l-blue-500">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="w-5 h-5 text-blue-600" />
                      AI Tutor Feedback
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-700 whitespace-pre-line leading-relaxed">
                      {testResult.feedback}
                    </p>
                  </CardContent>
                </Card>

                {/* Weak Areas */}
                {testResult.weak_areas.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Target className="w-5 h-5 text-orange-600" />
                        Areas to Improve
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {testResult.weak_areas.map((area, i) => (
                        <div key={i}>
                          <div className="flex justify-between mb-1">
                            <span className="font-medium">{area.topic}</span>
                            <span className="text-orange-600">
                              {area.score}%
                            </span>
                          </div>
                          <Progress value={area.score} className="h-2" />
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {/* Action Buttons */}
                <div className="flex gap-4">
                  <Button
                    onClick={() => {
                      setActiveTab("generate");
                      setQuestions([]);
                      setTestResult(null);
                    }}
                    className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600"
                  >
                    Generate New Test
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => window.print()}
                  >
                    Download Results
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
