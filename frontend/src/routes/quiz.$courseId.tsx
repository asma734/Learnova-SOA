import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect,useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ArrowLeft, Award, RotateCcw, CheckCircle2, LoaderCircle } from "lucide-react";
import { useDemo } from "@/context/demo";
import { calculateScore } from "@/data/courses";
import { DashboardLayout, Page, Heading, Progress, RequireAuth, metadata } from "@/components/learnova/common";
import { Ring } from "@/components/learnova/analytics";
import { apiError, progressService, certificateService, platformService } from "@/services/api";
import axios from "axios";
import { toast } from "sonner";

export const Route = createFileRoute("/quiz/$courseId")({
  head: () => metadata("Your knowledge in action"),
  component: () => <RequireAuth><Quiz /></RequireAuth>,
});
function Quiz() {
  const { courseId } = Route.useParams();
  const navigate = Route.useNavigate();
  const d = useDemo();
  const c = d.courses.find((course) => course.id === courseId);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedProgress, setSavedProgress] = useState<{ completed: boolean; quizPassed: boolean; attemptScore:number; passed:boolean } | null>(null);
  useEffect(()=>{
    setIndex(0);setAnswers({});setSubmitted(false);setSavedProgress(null);
  },[courseId,d.studentId]);
  if (d.loading) return <DashboardLayout><Page><p>Loading quiz…</p></Page></DashboardLayout>;
  if (!c || !c.questions.length)
    return (
      <DashboardLayout>
        <Page>
          <Heading
            title="Knowledge check unavailable"
            description="This course does not currently have a quiz."
          />
          <Link to="/quizzes" className="btn primary">
            Back to quizzes
          </Link>
        </Page>
      </DashboardLayout>
    );
  if (!d.enrolled.includes(courseId))
    return (
      <DashboardLayout>
        <Page>
          <Heading
            title="Enrollment required"
            description="Please enroll in this course before taking its knowledge check."
          />
          <Link to="/courses/$courseId" params={{ courseId }} className="btn primary">
            View course
          </Link>
        </Page>
      </DashboardLayout>
    );
  if (!d.enrolled.includes(c.id))
    return (
      <DashboardLayout>
        <Page>
          <Heading
            title="One step before your quiz"
            description="Enroll in this course to take the knowledge check."
          />
          <Link to="/courses/$courseId" params={{ courseId: c.id }} className="btn primary">
            View course
          </Link>
        </Page>
      </DashboardLayout>
    );
  const q = c.questions[index] ?? c.questions[0];
  if (!q) return null;
  const result = calculateScore(c.questions, answers);
  const submit = async () => {
    setSaving(true);
    try {
      await progressService.ensure(c.id, c.lessons.length);
      const attempt = await platformService.attempt(c.id, answers);
      const saved = { data: attempt.progress };
      d.replaceCompleted(c.id, saved.data.completedLessons.flatMap(number=>c.lessons[number-1]?[c.lessons[number-1]!.id]:[]));
      d.setScore(c.id, saved.data.quizScore ?? result.percentage);
      setSavedProgress({ completed: saved.data.completed, quizPassed: saved.data.quizPassed, attemptScore:attempt.score, passed:attempt.passed });
      setSubmitted(true);
      toast.success("Quiz result saved to your progress.");
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setSaving(false);
    }
  };
  const backendEligible = savedProgress?.completed === true && savedProgress?.quizPassed === true;
  const requestCertificate = async () => {
    setSaving(true);
    try {
      await certificateService.generate(courseId);
      toast.success("Certificate issued.");
      await navigate({ to: "/certificates" });
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        toast.info("Your certificate already exists.");
        await navigate({ to: "/certificates" });
      } else {
        toast.error(apiError(error));
      }
    } finally {
      setSaving(false);
    }
  };
  return (
    <DashboardLayout>
      <Page className="quiz-container">
        <Heading
          eyebrow="A LITTLE CHECK. A LOT OF CONFIDENCE."
          title={submitted ? "Look at what you know!" : c.title}
          description={
            submitted
              ? "Every attempt is a step forward. Keep growing."
              : `${c.questions.length} multiple-choice questions · Choose one answer per question · 70% to pass`
          }
        />
        {submitted ? (
          <div className="panel quiz-result">
            {backendEligible && (
              <motion.div
                className="sparkle-reveal"
                initial={{ opacity: 0, scale: 0.2 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                ✧ ✦ ✧
              </motion.div>
            )}
            <Award size={45} />
            <h2>
              {backendEligible
                ? "You did it. A new milestone!"
                : "Not quite yet. You’re getting closer."}
            </h2>
            <Ring value={savedProgress?.attemptScore??result.percentage} />
            <span className={`pill ${backendEligible ? "mint" : "peach"}`}>
              {savedProgress?.passed ? "Passed" : "Keep practicing"} · {result.correct} correct ·{" "}
              {result.total - result.correct} incorrect
            </span>
            <p>
              {backendEligible
                ? "Your knowledge is growing. Take a moment to celebrate!"
                : "Revisit the lessons and give it another go."}
            </p>
            {backendEligible ? (
              <button className="btn primary" disabled={saving} onClick={() => void requestCertificate()}>
                {saving ? <LoaderCircle className="spin" size={16} /> : <ArrowRight size={16} />}
                Request your certificate
              </button>
            ) : (
              <Link
                to="/learn/$courseId/$lessonId"
                params={{ courseId: c.id, lessonId: c.lessons[0]?.id ?? "1" }}
                className="btn primary"
              >
                "Review your lessons"{" "}
                <ArrowRight size={16} />
              </Link>
            )}
            <button
              className="btn outline"
              style={{ marginLeft: 10 }}
              onClick={() => {
                setSubmitted(false);
                setAnswers({});
                setIndex(0);
              }}
            >
              <RotateCcw size={15} />
              Try again
            </button>
            <h3 style={{ marginTop: 30, textAlign: "left" }}>A little reflection</h3>
            {c.questions.map((question) => (
              <div
                key={question.id}
                className={`review-answer ${answers[question.id] === question.correct ? "correct" : "incorrect"}`}
              >
                <b>{question.prompt}</b>
                <p>Your answer: {question.options[answers[question.id] ?? -1] ?? "Not answered"}</p>
                <p>
                  <CheckCircle2 size={12} className="inline mr-1" />
                  Correct answer: {question.options[question.correct]}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="panel">
            <div className="question-meta">
              <span>
                Question {index + 1} of {c.questions.length}
              </span>
              <span>{Object.keys(answers).length} answered</span>
            </div>
            <Progress value={((index + 1) / c.questions.length) * 100} />
            <AnimatePresence mode="wait">
              <motion.div
                key={q.id}
                className="question"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.18 }}
              >
                <h2>{q.prompt}</h2>
                <div className="answer-options" role="group" aria-label="Answer options">
                  {q.options.map((option, i) => (
                    <button
                      key={option}
                      className={`answer-option ${answers[q.id] === i ? "selected" : ""}`}
                      aria-pressed={answers[q.id] === i}
                      onClick={() => setAnswers((p) => ({ ...p, [q.id]: i }))}
                    >
                      <span>{String.fromCharCode(65 + i)}</span>
                      {option}
                    </button>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
            <div className="quiz-actions">
              <button
                className="btn outline"
                disabled={index === 0}
                onClick={() => setIndex((i) => i - 1)}
              >
                <ArrowLeft size={15} />
                Previous
              </button>
              {index < c.questions.length - 1 ? (
                <button
                  className="btn primary"
                  disabled={answers[q.id] === undefined}
                  onClick={() => setIndex((i) => i + 1)}
                >
                  Next question <ArrowRight size={15} />
                </button>
              ) : (
                <button
                  className="btn primary"
                  disabled={
                    c.questions.some((question) => answers[question.id] === undefined) || saving
                  }
                  onClick={() => void submit()}
                >
                  {saving ? (
                    <LoaderCircle className="spin" size={15} />
                  ) : (
                    <CheckCircle2 size={15} />
                  )}
                  Submit quiz
                </button>
              )}
            </div>
          </div>
        )}
      </Page>
    </DashboardLayout>
  );
}
