import { Prisma, type LearningResource, type RoadmapMilestone } from "@prisma/client";
import { prisma } from "../lib/prisma.js";

export interface WatchedVideoRecord {
  resourceId: string;
  youtubeVideoId: string;
  progressPercent: number;
  completed: boolean;
  updatedAt: string;
}

export interface QuizQuestionDto {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  skill: string;
}

export interface QuizResultDto {
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  answers: Record<string, number>;
  completedAt: string;
}

export interface ModuleVideoResourceDto {
  id: string;
  slug: string;
  title: string;
  youtubeVideoId: string;
  youtubeUrl: string;
  embedUrl: string;
  channelName: string;
  thumbnailUrl: string;
  duration: string | null;
  language: string;
  difficulty: string;
  description: string;
  relevanceReason: string;
  embeddable: boolean;
  verificationStatus: string;
  skills: string[];
}

export interface ModuleDocResourceDto {
  id: string;
  slug: string;
  title: string;
  source: string;
  category: string;
  url: string;
  description: string;
  difficulty: string;
  language: string;
  verificationStatus: string;
  relevanceReason: string;
  skills: string[];
}

export interface ModuleExerciseDto {
  id: string;
  title: string;
  type: "exercise" | "challenge";
  description: string;
}

export interface ModuleProgressDto {
  watchedVideos: Record<string, WatchedVideoRecord>;
  completedResourceIds: string[];
  completedExercises: string[];
  quizResult: QuizResultDto | null;
  summary: {
    videosWatchedCount: number;
    totalVideosCount: number;
    resourcesCompletedCount: number;
    totalResourcesCount: number;
    exercisesCompletedCount: number;
    totalExercisesCount: number;
    quizPassed: boolean;
    overallProgressPercent: number;
  };
}

export interface ModuleWorkspaceDto {
  milestoneId: string;
  roadmapId: string;
  title: string;
  phaseTitle: string;
  phaseOrder: number;
  description: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  estimatedHours: number;
  status: string;
  skills: string[];
  learningObjectives: string[];
  completionCriteria: string | null;
  videos: ModuleVideoResourceDto[];
  documentation: ModuleDocResourceDto[];
  exercises: ModuleExerciseDto[];
  quiz: Array<Omit<QuizQuestionDto, "correctIndex"> & { correctIndex?: number }>;
  progress: ModuleProgressDto;
}

function asStringArray(value: Prisma.JsonValue | null | undefined): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

function asTopicTitles(value: Prisma.JsonValue | null | undefined): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (item && typeof item === "object" && "title" in item && typeof item.title === "string") {
        return item.title;
      }
      return null;
    })
    .filter((v): v is string => Boolean(v));
}

function inferDifficulty(phaseOrder: number): "Beginner" | "Intermediate" | "Advanced" {
  if (phaseOrder <= 1) return "Beginner";
  if (phaseOrder === 2) return "Intermediate";
  return "Advanced";
}

const SKILL_QUIZ_BANK: Record<string, QuizQuestionDto[]> = {
  "html & css": [
    {
      id: "html-1",
      skill: "HTML & CSS",
      question: "Which HTML5 element best represents the primary navigation links of a page?",
      options: ["<section>", "<nav>", "<aside>", "<header>"],
      correctIndex: 1,
      explanation: "The semantic <nav> element communicates major navigation blocks to browsers and assistive technologies.",
    },
    {
      id: "css-1",
      skill: "HTML & CSS",
      question: "Which CSS layout model is best suited for two-dimensional layouts with both rows and columns?",
      options: ["CSS Grid", "CSS Float", "Inline-block", "Position absolute"],
      correctIndex: 0,
      explanation: "CSS Grid natively manages both rows and columns simultaneously, whereas Flexbox is one-dimensional.",
    },
  ],
  "responsive design": [
    {
      id: "resp-1",
      skill: "Responsive Design",
      question: "What does a mobile-first CSS approach mean?",
      options: [
        "Only supporting mobile screens",
        "Writing base styles for small screens and using min-width media queries for larger viewports",
        "Hiding navigation on desktop",
        "Using fixed pixel widths everywhere",
      ],
      correctIndex: 1,
      explanation: "Mobile-first starts with clean base styles for narrow viewports and progressively enhances with min-width breakpoints.",
    },
  ],
  "javascript/typescript": [
    {
      id: "js-1",
      skill: "JavaScript/TypeScript",
      question: "What is the primary benefit of TypeScript over plain JavaScript in larger projects?",
      options: [
        "It runs directly in the browser without compilation",
        "Static type checking catches type errors before runtime",
        "It replaces HTML and CSS",
        "It eliminates the need for testing",
      ],
      correctIndex: 1,
      explanation: "TypeScript adds static types that catch mismatches and improve IDE autocomplete at compile time.",
    },
    {
      id: "js-2",
      skill: "JavaScript/TypeScript",
      question: "Which statement accurately describes `async` / `await` in JavaScript?",
      options: [
        "It blocks the entire browser thread",
        "It is syntactic sugar over Promises that makes asynchronous code easier to read",
        "It only works inside CSS files",
        "It replaces try/catch blocks",
      ],
      correctIndex: 1,
      explanation: "`async` functions always return a Promise and `await` pauses execution inside the function until the Promise settles.",
    },
  ],
  react: [
    {
      id: "react-1",
      skill: "React",
      question: "When should you use React's `useEffect` hook?",
      options: [
        "To compute simple derived values during render",
        "To synchronize a component with external systems such as APIs, subscriptions, or timers",
        "To define component CSS styles",
        "To replace props",
      ],
      correctIndex: 1,
      explanation: "`useEffect` is designed for side effects that synchronize React state with external systems.",
    },
    {
      id: "react-2",
      skill: "React",
      question: "Why should list items rendered with `.map()` in React include a stable `key` prop?",
      options: [
        "To style each item automatically",
        "So React can efficiently identify which items changed, were added, or were removed",
        "To encrypt list data",
        "Keys are only used for database IDs",
      ],
      correctIndex: 1,
      explanation: "Stable keys let React reconcile list updates accurately without losing component state.",
    },
  ],
  "node.js": [
    {
      id: "node-1",
      skill: "Node.js",
      question: "What is Express middleware in a Node.js backend?",
      options: [
        "A database engine",
        "Functions with access to request, response, and next() that process requests in a pipeline",
        "A frontend CSS framework",
        "A static HTML bundler",
      ],
      correctIndex: 1,
      explanation: "Middleware executes sequentially on incoming requests for logging, auth, validation, or error handling.",
    },
  ],
  "rest apis": [
    {
      id: "rest-1",
      skill: "REST APIs",
      question: "Which HTTP status code best indicates that a new resource was successfully created?",
      options: ["200 OK", "201 Created", "304 Not Modified", "400 Bad Request"],
      correctIndex: 1,
      explanation: "HTTP 201 Created signals that a request succeeded and resulted in a newly created resource.",
    },
  ],
  sql: [
    {
      id: "sql-1",
      skill: "SQL",
      question: "Which SQL clause filters grouped aggregate results (such as COUNT or SUM)?",
      options: ["WHERE", "HAVING", "ORDER BY", "DISTINCT"],
      correctIndex: 1,
      explanation: "WHERE filters rows before grouping, whereas HAVING filters groups after GROUP BY aggregation.",
    },
  ],
  git: [
    {
      id: "git-1",
      skill: "Git",
      question: "Why do teams use feature branches in Git?",
      options: [
        "To delete commit history",
        "To isolate new changes for review and testing before merging into the main branch",
        "To avoid writing commit messages",
        "To compress image files",
      ],
      correctIndex: 1,
      explanation: "Feature branches keep the main branch stable while enabling pull request reviews and CI checks.",
    },
  ],
  python: [
    {
      id: "py-1",
      skill: "Python",
      question: "Which Python data structure stores unique unordered elements with fast membership lookup?",
      options: ["list", "tuple", "set", "str"],
      correctIndex: 2,
      explanation: "A Python `set` stores unique hashable elements and provides O(1) average-time membership checks.",
    },
  ],
  "data structures & algorithms": [
    {
      id: "dsa-1",
      skill: "Data Structures & Algorithms",
      question: "What is the worst-case time complexity of binary search on a sorted array of size n?",
      options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
      correctIndex: 1,
      explanation: "Binary search halves the remaining search space on every step, yielding O(log n) time complexity.",
    },
  ],
  "machine learning": [
    {
      id: "ml-1",
      skill: "Machine Learning",
      question: "Why do we split a dataset into training and test sets before evaluating a model?",
      options: [
        "To make training slower",
        "To measure how well the model generalizes to unseen data and detect overfitting",
        "To remove all labels",
        "To avoid feature scaling",
      ],
      correctIndex: 1,
      explanation: "Evaluating on unseen test data reveals whether the model learned generalizable patterns instead of memorizing training examples.",
    },
  ],
  "data analysis": [
    {
      id: "da-1",
      skill: "Data Analysis",
      question: "What is the first critical step before running statistical analysis on a raw dataset?",
      options: [
        "Deploying a dashboard immediately",
        "Data cleaning — inspecting missing values, duplicates, types, and outliers",
        "Deleting half the rows randomly",
        "Ignoring column units",
      ],
      correctIndex: 1,
      explanation: "Clean, validated data prevents misleading aggregations and flawed visual insights.",
    },
  ],
  docker: [
    {
      id: "docker-1",
      skill: "Docker",
      question: "What is the difference between a Docker image and a Docker container?",
      options: [
        "They are identical",
        "An image is an immutable blueprint; a container is a running instance of that image",
        "A container builds images",
        "Images only run on Windows",
      ],
      correctIndex: 1,
      explanation: "Docker images package code and dependencies; containers are isolated runtime instances created from images.",
    },
  ],
  linux: [
    {
      id: "linux-1",
      skill: "Linux",
      question: "Which Linux command changes file access permissions?",
      options: ["chmod", "mkdir", "grep", "pwd"],
      correctIndex: 0,
      explanation: "`chmod` modifies read, write, and execute permissions for owner, group, and others.",
    },
  ],
  "security fundamentals": [
    {
      id: "sec-1",
      skill: "Security Fundamentals",
      question: "Why should user passwords always be stored using a slow salted hashing algorithm like bcrypt?",
      options: [
        "So passwords can be decrypted and emailed back",
        "To protect credentials against rainbow-table and brute-force attacks if the database is compromised",
        "To reduce SQL query length",
        "To bypass HTTPS",
      ],
      correctIndex: 1,
      explanation: "One-way salted hashing with work factors makes offline cracking computationally infeasible.",
    },
  ],
  "cloud basics": [
    {
      id: "cloud-1",
      skill: "Cloud Basics",
      question: "What does the Principle of Least Privilege mean in cloud IAM?",
      options: [
        "Give every user admin access for convenience",
        "Grant each user or service only the minimum permissions required to perform its task",
        "Disable all authentication",
        "Share a single root key across the team",
      ],
      correctIndex: 1,
      explanation: "Least privilege limits blast radius if a credential or service account is ever compromised.",
    },
  ],
  "ui design basics": [
    {
      id: "ui-1",
      skill: "UI Design Basics",
      question: "Why is visual hierarchy important in interface design?",
      options: [
        "It forces every element to use the same font size",
        "It guides the user's attention to the most important information and actions first",
        "It removes whitespace",
        "It replaces usability testing",
      ],
      correctIndex: 1,
      explanation: "Clear scale, contrast, and spacing help users scan interfaces effortlessly and act with confidence.",
    },
  ],
};

const GENERAL_FALLBACK_QUESTIONS: QuizQuestionDto[] = [
  {
    id: "gen-1",
    skill: "Foundations",
    question: "What is the most effective way to retain a newly learned technical concept?",
    options: [
      "Only watching tutorials passively without coding",
      "Building a small hands-on exercise or mini-project applying the concept",
      "Memorizing syntax without understanding how it works",
      "Skipping documentation completely",
    ],
    correctIndex: 1,
    explanation: "Active recall through hands-on practice and small projects dramatically improves long-term retention.",
  },
  {
    id: "gen-2",
    skill: "Foundations",
    question: "When encountering an unfamiliar error while building a project, what is the best first step?",
    options: [
      "Read the error message and stack trace carefully, then consult official documentation",
      "Delete the entire project immediately",
      "Ignore the error and continue",
      "Copy random unverified snippets blindly",
    ],
    correctIndex: 0,
    explanation: "Reading error diagnostics and checking authoritative docs builds reliable debugging skills.",
  },
];

export function buildModuleQuizQuestions(skills: string[], milestoneTitle: string): QuizQuestionDto[] {
  const collected: QuizQuestionDto[] = [];
  const seen = new Set<string>();

  for (const rawSkill of skills) {
    const key = rawSkill.toLowerCase().trim();
    const direct = SKILL_QUIZ_BANK[key];
    if (direct) {
      for (const q of direct) {
        if (!seen.has(q.id)) {
          seen.add(q.id);
          collected.push(q);
        }
      }
      continue;
    }

    // Partial match if skill name has variants
    for (const [bankKey, questions] of Object.entries(SKILL_QUIZ_BANK)) {
      if (key.includes(bankKey) || bankKey.includes(key)) {
        for (const q of questions) {
          if (!seen.has(q.id)) {
            seen.add(q.id);
            collected.push(q);
          }
        }
      }
    }
  }

  // Also check milestone title keywords if still < 3 questions
  const titleLower = milestoneTitle.toLowerCase();
  if (collected.length < 3) {
    for (const [bankKey, questions] of Object.entries(SKILL_QUIZ_BANK)) {
      if (titleLower.includes(bankKey.split(" ")[0])) {
        for (const q of questions) {
          if (!seen.has(q.id)) {
            seen.add(q.id);
            collected.push(q);
          }
        }
      }
    }
  }

  // Ensure at least 3 questions
  for (const fallback of GENERAL_FALLBACK_QUESTIONS) {
    if (collected.length >= 4) break;
    if (!seen.has(fallback.id)) {
      seen.add(fallback.id);
      collected.push(fallback);
    }
  }

  return collected.slice(0, 4);
}

function scoreResourceForModule(
  resource: LearningResource,
  moduleSkills: string[],
  milestoneTitle: string,
  careerSlug: string | null,
): { score: number; reason: string } {
  const rSkills = asStringArray(resource.skills);
  const rCareers = asStringArray(resource.careerSlugs);
  const rKeywords = asStringArray(resource.moduleKeywords);
  const normalizedModuleSkills = moduleSkills.map((s) => s.toLowerCase());
  const titleLower = milestoneTitle.toLowerCase();

  let score = 0;
  const matchedSkills: string[] = [];

  for (const rs of rSkills) {
    const rsLower = rs.toLowerCase();
    if (
      normalizedModuleSkills.some(
        (ms) => ms === rsLower || ms.includes(rsLower) || rsLower.includes(ms),
      )
    ) {
      score += 50;
      matchedSkills.push(rs);
    }
  }

  for (const kw of rKeywords) {
    if (titleLower.includes(kw.toLowerCase())) {
      score += 20;
    }
  }

  if (careerSlug && rCareers.includes(careerSlug) && score > 0) {
    score += 15;
  }

  const reason =
    matchedSkills.length > 0
      ? `Directly covers ${matchedSkills.slice(0, 2).join(" & ")}`
      : `Aligned with ${milestoneTitle}`;

  return { score, reason };
}

function parseWatchedVideos(value: Prisma.JsonValue | null | undefined): Record<string, WatchedVideoRecord> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as unknown as Record<string, WatchedVideoRecord>;
}

function parseQuizResult(value: Prisma.JsonValue | null | undefined): QuizResultDto | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const obj = value as unknown as QuizResultDto;
  if (typeof obj.score !== "number" || typeof obj.total !== "number") return null;
  return obj;
}

export async function getModuleWorkspace(params: {
  userId: string;
  roadmapId: string;
  milestone: RoadmapMilestone;
  careerSlug: string | null;
}): Promise<ModuleWorkspaceDto> {
  const { userId, roadmapId, milestone, careerSlug } = params;
  const moduleSkills = asStringArray(milestone.skills);
  const topicTitles = asTopicTitles(milestone.topics);
  const assignments = asStringArray(milestone.assignments);

  const [allResources, progressRow] = await Promise.all([
    prisma.learningResource.findMany({ orderBy: { title: "asc" } }),
    prisma.milestoneLearningProgress.findUnique({
      where: { userId_milestoneId: { userId, milestoneId: milestone.id } },
    }),
  ]);

  // Separate & rank YouTube video tutorials strictly matched to this module
  const videoCandidates = allResources
    .filter((r) => Boolean(r.youtubeVideoId))
    .map((r) => ({
      resource: r,
      match: scoreResourceForModule(r, moduleSkills, milestone.title, careerSlug),
    }))
    .filter((x) => x.match.score > 0)
    .sort((a, b) => b.match.score - a.match.score);

  // Deduplicate by youtubeVideoId
  const seenVideoIds = new Set<string>();
  const videos: ModuleVideoResourceDto[] = [];
  for (const item of videoCandidates) {
    const vid = item.resource.youtubeVideoId!;
    if (seenVideoIds.has(vid)) continue;
    seenVideoIds.add(vid);
    videos.push({
      id: item.resource.id,
      slug: item.resource.slug,
      title: item.resource.title,
      youtubeVideoId: vid,
      youtubeUrl: item.resource.url,
      embedUrl: `https://www.youtube-nocookie.com/embed/${vid}?rel=0&modestbranding=1`,
      channelName: item.resource.channelName || item.resource.source,
      thumbnailUrl:
        item.resource.thumbnailUrl || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
      duration: item.resource.duration,
      language: item.resource.language,
      difficulty: item.resource.difficulty,
      description: item.resource.description,
      relevanceReason: item.match.reason,
      embeddable: item.resource.embeddable,
      verificationStatus: item.resource.verificationStatus,
      skills: asStringArray(item.resource.skills),
    });
    if (videos.length >= 4) break;
  }

  // Separate & rank documentation / tutorial / practice resources
  const docCandidates = allResources
    .filter((r) => !r.youtubeVideoId)
    .map((r) => ({
      resource: r,
      match: scoreResourceForModule(r, moduleSkills, milestone.title, careerSlug),
    }))
    .filter((x) => x.match.score > 0)
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, 6);

  const documentation: ModuleDocResourceDto[] = docCandidates.map(({ resource, match }) => ({
    id: resource.id,
    slug: resource.slug,
    title: resource.title,
    source: resource.source,
    category: resource.category,
    url: resource.url,
    description: resource.description,
    difficulty: resource.difficulty,
    language: resource.language,
    verificationStatus: resource.verificationStatus,
    relevanceReason: match.reason,
    skills: asStringArray(resource.skills),
  }));

  // Practical exercises & coding challenge
  const exercises: ModuleExerciseDto[] = assignments.map((text, idx) => ({
    id: `ex-${idx + 1}`,
    title: `Practical Exercise ${idx + 1}`,
    type: "exercise",
    description: text,
  }));

  if (milestone.miniProject) {
    exercises.push({
      id: "challenge-mini-project",
      title: "Module Coding Challenge / Mini-Project",
      type: "challenge",
      description: milestone.miniProject,
    });
  }

  const quizQuestions = buildModuleQuizQuestions(moduleSkills, milestone.title);

  // Persisted progress
  const watchedVideos = parseWatchedVideos(progressRow?.watchedVideos);
  const completedResourceIds = asStringArray(progressRow?.completedResourceIds);
  const completedExercises = asStringArray(progressRow?.completedExercises);
  const quizResult = parseQuizResult(progressRow?.quizResult);

  const videosWatchedCount = videos.filter((v) => watchedVideos[v.id]?.completed).length;
  const resourcesCompletedCount = documentation.filter((d) =>
    completedResourceIds.includes(d.id),
  ).length;
  const exercisesCompletedCount = exercises.filter((e) =>
    completedExercises.includes(e.id),
  ).length;
  const quizPassed = Boolean(quizResult?.passed);

  const totalUnits =
    videos.length + documentation.length + exercises.length + (quizQuestions.length > 0 ? 1 : 0);
  const completedUnits =
    videosWatchedCount +
    resourcesCompletedCount +
    exercisesCompletedCount +
    (quizPassed ? 1 : 0);
  const overallProgressPercent =
    totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0;

  const learningObjectives =
    topicTitles.length > 0
      ? topicTitles
      : moduleSkills.map((s) => `Build practical fluency in ${s}`);

  return {
    milestoneId: milestone.id,
    roadmapId,
    title: milestone.title,
    phaseTitle: milestone.phaseTitle,
    phaseOrder: milestone.phaseOrder,
    description:
      milestone.description ||
      `Focused module developing ${moduleSkills.join(", ")} with verified tutorials and practice.`,
    difficulty: inferDifficulty(milestone.phaseOrder),
    estimatedHours: milestone.estimatedHours,
    status: milestone.status,
    skills: moduleSkills,
    learningObjectives,
    completionCriteria: milestone.completionCriteria,
    videos,
    documentation,
    exercises,
    // Include correctIndex only if the student has already submitted the quiz
    quiz: quizQuestions.map((q) => ({
      id: q.id,
      question: q.question,
      options: q.options,
      explanation: q.explanation,
      skill: q.skill,
      ...(quizResult ? { correctIndex: q.correctIndex } : {}),
    })),
    progress: {
      watchedVideos,
      completedResourceIds,
      completedExercises,
      quizResult,
      summary: {
        videosWatchedCount,
        totalVideosCount: videos.length,
        resourcesCompletedCount,
        totalResourcesCount: documentation.length,
        exercisesCompletedCount,
        totalExercisesCount: exercises.length,
        quizPassed,
        overallProgressPercent,
      },
    },
  };
}

export async function updateModuleLearningProgress(params: {
  userId: string;
  roadmapId: string;
  milestone: RoadmapMilestone;
  careerSlug: string | null;
  videoProgress?: {
    resourceId: string;
    youtubeVideoId: string;
    progressPercent: number;
    completed?: boolean;
  };
  resourceToggle?: {
    resourceId: string;
    completed: boolean;
  };
  exerciseToggle?: {
    exerciseId: string;
    completed: boolean;
  };
  quizSubmission?: {
    answers: Record<string, number>;
  };
}): Promise<ModuleWorkspaceDto> {
  const { userId, milestone, videoProgress, resourceToggle, exerciseToggle, quizSubmission } = params;

  const existing = await prisma.milestoneLearningProgress.findUnique({
    where: { userId_milestoneId: { userId, milestoneId: milestone.id } },
  });

  const nextWatched = { ...parseWatchedVideos(existing?.watchedVideos) };
  const nextResources = new Set(asStringArray(existing?.completedResourceIds));
  const nextExercises = new Set(asStringArray(existing?.completedExercises));
  let nextQuizResult = parseQuizResult(existing?.quizResult);

  if (videoProgress) {
    const clampedPct = Math.max(0, Math.min(100, Math.round(videoProgress.progressPercent)));
    const prev = nextWatched[videoProgress.resourceId];
    // Only mark watched when reasonable viewing progress (>= 75%) or explicitly marked complete
    const isCompleted =
      videoProgress.completed !== undefined
        ? videoProgress.completed
        : Boolean(prev?.completed) || clampedPct >= 75;

    nextWatched[videoProgress.resourceId] = {
      resourceId: videoProgress.resourceId,
      youtubeVideoId: videoProgress.youtubeVideoId,
      progressPercent: isCompleted ? 100 : Math.max(prev?.progressPercent ?? 0, clampedPct),
      completed: isCompleted,
      updatedAt: new Date().toISOString(),
    };
  }

  if (resourceToggle) {
    if (resourceToggle.completed) {
      nextResources.add(resourceToggle.resourceId);
    } else {
      nextResources.delete(resourceToggle.resourceId);
    }
  }

  if (exerciseToggle) {
    if (exerciseToggle.completed) {
      nextExercises.add(exerciseToggle.exerciseId);
    } else {
      nextExercises.delete(exerciseToggle.exerciseId);
    }
  }

  if (quizSubmission) {
    const questions = buildModuleQuizQuestions(asStringArray(milestone.skills), milestone.title);
    let score = 0;
    for (const q of questions) {
      if (quizSubmission.answers[q.id] === q.correctIndex) {
        score += 1;
      }
    }
    const total = questions.length;
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
    nextQuizResult = {
      score,
      total,
      percentage,
      passed: percentage >= 70,
      answers: quizSubmission.answers,
      completedAt: new Date().toISOString(),
    };
  }

  await prisma.milestoneLearningProgress.upsert({
    where: { userId_milestoneId: { userId, milestoneId: milestone.id } },
    create: {
      userId,
      milestoneId: milestone.id,
      watchedVideos: nextWatched as unknown as Prisma.InputJsonValue,
      completedResourceIds: Array.from(nextResources) as unknown as Prisma.InputJsonValue,
      completedExercises: Array.from(nextExercises) as unknown as Prisma.InputJsonValue,
      quizResult: nextQuizResult
        ? (nextQuizResult as unknown as Prisma.InputJsonValue)
        : Prisma.JsonNull,
    },
    update: {
      watchedVideos: nextWatched as unknown as Prisma.InputJsonValue,
      completedResourceIds: Array.from(nextResources) as unknown as Prisma.InputJsonValue,
      completedExercises: Array.from(nextExercises) as unknown as Prisma.InputJsonValue,
      quizResult: nextQuizResult
        ? (nextQuizResult as unknown as Prisma.InputJsonValue)
        : Prisma.JsonNull,
    },
  });

  // Note: We intentionally do NOT auto-mark the entire milestone COMPLETED just from watching a video.
  // If milestone is still NOT_STARTED and the student actively completed something, mark IN_PROGRESS.
  const hasAnyProgress =
    Object.values(nextWatched).some((v) => v.completed || v.progressPercent > 0) ||
    nextResources.size > 0 ||
    nextExercises.size > 0 ||
    Boolean(nextQuizResult);

  if (hasAnyProgress && milestone.status === "NOT_STARTED") {
    await prisma.roadmapMilestone.update({
      where: { id: milestone.id },
      data: { status: "IN_PROGRESS" },
    });
    milestone.status = "IN_PROGRESS";
  }

  return getModuleWorkspace(params);
}
