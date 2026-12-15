export type ProjectStatus =
  | "In Development"
  | "Finished"
  | "Archived"
  | "1st Place";

export interface ProjectLink {
  href: string;
  includeOnCard: boolean;
  includeInReadMore?: boolean;
  label: string;
}

export interface Project {
  id: string;
  image: string;
  embedUrl?: string;
  title: string;
  description: string;
  details: string;
  tags: readonly string[];
  status: ProjectStatus;
  links: readonly ProjectLink[];
}

export const PERSONAL_PROJECTS: readonly Project[] = [
  {
    id: "p1",
    image: "/media/portrn.mp4",
    title: "PortRN",
    description:
      "A social platform for showcasing, generating, and connecting external portfolios.",
    details:
      "PortRN is a social space where people can showcase their work and discover other portfolios. Users can generate a portfolio directly from their information or connect an existing external portfolio, giving creators one place to build a presence and share it with others.",
    tags: [
      "Next.js",
      "TailwindCSS",
      "Java",
      "Spring Boot",
      "Docker",
      "AWS",
    ],
    status: "Finished",
    links: [
      {
        label: "Live site",
        href: "https://www.portrn.com",
        includeOnCard: true,
      },
      {
        label: "How it works",
        href: "https://www.portrn.com/docs/how-it-works",
        includeOnCard: false,
      },
      {
        label: "GitHub repository",
        href: "https://github.com/randyp2/website-generator",
        includeOnCard: true,
        includeInReadMore: false,
      },
    ],
  },
  {
    id: "p2",
    image: "/media/dsa_prev.mp4",
    title: "DSA Visualizer",
    description:
      "A WinForms app for exploring linked lists and sorting algorithms step by step.",
    details:
      "I was introduced to C# and Windows Forms in EGG 202 during my sophomore year. I was taking Data Structures and Algorithms that same semester, so I built a desktop app to see how the structures and algorithms we covered in class worked step by step.",
    tags: ["C#", "WinForms", ".NET Framework"],
    status: "Finished",
    links: [
      {
        label: "GitHub repository",
        href: "https://github.com/randyp2/DSA_Visualizer",
        includeOnCard: true,
        includeInReadMore: false,
      },
    ],
  },
  {
    id: "p3",
    image: "/media/conway_prev.mp4",
    title: "Conway's Game of Life",
    description:
      "A small cellular automaton simulation built with C++20 and Raylib.",
    details:
      "I built this as a quick C++ project to watch Conway's rules play out on a 30×30 grid. The simulation starts from a preset pattern, and Space pauses or resumes it.",
    tags: ["C++20", "Raylib"],
    status: "Finished",
    links: [
      {
        label: "GitHub repository",
        href: "https://github.com/randyp2/conways-game-of-life-cpp",
        includeOnCard: true,
        includeInReadMore: false,
      },
    ],
  },
  {
    id: "p4",
    image:
      "https://img.youtube.com/vi/wKgFKEe0dm4/maxresdefault.jpg",
    embedUrl:
      "https://www.youtube.com/embed/wKgFKEe0dm4?si=-lQRzIRb-l__CkSB",
    title: "HotelGuard",
    description:
      "Our first-place project from RebelHacks 2026, built to help hotel teams identify potential trafficking risks.",
    details:
      "HotelGuard was a prototype to help hotel security teams review possible signs of human trafficking. I built the Python pipeline that batches video frames for Gemini and the Three.js heat map that lets staff inspect alerts by floor and room.",
    tags: [
      "Computer Vision",
      "Gemini",
      "3D Visualization",
      "Risk Scoring",
    ],
    status: "1st Place",
    links: [
      {
        label: "View on Devpost",
        href: "https://devpost.com/software/hotel-guard",
        includeOnCard: true,
      },
    ],
  },
  {
    id: "p5",
    image: "/media/trafficcontrol-demo.mp4",
    title: "TrafficControl",
    description:
      "A config-driven UDP and TCP traffic generator that holds 200k payloads/s with a live terminal dashboard.",
    details:
      "I built TrafficControl to exercise systems before real clients and production traffic exist. A YAML scenario runs multiple UDP and TCP streams and schedules rate changes, latency, seeded loss, pauses, and stops. I wanted to know how close a sender could stay to its target rate, and what got in the way when it couldn't.",
    tags: ["Go", "UDP", "TCP", "Bubble Tea"],
    status: "In Development",
    links: [
      {
        label: "GitHub repository",
        href: "https://github.com/randyp2/TrafficControl",
        includeOnCard: true,
        includeInReadMore: false,
      },
    ],
  },
];

export const WORK_PROJECTS: readonly Project[] = [
  {
    id: "w1",
    image: "/media/crj_prev.mp4",
    title: "CRJ Website",
    description:
      "A new website and online consultation booking for CRJ Services, a local accounting business.",
    details:
      "I was the lead developer on the Bit2Byte team that built CRJ Services' website and online booking flow. It was one of my first projects where I worked with a team to deliver software for a real client.",
    tags: ["Next.js", "Supabase", "Vercel"],
    status: "Finished",
    links: [
      {
        label: "Project preview",
        href: "https://example.com",
        includeOnCard: true,
      },
    ],
  },
];

export const LEARNING_PROJECTS: readonly Project[] = [
  {
    id: "l1",
    image: "/media/chess-knight.png",
    title: "Chess",
    description:
      "A C++20 chess engine in development with magic bitboard move generation and an SFML board.",
    details:
      "I started this project to learn how a chess engine represents a position and generates moves from it. The SFML board gave me a way to play through those decisions, and I kept coming back to the same problem. How much work does the engine have to repeat every time it looks at a position?",
    tags: ["C++20", "CMake", "SFML"],
    status: "In Development",
    links: [
      {
        label: "GitHub repository",
        href: "https://github.com/randyp2/chess",
        includeOnCard: true,
        includeInReadMore: false,
      },
    ],
  },
];

/** A project as shown in the desktop showcase. */
export interface ShowcaseProject {
  project: Project;
  /** URL-safe id used in `#/projects/<slug>` deep links. */
  slug: string;
  /** Featured projects get larger screens in the showcase. */
  isFeatured: boolean;
}

const toSlug = (title: string): string =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const ALL_PROJECTS: readonly Project[] = [
  ...PERSONAL_PROJECTS,
  ...WORK_PROJECTS,
  ...LEARNING_PROJECTS,
];

/** Showcase order by impact rather than category. */
const SHOWCASE_ORDER: readonly { id: string; isFeatured: boolean }[] = [
  { id: "p1", isFeatured: true }, // PortRN
  { id: "l1", isFeatured: true }, // Chess
  { id: "p5", isFeatured: true }, // TrafficControl
  { id: "p4", isFeatured: true }, // HotelGuard, 1st place
  { id: "w1", isFeatured: false }, // CRJ Website
  { id: "p2", isFeatured: false }, // DSA Visualizer
  { id: "p3", isFeatured: false }, // Conway's Game of Life
];

export const SHOWCASE_PROJECTS: readonly ShowcaseProject[] = SHOWCASE_ORDER.map(
  ({ id, isFeatured }) => {
    const project = ALL_PROJECTS.find((candidate) => candidate.id === id);
    if (!project) throw new Error(`Showcase references unknown project "${id}"`);
    return { project, slug: toSlug(project.title), isFeatured };
  },
);
