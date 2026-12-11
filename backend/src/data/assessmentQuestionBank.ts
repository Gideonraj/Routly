export const ASSESSMENT_VERSION = "v1.0";

export type QuestionInputType = "single" | "multi" | "rating" | "text";

export type ScoringDimension =
  | "background"
  | "interest"
  | "domain_preference"
  | "skills"
  | "problem_solving"
  | "work_style"
  | "learning";

export interface QuestionOption {
  value: string;
  label: string;
  description?: string;
}

export interface AssessmentQuestion {
  id: string;
  sectionId: string;
  sectionOrder: number;
  sectionTitle: string;
  sectionDescription: string;
  text: string;
  helperText?: string;
  type: QuestionInputType;
  required: boolean;
  options?: QuestionOption[];
  validation?: {
    minSelect?: number;
    maxSelect?: number;
    min?: number;
    max?: number;
    maxLength?: number;
  };
  scaleLabels?: {
    minLabel: string;
    maxLabel: string;
  };
  scoringDimensions: ScoringDimension[];
}

export interface AssessmentSectionMeta {
  id: string;
  order: number;
  title: string;
  description: string;
}

export const ASSESSMENT_SECTIONS: readonly AssessmentSectionMeta[] = [
  {
    id: "background",
    order: 1,
    title: "Academic & Personal Background",
    description: "Tell us where you are in your studies and what you hope to achieve.",
  },
  {
    id: "interests",
    order: 2,
    title: "Interests & Preferred Domains",
    description: "Explore which technology areas and day-to-day activities energize you most.",
  },
  {
    id: "skills",
    order: 3,
    title: "Technical & Non-Technical Skills",
    description:
      "Select skills you have already practiced. Being a beginner will never exclude you from a matching career.",
  },
  {
    id: "problem-solving",
    order: 4,
    title: "Problem-Solving Preferences",
    description: "Understand how you naturally approach challenges and complex questions.",
  },
  {
    id: "work-style",
    order: 5,
    title: "Work Style & Career Preferences",
    description: "Share the work environment, collaboration style, and priorities that suit you.",
  },
  {
    id: "learning",
    order: 6,
    title: "Learning Style & Study Availability",
    description: "Help Routly understand how you learn best and how much time you can invest weekly.",
  },
] as const;

export const ASSESSMENT_QUESTIONS: readonly AssessmentQuestion[] = [
  // SECTION 1: Academic & Personal Background (3)
  {
    id: "bg_stage",
    sectionId: "background",
    sectionOrder: 1,
    sectionTitle: "Academic & Personal Background",
    sectionDescription: ASSESSMENT_SECTIONS[0].description,
    text: "What best describes your current academic or career stage?",
    type: "single",
    required: true,
    options: [
      { value: "first_second_year", label: "1st or 2nd Year Student" },
      { value: "third_final_year", label: "3rd or Final Year Student" },
      { value: "recent_graduate", label: "Recent Graduate" },
      { value: "early_professional", label: "Early-Career Professional / Career Switcher" },
    ],
    scoringDimensions: ["background"],
  },
  {
    id: "bg_exposure",
    sectionId: "background",
    sectionOrder: 1,
    sectionTitle: "Academic & Personal Background",
    sectionDescription: ASSESSMENT_SECTIONS[0].description,
    text: "How much hands-on project experience do you have in technology so far?",
    type: "single",
    required: true,
    options: [
      { value: "exploring", label: "Just exploring — no formal projects yet" },
      { value: "coursework", label: "Completed academic labs or guided tutorials" },
      { value: "personal_projects", label: "Built 1–3 personal or team projects" },
      { value: "internship_or_prod", label: "Internship, freelance, or production experience" },
    ],
    scoringDimensions: ["background", "skills"],
  },
  {
    id: "bg_goal_note",
    sectionId: "background",
    sectionOrder: 1,
    sectionTitle: "Academic & Personal Background",
    sectionDescription: ASSESSMENT_SECTIONS[0].description,
    text: "In one or two sentences, what kind of impact or career outcome excites you most?",
    helperText: "Optional — helps personalize your career summary.",
    type: "text",
    required: false,
    validation: { maxLength: 300 },
    scoringDimensions: ["background"],
  },

  // SECTION 2: Interests & Preferred Career Domains (5)
  {
    id: "int_domains",
    sectionId: "interests",
    sectionOrder: 2,
    sectionTitle: "Interests & Preferred Domains",
    sectionDescription: ASSESSMENT_SECTIONS[1].description,
    text: "Which career domains are you most curious about exploring?",
    helperText: "Select up to 3 domains.",
    type: "multi",
    required: true,
    validation: { minSelect: 1, maxSelect: 3 },
    options: [
      { value: "software-development", label: "Software Development", description: "Web apps, APIs, and software engineering" },
      { value: "data-science-ai", label: "Data Science and AI", description: "Analytics, machine learning, and AI systems" },
      { value: "cybersecurity", label: "Cybersecurity", description: "Defending systems, networks, and data" },
      { value: "cloud-devops", label: "Cloud and DevOps", description: "Cloud infrastructure, automation, and reliability" },
      { value: "ui-ux-design", label: "UI/UX and Product Design", description: "User research, interfaces, and product design" },
      { value: "business-product-analysis", label: "Business and Product Analysis", description: "Metrics, strategy, and product decisions" },
    ],
    scoringDimensions: ["domain_preference", "interest"],
  },
  {
    id: "int_activities",
    sectionId: "interests",
    sectionOrder: 2,
    sectionTitle: "Interests & Preferred Domains",
    sectionDescription: ASSESSMENT_SECTIONS[1].description,
    text: "Which types of work activities sound most enjoyable to you?",
    helperText: "Select 1 to 4 activities.",
    type: "multi",
    required: true,
    validation: { minSelect: 1, maxSelect: 4 },
    options: [
      { value: "building-apps", label: "Building interactive web or software applications" },
      { value: "visual-interfaces", label: "Designing clean layouts, visuals, and user flows" },
      { value: "apis-systems", label: "Designing server logic, APIs, and system architecture" },
      { value: "data-insights", label: "Exploring datasets to uncover trends and insights" },
      { value: "ai-models", label: "Training or integrating AI and machine learning models" },
      { value: "cloud-infrastructure", label: "Managing cloud servers, containers, and deployments" },
      { value: "security-defense", label: "Investigating vulnerabilities and protecting systems" },
      { value: "business-strategy", label: "Connecting product metrics with business decisions" },
    ],
    scoringDimensions: ["interest"],
  },
  {
    id: "int_rate_ui_product",
    sectionId: "interests",
    sectionOrder: 2,
    sectionTitle: "Interests & Preferred Domains",
    sectionDescription: ASSESSMENT_SECTIONS[1].description,
    text: "How excited are you about designing visual interfaces and improving user experience?",
    type: "rating",
    required: true,
    validation: { min: 1, max: 5 },
    scaleLabels: { minLabel: "Not interested", maxLabel: "Very excited" },
    scoringDimensions: ["interest"],
  },
  {
    id: "int_rate_data_ai",
    sectionId: "interests",
    sectionOrder: 2,
    sectionTitle: "Interests & Preferred Domains",
    sectionDescription: ASSESSMENT_SECTIONS[1].description,
    text: "How excited are you about working with data, statistics, or AI models?",
    type: "rating",
    required: true,
    validation: { min: 1, max: 5 },
    scaleLabels: { minLabel: "Not interested", maxLabel: "Very excited" },
    scoringDimensions: ["interest"],
  },
  {
    id: "int_rate_infra_sec",
    sectionId: "interests",
    sectionOrder: 2,
    sectionTitle: "Interests & Preferred Domains",
    sectionDescription: ASSESSMENT_SECTIONS[1].description,
    text: "How excited are you about servers, cloud infrastructure, automation, or security?",
    type: "rating",
    required: true,
    validation: { min: 1, max: 5 },
    scaleLabels: { minLabel: "Not interested", maxLabel: "Very excited" },
    scoringDimensions: ["interest"],
  },

  // SECTION 3: Technical & Non-Technical Skills (5)
  {
    id: "sk_programming",
    sectionId: "skills",
    sectionOrder: 3,
    sectionTitle: "Technical & Non-Technical Skills",
    sectionDescription: ASSESSMENT_SECTIONS[2].description,
    text: "Which programming and web development skills have you practiced?",
    helperText: "Select all that apply, or choose 'None yet'.",
    type: "multi",
    required: true,
    validation: { minSelect: 1, maxSelect: 8 },
    options: [
      { value: "HTML & CSS", label: "HTML & CSS" },
      { value: "JavaScript/TypeScript", label: "JavaScript / TypeScript" },
      { value: "React", label: "React (or similar frontend framework)" },
      { value: "Node.js", label: "Node.js / Express" },
      { value: "Python", label: "Python" },
      { value: "SQL", label: "SQL & Relational Databases" },
      { value: "Data Structures & Algorithms", label: "Data Structures & Algorithms" },
      { value: "none", label: "None yet — still getting started" },
    ],
    scoringDimensions: ["skills"],
  },
  {
    id: "sk_data_ai",
    sectionId: "skills",
    sectionOrder: 3,
    sectionTitle: "Technical & Non-Technical Skills",
    sectionDescription: ASSESSMENT_SECTIONS[2].description,
    text: "Which data, analytics, or AI skills have you practiced?",
    helperText: "Select all that apply, or choose 'None yet'.",
    type: "multi",
    required: true,
    validation: { minSelect: 1, maxSelect: 7 },
    options: [
      { value: "Spreadsheets", label: "Spreadsheets (Excel / Google Sheets)" },
      { value: "Data Analysis", label: "Data Cleaning & Exploratory Analysis" },
      { value: "Statistics", label: "Probability & Statistics" },
      { value: "Data Visualization", label: "Data Visualization / Dashboards" },
      { value: "Machine Learning", label: "Machine Learning (Scikit-learn, etc.)" },
      { value: "Deep Learning", label: "Deep Learning / LLMs" },
      { value: "none", label: "None yet" },
    ],
    scoringDimensions: ["skills"],
  },
  {
    id: "sk_cloud_sec",
    sectionId: "skills",
    sectionOrder: 3,
    sectionTitle: "Technical & Non-Technical Skills",
    sectionDescription: ASSESSMENT_SECTIONS[2].description,
    text: "Which engineering, cloud, DevOps, or security skills have you practiced?",
    helperText: "Select all that apply, or choose 'None yet'.",
    type: "multi",
    required: true,
    validation: { minSelect: 1, maxSelect: 8 },
    options: [
      { value: "Git", label: "Git & GitHub" },
      { value: "REST APIs", label: "REST APIs" },
      { value: "Linux", label: "Linux / Command Line" },
      { value: "Docker", label: "Docker / Containers" },
      { value: "Cloud Basics", label: "Cloud Platforms (AWS / GCP / Azure basics)" },
      { value: "CI/CD", label: "CI/CD Automation" },
      { value: "Networking", label: "Computer Networking" },
      { value: "Security Fundamentals", label: "Cybersecurity & Auth Fundamentals" },
      { value: "none", label: "None yet" },
    ],
    scoringDimensions: ["skills"],
  },
  {
    id: "sk_design_product",
    sectionId: "skills",
    sectionOrder: 3,
    sectionTitle: "Technical & Non-Technical Skills",
    sectionDescription: ASSESSMENT_SECTIONS[2].description,
    text: "Which design, product, or communication skills have you practiced?",
    helperText: "Select all that apply, or choose 'None yet'.",
    type: "multi",
    required: true,
    validation: { minSelect: 1, maxSelect: 7 },
    options: [
      { value: "UI Design Basics", label: "UI Design (Figma / Visual Hierarchy)" },
      { value: "UX Research", label: "User Research & Usability Testing" },
      { value: "Wireframing & Prototyping", label: "Wireframing & Prototyping" },
      { value: "Accessibility", label: "Web Accessibility & Responsive Design" },
      { value: "Product Thinking", label: "Product Thinking & Feature Prioritization" },
      { value: "Business Communication", label: "Stakeholder Presentation & Writing" },
      { value: "none", label: "None yet" },
    ],
    scoringDimensions: ["skills"],
  },
  {
    id: "sk_coding_comfort",
    sectionId: "skills",
    sectionOrder: 3,
    sectionTitle: "Technical & Non-Technical Skills",
    sectionDescription: ASSESSMENT_SECTIONS[2].description,
    text: "How comfortable are you writing and debugging code right now?",
    type: "rating",
    required: true,
    validation: { min: 1, max: 5 },
    scaleLabels: { minLabel: "Complete beginner", maxLabel: "Very comfortable" },
    scoringDimensions: ["skills"],
  },

  // SECTION 4: Problem-Solving Preferences (4)
  {
    id: "ps_approach",
    sectionId: "problem-solving",
    sectionOrder: 4,
    sectionTitle: "Problem-Solving Preferences",
    sectionDescription: ASSESSMENT_SECTIONS[3].description,
    text: "When you face an open-ended problem, what is your natural first instinct?",
    type: "single",
    required: true,
    options: [
      { value: "practical-building", label: "Build a working prototype quickly and iterate" },
      { value: "systems-thinking", label: "Map out the architecture, data flow, and edge cases" },
      { value: "data-driven", label: "Gather numbers, run analysis, and test a hypothesis" },
      { value: "investigative", label: "Trace root causes, inspect logs, and spot hidden risks" },
      { value: "user-centered", label: "Talk to users, sketch flows, and simplify the experience" },
    ],
    scoringDimensions: ["problem_solving", "interest"],
  },
  {
    id: "ps_rate_debugging",
    sectionId: "problem-solving",
    sectionOrder: 4,
    sectionTitle: "Problem-Solving Preferences",
    sectionDescription: ASSESSMENT_SECTIONS[3].description,
    text: "How much do you enjoy troubleshooting technical bugs or optimizing system performance?",
    type: "rating",
    required: true,
    validation: { min: 1, max: 5 },
    scaleLabels: { minLabel: "Prefer to avoid", maxLabel: "Love it" },
    scoringDimensions: ["problem_solving"],
  },
  {
    id: "ps_rate_math_stats",
    sectionId: "problem-solving",
    sectionOrder: 4,
    sectionTitle: "Problem-Solving Preferences",
    sectionDescription: ASSESSMENT_SECTIONS[3].description,
    text: "How much do you enjoy mathematical reasoning, probability, or structured experiments?",
    type: "rating",
    required: true,
    validation: { min: 1, max: 5 },
    scaleLabels: { minLabel: "Prefer to avoid", maxLabel: "Love it" },
    scoringDimensions: ["problem_solving"],
  },
  {
    id: "ps_rate_visual_empathy",
    sectionId: "problem-solving",
    sectionOrder: 4,
    sectionTitle: "Problem-Solving Preferences",
    sectionDescription: ASSESSMENT_SECTIONS[3].description,
    text: "How much do you enjoy visual storytelling, layout polish, and understanding human behavior?",
    type: "rating",
    required: true,
    validation: { min: 1, max: 5 },
    scaleLabels: { minLabel: "Prefer to avoid", maxLabel: "Love it" },
    scoringDimensions: ["problem_solving", "interest"],
  },

  // SECTION 5: Work Style & Career Preferences (4)
  {
    id: "ws_style",
    sectionId: "work-style",
    sectionOrder: 5,
    sectionTitle: "Work Style & Career Preferences",
    sectionDescription: ASSESSMENT_SECTIONS[4].description,
    text: "Which work styles feel most natural to you?",
    helperText: "Select 1 to 3 styles.",
    type: "multi",
    required: true,
    validation: { minSelect: 1, maxSelect: 3 },
    options: [
      { value: "builder", label: "Shipping tangible products and features users can see" },
      { value: "analytical", label: "Deep analytical thinking with data and logic" },
      { value: "creative", label: "Creative exploration, aesthetics, and design craft" },
      { value: "structured", label: "Structured processes, reliability, and clear checklists" },
      { value: "investigative", label: "Detective work — finding flaws, anomalies, or risks" },
      { value: "communicative", label: "Presenting ideas and aligning stakeholders" },
    ],
    scoringDimensions: ["work_style"],
  },
  {
    id: "ws_work_mode",
    sectionId: "work-style",
    sectionOrder: 5,
    sectionTitle: "Work Style & Career Preferences",
    sectionDescription: ASSESSMENT_SECTIONS[4].description,
    text: "What work arrangement do you prefer for your future role?",
    type: "single",
    required: true,
    options: [
      { value: "REMOTE", label: "Remote" },
      { value: "HYBRID", label: "Hybrid" },
      { value: "ONSITE", label: "On-site" },
      { value: "FLEXIBLE", label: "Flexible / No strong preference" },
    ],
    scoringDimensions: ["work_style"],
  },
  {
    id: "ws_collaboration",
    sectionId: "work-style",
    sectionOrder: 5,
    sectionTitle: "Work Style & Career Preferences",
    sectionDescription: ASSESSMENT_SECTIONS[4].description,
    text: "How much cross-team collaboration do you want in your daily work?",
    type: "rating",
    required: true,
    validation: { min: 1, max: 5 },
    scaleLabels: { minLabel: "Mostly independent focus", maxLabel: "Highly collaborative" },
    scoringDimensions: ["work_style"],
  },
  {
    id: "ws_priorities",
    sectionId: "work-style",
    sectionOrder: 5,
    sectionTitle: "Work Style & Career Preferences",
    sectionDescription: ASSESSMENT_SECTIONS[4].description,
    text: "What matters most to you when choosing a career path?",
    helperText: "Select up to 3 priorities.",
    type: "multi",
    required: true,
    validation: { minSelect: 1, maxSelect: 3 },
    options: [
      { value: "technical_depth", label: "Deep technical mastery" },
      { value: "creative_expression", label: "Creative & visual impact" },
      { value: "business_impact", label: "Visible business & product influence" },
      { value: "stability_reliability", label: "System reliability & security impact" },
      { value: "continuous_learning", label: "Working near emerging AI & research" },
    ],
    scoringDimensions: ["work_style", "interest"],
  },

  // SECTION 6: Learning Preferences & Weekly Study Availability (3)
  {
    id: "lrn_style",
    sectionId: "learning",
    sectionOrder: 6,
    sectionTitle: "Learning Style & Study Availability",
    sectionDescription: ASSESSMENT_SECTIONS[5].description,
    text: "How do you learn new technical or professional skills most effectively?",
    helperText: "Select 1 to 3 preferences.",
    type: "multi",
    required: true,
    validation: { minSelect: 1, maxSelect: 3 },
    options: [
      { value: "project-based", label: "Building real projects from scratch" },
      { value: "structured-courses", label: "Structured courses with clear syllabi" },
      { value: "hands-on", label: "Interactive labs, sandboxes, and practice exercises" },
      { value: "visual-learning", label: "Diagrams, case studies, and visual walkthroughs" },
      { value: "documentation", label: "Reading official docs and technical deep dives" },
    ],
    scoringDimensions: ["learning"],
  },
  {
    id: "lrn_weekly_hours",
    sectionId: "learning",
    sectionOrder: 6,
    sectionTitle: "Learning Style & Study Availability",
    sectionDescription: ASSESSMENT_SECTIONS[5].description,
    text: "How many hours per week can you realistically dedicate to career preparation?",
    type: "single",
    required: true,
    options: [
      { value: "under_5", label: "Under 5 hours / week" },
      { value: "5_to_10", label: "5–10 hours / week" },
      { value: "10_to_20", label: "10–20 hours / week" },
      { value: "over_20", label: "20+ hours / week" },
    ],
    scoringDimensions: ["learning"],
  },
  {
    id: "lrn_pace",
    sectionId: "learning",
    sectionOrder: 6,
    sectionTitle: "Learning Style & Study Availability",
    sectionDescription: ASSESSMENT_SECTIONS[5].description,
    text: "What learning pace feels most sustainable for you?",
    type: "single",
    required: true,
    options: [
      { value: "intensive", label: "Intensive — focused sprint with high daily commitment" },
      { value: "steady", label: "Steady — consistent weekly progress alongside classes/work" },
      { value: "exploratory", label: "Exploratory — flexible pace while comparing options" },
    ],
    scoringDimensions: ["learning"],
  },
] as const;

export const QUESTION_BY_ID = new Map<string, AssessmentQuestion>(
  ASSESSMENT_QUESTIONS.map((q) => [q.id, q]),
);

export type AnswerValue = string | string[] | number;

export function validateAnswerForQuestion(
  question: AssessmentQuestion,
  rawAnswer: unknown,
): { valid: true; normalized: AnswerValue } | { valid: false; error: string } {
  if (question.type === "single") {
    if (typeof rawAnswer !== "string" || !rawAnswer.trim()) {
      return { valid: false, error: `Please select an option for "${question.text}".` };
    }
    const allowed = new Set((question.options || []).map((o) => o.value));
    if (!allowed.has(rawAnswer)) {
      return { valid: false, error: `Invalid option selected for "${question.id}".` };
    }
    return { valid: true, normalized: rawAnswer };
  }

  if (question.type === "multi") {
    if (!Array.isArray(rawAnswer) || !rawAnswer.every((v) => typeof v === "string")) {
      return { valid: false, error: `Expected an array of selections for "${question.id}".` };
    }
    const unique = Array.from(new Set(rawAnswer));
    const allowed = new Set((question.options || []).map((o) => o.value));
    for (const item of unique) {
      if (!allowed.has(item)) {
        return { valid: false, error: `Invalid selection "${item}" for "${question.id}".` };
      }
    }
    const minSelect = question.validation?.minSelect ?? (question.required ? 1 : 0);
    const maxSelect = question.validation?.maxSelect ?? (question.options?.length || 10);
    if (unique.length < minSelect) {
      return { valid: false, error: `Select at least ${minSelect} option(s) for "${question.id}".` };
    }
    if (unique.length > maxSelect) {
      return { valid: false, error: `Select at most ${maxSelect} option(s) for "${question.id}".` };
    }
    return { valid: true, normalized: unique };
  }

  if (question.type === "rating") {
    if (typeof rawAnswer !== "number" || !Number.isInteger(rawAnswer)) {
      return { valid: false, error: `Expected an integer rating for "${question.id}".` };
    }
    const min = question.validation?.min ?? 1;
    const max = question.validation?.max ?? 5;
    if (rawAnswer < min || rawAnswer > max) {
      return { valid: false, error: `Rating for "${question.id}" must be between ${min} and ${max}.` };
    }
    return { valid: true, normalized: rawAnswer };
  }

  // text
  if (typeof rawAnswer !== "string") {
    return { valid: false, error: `Expected text input for "${question.id}".` };
  }
  const trimmed = rawAnswer.trim();
  const maxLength = question.validation?.maxLength ?? 300;
  if (question.required && trimmed.length === 0) {
    return { valid: false, error: `Answer is required for "${question.id}".` };
  }
  if (trimmed.length > maxLength) {
    return { valid: false, error: `Answer for "${question.id}" cannot exceed ${maxLength} characters.` };
  }
  return { valid: true, normalized: trimmed };
}
