export type CareerDomain =
  | "Software Development"
  | "Data Science and AI"
  | "Cybersecurity"
  | "Cloud and DevOps"
  | "UI/UX and Product Design"
  | "Business and Product Analysis";

export interface CareerCatalogueItem {
  slug: string;
  title: string;
  domain: CareerDomain;
  description: string;
  responsibilities: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  typicalRoles: string[];
  learningFocus: string[];
  /** Ideal profile weights used by the deterministic recommendation engine */
  scoringProfile: {
    domainKey: string;
    interestTags: string[];
    workStyleTags: string[];
    problemSolvingTags: string[];
    learningTags: string[];
  };
}

export const CAREER_DOMAINS: readonly CareerDomain[] = [
  "Software Development",
  "Data Science and AI",
  "Cybersecurity",
  "Cloud and DevOps",
  "UI/UX and Product Design",
  "Business and Product Analysis",
] as const;

export const CAREER_CATALOGUE: readonly CareerCatalogueItem[] = [
  {
    slug: "full-stack-developer",
    title: "Full Stack Developer",
    domain: "Software Development",
    description:
      "Builds complete web applications from responsive user interfaces to server-side APIs and relational databases.",
    responsibilities: [
      "Design and build responsive frontend interfaces and reusable UI components",
      "Develop RESTful APIs, business logic, and authentication flows",
      "Model relational databases and optimize queries",
      "Collaborate across product, design, and deployment workflows",
    ],
    requiredSkills: ["JavaScript/TypeScript", "HTML & CSS", "React", "Node.js", "SQL", "Git"],
    preferredSkills: ["REST APIs", "Docker", "Testing", "Cloud Basics"],
    typicalRoles: [
      "Junior Full Stack Developer",
      "Web Application Developer",
      "Product Engineer",
    ],
    learningFocus: [
      "Modern TypeScript across frontend and backend",
      "Component architecture and state management",
      "Relational database modeling and API security",
      "End-to-end deployment and debugging",
    ],
    scoringProfile: {
      domainKey: "software-development",
      interestTags: ["building-apps", "end-to-end", "visual-interfaces", "apis-systems"],
      workStyleTags: ["collaborative", "product-focused", "builder"],
      problemSolvingTags: ["practical-building", "debugging", "systems-thinking"],
      learningTags: ["project-based", "hands-on"],
    },
  },
  {
    slug: "frontend-developer",
    title: "Frontend Developer",
    domain: "Software Development",
    description:
      "Specializes in crafting fast, accessible, and interactive user interfaces that bring product designs to life in the browser.",
    responsibilities: [
      "Translate UI/UX designs into accessible, responsive web interfaces",
      "Manage client-side state, routing, and API integration",
      "Optimize page rendering performance and cross-browser compatibility",
      "Partner closely with designers to refine interactions and usability",
    ],
    requiredSkills: ["HTML & CSS", "JavaScript/TypeScript", "React", "Responsive Design", "Git"],
    preferredSkills: ["Accessibility", "UI Design Basics", "Testing", "State Management"],
    typicalRoles: [
      "Frontend Developer",
      "UI Engineer",
      "React Developer",
    ],
    learningFocus: [
      "Semantic HTML, modern CSS layouts, and accessibility",
      "TypeScript and React component patterns",
      "Frontend performance, testing, and API integration",
    ],
    scoringProfile: {
      domainKey: "software-development",
      interestTags: ["visual-interfaces", "building-apps", "user-experience"],
      workStyleTags: ["creative", "collaborative", "detail-oriented"],
      problemSolvingTags: ["visual-thinking", "practical-building"],
      learningTags: ["project-based", "visual-learning"],
    },
  },
  {
    slug: "backend-developer",
    title: "Backend Developer",
    domain: "Software Development",
    description:
      "Designs and maintains server-side systems, APIs, databases, and authentication layers that power reliable software products.",
    responsibilities: [
      "Build scalable APIs, services, and data pipelines",
      "Design database schemas, indexes, and transactional workflows",
      "Implement authentication, authorization, and input validation",
      "Monitor service reliability, latency, and error handling",
    ],
    requiredSkills: ["Node.js", "SQL", "REST APIs", "JavaScript/TypeScript", "Git"],
    preferredSkills: ["Python", "Docker", "System Design", "Linux"],
    typicalRoles: [
      "Backend Developer",
      "API Engineer",
      "Server-Side Software Engineer",
    ],
    learningFocus: [
      "API architecture, validation, and authentication security",
      "Relational database design, indexing, and query optimization",
      "Concurrency, caching, and fault-tolerant service design",
    ],
    scoringProfile: {
      domainKey: "software-development",
      interestTags: ["apis-systems", "databases-logic", "building-apps"],
      workStyleTags: ["analytical", "structured", "independent"],
      problemSolvingTags: ["systems-thinking", "debugging", "algorithmic"],
      learningTags: ["documentation", "hands-on"],
    },
  },
  {
    slug: "software-engineer",
    title: "Software Engineer",
    domain: "Software Development",
    description:
      "Applies computer science fundamentals and engineering practices to design, test, and maintain complex software systems.",
    responsibilities: [
      "Architect modular, maintainable software components",
      "Solve algorithmic, performance, and reliability challenges",
      "Write automated unit and integration tests and perform code reviews",
      "Collaborate with cross-functional teams across the software lifecycle",
    ],
    requiredSkills: ["Data Structures & Algorithms", "JavaScript/TypeScript", "Git", "SQL", "System Design"],
    preferredSkills: ["Python", "Testing", "Linux", "Cloud Basics"],
    typicalRoles: [
      "Software Development Engineer (SDE)",
      "Associate Software Engineer",
      "Application Engineer",
    ],
    learningFocus: [
      "Core data structures, algorithms, and complexity analysis",
      "Clean architecture, testing, and maintainable codebases",
      "Distributed systems fundamentals and version control workflows",
    ],
    scoringProfile: {
      domainKey: "software-development",
      interestTags: ["apis-systems", "building-apps", "end-to-end"],
      workStyleTags: ["structured", "analytical", "collaborative"],
      problemSolvingTags: ["algorithmic", "systems-thinking", "debugging"],
      learningTags: ["structured-courses", "project-based"],
    },
  },
  {
    slug: "data-analyst",
    title: "Data Analyst",
    domain: "Data Science and AI",
    description:
      "Transforms raw datasets into clear insights, dashboards, and recommendations that guide business and product decisions.",
    responsibilities: [
      "Clean, query, and join structured datasets using SQL and spreadsheets",
      "Identify trends, anomalies, and KPI movements across business metrics",
      "Build clear visual dashboards and executive summaries",
      "Communicate data-backed recommendations to stakeholders",
    ],
    requiredSkills: ["SQL", "Data Analysis", "Statistics", "Data Visualization", "Spreadsheets"],
    preferredSkills: ["Python", "Business Communication", "Product Thinking"],
    typicalRoles: [
      "Junior Data Analyst",
      "Business Intelligence Analyst",
      "Reporting Analyst",
    ],
    learningFocus: [
      "SQL querying, aggregations, and window functions",
      "Exploratory data analysis and descriptive statistics",
      "Dashboard design and storytelling with data",
    ],
    scoringProfile: {
      domainKey: "data-science-ai",
      interestTags: ["data-insights", "business-strategy", "research-experiments"],
      workStyleTags: ["analytical", "structured", "communicative"],
      problemSolvingTags: ["data-driven", "investigative"],
      learningTags: ["structured-courses", "visual-learning"],
    },
  },
  {
    slug: "data-scientist",
    title: "Data Scientist",
    domain: "Data Science and AI",
    description:
      "Combines statistics, programming, and machine learning to build predictive models and uncover deeper patterns in complex data.",
    responsibilities: [
      "Formulate hypotheses and design statistical experiments",
      "Engineer features and train predictive machine learning models",
      "Evaluate model accuracy, bias, and real-world impact",
      "Translate analytical findings into actionable product strategies",
    ],
    requiredSkills: ["Python", "Statistics", "Machine Learning", "SQL", "Data Analysis"],
    preferredSkills: ["Data Visualization", "Linear Algebra", "Experimentation"],
    typicalRoles: [
      "Associate Data Scientist",
      "Applied Data Scientist",
      "Quantitative Analyst",
    ],
    learningFocus: [
      "Probability, statistical inference, and experimental design",
      "Python data stack (NumPy, Pandas, Scikit-learn)",
      "Model evaluation, feature engineering, and communicating trade-offs",
    ],
    scoringProfile: {
      domainKey: "data-science-ai",
      interestTags: ["data-insights", "research-experiments", "ai-models"],
      workStyleTags: ["analytical", "research-oriented", "independent"],
      problemSolvingTags: ["data-driven", "mathematical", "investigative"],
      learningTags: ["structured-courses", "documentation"],
    },
  },
  {
    slug: "ai-ml-engineer",
    title: "AI/ML Engineer",
    domain: "Data Science and AI",
    description:
      "Engineers, fine-tunes, and deploys machine learning and generative AI systems into reliable production applications.",
    responsibilities: [
      "Build and evaluate ML models and LLM-powered application workflows",
      "Design data preprocessing, evaluation harnesses, and inference APIs",
      "Optimize model latency, cost, and output reliability",
      "Collaborate with software and cloud engineers to ship AI features",
    ],
    requiredSkills: ["Python", "Machine Learning", "Deep Learning", "Data Structures & Algorithms", "REST APIs"],
    preferredSkills: ["Statistics", "Docker", "Cloud Basics", "SQL"],
    typicalRoles: [
      "Machine Learning Engineer",
      "AI Application Engineer",
      "NLP / LLM Engineer",
    ],
    learningFocus: [
      "Supervised learning, neural networks, and modern LLM tooling",
      "Production Python engineering and model serving APIs",
      "Evaluation metrics, prompt engineering, and MLOps fundamentals",
    ],
    scoringProfile: {
      domainKey: "data-science-ai",
      interestTags: ["ai-models", "research-experiments", "apis-systems"],
      workStyleTags: ["analytical", "research-oriented", "builder"],
      problemSolvingTags: ["mathematical", "algorithmic", "systems-thinking"],
      learningTags: ["hands-on", "project-based"],
    },
  },
  {
    slug: "cloud-engineer",
    title: "Cloud Engineer",
    domain: "Cloud and DevOps",
    description:
      "Architects, provisions, and secures cloud infrastructure so applications run reliably and scale efficiently.",
    responsibilities: [
      "Configure cloud networking, compute, storage, and IAM policies",
      "Automate infrastructure provisioning using Infrastructure as Code",
      "Monitor uptime, resource utilization, and cloud cost hygiene",
      "Support secure deployments and disaster recovery planning",
    ],
    requiredSkills: ["Cloud Basics", "Linux", "Networking", "Security Fundamentals", "Git"],
    preferredSkills: ["Docker", "CI/CD", "Python", "System Design"],
    typicalRoles: [
      "Junior Cloud Engineer",
      "Cloud Infrastructure Engineer",
      "Cloud Support Associate",
    ],
    learningFocus: [
      "Core cloud services (compute, VPC networking, IAM, storage)",
      "Linux administration and shell scripting",
      "Infrastructure as Code and cloud security best practices",
    ],
    scoringProfile: {
      domainKey: "cloud-devops",
      interestTags: ["cloud-infrastructure", "apis-systems", "security-defense"],
      workStyleTags: ["structured", "reliable", "independent"],
      problemSolvingTags: ["systems-thinking", "debugging"],
      learningTags: ["hands-on", "documentation"],
    },
  },
  {
    slug: "devops-engineer",
    title: "DevOps Engineer",
    domain: "Cloud and DevOps",
    description:
      "Streamlines software delivery by automating CI/CD pipelines, container orchestration, observability, and release workflows.",
    responsibilities: [
      "Build automated CI/CD pipelines for testing and zero-downtime releases",
      "Containerize applications and manage deployment environments",
      "Set up logging, metrics, and alerting for production services",
      "Bridge development and operations to improve release velocity",
    ],
    requiredSkills: ["Linux", "Docker", "CI/CD", "Git", "Cloud Basics"],
    preferredSkills: ["Networking", "Python", "Security Fundamentals", "System Design"],
    typicalRoles: [
      "DevOps Engineer",
      "Site Reliability Engineer (SRE)",
      "Build & Release Engineer",
    ],
    learningFocus: [
      "Linux, shell scripting, and containerization with Docker",
      "CI/CD pipelines, automated testing, and deployment strategies",
      "Observability, monitoring, and container orchestration fundamentals",
    ],
    scoringProfile: {
      domainKey: "cloud-devops",
      interestTags: ["cloud-infrastructure", "automation-tooling", "apis-systems"],
      workStyleTags: ["structured", "collaborative", "reliable"],
      problemSolvingTags: ["systems-thinking", "debugging", "practical-building"],
      learningTags: ["hands-on", "project-based"],
    },
  },
  {
    slug: "cybersecurity-analyst",
    title: "Cybersecurity Analyst",
    domain: "Cybersecurity",
    description:
      "Protects systems, networks, and user data by identifying vulnerabilities, monitoring threats, and enforcing security controls.",
    responsibilities: [
      "Monitor security alerts and investigate suspicious activity",
      "Conduct vulnerability assessments and review access controls",
      "Document incident response procedures and security posture findings",
      "Advise engineering teams on secure configuration and threat mitigation",
    ],
    requiredSkills: ["Security Fundamentals", "Networking", "Linux", "Risk Analysis"],
    preferredSkills: ["Python", "Cloud Basics", "SQL", "System Design"],
    typicalRoles: [
      "SOC Analyst",
      "Junior Cybersecurity Analyst",
      "Information Security Associate",
    ],
    learningFocus: [
      "TCP/IP networking, HTTP security, and Linux internals",
      "OWASP vulnerabilities, authentication security, and log analysis",
      "Incident response workflows and threat modeling basics",
    ],
    scoringProfile: {
      domainKey: "cybersecurity",
      interestTags: ["security-defense", "cloud-infrastructure", "databases-logic"],
      workStyleTags: ["investigative", "detail-oriented", "structured"],
      problemSolvingTags: ["investigative", "debugging", "systems-thinking"],
      learningTags: ["hands-on", "documentation"],
    },
  },
  {
    slug: "ui-ux-designer",
    title: "UI/UX Designer",
    domain: "UI/UX and Product Design",
    description:
      "Researches user needs and designs intuitive, accessible, and visually cohesive digital product experiences.",
    responsibilities: [
      "Conduct user interviews, journey mapping, and usability testing",
      "Create wireframes, interactive prototypes, and design systems",
      "Ensure visual hierarchy, typography, and accessibility standards",
      "Collaborate with product managers and frontend engineers during delivery",
    ],
    requiredSkills: ["UI Design Basics", "UX Research", "Wireframing & Prototyping", "Accessibility"],
    preferredSkills: ["HTML & CSS", "Product Thinking", "Business Communication"],
    typicalRoles: [
      "UI/UX Designer",
      "Product Designer",
      "Interaction Designer",
    ],
    learningFocus: [
      "User research methods, information architecture, and usability testing",
      "Component-based design systems and prototyping tools (e.g., Figma)",
      "Visual hierarchy, typography, and WCAG accessibility fundamentals",
    ],
    scoringProfile: {
      domainKey: "ui-ux-design",
      interestTags: ["user-experience", "visual-interfaces", "product-strategy"],
      workStyleTags: ["creative", "collaborative", "empathetic"],
      problemSolvingTags: ["visual-thinking", "user-centered"],
      learningTags: ["visual-learning", "project-based"],
    },
  },
  {
    slug: "product-analyst",
    title: "Product Analyst",
    domain: "Business and Product Analysis",
    description:
      "Bridges user behavior data and product strategy to help teams prioritize features, measure adoption, and improve outcomes.",
    responsibilities: [
      "Define product KPIs, conversion funnels, and retention metrics",
      "Analyze A/B tests and feature adoption using SQL and analytics tools",
      "Partner with product managers, designers, and engineers on roadmap decisions",
      "Present clear trade-offs and opportunity sizing to leadership",
    ],
    requiredSkills: ["Product Thinking", "Data Analysis", "SQL", "Business Communication"],
    preferredSkills: ["Data Visualization", "Statistics", "UX Research", "Spreadsheets"],
    typicalRoles: [
      "Product Analyst",
      "Business Analyst",
      "Associate Product Manager",
    ],
    learningFocus: [
      "Product metrics (activation, retention, funnels) and A/B test evaluation",
      "SQL for product analytics and cohort analysis",
      "Stakeholder communication and structured problem framing",
    ],
    scoringProfile: {
      domainKey: "business-product-analysis",
      interestTags: ["business-strategy", "product-strategy", "data-insights", "user-experience"],
      workStyleTags: ["communicative", "collaborative", "analytical"],
      problemSolvingTags: ["data-driven", "user-centered"],
      learningTags: ["structured-courses", "visual-learning"],
    },
  },
];
