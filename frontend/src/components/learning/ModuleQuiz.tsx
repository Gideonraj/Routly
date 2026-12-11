import { useEffect, useState } from "react";
import { Award, CheckCircle2, Loader2, RotateCcw, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { ModuleQuizQuestionDto, ModuleQuizResultDto } from "@/lib/moduleLearningApi";
import { cn } from "@/lib/utils";

interface ModuleQuizProps {
  questions: ModuleQuizQuestionDto[];
  quizResult: ModuleQuizResultDto | null;
  onSubmitQuiz: (answers: Record<string, number>) => Promise<void>;
}

export const ModuleQuiz = ({ questions, quizResult, onSubmitQuiz }: ModuleQuizProps) => {
  const [answers, setAnswers] = useState<Record<string, number>>(quizResult?.answers || {});
  const [retaking, setRetaking] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (quizResult && !retaking) {
      setAnswers(quizResult.answers || {});
    }
  }, [quizResult, retaking]);

  if (questions.length === 0) return null;

  const showResults = Boolean(quizResult) && !retaking;
  const allAnswered = questions.every((q) => typeof answers[q.id] === "number");

  const handleSubmit = async () => {
    if (!allAnswered || submitting) return;
    setSubmitting(true);
    try {
      await onSubmitQuiz(answers);
      setRetaking(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {showResults && quizResult && (
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4",
            quizResult.passed
              ? "border-emerald-200 bg-emerald-50/70 text-brand-text"
              : "border-amber-200 bg-amber-50/70 text-brand-text",
          )}
        >
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-xl",
                quizResult.passed
                  ? "bg-emerald-100 text-brand-success"
                  : "bg-amber-100 text-amber-800",
              )}
            >
              <Award className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-sm font-bold text-brand-text">
                Quiz Score: {quizResult.score} / {quizResult.total} ({quizResult.percentage}%)
              </div>
              <div className="text-xs text-brand-text-secondary">
                {quizResult.passed
                  ? "Great job! You passed the module knowledge check."
                  : "Score 70% or higher to pass. Review the explanations below and try again."}
              </div>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setAnswers({});
              setRetaking(true);
            }}
            className="h-9 rounded-[8px] border-brand-border bg-white text-xs font-medium text-brand-text hover:bg-brand-surface"
          >
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Retake Quiz
          </Button>
        </div>
      )}

      <div className="space-y-4">
        {questions.map((q, idx) => {
          const selected = answers[q.id];
          return (
            <div
              key={q.id}
              className="rounded-xl border border-brand-border bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-brand-text">
                  <span className="mr-1.5 text-brand-primary">{idx + 1}.</span>
                  {q.question}
                </p>
                <span className="shrink-0 rounded-md bg-brand-light px-2 py-0.5 text-[10px] font-medium text-brand-text-secondary">
                  {q.skill}
                </span>
              </div>

              <div className="mt-3 space-y-2">
                {q.options.map((opt, optIdx) => {
                  const isPicked = selected === optIdx;
                  const isCorrect = showResults && q.correctIndex === optIdx;
                  const isWrongPicked = showResults && isPicked && q.correctIndex !== optIdx;

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={showResults}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-[8px] border px-3.5 py-2.5 text-left text-xs transition-colors",
                        isCorrect
                          ? "border-emerald-300 bg-emerald-50 font-semibold text-brand-text"
                          : isWrongPicked
                            ? "border-red-300 bg-red-50 text-red-800"
                            : isPicked
                              ? "border-brand-primary bg-brand-light font-semibold text-brand-text"
                              : "border-brand-border bg-brand-bg/50 text-brand-text-secondary hover:border-brand-primary/50 hover:bg-brand-bg",
                      )}
                    >
                      <span>{opt}</span>
                      {isCorrect && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-success" />
                      )}
                      {isWrongPicked && <XCircle className="h-4 w-4 shrink-0 text-red-600" />}
                    </button>
                  );
                })}
              </div>

              {showResults && (
                <p className="mt-3 rounded-[8px] bg-brand-bg px-3 py-2 text-xs leading-relaxed text-brand-text-secondary">
                  <strong className="text-brand-text">Explanation:</strong> {q.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {!showResults && (
        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="text-xs text-brand-muted">
            {Object.keys(answers).length} of {questions.length} questions answered
          </span>
          <Button
            type="button"
            disabled={!allAnswered || submitting}
            onClick={() => void handleSubmit()}
            className="h-10 rounded-[10px] bg-brand-primary px-5 text-xs font-semibold text-brand-text hover:bg-brand-primary-hover"
          >
            {submitting && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
            Submit Quiz
          </Button>
        </div>
      )}
    </div>
  );
};

export default ModuleQuiz;
