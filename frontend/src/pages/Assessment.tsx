import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  RotateCcw,
} from "lucide-react";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import {
  fetchAssessmentQuestions,
  saveAssessmentResponses,
  startAssessment,
  submitAssessment,
  type AnswerValue,
  type AssessmentQuestion,
  type AssessmentSectionMeta,
} from "@/lib/assessmentApi";

const Assessment = () => {
  const navigate = useNavigate();

  const [loadingInit, setLoadingInit] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [sections, setSections] = useState<AssessmentSectionMeta[]>([]);
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([]);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [resumedBanner, setResumedBanner] = useState(false);

  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [stepIndex, setStepIndex] = useState(0); // 0..sections.length-1 = sections, sections.length = Review
  const [stepError, setStepError] = useState<string | null>(null);
  const [savingStep, setSavingStep] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadAssessment = async (forceNew = false) => {
    setLoadingInit(true);
    setInitError(null);
    setStepError(null);

    try {
      const [qData, startData] = await Promise.all([
        fetchAssessmentQuestions(),
        startAssessment(forceNew),
      ]);

      setSections(qData.sections);
      setQuestions(qData.questions);
      setAttemptId(startData.attempt.id);
      const saved = startData.attempt.responses || {};
      setAnswers(saved);
      setResumedBanner(startData.resumed && Object.keys(saved).length > 0);
      setStepIndex(0);
    } catch (err) {
      setInitError(
        err instanceof ApiError ? err.message : "Unable to load the career assessment right now.",
      );
    } finally {
      setLoadingInit(false);
    }
  };

  useEffect(() => {
    void loadAssessment(false);
  }, []);

  const questionsBySection = useMemo(() => {
    const map = new Map<string, AssessmentQuestion[]>();
    for (const sec of sections) {
      map.set(sec.id, []);
    }
    for (const q of questions) {
      const list = map.get(q.sectionId) || [];
      list.push(q);
      map.set(q.sectionId, list);
    }
    return map;
  }, [sections, questions]);

  const isReviewStep = stepIndex === sections.length && sections.length > 0;
  const currentSection = !isReviewStep ? sections[stepIndex] : null;
  const currentQuestions = currentSection ? questionsBySection.get(currentSection.id) || [] : [];

  const requiredQuestions = useMemo(() => questions.filter((q) => q.required), [questions]);
  const answeredRequiredCount = useMemo(
    () =>
      requiredQuestions.filter((q) => {
        const val = answers[q.id];
        if (val === undefined) return false;
        if (Array.isArray(val)) return val.length > 0;
        if (typeof val === "string") return val.trim().length > 0;
        return typeof val === "number";
      }).length,
    [requiredQuestions, answers],
  );

  const progressPercent =
    requiredQuestions.length > 0
      ? Math.round((answeredRequiredCount / requiredQuestions.length) * 100)
      : 0;

  const updateAnswer = (question: AssessmentQuestion, value: AnswerValue) => {
    setAnswers((prev) => ({ ...prev, [question.id]: value }));
    if (stepError) setStepError(null);
  };

  const toggleMultiOption = (question: AssessmentQuestion, optionValue: string) => {
    const current = Array.isArray(answers[question.id]) ? (answers[question.id] as string[]) : [];
    const maxSelect = question.validation?.maxSelect ?? 10;

    let next: string[];
    if (optionValue === "none") {
      next = current.includes("none") ? [] : ["none"];
    } else {
      const withoutNone = current.filter((v) => v !== "none");
      if (withoutNone.includes(optionValue)) {
        next = withoutNone.filter((v) => v !== optionValue);
      } else {
        if (withoutNone.length >= maxSelect) {
          setStepError(`You can select up to ${maxSelect} options for this question.`);
          return;
        }
        next = [...withoutNone, optionValue];
      }
    }

    updateAnswer(question, next);
  };

  const validateSectionQuestions = (sectionQuestions: AssessmentQuestion[]): string | null => {
    for (const q of sectionQuestions) {
      const val = answers[q.id];
      if (!q.required && (val === undefined || val === "")) continue;

      if (q.type === "single") {
        if (typeof val !== "string" || !val) {
          return `Please select an option for: "${q.text}"`;
        }
      } else if (q.type === "multi") {
        const arr = Array.isArray(val) ? val : [];
        const minSelect = q.validation?.minSelect ?? 1;
        const maxSelect = q.validation?.maxSelect ?? 10;
        if (arr.length < minSelect) {
          return `Please select at least ${minSelect} option(s) for: "${q.text}"`;
        }
        if (arr.length > maxSelect) {
          return `Please select at most ${maxSelect} option(s) for: "${q.text}"`;
        }
      } else if (q.type === "rating") {
        if (typeof val !== "number") {
          return `Please choose a rating for: "${q.text}"`;
        }
      } else if (q.type === "text") {
        const str = typeof val === "string" ? val : "";
        const maxLen = q.validation?.maxLength ?? 300;
        if (str.length > maxLen) {
          return `Please keep your response under ${maxLen} characters.`;
        }
      }
    }
    return null;
  };

  const persistCurrentSection = async (): Promise<boolean> => {
    if (!attemptId || currentQuestions.length === 0) return true;
    const payload = currentQuestions
      .filter((q) => answers[q.id] !== undefined && (q.type !== "text" || typeof answers[q.id] === "string"))
      .map((q) => ({ questionId: q.id, answer: answers[q.id] }));

    if (payload.length === 0) return true;

    setSavingStep(true);
    try {
      await saveAssessmentResponses(attemptId, payload);
      return true;
    } catch (err) {
      setStepError(err instanceof ApiError ? err.message : "Failed to save your answers.");
      return false;
    } finally {
      setSavingStep(false);
    }
  };

  const handleNext = async () => {
    if (savingStep) return;
    setStepError(null);

    const validationMsg = validateSectionQuestions(currentQuestions);
    if (validationMsg) {
      setStepError(validationMsg);
      return;
    }

    const saved = await persistCurrentSection();
    if (!saved) return;

    setStepIndex((prev) => Math.min(sections.length, prev + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePrevious = async () => {
    if (savingStep || stepIndex === 0) return;
    setStepError(null);
    if (!isReviewStep) {
      const validationMsg = validateSectionQuestions(currentQuestions);
      if (!validationMsg) {
        await persistCurrentSection();
      }
    }
    setStepIndex((prev) => Math.max(0, prev - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async () => {
    if (!attemptId || submitting) return;
    setStepError(null);

    for (let i = 0; i < sections.length; i++) {
      const secQs = questionsBySection.get(sections[i].id) || [];
      const err = validateSectionQuestions(secQs);
      if (err) {
        setStepIndex(i);
        setStepError(err);
        return;
      }
    }

    setSubmitting(true);
    try {
      const allPayload = questions
        .filter((q) => answers[q.id] !== undefined)
        .map((q) => ({ questionId: q.id, answer: answers[q.id] }));

      await submitAssessment(attemptId, allPayload);
      navigate("/assessment/results", { replace: true });
    } catch (err) {
      setStepError(
        err instanceof ApiError
          ? err.message
          : "Unable to submit assessment right now. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const formatAnswerSummary = (q: AssessmentQuestion): string => {
    const val = answers[q.id];
    if (val === undefined || val === "") return "Not answered";
    if (q.type === "rating") return `${val} / ${q.validation?.max ?? 5}`;
    if (q.type === "single") {
      return q.options?.find((o) => o.value === val)?.label || String(val);
    }
    if (q.type === "multi" && Array.isArray(val)) {
      return val
        .map((v) => q.options?.find((o) => o.value === v)?.label || v)
        .join(", ");
    }
    return String(val);
  };

  return (
    <DashboardLayout pageTitle="Career Assessment" breadcrumbSection="Main">
      <div className="mx-auto max-w-3xl">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
              <ClipboardCheck className="h-3.5 w-3.5 text-brand-primary" />
              CareerPath AI Assessment
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900">
              Discover Your Career Direction
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Answer 6 short sections to receive ranked career matches, interest insights, and
              priority skills to build.
            </p>
          </div>

          {attemptId && !loadingInit && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadAssessment(true)}
              className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
              Start Fresh
            </Button>
          )}
        </div>

        {loadingInit ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-brand-primary" />
            <p className="mt-3 text-sm text-slate-600">Loading your career assessment...</p>
          </div>
        ) : initError ? (
          <div className="rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
            <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
            <p className="mt-3 font-medium text-slate-900">{initError}</p>
            <Button
              type="button"
              onClick={() => void loadAssessment(false)}
              className="mt-4 bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
            >
              Retry
            </Button>
          </div>
        ) : (
          <>
            {resumedBanner && (
              <div className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
                <span>
                  Welcome back — we restored your saved progress ({answeredRequiredCount}/
                  {requiredQuestions.length} required questions answered).
                </span>
                <button
                  type="button"
                  onClick={() => setResumedBanner(false)}
                  className="text-xs font-medium text-sky-700 hover:underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Progress Card */}
            <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                <span>
                  Step {stepIndex + 1} of {sections.length + 1} —{" "}
                  {isReviewStep ? "Review & Submit" : currentSection?.title}
                </span>
                <span>{progressPercent}% completed</span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-brand-primary transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {sections.map((sec, idx) => {
                  const secQs = questionsBySection.get(sec.id) || [];
                  const secComplete = validateSectionQuestions(secQs) === null;
                  const isActive = idx === stepIndex;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => {
                        setStepError(null);
                        setStepIndex(idx);
                      }}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                        isActive
                          ? "border-indigo-600 bg-brand-primary text-brand-text"
                          : secComplete
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                            : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {secComplete && !isActive && <CheckCircle2 className="h-3 w-3" />}
                      <span>
                        {idx + 1}. {sec.title.split("&")[0].trim()}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setStepError(null);
                    setStepIndex(sections.length);
                  }}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                    isReviewStep
                      ? "border-indigo-600 bg-brand-primary text-brand-text"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  7. Review
                </button>
              </div>
            </div>

            {stepError && (
              <div
                role="alert"
                className="mb-6 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-600" />
                <span>{stepError}</span>
              </div>
            )}

            {/* Section Form or Review */}
            {!isReviewStep && currentSection ? (
              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-xl font-semibold text-slate-900">{currentSection.title}</h2>
                  <p className="mt-1 text-sm text-slate-600">{currentSection.description}</p>

                  <div className="mt-6 space-y-7">
                    {currentQuestions.map((question, qIdx) => (
                      <div
                        key={question.id}
                        className="border-t border-slate-100 pt-6 first:border-t-0 first:pt-0"
                      >
                        <div className="mb-3">
                          <label className="block text-sm font-semibold text-slate-900">
                            {qIdx + 1}. {question.text}
                            {question.required && <span className="ml-1 text-red-500">*</span>}
                          </label>
                          {question.helperText && (
                            <p className="mt-1 text-xs text-slate-500">{question.helperText}</p>
                          )}
                        </div>

                        {question.type === "single" && question.options && (
                          <div className="grid grid-cols-1 gap-2.5">
                            {question.options.map((opt) => {
                              const selected = answers[question.id] === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => updateAnswer(question, opt.value)}
                                  className={`flex items-start gap-3 rounded-lg border p-3.5 text-left transition ${
                                    selected
                                      ? "border-indigo-600 bg-sky-50/70 ring-1 ring-indigo-500"
                                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                                  }`}
                                >
                                  <span
                                    className={`mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full border ${
                                      selected ? "border-indigo-600 bg-brand-primary" : "border-slate-300"
                                    }`}
                                  >
                                    {selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                                  </span>
                                  <span>
                                    <span className="block text-sm font-medium text-slate-900">
                                      {opt.label}
                                    </span>
                                    {opt.description && (
                                      <span className="mt-0.5 block text-xs text-slate-500">
                                        {opt.description}
                                      </span>
                                    )}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {question.type === "multi" && question.options && (
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            {question.options.map((opt) => {
                              const selectedList = Array.isArray(answers[question.id])
                                ? (answers[question.id] as string[])
                                : [];
                              const selected = selectedList.includes(opt.value);
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => toggleMultiOption(question, opt.value)}
                                  className={`flex items-start gap-3 rounded-lg border p-3 text-left transition ${
                                    selected
                                      ? "border-indigo-600 bg-sky-50/70 ring-1 ring-indigo-500"
                                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                                  }`}
                                >
                                  <span
                                    className={`mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border text-[10px] font-bold ${
                                      selected
                                        ? "border-indigo-600 bg-brand-primary text-brand-text"
                                        : "border-slate-300 bg-white"
                                    }`}
                                  >
                                    {selected ? "✓" : ""}
                                  </span>
                                  <span>
                                    <span className="block text-sm font-medium text-slate-900">
                                      {opt.label}
                                    </span>
                                    {opt.description && (
                                      <span className="mt-0.5 block text-xs text-slate-500">
                                        {opt.description}
                                      </span>
                                    )}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {question.type === "rating" && (
                          <div>
                            <div className="grid grid-cols-5 gap-2">
                              {[1, 2, 3, 4, 5].map((ratingVal) => {
                                const selected = answers[question.id] === ratingVal;
                                return (
                                  <button
                                    key={ratingVal}
                                    type="button"
                                    onClick={() => updateAnswer(question, ratingVal)}
                                    className={`rounded-lg border py-3 text-center text-sm font-semibold transition ${
                                      selected
                                        ? "border-indigo-600 bg-brand-primary text-brand-text shadow-sm"
                                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                                    }`}
                                  >
                                    {ratingVal}
                                  </button>
                                );
                              })}
                            </div>
                            {question.scaleLabels && (
                              <div className="mt-2 flex justify-between text-xs text-slate-500">
                                <span>1 — {question.scaleLabels.minLabel}</span>
                                <span>5 — {question.scaleLabels.maxLabel}</span>
                              </div>
                            )}
                          </div>
                        )}

                        {question.type === "text" && (
                          <div>
                            <textarea
                              rows={3}
                              maxLength={question.validation?.maxLength ?? 300}
                              value={typeof answers[question.id] === "string" ? (answers[question.id] as string) : ""}
                              onChange={(e) => updateAnswer(question, e.target.value)}
                              placeholder="Share a brief note about your career goals..."
                              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                            />
                            <div className="mt-1 text-right text-xs text-slate-400">
                              {(typeof answers[question.id] === "string" ? (answers[question.id] as string).length : 0)}/
                              {question.validation?.maxLength ?? 300}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Step Navigation */}
                <div className="flex items-center justify-between gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={stepIndex === 0 || savingStep}
                    onClick={() => void handlePrevious()}
                    className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Previous
                  </Button>

                  <Button
                    type="button"
                    disabled={savingStep}
                    onClick={() => void handleNext()}
                    className="bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
                  >
                    {savingStep ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : stepIndex === sections.length - 1 ? (
                      <>
                        Review Answers
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </>
                    ) : (
                      <>
                        Save & Continue
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ) : (
              /* Review & Submit Step */
              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-xl font-semibold text-slate-900">Review Your Answers</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Double-check your responses before generating your ranked career recommendations.
                  </p>

                  <div className="mt-6 space-y-6">
                    {sections.map((sec, idx) => {
                      const secQs = questionsBySection.get(sec.id) || [];
                      return (
                        <div key={sec.id} className="rounded-lg border border-slate-200 p-4">
                          <div className="mb-3 flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-slate-900">
                              {idx + 1}. {sec.title}
                            </h3>
                            <button
                              type="button"
                              onClick={() => {
                                setStepError(null);
                                setStepIndex(idx);
                              }}
                              className="text-xs font-medium text-brand-primary hover:underline"
                            >
                              Edit
                            </button>
                          </div>
                          <dl className="space-y-2 text-xs">
                            {secQs.map((q) => (
                              <div key={q.id} className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4">
                                <dt className="text-slate-500">{q.text}</dt>
                                <dd className="font-medium text-slate-800 sm:text-right">
                                  {formatAnswerSummary(q)}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={submitting}
                    onClick={() => void handlePrevious()}
                    className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Section {sections.length}
                  </Button>

                  <Button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleSubmit()}
                    className="bg-brand-primary px-6 text-brand-text hover:bg-brand-primary-hover"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating Recommendations...
                      </>
                    ) : (
                      <>
                        Submit Assessment
                        <CheckCircle2 className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Assessment;
