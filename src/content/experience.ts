/** Pixel art drawn for a role; see components/experience/pixelEmblems.ts. */
export type ExperienceEmblem =
  | "monitor"
  | "chalkboard"
  | "calendar"
  | "star"
  | "antenna"
  | "chart";

/**
 * One win, printed as a terminal line. Roles without a number show "[ok]".
 */
export interface ExperienceHighlight {
  /** A headline number that counts up, e.g. "3x" or "100+". */
  figure?: string;
  title: string;
}

/**
 * One level on the experience journey. Kept short on purpose: the section is
 * a visual overview, and projects carry the long-form writing.
 */
export interface ExperiencePathItem {
  emblem: ExperienceEmblem;
  /** A role that has not started: shown as a locked, loading level. */
  isUpcoming?: boolean;
  /** Names the level's terminal log; defaults to the organization's first word. */
  logName?: string;
  highlights: readonly ExperienceHighlight[];
  organization: string;
  period: string;
  role: string;
  tags: readonly string[];
}

/**
 * Roles in chronological order; each one is the next level.
 */
export const EXPERIENCE_PATH: readonly ExperiencePathItem[] = [
  {
    emblem: "monitor",
    organization: "Nevada Help Desk",
    period: "Summer 2022",
    role: "Frontend Intern",
    highlights: [
      { title: "Shipped church websites" },
      { title: "Explored Swift and mobile" },
    ],
    tags: ["Swift", "HTML/CSS/JS", "WordPress"],
  },
  {
    emblem: "chalkboard",
    organization: "UNLV Academic Success Center",
    period: "2024 – 2025",
    role: "Computer Science Tutor",
    highlights: [
      { title: "Made hard ideas approachable" },
      { title: "Taught C++, DSA, and automata" },
    ],
    tags: ["C++", "Data structures", "Algorithms"],
  },
  {
    emblem: "calendar",
    organization: "Bit2Byte · for CRJ Services LLC",
    period: "Nov 2025 – Present",
    role: "Lead Full-Stack Developer",
    highlights: [
      { title: "Co-founded the Bit2Byte club" },
      { figure: "5+", title: "Developers led" },
      { title: "Shipped CRJ's online booking" },
    ],
    tags: ["Full-stack", "Team lead", "Client delivery"],
  },
  {
    emblem: "star",
    organization: "STARS Solution LLC",
    period: "Nov 2025 – Jun 2026",
    role: "Software Engineer Intern",
    highlights: [
      { figure: "3x", title: "Faster institution search" },
      { title: "Led ZenithAI, the core agent" },
    ],
    tags: ["Spring Boot", "FastAPI", "RabbitMQ", "Redis", "AWS"],
  },
  {
    emblem: "antenna",
    organization: "JT4, LLC · Telemetry Team",
    period: "May 2026 – Present",
    role: "Software / Systems Engineering Intern",
    highlights: [
      { title: "Built a C++23 telemetry simulator" },
      { figure: "100+", title: "Channels made visible" },
    ],
    tags: ["C++", "PySide6", "IRIG-106"],
  },
  {
    emblem: "chart",
    isUpcoming: true,
    logName: "wolverine",
    organization: "Wolverine Trading · Chicago, IL",
    period: "Summer 2027",
    role: "Software Engineer",
    highlights: [{ title: "High-performance modern C++ development" }],
    tags: [],
  },
] as const;
