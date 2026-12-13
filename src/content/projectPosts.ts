/**
 * Long-form write-ups shown in the project article view.
 *
 * Each post renders after the project's `details` (its intro), as a list of
 * typed blocks. Block reference:
 *
 *   { type: "heading", text: "What I built" }
 *   { type: "paragraph", text: "..." }
 *   { type: "list", items: ["...", "..."] }
 *   { type: "image", src: "/media/x.png", alt: "Describe the image", caption: "Optional" }
 *   { type: "video", src: "/media/x.mp4", caption: "Optional" }
 *   { type: "code", language: "ts", code: "const x = 1;", caption: "Optional" }
 *   { type: "quote", text: "...", attribution: "Optional" }
 *   { type: "draft", prompt: "What to write here" }
 *
 * `draft` blocks are writing prompts: visible in `pnpm dev`, never rendered
 * in production builds, so unfinished sections never show on the live site.
 */

export type PostBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; items: readonly string[] }
  | { type: "image"; src: string; alt: string; caption?: string }
  | { type: "video"; src: string; caption?: string }
  | { type: "code"; language: string; code: string; caption?: string }
  | { type: "quote"; text: string; attribution?: string }
  | { type: "draft"; prompt: string };

/** Month is 1-12; omit it when only the year is known. */
export interface PostDate {
  year: number;
  month?: number;
}

export interface ProjectPost {
  date?: PostDate;
  body: readonly PostBlock[];
}

/** Section prompts every post starts from until real writing replaces them. */
const STARTER_PROMPTS: readonly PostBlock[] = [
  { type: "draft", prompt: "The problem: what were you solving, and for whom?" },
  { type: "draft", prompt: "What I built: the key pieces and how they fit together. Add a screenshot or clip." },
  { type: "draft", prompt: "Hardest part: one challenge and how you got through it. A code snippet works well here." },
  { type: "draft", prompt: "What I learned: what you would do differently next time." },
];

/** Keyed by project id (see projects.ts). */
export const PROJECT_POSTS: Readonly<Record<string, ProjectPost>> = {
  p1: {
    body: [
      {
        type: "paragraph",
        text: "I launched PortRN to a beta with 50+ users. Generating a portfolio took 7–10 minutes, so I split the work into section jobs and ran them concurrently with RabbitMQ. That brought a full run down to 4–5 minutes and let users review sections as they finished.",
      },
      { type: "heading", text: "One request had to do everything" },
      {
        type: "paragraph",
        text: "I kept the first version of PortRN simple. One API request took the user's inputs, called the model, and returned a finished portfolio. If the request timed out, the browser had no reliable way to pick up where it left off.",
      },
      { type: "heading", text: "Running sections in parallel" },
      {
        type: "paragraph",
        text: "My favorite part was figuring out what actually had to happen in order. Each portfolio needed one theme and section plan so the pages would feel like they belonged together. Once that plan was ready, the sections could run independently.",
      },
      {
        type: "paragraph",
        text: "The Spring API returns a job ID right away. An orchestration worker makes the plan, then publishes one RabbitMQ message per section. Up to ten consumers generate and validate sections concurrently. The browser can show completed sections as they appear in Redis, and a final worker saves the finished portfolio and its version to PostgreSQL.",
      },
      {
        type: "image",
        src: "/media/portrn-generation-architecture.svg",
        alt: "PortRN generation pipeline showing RabbitMQ distributing sections to concurrent workers, Redis tracking progress, and PostgreSQL storing the finished portfolio.",
        caption: "Target deployment for PortRN generation. The queues and data flow are in use today, with the API and workers running in a single Spring application.",
      },
      { type: "heading", text: "Where the time went" },
      {
        type: "paragraph",
        text: "The job ID also made progress recoverable. After a refresh, the browser could resume checking the same job and show the sections that had already finished.",
      },
      {
        type: "paragraph",
        text: "I kept coming back to how much time each stage spent waiting and what happened when one section took longer than the rest. That is what drew me toward low-latency systems and quant development. I want to get better at measuring end-to-end latency and finding where the slowest requests spend their time under load.",
      },
    ],
  },
  p4: {
    date: { year: 2026 },
    body: [
      { type: "heading", text: "The prompt was just Las Vegas" },
      {
        type: "paragraph",
        text: "RebelHacks gave us the theme ‘Las Vegas.’ Pretty vague, lol. We started by asking what problems casino hotels in our city were already dealing with. Human trafficking can happen in hotels, and Las Vegas casino properties had faced lawsuits over allegations of trafficking on site.",
      },
      {
        type: "paragraph",
        text: "That was the idea behind HotelGuard. We wanted to help prevent trafficking by bringing possible warning signs to security sooner, with enough context for staff to decide how to respond. For hotels, earlier review could also reduce the risk of costly lawsuits over missed warning signs.",
      },
      { type: "heading", text: "From a video clip to a room alert" },
      {
        type: "paragraph",
        text: "I built the Python pipeline that took a short window of footage flagged by our YOLOv8 tracker, sampled frames, and sent them in batches for Gemini to analyze. The app combined the frame analyses into a clip summary and showed keyframes that security could review.",
      },
      {
        type: "paragraph",
        text: "I also built the hotel view in Three.js. Staff could select a floor, see room risk scores as a heat map, and open a room for more detail.",
      },
      {
        type: "image",
        src: "/media/hotelguard-video-pipeline.svg",
        alt: "HotelGuard video pipeline with the Python uploader and Three.js room view highlighted. YOLOv8 flags a clip, Gemini analyzes its frames, and Supabase stores the results for staff review.",
        caption: "Frame analyses are saved as batches arrive. After the last batch, the app gathers those results to produce a clip summary.",
      },
      { type: "heading", text: "Keeping the clip together" },
      {
        type: "paragraph",
        text: "The hardest part was keeping enough context once the footage was split across requests. Each frame carried a timestamp and the same clip and room IDs. The uploader sent the last partial batch before asking for a summary, so the app could pull the frames back together and file the result under the right room. Running the uploader in a separate process let tracking continue while Gemini worked.",
      },
      { type: "heading", text: "What we could finish in 24 hours" },
      {
        type: "paragraph",
        text: "We could have integrated more hotel booking systems, run more cameras at once, or tested the scoring on a larger set of labeled footage. With 24 hours, I wanted us to be able to show one complete workflow. A flagged clip had to make it through analysis and appear on the right room with evidence someone could review.",
      },
      {
        type: "paragraph",
        text: "Our sleep schedules took a hit. We got the workflow running before judging and took first place. I learned to decide early what the user needs to be able to do, then protect enough time to test that whole path.",
      },
    ],
  },
  w1: { body: STARTER_PROMPTS }, // CRJ Website
  p2: { body: STARTER_PROMPTS }, // DSA Visualizer
  p3: { body: STARTER_PROMPTS }, // Conway's Game of Life
  l1: { body: STARTER_PROMPTS }, // Chess
};

const EMPTY_POST: ProjectPost = { body: [] };

export const getProjectPost = (projectId: string): ProjectPost =>
  PROJECT_POSTS[projectId] ?? EMPTY_POST;

const MONTH_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  timeZone: "UTC",
});

/** "Mar 2026", or "2026" when the month is unknown. */
export const formatPostDate = ({ year, month }: PostDate): string =>
  month === undefined
    ? `${year}`
    : `${MONTH_FORMAT.format(new Date(Date.UTC(year, month - 1, 1)))} ${year}`;
