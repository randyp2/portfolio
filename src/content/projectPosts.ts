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
  p5: {
    body: [
      {
        type: "paragraph",
        text: "Over five 10-second loopback runs, UDP and TCP both held 200,000 payloads/s with a median pacing error under 0.004% and every sent datagram or byte received. Getting there meant rethinking what a timer tick actually means.",
      },
      { type: "heading", text: "One tick was not one packet" },
      {
        type: "paragraph",
        text: "My first pacer assumed every ticker event should send one packet. At 100k it was already 0.7% short, and at 150k it was missing 6% of its target. Go's ticker drops ticks when the receiver is slow, so whenever a send or the scheduler delayed the loop, those send opportunities were just gone. They never even reached the network.",
      },
      {
        type: "paragraph",
        text: "I could have kept a backlog of every missed send, but one stall could turn into a burst of thousands of packets, and a sender that stays slow would grow that backlog forever. Instead the timer became a wake-up signal. When it fires, the pacer checks how many deadlines have passed and sends that many, capped at what fits in a 5 ms window. Anything older gets dropped. It works a lot like a token bucket.",
      },
      {
        type: "code",
        language: "go",
        code: "// maxCatchUpWindow defines the maximum duration of accumulated delay the pacer\n// will attempt to compensate for in a single burst.\nconst maxCatchUpWindow = 5 * time.Millisecond",
      },
      { type: "heading", text: "Losing a fraction of a nanosecond" },
      {
        type: "paragraph",
        text: "Once the pacer stopped losing sends, a new problem showed up. 150k was overshooting every run. One second divided by 150,000 is 6,666.666... ns, but time.Duration only stores whole nanoseconds, so my interval was 6,666 ns, which is closer to 150,015 packets per second. I started carrying the leftover fraction into later deadlines, so the intervals go 6,666, 6,667, 6,667 and add up exactly. The median moved from 150,014.9 to 149,999.8.",
      },
      { type: "heading", text: "Watching it live" },
      {
        type: "paragraph",
        text: "The --tui flag opens a Bubble Tea dashboard with live rates, animated paths from each stream to its target, and the scenario timeline. You can pause a stream or edit its rate mid-run, and the change stays pending until the engine confirms it. I wanted to see what the engine was doing instead of reading it back from logs afterward.",
      },
      { type: "heading", text: "What I'm measuring next" },
      {
        type: "paragraph",
        text: "These numbers are small payloads over loopback, not a promise about a real network. The scenario clock also starts before TCP finishes connecting, so setup eats into the run. Next I want to start timing after streams are ready, then test larger payloads, more streams, and remote hosts before calling 200k a limit.",
      },
    ],
  },
  w1: {
    body: [
      { type: "heading", text: "From finding a service to booking" },
      {
        type: "paragraph",
        text: "We wanted small business owners to understand what CRJ offered and schedule a consultation in the same visit. I built the services page around tax preparation and bookkeeping. We embedded Cal.com on the booking page so visitors could see available times and book directly from the site.",
      },
      { type: "heading", text: "Leading the build" },
      {
        type: "paragraph",
        text: "My teammates worked on different parts of the site. I took ownership of pulling those pieces together, bringing the pages into a shared layout and leading the move to Next.js. I had to think through the whole path from the navigation to the booking calendar, even when different people had built the pages along the way.",
      },
      { type: "heading", text: "Learning to iterate with a client" },
      {
        type: "paragraph",
        text: "The hardest part for me was turning client feedback into a change the team could act on. I learned to ask about a specific task. What does a business owner need to know about CRJ's bookkeeping services before they're ready to book? A question like that gives us a page to work on and gives the client something concrete to review in the next version.",
      },
      {
        type: "paragraph",
        text: "I came out of CRJ with a habit I wanted to carry into other projects. Get one working flow in front of the people who will use it early, then use what you learn to decide what the team builds next.",
      },
    ],
  },
  p2: {
    body: [
      { type: "heading", text: "Seeing each step" },
      {
        type: "paragraph",
        text: "I wanted to see the operations we were tracing in class. On the linked-list screen, I could add or remove a node at either end and watch the head and tail references change. In the sorting view, the values were bars, so I could follow how quicksort and merge sort rearranged an array as they ran.",
      },
      { type: "heading", text: "Keeping the window responsive" },
      {
        type: "paragraph",
        text: "The hard part was slowing the animation down enough to follow it. If a sort runs straight through on the WinForms UI thread, the window can't repaint between steps. Blocking that thread with a delay also means it can't react when you hit Pause.",
      },
      {
        type: "paragraph",
        text: "This was my first real use of async programming. By awaiting the delay between steps, I gave WinForms time to redraw the bars, update the counters, and respond to the controls. I could slow down a run to see what happened at each step while keeping the app responsive.",
      },
      { type: "heading", text: "Counting the work" },
      {
        type: "paragraph",
        text: "The sorting screen listed time and space complexity and showed the comparison and swap counts as a run progressed. Changing the input size made it easier to connect what we were learning about Big O to the work the algorithm actually did. I kept coming back to two questions in later projects like PortRN. How much work does the program have to do, and how soon can the user see progress?",
      },
    ],
  },
  p3: {
    body: [
      {
        type: "paragraph",
        text: "I kept the simulation rules in a small engine and let Raylib draw the board. Each generation reads from the current grid and writes into a second one, so every cell sees the same starting state. After a full pass, I swap the two grids and reuse them for the next generation.",
      },
    ],
  },
  l1: {
    body: [
      { type: "heading", text: "One bit per square" },
      {
        type: "paragraph",
        text: "I store each piece type and color in its own 64-bit integer, with one bit for every square on the board. I can combine those bitboards to get all the occupied squares, then use masks to find things like which attack squares contain an enemy piece.",
      },
      {
        type: "paragraph",
        text: "A move fits in 16 bits. Six bits each hold the starting and ending squares, and the remaining four hold a flag for moves such as captures or castling. The generator puts these in a fixed-size list, and the position uses the flag to decide what state to update when it applies the move.",
      },
      { type: "heading", text: "Why I used magic bitboards" },
      {
        type: "paragraph",
        text: "I could precompute the attack squares for knights and kings because their attack patterns depend only on where they stand. Rooks and bishops have to stop at the first blocker in each direction. Move generation calls that logic over and over, so I wanted to do the ray tracing up front and turn each attack query into a table lookup.",
      },
      {
        type: "paragraph",
        text: "I wrote a separate tool to find a magic number for each rook and bishop square. It tries 64-bit multipliers against every relevant blocker arrangement and checks the result against a direct ray scan. Two arrangements can share a table entry if they produce the same attacks.",
      },
      {
        type: "paragraph",
        text: "The engine builds the attack tables at startup. For each lookup it keeps only the occupied squares that can affect the attack, multiplies that mask by the magic number, and shifts the result to get an index. A queen combines the rook and bishop lookups. The tradeoff is extra setup and memory in exchange for a short lookup path during move generation.",
      },
      {
        type: "code",
        language: "cpp",
        code: "const Bitboard blockers = occupied & entry.mask;\nconst std::size_t key = (blockers * entry.magic) >> entry.shift;\nreturn entry.attacks[key];",
      },
      { type: "heading", text: "From a dragged piece to a move" },
      {
        type: "paragraph",
        text: "SFML draws the board and handles mouse events. When I drop a piece, the input controller turns the mouse position into a square and checks it against the moves from the engine. The position owns state like whose turn it is and which castling rights are still available. That split gives me a core I can exercise with a position independently of the window.",
      },
      { type: "heading", text: "Getting king safety right" },
      {
        type: "paragraph",
        text: "The engine currently generates pseudo-legal moves. A bishop can have a clear diagonal and still be pinned, because moving it would expose its own king. I'm working on handling checks and pins before building search, where the engine will need to generate moves repeatedly across many positions.",
      },
    ],
  },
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
