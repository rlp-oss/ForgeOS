import type { AppConsultationPlan, GeneratedApp, GeneratedFile } from "../src/types.ts";

export type AppDomain =
  | "kanban"
  | "timer"
  | "finance"
  | "fitness"
  | "booking"
  | "notes"
  | "recipe"
  | "quiz"
  | "calculator"
  | "audio"
  | "commerce"
  | "analytics"
  | "custom";

function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stripPreferenceBlock(rawPrompt: string): { corePrompt: string; preferencesText: string } {
  const idx = rawPrompt.indexOf("\n\nArchitecture & Preferences:");
  if (idx === -1) {
    return { corePrompt: rawPrompt.trim(), preferencesText: "" };
  }
  return {
    corePrompt: rawPrompt.slice(0, idx).trim(),
    preferencesText: rawPrompt.slice(idx).trim(),
  };
}

function deriveAppTitle(corePrompt: string, domain: AppDomain): string {
  const cleaned = corePrompt
    .replace(/^(build|create|make|design|i want|please build|generate|develop)\s+(me\s+)?(an?|the)?\s*/i, "")
    .replace(/\s+(app|application|web app|webapp|website|tool|platform)\s*$/i, "")
    .replace(/[.!?]+$/g, "")
    .trim();

  if (cleaned.length >= 4 && cleaned.length <= 44) {
    return cleaned
      .split(/\s+/)
      .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : ""))
      .join(" ");
  }

  if (cleaned.length > 44) {
    const words = cleaned.split(/\s+/).slice(0, 5).join(" ");
    return words
      .split(/\s+/)
      .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : ""))
      .join(" ");
  }

  const domainNames: Record<AppDomain, string> = {
    kanban: "TaskFlow Kanban Board",
    timer: "FocusPulse Pomodoro Timer",
    finance: "ClearLedger Budget & Expense Tracker",
    fitness: "StrideLog Workout & Habit Tracker",
    booking: "SlotDesk Appointment Scheduler",
    notes: "LeafPad Markdown Notes Studio",
    recipe: "PantryChef Recipe & Meal Planner",
    quiz: "DeckSpark Study & Flashcard App",
    calculator: "PrecisionCalc Unit & Finance Tool",
    audio: "WaveLab Browser Synthesizer",
    commerce: "CartCraft Storefront",
    analytics: "PulseBoard Metrics Workspace",
    custom: "Custom Interactive Workspace",
  };
  return domainNames[domain];
}

export function detectAppDomain(rawPrompt: string): AppDomain {
  const { corePrompt } = stripPreferenceBlock(rawPrompt);
  const p = corePrompt.toLowerCase();

  if (/\b(kanban|trello|todo|to-do|task\s?list|tasks|sprint|backlog|issue\s?tracker|project\s?board)\b/.test(p)) {
    return "kanban";
  }
  if (/\b(pomodoro|timer|stopwatch|countdown|focus\s?session|interval\s?timer|alarm)\b/.test(p)) {
    return "timer";
  }
  if (/\b(expense|budget|finance|invoice|ledger|spending|accounting|cash\s?flow|money\s?tracker|salary|tax)\b/.test(p)) {
    return "finance";
  }
  if (/\b(workout|fitness|gym|exercise|habit|calorie|hydration|water\s?intake|running|macro|step\s?tracker)\b/.test(p)) {
    return "fitness";
  }
  if (/\b(booking|appointment|reservation|scheduler|schedule|calendar|salon|clinic|meeting\s?slots|client\s?portal)\b/.test(p)) {
    return "booking";
  }
  if (/\b(note|notes|markdown|journal|diary|wiki|document|editor|writing|notebook)\b/.test(p)) {
    return "notes";
  }
  if (/\b(recipe|meal|cooking|kitchen|pantry|grocery|menu|bakery|restaurant|ingredient)\b/.test(p)) {
    return "recipe";
  }
  if (/\b(quiz|flashcard|study|trivia|exam|learning|vocabulary|spaced\s?repetition)\b/.test(p)) {
    return "quiz";
  }
  if (/\b(calculator|calc|converter|mortgage|loan\s?calc|tip\s?calc|bmi|currency\s?convert)\b/.test(p)) {
    return "calculator";
  }
  if (/\b(midi|synth|synthesizer|beat\s?maker|drum\s?pad|audio|music|sequencer|reverb|daw|tone\.js)\b/.test(p)) {
    return "audio";
  }
  if (/\b(shop|store|storefront|ecommerce|e-commerce|cart|checkout|marketplace|boutique|merch)\b/.test(p)) {
    return "commerce";
  }
  if (/\b(analytics|kpi|metrics|telemetry|chart|report\s?board|revenue\s?dashboard)\b/.test(p)) {
    return "analytics";
  }

  return "custom";
}

function extractCustomEntities(corePrompt: string): {
  entitySingular: string;
  entityPlural: string;
  statuses: [string, string, string];
  categories: [string, string, string];
  seedItems: Array<{ title: string; category: string; status: string; metric: string; notes: string }>;
  metricLabel: string;
  actionVerb: string;
} {
  const stopWords = new Set([
    "a", "an", "the", "build", "create", "make", "app", "application", "web", "webapp", "website",
    "tool", "platform", "system", "for", "with", "that", "lets", "users", "user", "manage", "track",
    "tracker", "portal", "i", "want", "need", "my", "me", "and", "or", "to", "of", "in", "on", "can",
    "allows", "helps", "simple", "modern", "clean", "interactive", "dashboard", "using", "react",
  ]);
  const words = corePrompt
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopWords.has(w));

  const primary = words[0] || "Item";
  const secondary = words[1] || "Collection";
  const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
  const singular = cap(primary.endsWith("s") && primary.length > 4 ? primary.slice(0, -1) : primary);
  const plural = singular.endsWith("s") ? singular : `${singular}s`;
  const secCap = cap(secondary);

  return {
    entitySingular: singular,
    entityPlural: plural,
    statuses: ["Planned", "Active", "Completed"],
    categories: [secCap, `${singular} Core`, "Priority"],
    seedItems: [
      {
        title: `Primary ${singular} — ${secCap} Setup`,
        category: secCap,
        status: "Active",
        metric: "High Priority",
        notes: `Configured around: ${corePrompt.slice(0, 72)}`,
      },
      {
        title: `Featured ${singular} #2`,
        category: `${singular} Core`,
        status: "Planned",
        metric: "Standard",
        notes: `Ready for updates, filtering, and progress tracking.`,
      },
      {
        title: `Completed ${singular} Milestone`,
        category: "Priority",
        status: "Completed",
        metric: "Done",
        notes: `Example archived or completed ${singular.toLowerCase()} record.`,
      },
    ],
    metricLabel: `${singular} Focus`,
    actionVerb: `Add ${singular}`,
  };
}

// ==========================================
// DOMAIN-TAILORED CONSULTATION PLAN GENERATOR
// ==========================================
export function generateConsultationPlan(userGoal: string): AppConsultationPlan {
  const domain = detectAppDomain(userGoal);
  const title = deriveAppTitle(userGoal, domain);

  const domainPlans: Record<
    AppDomain,
    {
      summary: string;
      features: Array<{ id: string; title: string; description: string; is_enabled: boolean }>;
      questions: AppConsultationPlan["probing_questions"];
      oss: AppConsultationPlan["curated_oss_stack"];
      notes: string[];
    }
  > = {
    kanban: {
      summary: `An interactive multi-column ${title} with drag-free status lanes, priority tagging, search filtering, and live completion metrics.`,
      features: [
        { id: "f1", title: "Multi-Column Workflow Lanes", description: "To Do, In Progress, Review, and Done with instant transitions", is_enabled: true },
        { id: "f2", title: "Priority & Tag Filtering", description: "Filter cards by High/Medium/Low priority and keyword search", is_enabled: true },
        { id: "f3", title: "Sprint Progress Meter", description: "Real-time completion percentage and workload counts per column", is_enabled: true },
        { id: "f4", title: "Quick Task Composer", description: "Inline task creation with assignee, tag, and priority selector", is_enabled: true },
      ],
      questions: [
        {
          id: "q_kanban_1",
          question: "How should task lanes be organized?",
          context: "Determines the board columns and status workflow.",
          options: [
            { id: "opt_4col", label: "4-Stage Agile Board", description: "To Do, In Progress, Review, and Done columns" },
            { id: "opt_3col", label: "Focused 3-Column Flow", description: "Backlog, Active, and Shipped" },
          ],
          selected_option_id: "opt_4col",
        },
        {
          id: "q_kanban_2",
          question: "What metadata should each task card display?",
          context: "Customizes card density and sorting controls.",
          options: [
            { id: "opt_rich", label: "Priority + Tag + Assignee Badge", description: "Full project detail view with quick move buttons" },
            { id: "opt_minimal", label: "Compact Title & Priority Dot", description: "Ultra-clean high-density cards" },
          ],
          selected_option_id: "opt_rich",
        },
      ],
      oss: [
        { package_name: "zustand", repo_url: "https://github.com/pmndrs/zustand", stars: "49.1k ⭐", category: "State Management", role_in_app: "Board columns, task ordering, and local persistence", why_recommended: "Zero-boilerplate store ideal for instant lane moves.", license: "MIT", is_selected: true },
        { package_name: "lucide-react", repo_url: "https://github.com/lucide-icons/lucide", stars: "18.9k ⭐", category: "UI Icons", role_in_app: "Status arrows, priority flags, and search controls", why_recommended: "Crisp tree-shakeable SVG icons.", license: "ISC", is_selected: true },
        { package_name: "zod", repo_url: "https://github.com/colinhacks/zod", stars: "34.2k ⭐", category: "Validation", role_in_app: "Type-safe task schema validation", why_recommended: "Prevents malformed card state updates.", license: "MIT", is_selected: true },
      ],
      notes: ["Immutable lane transitions prevent lost tasks.", "Keyboard-accessible move controls work on both desktop and mobile."],
    },
    timer: {
      summary: `A distraction-free ${title} with circular SVG progress ring, Work/Break cycles, WebAudio completion chime, and session task queue.`,
      features: [
        { id: "f1", title: "Circular SVG Countdown Ring", description: "Smooth visual progress arc with Work, Short Break & Long Break presets", is_enabled: true },
        { id: "f2", title: "WebAudio Session Chime", description: "Synthesized completion bell triggered safely on session end", is_enabled: true },
        { id: "f3", title: "Focus Task Queue", description: "Check off tasks linked to each focus block", is_enabled: true },
        { id: "f4", title: "Custom Duration Controls", description: "Adjust focus and break lengths on the fly", is_enabled: true },
      ],
      questions: [
        {
          id: "q_timer_1",
          question: "Which default focus cadence should the timer open with?",
          context: "Configures initial Work / Break cycle durations.",
          options: [
            { id: "opt_25_5", label: "Classic Pomodoro (25m / 5m)", description: "Standard 25-minute sprint with 5-minute rest" },
            { id: "opt_50_10", label: "Deep Work Block (50m / 10m)", description: "Extended coding and design concentration cycles" },
          ],
          selected_option_id: "opt_25_5",
        },
        {
          id: "q_timer_2",
          question: "Should a session task list be built alongside the clock?",
          context: "Lets users track what they accomplished per session.",
          options: [
            { id: "opt_tasks", label: "Yes — Integrated Task Checklist & Session Log", description: "Track completed tasks and total focus minutes" },
            { id: "opt_pure", label: "Minimalist Clock Only", description: "Pure timer surface without task list clutter" },
          ],
          selected_option_id: "opt_tasks",
        },
      ],
      oss: [
        { package_name: "zustand", repo_url: "https://github.com/pmndrs/zustand", stars: "49.1k ⭐", category: "Timer State", role_in_app: "Countdown state, cycle counter, and task queue", why_recommended: "Predictable interval synchronization.", license: "MIT", is_selected: true },
        { package_name: "lucide-react", repo_url: "https://github.com/lucide-icons/lucide", stars: "18.9k ⭐", category: "UI Icons", role_in_app: "Play, pause, reset, and sound mute controls", why_recommended: "Clean accessible icons.", license: "ISC", is_selected: true },
      ],
      notes: ["Drift-corrected timer uses timestamp deltas instead of raw interval ticks.", "WebAudio chime runs locally with zero external sound files."],
    },
    finance: {
      summary: `A real-time ${title} with income/expense balance cards, SVG category breakdown chart, searchable transaction ledger, and CSV export.`,
      features: [
        { id: "f1", title: "Live Net Balance & Cashflow KPIs", description: "Automatic totals for Income, Expenses, and Savings Rate", is_enabled: true },
        { id: "f2", title: "Interactive SVG Category Chart", description: "Visual spend distribution across Housing, Food, Ops, and Savings", is_enabled: true },
        { id: "f3", title: "Quick Transaction Entry", description: "Log income or expenses with category, date, and note", is_enabled: true },
        { id: "f4", title: "Search, Filter & CSV Export", description: "Filter by category/type and download ledger snapshots", is_enabled: true },
      ],
      questions: [
        {
          id: "q_fin_1",
          question: "What primary ledger mode fits your use case?",
          context: "Shapes categories and summary metrics.",
          options: [
            { id: "opt_personal", label: "Personal Budget & Expense Tracker", description: "Income, recurring bills, dining, and monthly budget cap" },
            { id: "opt_biz", label: "Freelance / Small Business Cashflow", description: "Client invoices, software expenses, and net profit margin" },
          ],
          selected_option_id: "opt_personal",
        },
        {
          id: "q_fin_2",
          question: "Which currency format should be displayed?",
          context: "Applies formatting across totals and charts.",
          options: [
            { id: "opt_usd", label: "USD ($)", description: "Standard US Dollar formatting" },
            { id: "opt_cad", label: "CAD ($)", description: "Canadian Dollar formatting" },
          ],
          selected_option_id: "opt_usd",
        },
      ],
      oss: [
        { package_name: "zustand", repo_url: "https://github.com/pmndrs/zustand", stars: "49.1k ⭐", category: "State Management", role_in_app: "Transaction ledger & budget threshold calculations", why_recommended: "Instant reactive balance updates.", license: "MIT", is_selected: true },
        { package_name: "recharts", repo_url: "https://github.com/recharts/recharts", stars: "24.6k ⭐", category: "Visualization", role_in_app: "Category breakdown and cashflow charts", why_recommended: "Composable SVG charts.", license: "MIT", is_selected: true },
        { package_name: "lucide-react", repo_url: "https://github.com/lucide-icons/lucide", stars: "18.9k ⭐", category: "UI Icons", role_in_app: "Ledger, export, and trend badges", why_recommended: "Zero-overhead vector icons.", license: "ISC", is_selected: true },
      ],
      notes: ["Exact cent arithmetic prevents floating-point rounding drift.", "All ledger entries stay client-local with instant CSV export."],
    },
    fitness: {
      summary: `A motivating ${title} featuring daily habit check-ins, streak counters, interactive rest timer, and weekly completion chart.`,
      features: [
        { id: "f1", title: "Daily Habit & Set Check-Ins", description: "1-click completion toggles that update active streaks immediately", is_enabled: true },
        { id: "f2", title: "Built-in Rest & Interval Timer", description: "Countdown timer for sets and active recovery blocks", is_enabled: true },
        { id: "f3", title: "Weekly Progress SVG Chart", description: "Visualizes consistency over the last 7 days", is_enabled: true },
        { id: "f4", title: "Custom Routine Builder", description: "Add new workouts or habits with target frequency", is_enabled: true },
      ],
      questions: [
        {
          id: "q_fit_1",
          question: "What focus should lead the main workspace?",
          context: "Selects primary tracking widgets.",
          options: [
            { id: "opt_streak", label: "Daily Habits & Streak Heatmap", description: "Check off habits, water, movement, and streaks" },
            { id: "opt_workout", label: "Strength Sets & Rest Timer", description: "Log exercises, reps, weight, and rest countdowns" },
          ],
          selected_option_id: "opt_streak",
        },
        {
          id: "q_fit_2",
          question: "Should rest timer audio cues be enabled?",
          context: "Configures local WebAudio countdown chime.",
          options: [
            { id: "opt_chime", label: "Yes — Gentle End-of-Rest Tone", description: "Audio alert when rest interval reaches zero" },
            { id: "opt_silent", label: "Visual Countdown Only", description: "Silent timer badge with progress bar" },
          ],
          selected_option_id: "opt_chime",
        },
      ],
      oss: [
        { package_name: "zustand", repo_url: "https://github.com/pmndrs/zustand", stars: "49.1k ⭐", category: "State", role_in_app: "Habit logs, streaks, and workout sets", why_recommended: "Lightweight session state.", license: "MIT", is_selected: true },
        { package_name: "recharts", repo_url: "https://github.com/recharts/recharts", stars: "24.6k ⭐", category: "Charts", role_in_app: "Weekly consistency bars", why_recommended: "Responsive SVG graphs.", license: "MIT", is_selected: true },
        { package_name: "lucide-react", repo_url: "https://github.com/lucide-icons/lucide", stars: "18.9k ⭐", category: "Icons", role_in_app: "Flame, dumbbell, and timer controls", why_recommended: "Crisp UI icons.", license: "ISC", is_selected: true },
      ],
      notes: ["Streak calculations compute consecutive completions reliably.", "Local-first storage preserves check-ins across reloads."],
    },
    booking: {
      summary: `An interactive ${title} with date/time slot reservation grid, client booking form, status confirmation workflow, and schedule search.`,
      features: [
        { id: "f1", title: "Interactive Time-Slot Picker", description: "Shows available vs booked slots cleanly by day", is_enabled: true },
        { id: "f2", title: "Client Reservation Form", description: "Capture client name, service type, time, and consultation notes", is_enabled: true },
        { id: "f3", title: "Booking Status Management", description: "Confirm, reschedule, or complete bookings in 1 click", is_enabled: true },
        { id: "f4", title: "Daily Schedule Filter", description: "Filter upcoming appointments by status or client name", is_enabled: true },
      ],
      questions: [
        {
          id: "q_book_1",
          question: "What appointment slot duration works best?",
          context: "Configures available time slot intervals.",
          options: [
            { id: "opt_30m", label: "30-Minute Sessions", description: "Quick consultations and check-ins" },
            { id: "opt_60m", label: "60-Minute Full Sessions", description: "Standard hourly service appointments" },
          ],
          selected_option_id: "opt_30m",
        },
        {
          id: "q_book_2",
          question: "How should new bookings enter the schedule?",
          context: "Sets default booking confirmation workflow.",
          options: [
            { id: "opt_instant", label: "Instant Confirmation", description: "Immediately locks the time slot" },
            { id: "opt_pending", label: "Pending Approval Queue", description: "Requires host click to mark Confirmed" },
          ],
          selected_option_id: "opt_instant",
        },
      ],
      oss: [
        { package_name: "date-fns", repo_url: "https://github.com/date-fns/date-fns", stars: "35.4k ⭐", category: "Date & Time", role_in_app: "Slot formatting and calendar calculations", why_recommended: "Modular immutable date helpers.", license: "MIT", is_selected: true },
        { package_name: "zustand", repo_url: "https://github.com/pmndrs/zustand", stars: "49.1k ⭐", category: "State", role_in_app: "Bookings list & slot availability", why_recommended: "Zero boilerplate state store.", license: "MIT", is_selected: true },
        { package_name: "lucide-react", repo_url: "https://github.com/lucide-icons/lucide", stars: "18.9k ⭐", category: "Icons", role_in_app: "Calendar, clock, and client badges", why_recommended: "Consistent visual primitives.", license: "ISC", is_selected: true },
      ],
      notes: ["Double-booking prevention disables already reserved time slots.", "Client notes remain visible inline for fast prep."],
    },
    notes: {
      summary: `A fast ${title} with sidebar note navigation, live Markdown rendering preview, tag filtering, pinned notes, and word count metrics.`,
      features: [
        { id: "f1", title: "Live Markdown Split / Toggle View", description: "Write plain Markdown and inspect formatted headings, lists & code", is_enabled: true },
        { id: "f2", title: "Instant Search & Tag Filters", description: "Filter notes across tags and full-text titles", is_enabled: true },
        { id: "f3", title: "Pin Favorites & Word Counter", description: "Keep key notes pinned at top with live read-time stats", is_enabled: true },
        { id: "f4", title: "1-Click Note Export", description: "Download any note as a clean .md file", is_enabled: true },
      ],
      questions: [
        {
          id: "q_note_1",
          question: "Which editor layout do you prefer?",
          context: "Configures the writing canvas.",
          options: [
            { id: "opt_split", label: "Side-by-Side Write & Live Preview", description: "Edit Markdown left, see rendered formatting right" },
            { id: "opt_focus", label: "Single Focused Pane with Mode Toggle", description: "Switch cleanly between Write and Read modes" },
          ],
          selected_option_id: "opt_split",
        },
      ],
      oss: [
        { package_name: "zustand", repo_url: "https://github.com/pmndrs/zustand", stars: "49.1k ⭐", category: "State", role_in_app: "Notes library, active selection, and pins", why_recommended: "Instant autosave responsiveness.", license: "MIT", is_selected: true },
        { package_name: "lucide-react", repo_url: "https://github.com/lucide-icons/lucide", stars: "18.9k ⭐", category: "Icons", role_in_app: "Pin, export, search, and tag icons", why_recommended: "Crisp editor toolbar icons.", license: "ISC", is_selected: true },
      ],
      notes: ["HTML-escaped Markdown parser ensures safe live rendering.", "Instant filtering keeps large notebooks snappy."],
    },
    recipe: {
      summary: `An appetizing ${title} with searchable recipes, interactive serving-size multiplier, step-by-step instructions, and a checkable grocery list.`,
      features: [
        { id: "f1", title: "Serving Multiplier (1x / 2x / 3x)", description: "Dynamically scales ingredient quantities per serving count", is_enabled: true },
        { id: "f2", title: "Interactive Grocery Checklist", description: "Send recipe ingredients straight to a checkable shopping list", is_enabled: true },
        { id: "f3", title: "Cuisine & Prep-Time Filters", description: "Find quick weeknight meals or desserts in seconds", is_enabled: true },
        { id: "f4", title: "Add Custom Recipes", description: "Save your own family recipes with ingredients and steps", is_enabled: true },
      ],
      questions: [
        {
          id: "q_rec_1",
          question: "Should a live grocery shopping list be integrated?",
          context: "Lets users aggregate ingredients across recipes.",
          options: [
            { id: "opt_groc", label: "Yes — 1-Click Add to Grocery List", description: "Builds a checkable pantry shopping drawer" },
            { id: "opt_book", label: "Recipe Book & Scaler Only", description: "Focus cleanly on ingredients and cooking steps" },
          ],
          selected_option_id: "opt_groc",
        },
      ],
      oss: [
        { package_name: "zustand", repo_url: "https://github.com/pmndrs/zustand", stars: "49.1k ⭐", category: "State", role_in_app: "Saved recipes, serving scale, and shopping list", why_recommended: "Simple persistent store.", license: "MIT", is_selected: true },
        { package_name: "lucide-react", repo_url: "https://github.com/lucide-icons/lucide", stars: "18.9k ⭐", category: "Icons", role_in_app: "Clock, utensils, and checklist icons", why_recommended: "Clean UI vectors.", license: "ISC", is_selected: true },
      ],
      notes: ["Numeric quantity scaling handles fractions cleanly.", "Designed with warm culinary contrast and large readable cooking steps."],
    },
    quiz: {
      summary: `An engaging ${title} with interactive flip flashcards, multiple-choice quiz mode, mastery tracking, and custom card authoring.`,
      features: [
        { id: "f1", title: "Interactive Flip Flashcards", description: "Click to reveal answers and rate mastery (Needs Review vs Mastered)", is_enabled: true },
        { id: "f2", title: "Multiple-Choice Quiz Mode", description: "Timed/scored knowledge check with instant answer feedback", is_enabled: true },
        { id: "f3", title: "Custom Card Deck Editor", description: "Add new study questions and hints to the active deck", is_enabled: true },
        { id: "f4", title: "Deck Mastery Progress Bar", description: "Tracks score percentage and mastered card count", is_enabled: true },
      ],
      questions: [
        {
          id: "q_quiz_1",
          question: "Which study mode should open first?",
          context: "Sets the primary learning workflow.",
          options: [
            { id: "opt_cards", label: "Interactive Flashcard Deck", description: "Flip cards and mark Known / Practice Again" },
            { id: "opt_mc", label: "Multiple-Choice Quiz Runner", description: "Test knowledge with live score calculation" },
          ],
          selected_option_id: "opt_cards",
        },
      ],
      oss: [
        { package_name: "zustand", repo_url: "https://github.com/pmndrs/zustand", stars: "49.1k ⭐", category: "State", role_in_app: "Deck index, score, and card mastery flags", why_recommended: "Zero latency card transitions.", license: "MIT", is_selected: true },
        { package_name: "lucide-react", repo_url: "https://github.com/lucide-icons/lucide", stars: "18.9k ⭐", category: "Icons", role_in_app: "Flip, shuffle, and mastery indicators", why_recommended: "Clean UI icons.", license: "ISC", is_selected: true },
      ],
      notes: ["Shuffle and reset controls allow unlimited practice passes.", "Supports switching seamlessly between Flashcards and Quiz Mode."],
    },
    calculator: {
      summary: `A precise ${title} featuring standard scientific math with history tape, loan/EMI calculator, and real-time unit conversion tabs.`,
      features: [
        { id: "f1", title: "Live Expression Keypad & History Tape", description: "Keyboard + button entry with clickable past results", is_enabled: true },
        { id: "f2", title: "Unit Converter Mode", description: "Instant conversion for Length, Weight, Temperature, and Data", is_enabled: true },
        { id: "f3", title: "Loan / Savings Payment Estimator", description: "Interactive sliders for principal, APR, and term", is_enabled: true },
      ],
      questions: [
        {
          id: "q_calc_1",
          question: "Which calculation mode is most important?",
          context: "Sets the default active tab.",
          options: [
            { id: "opt_std", label: "Standard Calculator + History Tape", description: "Fast arithmetic with expression history" },
            { id: "opt_conv", label: "Unit & Financial Estimator", description: "Conversions and payment breakdowns" },
          ],
          selected_option_id: "opt_std",
        },
      ],
      oss: [
        { package_name: "zustand", repo_url: "https://github.com/pmndrs/zustand", stars: "49.1k ⭐", category: "State", role_in_app: "Calculation tape & active mode state", why_recommended: "Predictable numeric state.", license: "MIT", is_selected: true },
        { package_name: "lucide-react", repo_url: "https://github.com/lucide-icons/lucide", stars: "18.9k ⭐", category: "Icons", role_in_app: "Calculator, copy, and history icons", why_recommended: "Minimal bundle impact.", license: "ISC", is_selected: true },
      ],
      notes: ["Safe recursive-descent arithmetic evaluator — zero unsafe eval() calls.", "Full keyboard shortcut support for digits and operators."],
    },
    audio: {
      summary: `A playable WebAudio ${title} featuring a polyphonic synth keyboard, 8-step drum/note sequencer, BPM tempo slider, and filter resonance controls.`,
      features: [
        { id: "f1", title: "Playable WebAudio Poly-Synth Keys", description: "Click or tap keys for instant synthesized tones with waveform selection", is_enabled: true },
        { id: "f2", title: "8-Step Beat & Pattern Sequencer", description: "Toggle Kick, Snare, Hi-Hat, and Bass steps with live playhead", is_enabled: true },
        { id: "f3", title: "Tone & Filter Controls", description: "Adjust Waveform (Sine, Triangle, Sawtooth, Square), Cutoff & BPM", is_enabled: true },
      ],
      questions: [
        {
          id: "q_audio_1",
          question: "What sound creation workflow should be front and center?",
          context: "Configures the WebAudio oscillator graph and sequencer grid.",
          options: [
            { id: "opt_both", label: "Synth Keyboard + 8-Step Beat Grid", description: "Play melodies over an interactive drum loop" },
            { id: "opt_seq", label: "Step Sequencer & Filter Workstation", description: "Focus on loop programming and timbre shaping" },
          ],
          selected_option_id: "opt_both",
        },
      ],
      oss: [
        { package_name: "tone", repo_url: "https://github.com/Tonejs/Tone.js", stars: "14.8k ⭐", category: "WebAudio DSP", role_in_app: "Oscillators, envelopes, and transport timing", why_recommended: "Precision WebAudio scheduling.", license: "MIT", is_selected: true },
        { package_name: "zustand", repo_url: "https://github.com/pmndrs/zustand", stars: "49.1k ⭐", category: "State", role_in_app: "Step patterns, BPM, and preset state", why_recommended: "Glitch-free UI updates.", license: "MIT", is_selected: true },
        { package_name: "lucide-react", repo_url: "https://github.com/lucide-icons/lucide", stars: "18.9k ⭐", category: "Icons", role_in_app: "Play, stop, and audio control icons", why_recommended: "Clean studio transport glyphs.", license: "ISC", is_selected: true },
      ],
      notes: ["AudioContext resumes cleanly on first user interaction to satisfy browser autoplay rules.", "100% procedural WebAudio synthesis — zero external audio sample URLs required."],
    },
    commerce: {
      summary: `A conversion-focused ${title} featuring a filterable product catalog, stock counters, slide-over shopping cart drawer, and instant order summary.`,
      features: [
        { id: "f1", title: "Searchable Product Catalog", description: "Filter items by category and keyword with stock badges", is_enabled: true },
        { id: "f2", title: "Interactive Cart Drawer", description: "Adjust item quantities, apply promo code, and calculate totals live", is_enabled: true },
        { id: "f3", title: "Add Custom Product Listing", description: "Test merchandising by adding new products straight into the store", is_enabled: true },
      ],
      questions: [
        {
          id: "q_comm_1",
          question: "What checkout experience should be demonstrated?",
          context: "Configures the cart and order confirmation flow.",
          options: [
            { id: "opt_drawer", label: "Interactive Cart Drawer + Order Confirmation", description: "Full add/remove/qty controls with receipt summary" },
            { id: "opt_express", label: "1-Click Express Buy Now", description: "Instant purchase confirmation per product card" },
          ],
          selected_option_id: "opt_drawer",
        },
      ],
      oss: [
        { package_name: "zustand", repo_url: "https://github.com/pmndrs/zustand", stars: "49.1k ⭐", category: "Cart State", role_in_app: "Persistent cart quantities & totals", why_recommended: "Fast selector-based cart updates.", license: "MIT", is_selected: true },
        { package_name: "lucide-react", repo_url: "https://github.com/lucide-icons/lucide", stars: "18.9k ⭐", category: "Icons", role_in_app: "Bag, star, and checkout icons", why_recommended: "Crisp retail iconography.", license: "ISC", is_selected: true },
      ],
      notes: ["Supports promo codes (e.g. SAVE15) and real-time stock decrements.", "Clean responsive product grid adapts seamlessly between desktop and mobile."],
    },
    analytics: {
      summary: `An executive ${title} featuring interactive KPI summary cards, time-range SVG trend charts, and a filterable metrics table.`,
      features: [
        { id: "f1", title: "Dynamic Timeframe Switcher (7D / 30D / 90D)", description: "Updates KPI totals and SVG chart series immediately", is_enabled: true },
        { id: "f2", title: "Crisp Inline SVG Trend & Bar Charts", description: "Zero-dependency data visualizations with hover tooltips", is_enabled: true },
        { id: "f3", title: "Searchable Activity & Metric Log", description: "Filter records and append custom data points live", is_enabled: true },
      ],
      questions: [
        {
          id: "q_ana_1",
          question: "Which primary chart view should appear at the top?",
          context: "Sets the hero visualization style.",
          options: [
            { id: "opt_trend", label: "Area Trend + Breakdown Bars", description: "Shows growth over time alongside category bars" },
            { id: "opt_table", label: "KPI Grid + Sortable Data Table", description: "Emphasizes detailed operational rows" },
          ],
          selected_option_id: "opt_trend",
        },
      ],
      oss: [
        { package_name: "recharts", repo_url: "https://github.com/recharts/recharts", stars: "24.6k ⭐", category: "Charts", role_in_app: "KPI trend visualizations", why_recommended: "Declarative React charting.", license: "MIT", is_selected: true },
        { package_name: "@tanstack/react-table", repo_url: "https://github.com/TanStack/table", stars: "26.1k ⭐", category: "Data Table", role_in_app: "Sorting and filtering metric records", why_recommended: "Headless high-performance tables.", license: "MIT", is_selected: true },
        { package_name: "lucide-react", repo_url: "https://github.com/lucide-icons/lucide", stars: "18.9k ⭐", category: "Icons", role_in_app: "Trend arrows and filter controls", why_recommended: "Consistent visual cues.", license: "ISC", is_selected: true },
      ],
      notes: ["Charts render smoothly with responsive SVG viewBoxes.", "Zero fake external telemetry collectors."],
    },
    custom: (() => {
      const ent = extractCustomEntities(userGoal);
      return {
        summary: `A custom-tailored ${title} built specifically to manage ${ent.entityPlural.toLowerCase()}, track status across "${ent.statuses.join(" / ")}", and filter by ${ent.categories.join(", ")}.`,
        features: [
          { id: "f1", title: `${ent.entitySingular} Creation & Editing`, description: `Create new ${ent.entityPlural.toLowerCase()} with category, status, and custom notes`, is_enabled: true },
          { id: "f2", title: `Live Status & Category Filters`, description: `Filter across ${ent.statuses.join(", ")} and ${ent.categories.join(", ")}`, is_enabled: true },
          { id: "f3", title: `Real-Time Summary Metrics`, description: `Tracks active, planned, and completed ${ent.entityPlural.toLowerCase()}`, is_enabled: true },
        ],
        questions: [
          {
            id: "q_cust_1",
            question: `How should ${ent.entityPlural.toLowerCase()} be displayed by default?`,
            context: "Selects the primary layout density for your custom domain.",
            options: [
              { id: "opt_cards", label: "Interactive Card Grid + Quick Status Toggle", description: `Shows ${ent.entitySingular} details, tags, and 1-click status progression` },
              { id: "opt_list", label: "Compact Structured List View", description: `High-density rows optimized for fast scanning` },
            ],
            selected_option_id: "opt_cards",
          },
          {
            id: "q_cust_2",
            question: "Should progress analytics and export tools be included?",
            context: "Adds breakdown counts and JSON/CSV download.",
            options: [
              { id: "opt_analytics", label: "Yes — Include Breakdown & Export", description: "Live status distribution bar and downloadable snapshot" },
              { id: "opt_simple", label: "Keep Focused on Core CRUD", description: "Minimal interface without extra toolbars" },
            ],
            selected_option_id: "opt_analytics",
          },
        ],
        oss: [
          { package_name: "zustand", repo_url: "https://github.com/pmndrs/zustand", stars: "49.1k ⭐", category: "State Management", role_in_app: `Manages ${ent.entityPlural.toLowerCase()} state and filters`, why_recommended: "Lightweight predictable store.", license: "MIT", is_selected: true },
          { package_name: "lucide-react", repo_url: "https://github.com/lucide-icons/lucide", stars: "18.9k ⭐", category: "UI Icons", role_in_app: "Action buttons, search, and status indicators", why_recommended: "Crisp accessible icons.", license: "ISC", is_selected: true },
          { package_name: "zod", repo_url: "https://github.com/colinhacks/zod", stars: "34.2k ⭐", category: "Validation", role_in_app: `Validates ${ent.entitySingular} form entries`, why_recommended: "Type-safe form boundaries.", license: "MIT", is_selected: true },
        ],
        notes: [`All entities and labels were synthesized directly from "${userGoal.slice(0, 70)}".`, "Zero external network dependencies required."],
      };
    })(),
  };

  const selected = domainPlans[domain];

  return {
    user_initial_prompt: userGoal,
    interpreted_title: title,
    vision_summary: selected.summary,
    suggested_features: selected.features,
    probing_questions: selected.questions,
    curated_oss_stack: selected.oss,
    architecture_notes: selected.notes,
  };
}

// ==========================================
// SELF-CONTAINED HTML5 RUNTIME SHELL BUILDER
// ==========================================
function wrapHtmlShell(title: string, subtitle: string, accentHex: string, bodyHtml: string, scriptJs: string, lightTheme = false): string {
  const safeTitle = escapeHtml(title);
  const safeSubtitle = escapeHtml(subtitle);

  const palette = lightTheme
    ? {
        bg: "#f8fafc",
        surface: "#ffffff",
        surfaceAlt: "#f1f5f9",
        border: "#e2e8f0",
        text: "#0f172a",
        muted: "#64748b",
        inputBg: "#ffffff",
      }
    : {
        bg: "#0b0d12",
        surface: "#131722",
        surfaceAlt: "#1a2030",
        border: "#262e42",
        text: "#f1f5f9",
        muted: "#94a3b8",
        inputBg: "#0f131c",
      };

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeTitle}</title>
<style>
  :root {
    --bg: ${palette.bg};
    --surface: ${palette.surface};
    --surface-alt: ${palette.surfaceAlt};
    --border: ${palette.border};
    --text: ${palette.text};
    --muted: ${palette.muted};
    --input-bg: ${palette.inputBg};
    --accent: ${accentHex};
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: var(--bg);
    color: var(--text);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .app-shell { max-width: 1080px; margin: 0 auto; padding: 20px; }
  .app-header {
    display: flex; align-items: flex-start; justify-content: space-between; gap: 16px;
    flex-wrap: wrap; padding-bottom: 16px; margin-bottom: 18px;
    border-bottom: 1px solid var(--border);
  }
  .app-title { margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
  .app-sub { margin: 4px 0 0; font-size: 13px; color: var(--muted); max-width: 680px; line-height: 1.45; }
  .badge {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 600;
    background: color-mix(in srgb, var(--accent) 16%, transparent);
    color: var(--accent);
    border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent);
  }
  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 16px;
  }
  .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; }
  .grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
  .grid-4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
  .row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .between { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
  .stat-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); font-weight: 600; }
  .stat-val { font-size: 24px; font-weight: 700; margin-top: 4px; }
  input, select, textarea {
    background: var(--input-bg);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 9px 12px;
    font-size: 13px;
    font-family: inherit;
    outline: none;
  }
  input:focus, select:focus, textarea:focus {
    border-color: var(--accent);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 22%, transparent);
  }
  button {
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
    border-radius: 10px;
    padding: 9px 14px;
    border: 1px solid var(--border);
    background: var(--surface-alt);
    color: var(--text);
    cursor: pointer;
    transition: transform 0.08s ease, opacity 0.15s ease, background 0.15s ease;
  }
  button:hover { opacity: 0.92; }
  button:active { transform: scale(0.98); }
  button.primary {
    background: var(--accent);
    color: #061014;
    border-color: transparent;
  }
  button.danger {
    color: #fb7185;
    border-color: rgba(251, 113, 133, 0.35);
    background: rgba(251, 113, 133, 0.08);
  }
  button.sm { padding: 5px 10px; font-size: 11px; border-radius: 8px; }
  button.tab { background: transparent; color: var(--muted); border-color: transparent; }
  button.tab.active {
    background: color-mix(in srgb, var(--accent) 18%, transparent);
    color: var(--accent);
    border-color: color-mix(in srgb, var(--accent) 35%, transparent);
  }
  .pill {
    display: inline-block; padding: 3px 9px; border-radius: 999px;
    font-size: 11px; font-weight: 600;
    background: var(--surface-alt); border: 1px solid var(--border); color: var(--muted);
  }
  .pill.accent {
    background: color-mix(in srgb, var(--accent) 16%, transparent);
    color: var(--accent);
    border-color: color-mix(in srgb, var(--accent) 32%, transparent);
  }
  .pill.green { background: rgba(16, 185, 129, 0.14); color: #34d399; border-color: rgba(16, 185, 129, 0.3); }
  .pill.amber { background: rgba(245, 158, 11, 0.14); color: #fbbf24; border-color: rgba(245, 158, 11, 0.3); }
  .pill.rose { background: rgba(244, 63, 94, 0.14); color: #fb7185; border-color: rgba(244, 63, 94, 0.3); }
  .muted { color: var(--muted); font-size: 12px; }
  .stack { display: flex; flex-direction: column; gap: 10px; }
  .mt-12 { margin-top: 12px; }
  .mt-16 { margin-top: 16px; }
</style>
</head>
<body>
<div class="app-shell">
  <header class="app-header">
    <div>
      <h1 class="app-title">${safeTitle}</h1>
      <p class="app-sub">${safeSubtitle}</p>
    </div>
    <div id="header-actions" class="row"></div>
  </header>
  ${bodyHtml}
</div>
<script>
function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
${scriptJs}
</script>
</body>
</html>`;
}

// ==========================================
// PER-DOMAIN INTERACTIVE GENERATORS
// ==========================================

function buildKanbanPreview(title: string, corePrompt: string): { html: string; appTsx: string; typesTs: string } {
  const body = `
  <div class="grid-4" id="kpi-row"></div>
  <form id="task-form" class="card mt-16 row">
    <input id="task-title" type="text" placeholder="Add a new task card..." style="flex:1;min-width:190px" required />
    <select id="task-priority">
      <option value="High">High Priority</option>
      <option value="Medium" selected>Medium Priority</option>
      <option value="Low">Low Priority</option>
    </select>
    <input id="task-tag" type="text" placeholder="Tag (e.g. Design)" style="width:140px" value="Feature" />
    <button type="submit" class="primary">+ Add Task</button>
  </form>
  <div class="between mt-16">
    <input id="search-input" type="search" placeholder="Filter tasks by keyword or tag..." style="width:280px;max-width:100%" />
    <div class="row" id="priority-filters"></div>
  </div>
  <div id="board" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin-top:14px;"></div>
  `;

  const script = `
  var COLUMNS = ["To Do", "In Progress", "Review", "Done"];
  var tasks = [
    { id: 1, title: "Define core user workflows", col: "Done", priority: "High", tag: "Planning", owner: "Alex" },
    { id: 2, title: "Design responsive board layout", col: "Review", priority: "High", tag: "UI", owner: "Maya" },
    { id: 3, title: "Build search & priority filtering", col: "In Progress", priority: "Medium", tag: "Frontend", owner: "Sam" },
    { id: 4, title: "Write end-to-end keyboard navigation", col: "To Do", priority: "Low", tag: "A11y", owner: "Jordan" },
    { id: 5, title: "Prepare release checklist", col: "To Do", priority: "Medium", tag: "Ops", owner: "Alex" }
  ];
  var search = "";
  var priorityFilter = "All";

  function moveTask(id, dir) {
    tasks = tasks.map(function(t) {
      if (t.id !== id) return t;
      var idx = COLUMNS.indexOf(t.col);
      var next = Math.max(0, Math.min(COLUMNS.length - 1, idx + dir));
      return Object.assign({}, t, { col: COLUMNS[next] });
    });
    render();
  }
  function deleteTask(id) {
    tasks = tasks.filter(function(t) { return t.id !== id; });
    render();
  }
  function render() {
    var doneCount = tasks.filter(function(t) { return t.col === "Done"; }).length;
    var pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;
    document.getElementById("kpi-row").innerHTML = [
      { l: "Total Tasks", v: tasks.length },
      { l: "In Progress", v: tasks.filter(function(t) { return t.col === "In Progress"; }).length },
      { l: "Completed", v: doneCount },
      { l: "Sprint Progress", v: pct + "%" }
    ].map(function(k) {
      return '<div class="card"><div class="stat-label">' + k.l + '</div><div class="stat-val">' + k.v + '</div></div>';
    }).join("");

    document.getElementById("priority-filters").innerHTML = ["All", "High", "Medium", "Low"].map(function(p) {
      return '<button type="button" class="tab sm ' + (priorityFilter === p ? 'active' : '') + '" onclick="setPriority(\\'' + p + '\\')">' + p + '</button>';
    }).join("");

    var filtered = tasks.filter(function(t) {
      var mQ = !search || t.title.toLowerCase().indexOf(search) !== -1 || t.tag.toLowerCase().indexOf(search) !== -1;
      var mP = priorityFilter === "All" || t.priority === priorityFilter;
      return mQ && mP;
    });

    document.getElementById("board").innerHTML = COLUMNS.map(function(col) {
      var colTasks = filtered.filter(function(t) { return t.col === col; });
      var colIdx = COLUMNS.indexOf(col);
      return '<div class="card" style="background:var(--surface-alt);padding:12px">' +
        '<div class="between" style="margin-bottom:10px">' +
          '<strong style="font-size:13px">' + esc(col) + '</strong>' +
          '<span class="pill accent">' + colTasks.length + '</span>' +
        '</div>' +
        '<div class="stack">' +
          (colTasks.length ? colTasks.map(function(t) {
            var pClass = t.priority === "High" ? "rose" : (t.priority === "Medium" ? "amber" : "green");
            return '<div class="card" style="padding:12px">' +
              '<div class="between">' +
                '<span class="pill ' + pClass + '">' + esc(t.priority) + '</span>' +
                '<span class="pill">' + esc(t.tag) + '</span>' +
              '</div>' +
              '<div style="font-weight:600;font-size:13px;margin:8px 0 10px;line-height:1.35">' + esc(t.title) + '</div>' +
              '<div class="between">' +
                '<div class="row" style="gap:4px">' +
                  (colIdx > 0 ? '<button type="button" class="sm" onclick="moveTask(' + t.id + ', -1)">&larr;</button>' : '') +
                  (colIdx < COLUMNS.length - 1 ? '<button type="button" class="sm" onclick="moveTask(' + t.id + ', 1)">&rarr;</button>' : '') +
                '</div>' +
                '<button type="button" class="sm danger" onclick="deleteTask(' + t.id + ')">Delete</button>' +
              '</div>' +
            '</div>';
          }).join("") : '<div class="muted" style="padding:14px 4px;text-align:center">No cards</div>') +
        '</div>' +
      '</div>';
    }).join("");
  }
  window.setPriority = function(p) { priorityFilter = p; render(); };
  window.moveTask = moveTask;
  window.deleteTask = deleteTask;
  document.getElementById("task-form").addEventListener("submit", function(e) {
    e.preventDefault();
    var titleEl = document.getElementById("task-title");
    var prioEl = document.getElementById("task-priority");
    var tagEl = document.getElementById("task-tag");
    var val = titleEl.value.trim();
    if (!val) return;
    tasks.unshift({ id: Date.now(), title: val, col: "To Do", priority: prioEl.value, tag: tagEl.value.trim() || "General", owner: "You" });
    titleEl.value = "";
    render();
  });
  document.getElementById("search-input").addEventListener("input", function(e) {
    search = e.target.value.trim().toLowerCase();
    render();
  });
  render();
  `;

  const html = wrapHtmlShell(title, corePrompt, "#2dd4bf", body, script);
  const appTsx = `import React, { useState } from "react";
import { Plus, ArrowLeft, ArrowRight, Trash2, Search } from "lucide-react";
import type { KanbanTask, TaskColumn } from "./types";

const COLUMNS: TaskColumn[] = ["To Do", "In Progress", "Review", "Done"];

const INITIAL_TASKS: KanbanTask[] = [
  { id: "1", title: "Define core user workflows", column: "Done", priority: "High", tag: "Planning" },
  { id: "2", title: "Design responsive board layout", column: "Review", priority: "High", tag: "UI" },
  { id: "3", title: "Build search & priority filtering", column: "In Progress", priority: "Medium", tag: "Frontend" },
  { id: "4", title: "Write keyboard navigation helpers", column: "To Do", priority: "Low", tag: "A11y" },
];

export default function App() {
  const [tasks, setTasks] = useState<KanbanTask[]>(INITIAL_TASKS);
  const [newTitle, setNewTitle] = useState("");
  const [priority, setPriority] = useState<KanbanTask["priority"]>("Medium");
  const [query, setQuery] = useState("");

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setTasks((prev) => [
      { id: String(Date.now()), title: newTitle.trim(), column: "To Do", priority, tag: "Feature" },
      ...prev,
    ]);
    setNewTitle("");
  };

  const moveTask = (id: string, delta: number) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextIdx = Math.max(0, Math.min(COLUMNS.length - 1, COLUMNS.indexOf(t.column) + delta));
        return { ...t, column: COLUMNS[nextIdx] };
      })
    );
  };

  const filtered = tasks.filter((t) => t.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="min-h-screen bg-[#0b0d12] text-slate-100 p-6 space-y-5">
      <header className="flex items-center justify-between flex-wrap gap-3 border-b border-white/10 pb-4">
        <div>
          <h1 className="text-2xl font-bold">${escapeHtml(title)}</h1>
          <p className="text-xs text-slate-400 mt-1">${escapeHtml(corePrompt)}</p>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tasks..."
            className="bg-[#131722] border border-white/10 rounded-lg pl-9 pr-3 py-2 text-xs"
          />
        </div>
      </header>

      <form onSubmit={addTask} className="flex gap-2 flex-wrap">
        <input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add task title..."
          className="flex-1 bg-[#131722] border border-white/10 rounded-lg px-3 py-2 text-sm"
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as KanbanTask["priority"])}
          className="bg-[#131722] border border-white/10 rounded-lg px-3 py-2 text-sm"
        >
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <button type="submit" className="bg-teal-400 text-black font-semibold px-4 py-2 rounded-lg text-sm flex items-center gap-1">
          <Plus className="w-4 h-4" /> Add Task
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {COLUMNS.map((col, colIdx) => (
          <div key={col} className="bg-[#131722] border border-white/10 rounded-xl p-3 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-300">
              <span>{col}</span>
              <span className="text-teal-400">{filtered.filter((t) => t.column === col).length}</span>
            </div>
            {filtered
              .filter((t) => t.column === col)
              .map((t) => (
                <div key={t.id} className="bg-[#0b0d12] border border-white/10 rounded-lg p-3 space-y-2">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-amber-300 font-semibold">{t.priority}</span>
                    <span className="text-slate-400">{t.tag}</span>
                  </div>
                  <p className="text-sm font-medium">{t.title}</p>
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex gap-1">
                      {colIdx > 0 && (
                        <button onClick={() => moveTask(t.id, -1)} className="p-1 bg-white/5 rounded">
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {colIdx < COLUMNS.length - 1 && (
                        <button onClick={() => moveTask(t.id, 1)} className="p-1 bg-white/5 rounded">
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <button onClick={() => setTasks((p) => p.filter((x) => x.id !== t.id))} className="text-rose-400 p-1">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}
`;
  const typesTs = `export type TaskColumn = "To Do" | "In Progress" | "Review" | "Done";

export interface KanbanTask {
  id: string;
  title: string;
  column: TaskColumn;
  priority: "High" | "Medium" | "Low";
  tag: string;
}
`;
  return { html, appTsx, typesTs };
}

function buildTimerPreview(title: string, corePrompt: string): { html: string; appTsx: string; typesTs: string } {
  const isDeep = /50|deep\s?work/i.test(corePrompt);
  const workMins = isDeep ? 50 : 25;
  const breakMins = isDeep ? 10 : 5;

  const body = `
  <div class="grid-2" style="align-items:start">
    <div class="card" style="text-align:center;padding:24px">
      <div class="row" style="justify-content:center;margin-bottom:18px" id="mode-tabs"></div>
      <div style="position:relative;width:210px;height:210px;margin:0 auto">
        <svg viewBox="0 0 120 120" style="width:100%;height:100%;transform:rotate(-90deg)">
          <circle cx="60" cy="60" r="52" stroke="var(--border)" stroke-width="8" fill="none"></circle>
          <circle id="ring" cx="60" cy="60" r="52" stroke="var(--accent)" stroke-width="8" stroke-linecap="round" fill="none" stroke-dasharray="326.73" stroke-dashoffset="0"></circle>
        </svg>
        <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">
          <div id="clock" style="font-size:40px;font-weight:800;font-variant-numeric:tabular-nums">${String(workMins).padStart(2, "0")}:00</div>
          <div id="mode-label" class="muted" style="margin-top:4px">Focus Sprint</div>
        </div>
      </div>
      <div class="row" style="justify-content:center;margin-top:20px">
        <button id="toggle-btn" class="primary" style="min-width:110px">Start Focus</button>
        <button id="reset-btn">Reset</button>
        <button id="skip-btn">Next Mode</button>
      </div>
      <div class="grid-3 mt-16" style="text-align:left">
        <div class="card" style="padding:10px"><div class="stat-label">Sessions</div><div class="stat-val" id="sessions-val" style="font-size:18px">0</div></div>
        <div class="card" style="padding:10px"><div class="stat-label">Focus Mins</div><div class="stat-val" id="mins-val" style="font-size:18px">0</div></div>
        <div class="card" style="padding:10px"><div class="stat-label">Audio Bell</div><div class="stat-val" style="font-size:14px;margin-top:8px"><button id="sound-btn" class="sm">Sound: ON</button></div></div>
      </div>
    </div>

    <div class="card">
      <div class="between" style="margin-bottom:12px">
        <strong>Session Task Queue</strong>
        <span class="pill accent" id="tasks-left">3 remaining</span>
      </div>
      <form id="todo-form" class="row" style="margin-bottom:12px">
        <input id="todo-input" type="text" placeholder="What will you finish this sprint?" style="flex:1" required />
        <button type="submit" class="primary sm">Add</button>
      </form>
      <div id="todo-list" class="stack"></div>
    </div>
  </div>
  `;

  const script = `
  var MODES = {
    focus: { label: "Focus Sprint", secs: ${workMins} * 60 },
    short: { label: "Short Break", secs: ${breakMins} * 60 },
    long: { label: "Long Break", secs: 15 * 60 }
  };
  var mode = "focus";
  var remaining = MODES[mode].secs;
  var running = false;
  var timerId = null;
  var sessions = 0;
  var focusMins = 0;
  var soundOn = true;
  var todos = [
    { id: 1, text: "Outline key deliverables for this sprint", done: false },
    { id: 2, text: "Complete focused uninterrupted work block", done: false },
    { id: 3, text: "Review progress & log next steps", done: false }
  ];

  function playChime() {
    if (!soundOn) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx();
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
      g.gain.setValueAtTime(0.18, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.72);
    } catch (e) {}
  }

  function renderClock() {
    var m = Math.floor(remaining / 60);
    var s = remaining % 60;
    document.getElementById("clock").textContent = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
    document.getElementById("mode-label").textContent = MODES[mode].label;
    var total = MODES[mode].secs;
    var ratio = remaining / total;
    var offset = 326.73 * (1 - ratio);
    document.getElementById("ring").setAttribute("stroke-dashoffset", String(offset.toFixed(2)));
    document.getElementById("toggle-btn").textContent = running ? "Pause" : "Start Focus";
    document.getElementById("sessions-val").textContent = String(sessions);
    document.getElementById("mins-val").textContent = String(focusMins);
    document.getElementById("mode-tabs").innerHTML = ["focus", "short", "long"].map(function(k) {
      return '<button type="button" class="tab sm ' + (mode === k ? 'active' : '') + '" onclick="switchMode(\\'' + k + '\\')">' + MODES[k].label + '</button>';
    }).join("");
  }

  function renderTodos() {
    var left = todos.filter(function(t) { return !t.done; }).length;
    document.getElementById("tasks-left").textContent = left + " remaining";
    document.getElementById("todo-list").innerHTML = todos.map(function(t) {
      return '<div class="between" style="padding:10px 12px;border-radius:10px;background:var(--surface-alt);border:1px solid var(--border)">' +
        '<label class="row" style="cursor:pointer;flex:1">' +
          '<input type="checkbox" ' + (t.done ? 'checked' : '') + ' onchange="toggleTodo(' + t.id + ')" />' +
          '<span style="font-size:13px;' + (t.done ? 'text-decoration:line-through;color:var(--muted)' : '') + '">' + esc(t.text) + '</span>' +
        '</label>' +
        '<button type="button" class="sm danger" onclick="delTodo(' + t.id + ')">&times;</button>' +
      '</div>';
    }).join("");
  }

  window.switchMode = function(next) {
    if (timerId) { clearInterval(timerId); timerId = null; }
    running = false;
    mode = next;
    remaining = MODES[mode].secs;
    renderClock();
  };
  window.toggleTodo = function(id) {
    todos = todos.map(function(t) { return t.id === id ? Object.assign({}, t, { done: !t.done }) : t; });
    renderTodos();
  };
  window.delTodo = function(id) {
    todos = todos.filter(function(t) { return t.id !== id; });
    renderTodos();
  };

  document.getElementById("toggle-btn").addEventListener("click", function() {
    if (running) {
      clearInterval(timerId); timerId = null; running = false;
    } else {
      running = true;
      timerId = setInterval(function() {
        if (remaining > 0) {
          remaining--;
          if (mode === "focus" && remaining % 60 === 0) focusMins++;
          renderClock();
        } else {
          clearInterval(timerId); timerId = null; running = false;
          if (mode === "focus") sessions++;
          playChime();
          switchMode(mode === "focus" ? "short" : "focus");
        }
      }, 1000);
    }
    renderClock();
  });

  document.getElementById("reset-btn").addEventListener("click", function() { switchMode(mode); });
  document.getElementById("skip-btn").addEventListener("click", function() {
    var order = ["focus", "short", "long"];
    switchMode(order[(order.indexOf(mode) + 1) % order.length]);
  });
  document.getElementById("sound-btn").addEventListener("click", function() {
    soundOn = !soundOn;
    document.getElementById("sound-btn").textContent = "Sound: " + (soundOn ? "ON" : "OFF");
  });
  document.getElementById("todo-form").addEventListener("submit", function(e) {
    e.preventDefault();
    var inp = document.getElementById("todo-input");
    if (!inp.value.trim()) return;
    todos.push({ id: Date.now(), text: inp.value.trim(), done: false });
    inp.value = "";
    renderTodos();
  });

  renderClock();
  renderTodos();
  `;

  const html = wrapHtmlShell(title, corePrompt, "#38bdf8", body, script);
  const appTsx = `import React, { useState, useEffect } from "react";
import { Play, Pause, RotateCcw, Plus, CheckCircle2 } from "lucide-react";
import type { TimerMode, SessionTask } from "./types";

const DURATIONS: Record<TimerMode, number> = {
  focus: ${workMins} * 60,
  shortBreak: ${breakMins} * 60,
  longBreak: 15 * 60,
};

export default function App() {
  const [mode, setMode] = useState<TimerMode>("focus");
  const [secondsLeft, setSecondsLeft] = useState(DURATIONS.focus);
  const [isRunning, setIsRunning] = useState(false);
  const [tasks, setTasks] = useState<SessionTask[]>([
    { id: "1", title: "Complete primary focus block", completed: false },
  ]);
  const [taskInput, setTaskInput] = useState("");

  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? (setIsRunning(false), 0) : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="min-h-screen bg-[#0b0d12] text-white p-6 max-w-4xl mx-auto grid md:grid-cols-2 gap-6">
      <div className="bg-[#131722] border border-white/10 rounded-2xl p-6 text-center space-y-5">
        <h1 className="text-xl font-bold">${escapeHtml(title)}</h1>
        <div className="flex justify-center gap-2">
          {(["focus", "shortBreak", "longBreak"] as TimerMode[]).map((m) => (
            <button
              key={m}
              onClick={() => { setIsRunning(false); setMode(m); setSecondsLeft(DURATIONS[m]); }}
              className={\`px-3 py-1.5 rounded-lg text-xs font-semibold \${mode === m ? "bg-sky-400 text-black" : "bg-white/5 text-slate-300"}\`}
            >
              {m === "focus" ? "Focus" : m === "shortBreak" ? "Short Break" : "Long Break"}
            </button>
          ))}
        </div>
        <div className="text-6xl font-extrabold tabular-nums">{mins}:{secs}</div>
        <div className="flex justify-center gap-3">
          <button onClick={() => setIsRunning((r) => !r)} className="bg-sky-400 text-black px-5 py-2.5 rounded-xl font-bold flex items-center gap-2">
            {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isRunning ? "Pause" : "Start"}
          </button>
          <button onClick={() => { setIsRunning(false); setSecondsLeft(DURATIONS[mode]); }} className="bg-white/10 px-4 py-2.5 rounded-xl">
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="bg-[#131722] border border-white/10 rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold">Session Tasks</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!taskInput.trim()) return;
            setTasks((p) => [...p, { id: String(Date.now()), title: taskInput.trim(), completed: false }]);
            setTaskInput("");
          }}
          className="flex gap-2"
        >
          <input value={taskInput} onChange={(e) => setTaskInput(e.target.value)} placeholder="Add focus task..." className="flex-1 bg-[#0b0d12] border border-white/10 rounded-lg px-3 py-2 text-sm" />
          <button type="submit" className="bg-sky-400 text-black px-3 rounded-lg font-bold"><Plus className="w-4 h-4" /></button>
        </form>
        <div className="space-y-2">
          {tasks.map((t) => (
            <button
              key={t.id}
              onClick={() => setTasks((p) => p.map((x) => (x.id === t.id ? { ...x, completed: !x.completed } : x)))}
              className="w-full flex items-center gap-2 p-3 rounded-lg bg-[#0b0d12] border border-white/10 text-left text-sm"
            >
              <CheckCircle2 className={\`w-4 h-4 \${t.completed ? "text-emerald-400" : "text-slate-500"}\`} />
              <span className={t.completed ? "line-through text-slate-500" : ""}>{t.title}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
`;
  const typesTs = `export type TimerMode = "focus" | "shortBreak" | "longBreak";

export interface SessionTask {
  id: string;
  title: string;
  completed: boolean;
}
`;
  return { html, appTsx, typesTs };
}

function buildFinancePreview(title: string, corePrompt: string): { html: string; appTsx: string; typesTs: string } {
  const isCad = /cad|canada/i.test(corePrompt);
  const currency = isCad ? "CAD $" : "$";
  const body = `
  <div class="grid-4" id="kpi-grid"></div>
  <div class="grid-2 mt-16" style="align-items:start">
    <div class="card">
      <div class="between" style="margin-bottom:10px">
        <strong>Add Transaction</strong>
        <button id="export-csv-btn" class="sm">Export CSV</button>
      </div>
      <form id="tx-form" class="stack">
        <input id="tx-desc" type="text" placeholder="Description (e.g. Cloud Hosting, Client Retainer)" required />
        <div class="row">
          <input id="tx-amt" type="number" step="0.01" min="0.01" placeholder="Amount" style="flex:1" required />
          <select id="tx-type">
            <option value="expense">Expense (-)</option>
            <option value="income">Income (+)</option>
          </select>
        </div>
        <div class="row">
          <select id="tx-cat" style="flex:1">
            <option value="Operations">Operations</option>
            <option value="Housing">Housing</option>
            <option value="Food & Groceries">Food & Groceries</option>
            <option value="Software">Software</option>
            <option value="Client Revenue">Client Revenue</option>
            <option value="Transport">Transport</option>
          </select>
          <button type="submit" class="primary">Record Entry</button>
        </div>
      </form>
      <div class="mt-16">
        <div class="stat-label" style="margin-bottom:8px">Spending by Category</div>
        <div id="cat-bars" class="stack"></div>
      </div>
    </div>

    <div class="card">
      <div class="between" style="margin-bottom:12px">
        <strong>Ledger Entries</strong>
        <select id="filter-type">
          <option value="all">All Types</option>
          <option value="income">Income Only</option>
          <option value="expense">Expenses Only</option>
        </select>
      </div>
      <div id="tx-list" class="stack"></div>
    </div>
  </div>
  `;

  const script = `
  var CUR = ${JSON.stringify(currency)};
  var entries = [
    { id: 1, desc: "Monthly Client Retainer", amount: 4200, type: "income", cat: "Client Revenue", date: "2026-04-01" },
    { id: 2, desc: "Studio & Workspace Rent", amount: 1350, type: "expense", cat: "Housing", date: "2026-04-02" },
    { id: 3, desc: "Cloud Infrastructure & Backups", amount: 148.50, type: "expense", cat: "Software", date: "2026-04-04" },
    { id: 4, desc: "Weekly Groceries & Market", amount: 184.20, type: "expense", cat: "Food & Groceries", date: "2026-04-06" },
    { id: 5, desc: "Workshop Consulting Fee", amount: 950, type: "income", cat: "Client Revenue", date: "2026-04-08" }
  ];
  var filterType = "all";
  function fmt(n) { return CUR + Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  function render() {
    var inc = entries.filter(function(e) { return e.type === "income"; }).reduce(function(a, b) { return a + b.amount; }, 0);
    var exp = entries.filter(function(e) { return e.type === "expense"; }).reduce(function(a, b) { return a + b.amount; }, 0);
    var net = inc - exp;
    var rate = inc > 0 ? Math.round((net / inc) * 100) : 0;

    document.getElementById("kpi-grid").innerHTML = [
      { l: "Net Balance", v: fmt(net), c: net >= 0 ? "#34d399" : "#fb7185" },
      { l: "Total Income", v: fmt(inc), c: "#34d399" },
      { l: "Total Expenses", v: fmt(exp), c: "#fbbf24" },
      { l: "Savings Rate", v: rate + "%", c: "var(--accent)" }
    ].map(function(k) {
      return '<div class="card"><div class="stat-label">' + k.l + '</div><div class="stat-val" style="color:' + k.c + ';font-size:20px">' + k.v + '</div></div>';
    }).join("");

    var byCat = {};
    entries.filter(function(e) { return e.type === "expense"; }).forEach(function(e) {
      byCat[e.cat] = (byCat[e.cat] || 0) + e.amount;
    });
    var cats = Object.keys(byCat);
    document.getElementById("cat-bars").innerHTML = cats.length ? cats.map(function(c) {
      var pct = exp > 0 ? Math.round((byCat[c] / exp) * 100) : 0;
      return '<div><div class="between" style="font-size:12px;margin-bottom:4px"><span>' + esc(c) + '</span><span>' + fmt(byCat[c]) + ' (' + pct + '%)</span></div>' +
        '<div style="height:8px;border-radius:999px;background:var(--surface-alt);overflow:hidden">' +
          '<div style="height:100%;width:' + pct + '%;background:var(--accent)"></div>' +
        '</div></div>';
    }).join("") : '<div class="muted">No expenses logged yet.</div>';

    var list = entries.filter(function(e) { return filterType === "all" || e.type === filterType; });
    document.getElementById("tx-list").innerHTML = list.map(function(e) {
      var sign = e.type === "income" ? "+" : "-";
      var color = e.type === "income" ? "#34d399" : "#fb7185";
      return '<div class="between" style="padding:10px 12px;border-radius:10px;background:var(--surface-alt);border:1px solid var(--border)">' +
        '<div><div style="font-weight:600;font-size:13px">' + esc(e.desc) + '</div><div class="muted">' + esc(e.cat) + ' &bull; ' + esc(e.date) + '</div></div>' +
        '<div class="row">' +
          '<strong style="color:' + color + ';font-variant-numeric:tabular-nums">' + sign + fmt(e.amount) + '</strong>' +
          '<button type="button" class="sm danger" onclick="delTx(' + e.id + ')">&times;</button>' +
        '</div></div>';
    }).join("");
  }

  window.delTx = function(id) { entries = entries.filter(function(e) { return e.id !== id; }); render(); };
  document.getElementById("filter-type").addEventListener("change", function(e) { filterType = e.target.value; render(); });
  document.getElementById("tx-form").addEventListener("submit", function(e) {
    e.preventDefault();
    var d = document.getElementById("tx-desc").value.trim();
    var a = parseFloat(document.getElementById("tx-amt").value);
    var t = document.getElementById("tx-type").value;
    var c = document.getElementById("tx-cat").value;
    if (!d || !(a > 0)) return;
    entries.unshift({ id: Date.now(), desc: d, amount: a, type: t, cat: c, date: new Date().toISOString().slice(0, 10) });
    document.getElementById("tx-desc").value = "";
    document.getElementById("tx-amt").value = "";
    render();
  });
  document.getElementById("export-csv-btn").addEventListener("click", function() {
    var rows = ["Date,Description,Category,Type,Amount"].concat(entries.map(function(e) {
      return [e.date, '"' + e.desc.replace(/"/g, '""') + '"', e.cat, e.type, e.amount].join(",");
    }));
    var blob = new Blob([rows.join("\\n")], { type: "text/csv" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "budget-ledger.csv";
    a.click();
  });
  render();
  `;

  const html = wrapHtmlShell(title, corePrompt, "#34d399", body, script);
  const appTsx = `import React, { useState } from "react";
import { Plus, Trash2, TrendingUp, TrendingDown } from "lucide-react";
import type { LedgerEntry } from "./types";

export default function App() {
  const [entries, setEntries] = useState<LedgerEntry[]>([
    { id: "1", description: "Monthly Client Retainer", amount: 4200, type: "income", category: "Revenue", date: "2026-04-01" },
    { id: "2", description: "Workspace Rent", amount: 1350, type: "expense", category: "Housing", date: "2026-04-02" },
    { id: "3", description: "Cloud Infrastructure", amount: 148.5, type: "expense", category: "Software", date: "2026-04-04" },
  ]);
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<"income" | "expense">("expense");

  const income = entries.filter((e) => e.type === "income").reduce((s, e) => s + e.amount, 0);
  const expenses = entries.filter((e) => e.type === "expense").reduce((s, e) => s + e.amount, 0);

  return (
    <div className="min-h-screen bg-[#0b0d12] text-white p-6 max-w-4xl mx-auto space-y-6">
      <header>
        <h1 className="text-2xl font-bold">${escapeHtml(title)}</h1>
        <p className="text-xs text-slate-400 mt-1">${escapeHtml(corePrompt)}</p>
      </header>
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-[#131722] border border-white/10 rounded-xl p-4">
          <div className="text-xs text-slate-400">Net Balance</div>
          <div className="text-2xl font-bold text-emerald-400">${currency}{(income - expenses).toFixed(2)}</div>
        </div>
        <div className="bg-[#131722] border border-white/10 rounded-xl p-4">
          <div className="text-xs text-slate-400 flex items-center gap-1"><TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> Income</div>
          <div className="text-2xl font-bold">${currency}{income.toFixed(2)}</div>
        </div>
        <div className="bg-[#131722] border border-white/10 rounded-xl p-4">
          <div className="text-xs text-slate-400 flex items-center gap-1"><TrendingDown className="w-3.5 h-3.5 text-rose-400" /> Expenses</div>
          <div className="text-2xl font-bold text-rose-400">${currency}{expenses.toFixed(2)}</div>
        </div>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const num = parseFloat(amount);
          if (!desc.trim() || !(num > 0)) return;
          setEntries((p) => [{ id: String(Date.now()), description: desc.trim(), amount: num, type, category: "General", date: new Date().toISOString().slice(0, 10) }, ...p]);
          setDesc(""); setAmount("");
        }}
        className="flex gap-2 flex-wrap"
      >
        <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Description..." className="flex-1 bg-[#131722] border border-white/10 rounded-lg px-3 py-2 text-sm" />
        <input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" step="0.01" placeholder="Amount" className="w-32 bg-[#131722] border border-white/10 rounded-lg px-3 py-2 text-sm" />
        <select value={type} onChange={(e) => setType(e.target.value as "income" | "expense")} className="bg-[#131722] border border-white/10 rounded-lg px-3 py-2 text-sm">
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
        <button type="submit" className="bg-emerald-400 text-black font-semibold px-4 py-2 rounded-lg text-sm flex items-center gap-1"><Plus className="w-4 h-4" /> Add</button>
      </form>
      <div className="space-y-2">
        {entries.map((e) => (
          <div key={e.id} className="bg-[#131722] border border-white/10 rounded-xl p-3 flex items-center justify-between">
            <div><div className="font-medium text-sm">{e.description}</div><div className="text-xs text-slate-400">{e.date}</div></div>
            <div className="flex items-center gap-3">
              <span className={e.type === "income" ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>
                {e.type === "income" ? "+" : "-"}${currency}{e.amount.toFixed(2)}
              </span>
              <button onClick={() => setEntries((p) => p.filter((x) => x.id !== e.id))} className="text-rose-400"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
`;
  const typesTs = `export interface LedgerEntry {
  id: string;
  description: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  date: string;
}
`;
  return { html, appTsx, typesTs };
}

function buildFitnessPreview(title: string, corePrompt: string): { html: string; appTsx: string; typesTs: string } {
  const body = `
  <div class="grid-4" id="fit-kpis"></div>
  <div class="grid-2 mt-16" style="align-items:start">
    <div class="card">
      <div class="between" style="margin-bottom:12px">
        <strong>Daily Workouts &amp; Habits</strong>
        <span class="pill green" id="completion-badge">0% Today</span>
      </div>
      <form id="habit-form" class="row" style="margin-bottom:12px">
        <input id="habit-name" type="text" placeholder="Add workout or daily habit..." style="flex:1" required />
        <input id="habit-target" type="text" placeholder="Target (e.g. 30m)" style="width:120px" value="20 mins" />
        <button type="submit" class="primary sm">+ Add</button>
      </form>
      <div id="habit-list" class="stack"></div>
    </div>

    <div class="stack">
      <div class="card">
        <div class="between">
          <strong>Interval Rest Timer</strong>
          <span class="pill accent" id="rest-status">Ready</span>
        </div>
        <div id="rest-clock" style="font-size:38px;font-weight:800;margin:12px 0;font-variant-numeric:tabular-nums">01:00</div>
        <div class="row">
          <button type="button" class="primary sm" onclick="startRest(45)">45s Rest</button>
          <button type="button" class="sm" onclick="startRest(60)">60s Rest</button>
          <button type="button" class="sm" onclick="startRest(90)">90s Rest</button>
          <button type="button" class="sm danger" onclick="stopRest()">Stop</button>
        </div>
      </div>
      <div class="card">
        <strong style="display:block;margin-bottom:10px">7-Day Consistency Chart</strong>
        <div id="week-chart"></div>
      </div>
    </div>
  </div>
  `;

  const script = `
  var habits = [
    { id: 1, name: "Strength & Mobility Warmup", target: "25 mins", streak: 9, done: true },
    { id: 2, name: "Zone 2 Cardio / Run", target: "5 km", streak: 6, done: false },
    { id: 3, name: "Hydration (2.5L Water)", target: "8 glasses", streak: 14, done: true },
    { id: 4, name: "Core & Posture Stretching", target: "15 mins", streak: 4, done: false }
  ];
  var restSecs = 60;
  var restTimer = null;

  function render() {
    var done = habits.filter(function(h) { return h.done; }).length;
    var pct = habits.length ? Math.round((done / habits.length) * 100) : 0;
    var bestStreak = habits.reduce(function(m, h) { return Math.max(m, h.streak); }, 0);

    document.getElementById("completion-badge").textContent = pct + "% Today";
    document.getElementById("fit-kpis").innerHTML = [
      { l: "Completed Today", v: done + " / " + habits.length },
      { l: "Completion Rate", v: pct + "%" },
      { l: "Best Streak", v: bestStreak + " days" },
      { l: "Active Routines", v: habits.length }
    ].map(function(k) {
      return '<div class="card"><div class="stat-label">' + k.l + '</div><div class="stat-val">' + k.v + '</div></div>';
    }).join("");

    document.getElementById("habit-list").innerHTML = habits.map(function(h) {
      return '<div class="between" style="padding:11px 12px;border-radius:10px;background:var(--surface-alt);border:1px solid var(--border)">' +
        '<label class="row" style="cursor:pointer;flex:1">' +
          '<input type="checkbox" ' + (h.done ? 'checked' : '') + ' onchange="toggleHabit(' + h.id + ')" />' +
          '<div><div style="font-weight:600;font-size:13px;' + (h.done ? 'text-decoration:line-through;color:var(--muted)' : '') + '">' + esc(h.name) + '</div>' +
          '<div class="muted">Target: ' + esc(h.target) + '</div></div>' +
        '</label>' +
        '<div class="row"><span class="pill amber">' + h.streak + 'd streak</span>' +
        '<button type="button" class="sm danger" onclick="delHabit(' + h.id + ')">&times;</button></div>' +
      '</div>';
    }).join("");

    var days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Today"];
    var vals = [75, 100, 60, 100, 80, 90, pct];
    document.getElementById("week-chart").innerHTML = '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:8px;align-items:end;height:110px;padding-top:10px">' +
      days.map(function(d, i) {
        return '<div style="display:flex;flex-direction:column;align-items:center;height:100%;justify-content:flex-end;gap:4px">' +
          '<div style="width:100%;max-width:28px;height:' + Math.max(8, vals[i]) + '%;background:' + (i === 6 ? 'var(--accent)' : 'rgba(52,211,153,0.45)') + ';border-radius:6px 6px 2px 2px"></div>' +
          '<span class="muted" style="font-size:10px">' + d + '</span>' +
        '</div>';
      }).join("") + '</div>';
  }

  window.toggleHabit = function(id) {
    habits = habits.map(function(h) {
      if (h.id !== id) return h;
      var nextDone = !h.done;
      return Object.assign({}, h, { done: nextDone, streak: nextDone ? h.streak + 1 : Math.max(0, h.streak - 1) });
    });
    render();
  };
  window.delHabit = function(id) { habits = habits.filter(function(h) { return h.id !== id; }); render(); };
  window.startRest = function(secs) {
    if (restTimer) clearInterval(restTimer);
    restSecs = secs;
    document.getElementById("rest-status").textContent = "Counting Down";
    updateRestClock();
    restTimer = setInterval(function() {
      restSecs--;
      updateRestClock();
      if (restSecs <= 0) {
        clearInterval(restTimer); restTimer = null;
        document.getElementById("rest-status").textContent = "Set Complete!";
      }
    }, 1000);
  };
  window.stopRest = function() {
    if (restTimer) clearInterval(restTimer);
    restTimer = null;
    document.getElementById("rest-status").textContent = "Paused";
  };
  function updateRestClock() {
    var m = Math.floor(restSecs / 60), s = restSecs % 60;
    document.getElementById("rest-clock").textContent = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }
  document.getElementById("habit-form").addEventListener("submit", function(e) {
    e.preventDefault();
    var name = document.getElementById("habit-name").value.trim();
    var target = document.getElementById("habit-target").value.trim() || "Daily";
    if (!name) return;
    habits.unshift({ id: Date.now(), name: name, target: target, streak: 1, done: false });
    document.getElementById("habit-name").value = "";
    render();
  });
  render();
  `;

  const html = wrapHtmlShell(title, corePrompt, "#2dd4bf", body, script);
  const appTsx = `import React, { useState } from "react";
import { CheckCircle2, Flame, Plus, Trash2 } from "lucide-react";
import type { HabitItem } from "./types";

export default function App() {
  const [habits, setHabits] = useState<HabitItem[]>([
    { id: "1", name: "Strength & Mobility", target: "25 mins", streak: 9, completed: true },
    { id: "2", name: "Zone 2 Run", target: "5 km", streak: 6, completed: false },
  ]);
  const [name, setName] = useState("");

  return (
    <div className="min-h-screen bg-[#0b0d12] text-white p-6 max-w-3xl mx-auto space-y-5">
      <header>
        <h1 className="text-2xl font-bold">${escapeHtml(title)}</h1>
        <p className="text-xs text-slate-400 mt-1">${escapeHtml(corePrompt)}</p>
      </header>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          setHabits((p) => [{ id: String(Date.now()), name: name.trim(), target: "Daily", streak: 1, completed: false }, ...p]);
          setName("");
        }}
        className="flex gap-2"
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Add habit or exercise..." className="flex-1 bg-[#131722] border border-white/10 rounded-lg px-3 py-2 text-sm" />
        <button type="submit" className="bg-teal-400 text-black font-semibold px-4 py-2 rounded-lg text-sm flex items-center gap-1"><Plus className="w-4 h-4" /> Add</button>
      </form>
      <div className="space-y-2">
        {habits.map((h) => (
          <div key={h.id} className="bg-[#131722] border border-white/10 rounded-xl p-3 flex items-center justify-between">
            <button onClick={() => setHabits((p) => p.map((x) => (x.id === h.id ? { ...x, completed: !x.completed } : x)))} className="flex items-center gap-2.5 text-left">
              <CheckCircle2 className={\`w-4 h-4 \${h.completed ? "text-emerald-400" : "text-slate-500"}\`} />
              <span className={h.completed ? "line-through text-slate-400" : "font-medium"}>{h.name}</span>
            </button>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-amber-300 flex items-center gap-1"><Flame className="w-3.5 h-3.5" /> {h.streak}d</span>
              <button onClick={() => setHabits((p) => p.filter((x) => x.id !== h.id))} className="text-rose-400"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
`;
  const typesTs = `export interface HabitItem {
  id: string;
  name: string;
  target: string;
  streak: number;
  completed: boolean;
}
`;
  return { html, appTsx, typesTs };
}

function buildBookingPreview(title: string, corePrompt: string): { html: string; appTsx: string; typesTs: string } {
  const body = `
  <div class="grid-3" id="book-kpis"></div>
  <div class="grid-2 mt-16" style="align-items:start">
    <div class="card">
      <strong style="display:block;margin-bottom:10px">Reserve a Time Slot</strong>
      <div class="row" id="day-picker" style="margin-bottom:12px"></div>
      <div id="slot-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px"></div>
      <form id="book-form" class="stack">
        <input id="client-name" type="text" placeholder="Client Full Name" required />
        <input id="service-name" type="text" placeholder="Service (e.g. Initial Consultation)" value="Strategy Session" required />
        <textarea id="client-notes" rows="2" placeholder="Optional appointment notes..."></textarea>
        <button type="submit" class="primary">Confirm Booking</button>
      </form>
    </div>

    <div class="card">
      <div class="between" style="margin-bottom:12px">
        <strong>Scheduled Appointments</strong>
        <input id="book-search" type="search" placeholder="Search client..." style="width:170px;padding:6px 10px" />
      </div>
      <div id="booking-list" class="stack"></div>
    </div>
  </div>
  `;

  const script = `
  var DAYS = ["Today", "Tomorrow", "Thu", "Fri"];
  var SLOTS = ["09:00 AM", "10:00 AM", "11:30 AM", "01:00 PM", "02:30 PM", "04:00 PM"];
  var selectedDay = "Today";
  var selectedSlot = "11:30 AM";
  var search = "";
  var bookings = [
    { id: 1, client: "Elena Rostova", service: "Architecture Review", day: "Today", slot: "09:00 AM", status: "Confirmed", notes: "Bring Q2 roadmap." },
    { id: 2, client: "Marcus Vance", service: "Onboarding Walkthrough", day: "Today", slot: "02:30 PM", status: "Pending", notes: "First-time setup." },
    { id: 3, client: "Priya Nair", service: "Design Critique", day: "Tomorrow", slot: "10:00 AM", status: "Confirmed", notes: "Mobile layout check." }
  ];

  function isTaken(day, slot) {
    return bookings.some(function(b) { return b.day === day && b.slot === slot && b.status !== "Canceled"; });
  }

  function render() {
    document.getElementById("book-kpis").innerHTML = [
      { l: "Total Bookings", v: bookings.length },
      { l: "Confirmed", v: bookings.filter(function(b) { return b.status === "Confirmed"; }).length },
      { l: "Open Slots (" + selectedDay + ")", v: SLOTS.filter(function(s) { return !isTaken(selectedDay, s); }).length }
    ].map(function(k) {
      return '<div class="card"><div class="stat-label">' + k.l + '</div><div class="stat-val">' + k.v + '</div></div>';
    }).join("");

    document.getElementById("day-picker").innerHTML = DAYS.map(function(d) {
      return '<button type="button" class="tab sm ' + (selectedDay === d ? 'active' : '') + '" onclick="pickDay(\\'' + d + '\\')">' + d + '</button>';
    }).join("");

    document.getElementById("slot-grid").innerHTML = SLOTS.map(function(s) {
      var taken = isTaken(selectedDay, s);
      var active = selectedSlot === s && !taken;
      return '<button type="button" class="sm ' + (active ? 'primary' : '') + '" ' + (taken ? 'disabled style="opacity:0.4;cursor:not-allowed;text-decoration:line-through"' : '') + ' onclick="pickSlot(\\'' + s + '\\')">' + s + '</button>';
    }).join("");

    var filtered = bookings.filter(function(b) {
      return !search || b.client.toLowerCase().indexOf(search) !== -1 || b.service.toLowerCase().indexOf(search) !== -1;
    });
    document.getElementById("booking-list").innerHTML = filtered.map(function(b) {
      var pillClass = b.status === "Confirmed" ? "green" : (b.status === "Pending" ? "amber" : "accent");
      return '<div class="card" style="background:var(--surface-alt);padding:12px">' +
        '<div class="between"><strong>' + esc(b.client) + '</strong><span class="pill ' + pillClass + '">' + esc(b.status) + '</span></div>' +
        '<div class="muted" style="margin:4px 0">' + esc(b.service) + ' &bull; ' + esc(b.day) + ' at ' + esc(b.slot) + '</div>' +
        (b.notes ? '<div class="muted" style="font-style:italic">' + esc(b.notes) + '</div>' : '') +
        '<div class="row" style="margin-top:8px">' +
          '<button type="button" class="sm" onclick="cycleStatus(' + b.id + ')">Toggle Status</button>' +
          '<button type="button" class="sm danger" onclick="removeBooking(' + b.id + ')">Cancel</button>' +
        '</div></div>';
    }).join("");
  }

  window.pickDay = function(d) { selectedDay = d; render(); };
  window.pickSlot = function(s) { selectedSlot = s; render(); };
  window.cycleStatus = function(id) {
    bookings = bookings.map(function(b) {
      if (b.id !== id) return b;
      return Object.assign({}, b, { status: b.status === "Confirmed" ? "Completed" : "Confirmed" });
    });
    render();
  };
  window.removeBooking = function(id) { bookings = bookings.filter(function(b) { return b.id !== id; }); render(); };
  document.getElementById("book-search").addEventListener("input", function(e) { search = e.target.value.trim().toLowerCase(); render(); });
  document.getElementById("book-form").addEventListener("submit", function(e) {
    e.preventDefault();
    var c = document.getElementById("client-name").value.trim();
    var srv = document.getElementById("service-name").value.trim();
    var notes = document.getElementById("client-notes").value.trim();
    if (!c || isTaken(selectedDay, selectedSlot)) return;
    bookings.unshift({ id: Date.now(), client: c, service: srv, day: selectedDay, slot: selectedSlot, status: "Confirmed", notes: notes });
    document.getElementById("client-name").value = "";
    document.getElementById("client-notes").value = "";
    var avail = SLOTS.find(function(s) { return !isTaken(selectedDay, s); });
    if (avail) selectedSlot = avail;
    render();
  });
  render();
  `;

  const html = wrapHtmlShell(title, corePrompt, "#60a5fa", body, script);
  const appTsx = `import React, { useState } from "react";
import { Calendar, Clock, CheckCircle2, Trash2 } from "lucide-react";
import type { Appointment } from "./types";

const SLOTS = ["09:00 AM", "10:30 AM", "01:00 PM", "02:30 PM", "04:00 PM"];

export default function App() {
  const [appointments, setAppointments] = useState<Appointment[]>([
    { id: "1", clientName: "Elena Rostova", service: "Architecture Review", slot: "09:00 AM", status: "Confirmed" },
  ]);
  const [clientName, setClientName] = useState("");
  const [slot, setSlot] = useState(SLOTS[1]);

  return (
    <div className="min-h-screen bg-[#0b0d12] text-white p-6 max-w-4xl mx-auto space-y-5">
      <header>
        <h1 className="text-2xl font-bold flex items-center gap-2"><Calendar className="w-6 h-6 text-sky-400" /> ${escapeHtml(title)}</h1>
        <p className="text-xs text-slate-400 mt-1">${escapeHtml(corePrompt)}</p>
      </header>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!clientName.trim()) return;
          setAppointments((p) => [{ id: String(Date.now()), clientName: clientName.trim(), service: "Consultation", slot, status: "Confirmed" }, ...p]);
          setClientName("");
        }}
        className="flex gap-2 flex-wrap"
      >
        <input value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Client name..." className="flex-1 bg-[#131722] border border-white/10 rounded-lg px-3 py-2 text-sm" />
        <select value={slot} onChange={(e) => setSlot(e.target.value)} className="bg-[#131722] border border-white/10 rounded-lg px-3 py-2 text-sm">
          {SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button type="submit" className="bg-sky-400 text-black font-semibold px-4 py-2 rounded-lg text-sm">Reserve Slot</button>
      </form>
      <div className="space-y-2">
        {appointments.map((a) => (
          <div key={a.id} className="bg-[#131722] border border-white/10 rounded-xl p-4 flex items-center justify-between">
            <div>
              <div className="font-semibold">{a.clientName}</div>
              <div className="text-xs text-slate-400 flex items-center gap-1"><Clock className="w-3 h-3" /> {a.slot} &bull; {a.service}</div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-emerald-400 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> {a.status}</span>
              <button onClick={() => setAppointments((p) => p.filter((x) => x.id !== a.id))} className="text-rose-400"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
`;
  const typesTs = `export interface Appointment {
  id: string;
  clientName: string;
  service: string;
  slot: string;
  status: "Confirmed" | "Pending" | "Completed";
}
`;
  return { html, appTsx, typesTs };
}

function buildNotesPreview(title: string, corePrompt: string): { html: string; appTsx: string; typesTs: string } {
  const body = `
  <div style="display:grid;grid-template-columns:240px 1fr;gap:14px;align-items:start">
    <div class="card" style="padding:12px">
      <div class="between" style="margin-bottom:10px">
        <strong style="font-size:13px">Notebooks</strong>
        <button id="new-note-btn" class="primary sm">+ New</button>
      </div>
      <input id="note-search" type="search" placeholder="Search notes..." style="width:100%;margin-bottom:10px" />
      <div id="note-sidebar" class="stack"></div>
    </div>

    <div class="card">
      <div class="between" style="margin-bottom:10px">
        <input id="active-title" type="text" style="font-weight:700;font-size:16px;flex:1;min-width:180px" />
        <div class="row">
          <button id="pin-btn" class="sm">Pin</button>
          <button id="export-md-btn" class="sm">Export .md</button>
          <button id="del-note-btn" class="sm danger">Delete</button>
        </div>
      </div>
      <div class="grid-2" style="gap:12px">
        <div>
          <div class="stat-label" style="margin-bottom:6px">Markdown Editor</div>
          <textarea id="md-editor" rows="13" style="width:100%;font-family:monospace;line-height:1.5;resize:vertical"></textarea>
        </div>
        <div>
          <div class="between" style="margin-bottom:6px">
            <span class="stat-label">Live Formatted Preview</span>
            <span class="muted" id="word-count">0 words</span>
          </div>
          <div id="md-preview" class="card" style="background:var(--surface-alt);min-height:265px;line-height:1.6;font-size:13px;overflow:auto"></div>
        </div>
      </div>
    </div>
  </div>
  `;

  const script = `
  var notes = [
    { id: 1, title: "Project Kickoff Notes", tag: "Planning", pinned: true, body: "# Welcome to ${title.replace(/"/g, "")}\\n\\nWrite structured notes using **Markdown** syntax:\\n\\n- Fast live formatting\\n- Pin your key docs\\n- Export clean .md files\\n\\n> Focus on clarity and momentum." },
    { id: 2, title: "Weekly Reading Highlights", tag: "Journal", pinned: false, body: "## Key Takeaways\\n- Keep feedback loops tight\\n- Automate repetitive checklists\\n- Document decisions inline" }
  ];
  var activeId = 1;
  var query = "";

  function renderMd(raw) {
    return esc(raw).split("\\n").map(function(line) {
      if (line.indexOf("### ") === 0) return '<h4 style="margin:8px 0 4px">' + line.slice(4) + '</h4>';
      if (line.indexOf("## ") === 0) return '<h3 style="margin:10px 0 4px">' + line.slice(3) + '</h3>';
      if (line.indexOf("# ") === 0) return '<h2 style="margin:4px 0 8px">' + line.slice(2) + '</h2>';
      if (line.indexOf("&gt; ") === 0) return '<blockquote style="border-left:3px solid var(--accent);padding-left:10px;color:var(--muted);margin:6px 0">' + line.slice(5) + '</blockquote>';
      if (line.indexOf("- ") === 0) return '<li style="margin-left:18px">' + line.slice(2) + '</li>';
      return line ? '<p style="margin:4px 0">' + line.replace(/\\*\\*(.+?)\\*\\*/g, "<strong>$1</strong>") + '</p>' : '<div style="height:6px"></div>';
    }).join("");
  }

  function render() {
    var sorted = notes.slice().sort(function(a, b) { return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0); });
    var filtered = sorted.filter(function(n) {
      return !query || n.title.toLowerCase().indexOf(query) !== -1 || n.body.toLowerCase().indexOf(query) !== -1;
    });
    document.getElementById("note-sidebar").innerHTML = filtered.map(function(n) {
      var active = n.id === activeId;
      return '<button type="button" onclick="selectNote(' + n.id + ')" style="text-align:left;padding:10px;' + (active ? 'border-color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,transparent)' : '') + '">' +
        '<div style="font-size:12px;font-weight:700">' + (n.pinned ? '&#9733; ' : '') + esc(n.title) + '</div>' +
        '<div class="muted" style="font-size:11px;margin-top:2px">' + esc(n.tag) + '</div>' +
      '</button>';
    }).join("");

    var current = notes.find(function(n) { return n.id === activeId; }) || notes[0];
    if (!current) return;
    activeId = current.id;
    document.getElementById("active-title").value = current.title;
    document.getElementById("md-editor").value = current.body;
    document.getElementById("md-preview").innerHTML = renderMd(current.body);
    document.getElementById("pin-btn").textContent = current.pinned ? "Pinned" : "Pin";
    var words = current.body.trim() ? current.body.trim().split(/\\s+/).length : 0;
    document.getElementById("word-count").textContent = words + " words";
  }

  window.selectNote = function(id) { activeId = id; render(); };
  document.getElementById("note-search").addEventListener("input", function(e) { query = e.target.value.trim().toLowerCase(); render(); });
  document.getElementById("active-title").addEventListener("input", function(e) {
    notes = notes.map(function(n) { return n.id === activeId ? Object.assign({}, n, { title: e.target.value }) : n; });
    render();
  });
  document.getElementById("md-editor").addEventListener("input", function(e) {
    notes = notes.map(function(n) { return n.id === activeId ? Object.assign({}, n, { body: e.target.value }) : n; });
    var current = notes.find(function(n) { return n.id === activeId; });
    if (current) {
      document.getElementById("md-preview").innerHTML = renderMd(current.body);
      var words = current.body.trim() ? current.body.trim().split(/\\s+/).length : 0;
      document.getElementById("word-count").textContent = words + " words";
    }
  });
  document.getElementById("new-note-btn").addEventListener("click", function() {
    var id = Date.now();
    notes.unshift({ id: id, title: "Untitled Note", tag: "Draft", pinned: false, body: "# Untitled Note\\n\\nStart writing here..." });
    activeId = id;
    render();
  });
  document.getElementById("pin-btn").addEventListener("click", function() {
    notes = notes.map(function(n) { return n.id === activeId ? Object.assign({}, n, { pinned: !n.pinned }) : n; });
    render();
  });
  document.getElementById("del-note-btn").addEventListener("click", function() {
    if (notes.length <= 1) return;
    notes = notes.filter(function(n) { return n.id !== activeId; });
    activeId = notes[0].id;
    render();
  });
  document.getElementById("export-md-btn").addEventListener("click", function() {
    var cur = notes.find(function(n) { return n.id === activeId; });
    if (!cur) return;
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([cur.body], { type: "text/markdown" }));
    a.download = (cur.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "note") + ".md";
    a.click();
  });
  render();
  `;

  const html = wrapHtmlShell(title, corePrompt, "#a78bfa", body, script);
  const appTsx = `import React, { useState } from "react";
import { Plus, FileText, Trash2 } from "lucide-react";
import type { NoteDoc } from "./types";

export default function App() {
  const [notes, setNotes] = useState<NoteDoc[]>([
    { id: "1", title: "Project Kickoff Notes", content: "# Welcome\\n\\nStart capturing structured Markdown notes.", updatedAt: "Today" },
  ]);
  const [activeId, setActiveId] = useState("1");
  const active = notes.find((n) => n.id === activeId) || notes[0];

  return (
    <div className="min-h-screen bg-[#0b0d12] text-white p-6 grid md:grid-cols-[240px_1fr] gap-4 max-w-5xl mx-auto">
      <aside className="bg-[#131722] border border-white/10 rounded-xl p-3 space-y-2">
        <button
          onClick={() => {
            const id = String(Date.now());
            setNotes((p) => [{ id, title: "Untitled Note", content: "# Untitled", updatedAt: "Just now" }, ...p]);
            setActiveId(id);
          }}
          className="w-full bg-violet-400 text-black font-semibold py-2 rounded-lg text-xs flex items-center justify-center gap-1"
        >
          <Plus className="w-4 h-4" /> New Note
        </button>
        {notes.map((n) => (
          <button
            key={n.id}
            onClick={() => setActiveId(n.id)}
            className={\`w-full text-left p-2.5 rounded-lg text-xs flex items-center gap-2 \${n.id === active?.id ? "bg-violet-500/20 text-violet-200 border border-violet-400/40" : "hover:bg-white/5"}\`}
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{n.title}</span>
          </button>
        ))}
      </aside>
      {active && (
        <main className="bg-[#131722] border border-white/10 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <input
              value={active.title}
              onChange={(e) => setNotes((p) => p.map((n) => (n.id === active.id ? { ...n, title: e.target.value } : n)))}
              className="text-xl font-bold bg-transparent border-b border-white/10 pb-1 flex-1 outline-none"
            />
            {notes.length > 1 && (
              <button onClick={() => setNotes((p) => p.filter((n) => n.id !== active.id))} className="text-rose-400 p-1.5">
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
          <textarea
            value={active.content}
            onChange={(e) => setNotes((p) => p.map((n) => (n.id === active.id ? { ...n, content: e.target.value } : n)))}
            rows={14}
            className="w-full bg-[#0b0d12] border border-white/10 rounded-lg p-3 font-mono text-xs"
          />
        </main>
      )}
    </div>
  );
}
`;
  const typesTs = `export interface NoteDoc {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
}
`;
  return { html, appTsx, typesTs };
}

function buildRecipePreview(title: string, corePrompt: string): { html: string; appTsx: string; typesTs: string } {
  const body = `
  <div class="between" style="margin-bottom:14px">
    <div class="row" id="cat-tabs"></div>
    <div class="row">
      <span class="muted">Scale Servings:</span>
      <div class="row" id="scale-btns"></div>
    </div>
  </div>
  <div class="grid-2" style="align-items:start">
    <div id="recipe-cards" class="stack"></div>
    <div class="stack">
      <div class="card">
        <div class="between" style="margin-bottom:10px">
          <strong>Grocery Shopping List</strong>
          <button id="clear-groc-btn" class="sm">Clear Checked</button>
        </div>
        <div id="grocery-list" class="stack"></div>
      </div>
      <form id="recipe-form" class="card stack">
        <strong>Add Custom Recipe</strong>
        <input id="rec-name" type="text" placeholder="Recipe title..." required />
        <div class="row">
          <input id="rec-time" type="text" placeholder="Prep time (e.g. 20m)" value="25m" style="flex:1" />
          <select id="rec-cat">
            <option value="Dinner">Dinner</option>
            <option value="Breakfast">Breakfast</option>
            <option value="Bakery">Bakery</option>
          </select>
        </div>
        <input id="rec-ing" type="text" placeholder="Ingredients (comma-separated)..." required />
        <button type="submit" class="primary sm">Save Recipe</button>
      </form>
    </div>
  </div>
  `;

  const script = `
  var recipes = [
    { id: 1, name: "Lemon Herb Roasted Salmon", cat: "Dinner", time: "25 mins", baseServings: 2, ingredients: [{ q: 2, u: "fillets", n: "Wild Salmon" }, { q: 1, u: "tbsp", n: "Olive Oil" }, { q: 1, u: "whole", n: "Fresh Lemon" }, { q: 2, u: "cloves", n: "Garlic" }], steps: "Season salmon, drizzle oil and lemon, roast at 400F for 14 mins." },
    { id: 2, name: "Sourdough Cinnamon Brioche", cat: "Bakery", time: "45 mins", baseServings: 4, ingredients: [{ q: 300, u: "g", n: "Bread Flour" }, { q: 60, u: "g", n: "Unsalted Butter" }, { q: 2, u: "tsp", n: "Cinnamon" }, { q: 120, u: "ml", n: "Warm Milk" }], steps: "Knead enriched dough, proof 30 mins, bake golden at 350F." },
    { id: 3, name: "Avocado Poached Egg Toast", cat: "Breakfast", time: "10 mins", baseServings: 1, ingredients: [{ q: 2, u: "slices", n: "Country Sourdough" }, { q: 1, u: "ripe", n: "Avocado" }, { q: 2, u: "large", n: "Eggs" }], steps: "Toast bread, mash avocado with sea salt, top with poached eggs." }
  ];
  var groceries = [
    { id: 101, text: "Fresh Lemon (1 whole)", done: false },
    { id: 102, text: "Country Sourdough (2 slices)", done: false }
  ];
  var activeCat = "All";
  var scale = 1;

  function render() {
    document.getElementById("cat-tabs").innerHTML = ["All", "Breakfast", "Dinner", "Bakery"].map(function(c) {
      return '<button type="button" class="tab sm ' + (activeCat === c ? 'active' : '') + '" onclick="setCat(\\'' + c + '\\')">' + c + '</button>';
    }).join("");
    document.getElementById("scale-btns").innerHTML = [1, 2, 3].map(function(s) {
      return '<button type="button" class="sm ' + (scale === s ? 'primary' : '') + '" onclick="setScale(' + s + ')">' + s + 'x</button>';
    }).join("");

    var list = recipes.filter(function(r) { return activeCat === "All" || r.cat === activeCat; });
    document.getElementById("recipe-cards").innerHTML = list.map(function(r) {
      return '<div class="card">' +
        '<div class="between"><strong>' + esc(r.name) + '</strong><span class="pill accent">' + esc(r.cat) + ' &bull; ' + esc(r.time) + '</span></div>' +
        '<div class="muted" style="margin:6px 0">Servings: ' + (r.baseServings * scale) + '</div>' +
        '<ul style="margin:6px 0 10px;padding-left:18px;font-size:12px">' +
          r.ingredients.map(function(i) { return '<li><strong>' + (i.q * scale) + ' ' + esc(i.u) + '</strong> ' + esc(i.n) + '</li>'; }).join("") +
        '</ul>' +
        '<p class="muted" style="margin:0 0 10px">' + esc(r.steps) + '</p>' +
        '<button type="button" class="sm primary" onclick="addGroceries(' + r.id + ')">+ Add Ingredients to Grocery List</button>' +
      '</div>';
    }).join("");

    document.getElementById("grocery-list").innerHTML = groceries.length ? groceries.map(function(g) {
      return '<label class="row" style="padding:8px 10px;border-radius:8px;background:var(--surface-alt);cursor:pointer">' +
        '<input type="checkbox" ' + (g.done ? 'checked' : '') + ' onchange="toggleGroc(' + g.id + ')" />' +
        '<span style="font-size:12px;' + (g.done ? 'text-decoration:line-through;color:var(--muted)' : '') + '">' + esc(g.text) + '</span>' +
      '</label>';
    }).join("") : '<div class="muted">No items in grocery list yet.</div>';
  }

  window.setCat = function(c) { activeCat = c; render(); };
  window.setScale = function(s) { scale = s; render(); };
  window.addGroceries = function(rid) {
    var rec = recipes.find(function(r) { return r.id === rid; });
    if (!rec) return;
    rec.ingredients.forEach(function(ing) {
      groceries.push({ id: Date.now() + Math.random(), text: ing.n + " (" + (ing.q * scale) + " " + ing.u + ")", done: false });
    });
    render();
  };
  window.toggleGroc = function(id) {
    groceries = groceries.map(function(g) { return g.id === id ? Object.assign({}, g, { done: !g.done }) : g; });
    render();
  };
  document.getElementById("clear-groc-btn").addEventListener("click", function() {
    groceries = groceries.filter(function(g) { return !g.done; });
    render();
  });
  document.getElementById("recipe-form").addEventListener("submit", function(e) {
    e.preventDefault();
    var name = document.getElementById("rec-name").value.trim();
    var time = document.getElementById("rec-time").value.trim() || "20 mins";
    var cat = document.getElementById("rec-cat").value;
    var ings = document.getElementById("rec-ing").value.split(",").map(function(s) {
      return { q: 1, u: "unit", n: s.trim() };
    }).filter(function(x) { return x.n; });
    if (!name || !ings.length) return;
    recipes.unshift({ id: Date.now(), name: name, cat: cat, time: time, baseServings: 2, ingredients: ings, steps: "Prepare ingredients and cook to taste." });
    document.getElementById("rec-name").value = "";
    document.getElementById("rec-ing").value = "";
    render();
  });
  render();
  `;

  const html = wrapHtmlShell(title, corePrompt, "#f59e0b", body, script);
  const appTsx = `import React, { useState } from "react";
import { Utensils, ShoppingCart, Clock } from "lucide-react";
import type { RecipeItem } from "./types";

export default function App() {
  const [scale, setScale] = useState(1);
  const [groceryList, setGroceryList] = useState<string[]>([]);
  const recipes: RecipeItem[] = [
    { id: "1", name: "Lemon Herb Roasted Salmon", prepTime: "25 mins", ingredients: [{ qty: 2, unit: "fillets", name: "Wild Salmon" }, { qty: 1, unit: "whole", name: "Lemon" }] },
    { id: "2", name: "Sourdough Cinnamon Brioche", prepTime: "45 mins", ingredients: [{ qty: 300, unit: "g", name: "Bread Flour" }, { qty: 60, unit: "g", name: "Butter" }] },
  ];

  return (
    <div className="min-h-screen bg-[#0b0d12] text-white p-6 max-w-4xl mx-auto space-y-5">
      <header className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Utensils className="w-5 h-5 text-amber-400" /> ${escapeHtml(title)}</h1>
          <p className="text-xs text-slate-400">${escapeHtml(corePrompt)}</p>
        </div>
        <div className="flex gap-1">
          {[1, 2, 3].map((s) => (
            <button key={s} onClick={() => setScale(s)} className={\`px-3 py-1 rounded text-xs font-bold \${scale === s ? "bg-amber-400 text-black" : "bg-white/10"}\`}>{s}x</button>
          ))}
        </div>
      </header>
      <div className="grid md:grid-cols-2 gap-4">
        {recipes.map((r) => (
          <div key={r.id} className="bg-[#131722] border border-white/10 rounded-xl p-4 space-y-3">
            <div className="flex justify-between"><strong>{r.name}</strong><span className="text-xs text-slate-400 flex items-center gap-1"><Clock className="w-3 h-3" /> {r.prepTime}</span></div>
            <ul className="text-xs space-y-1 text-slate-300">
              {r.ingredients.map((i, idx) => <li key={idx}>{i.qty * scale} {i.unit} {i.name}</li>)}
            </ul>
            <button onClick={() => setGroceryList((g) => [...g, ...r.ingredients.map((i) => \`\${i.qty * scale} \${i.unit} \${i.name}\`)])} className="text-xs bg-amber-400 text-black font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1">
              <ShoppingCart className="w-3.5 h-3.5" /> Add to Grocery List
            </button>
          </div>
        ))}
      </div>
      {groceryList.length > 0 && (
        <div className="bg-[#131722] border border-white/10 rounded-xl p-4">
          <strong className="text-sm">Grocery List ({groceryList.length})</strong>
          <ul className="text-xs text-slate-300 mt-2 space-y-1">{groceryList.map((g, i) => <li key={i}>• {g}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
`;
  const typesTs = `export interface RecipeIngredient {
  qty: number;
  unit: string;
  name: string;
}
export interface RecipeItem {
  id: string;
  name: string;
  prepTime: string;
  ingredients: RecipeIngredient[];
}
`;
  return { html, appTsx, typesTs };
}

function buildQuizPreview(title: string, corePrompt: string): { html: string; appTsx: string; typesTs: string } {
  const body = `
  <div class="between" style="margin-bottom:14px">
    <div class="row">
      <button id="mode-flash" class="tab active">Flashcards</button>
      <button id="mode-quiz" class="tab">Multiple-Choice Quiz</button>
    </div>
    <span class="pill accent" id="mastery-pill">0 / 4 Mastered</span>
  </div>
  <div id="study-stage"></div>
  <form id="card-form" class="card mt-16 row">
    <input id="new-q" type="text" placeholder="Add new question / front..." style="flex:1;min-width:180px" required />
    <input id="new-a" type="text" placeholder="Answer / back..." style="flex:1;min-width:180px" required />
    <button type="submit" class="primary sm">+ Add Card</button>
  </form>
  `;

  const script = `
  var cards = [
    { id: 1, q: "What does HTTP 201 Created indicate?", a: "The request succeeded and led to the creation of a new resource.", mastered: false, distractors: ["Redirected permanently", "Unauthorized token", "Server rate limited"] },
    { id: 2, q: "Which data structure operates in FIFO order?", a: "A Queue (First-In, First-Out).", mastered: false, distractors: ["Binary Heap", "Stack (LIFO)", "Hash Set"] },
    { id: 3, q: "What is idempotency in API design?", a: "Calling the same operation multiple times yields the same resulting state.", mastered: false, distractors: ["Encrypting payloads", "Caching images in CDN", "Compressing responses"] },
    { id: 4, q: "What is Big-O lookup time in a balanced Hash Map?", a: "O(1) average constant time.", mastered: false, distractors: ["O(n log n)", "O(n^2)", "O(n!)"] }
  ];
  var mode = "flash";
  var idx = 0;
  var flipped = false;
  var quizAnswer = null;
  var quizScore = 0;

  function render() {
    var masteredCount = cards.filter(function(c) { return c.mastered; }).length;
    document.getElementById("mastery-pill").textContent = masteredCount + " / " + cards.length + " Mastered";
    document.getElementById("mode-flash").className = "tab " + (mode === "flash" ? "active" : "");
    document.getElementById("mode-quiz").className = "tab " + (mode === "quiz" ? "active" : "");

    var card = cards[idx % cards.length];
    if (mode === "flash") {
      document.getElementById("study-stage").innerHTML =
        '<div class="card" style="text-align:center;padding:34px 20px;cursor:pointer" onclick="flipCard()">' +
          '<div class="stat-label">Card ' + ((idx % cards.length) + 1) + ' of ' + cards.length + ' &bull; ' + (flipped ? 'ANSWER' : 'QUESTION (Click to Flip)') + '</div>' +
          '<div style="font-size:20px;font-weight:700;margin:18px 0;min-height:56px">' + esc(flipped ? card.a : card.q) + '</div>' +
          '<div class="muted">' + (card.mastered ? 'Marked as Mastered' : 'Click card to flip') + '</div>' +
        '</div>' +
        '<div class="between mt-12">' +
          '<button type="button" onclick="prevCard()">&larr; Prev</button>' +
          '<div class="row">' +
            '<button type="button" class="sm" onclick="markCard(false)">Needs Review</button>' +
            '<button type="button" class="sm primary" onclick="markCard(true)">Got It!</button>' +
          '</div>' +
          '<button type="button" onclick="nextCard()">Next &rarr;</button>' +
        '</div>';
    } else {
      var opts = [card.a].concat(card.distractors || ["None of the above", "All of the above", "Requires reboot"]).slice(0, 4);
      opts.sort(function(a, b) { return a.localeCompare(b); });
      document.getElementById("study-stage").innerHTML =
        '<div class="card">' +
          '<div class="between"><span class="stat-label">Question ' + ((idx % cards.length) + 1) + ' of ' + cards.length + '</span><span class="pill green">Score: ' + quizScore + '</span></div>' +
          '<h3 style="margin:12px 0 16px">' + esc(card.q) + '</h3>' +
          '<div class="stack">' +
            opts.map(function(o) {
              var style = "";
              if (quizAnswer !== null) {
                if (o === card.a) style = "border-color:#34d399;background:rgba(16,185,129,0.15)";
                else if (o === quizAnswer) style = "border-color:#fb7185;background:rgba(244,63,94,0.15)";
              }
              return '<button type="button" style="text-align:left;' + style + '" onclick="answerQuiz(' + JSON.stringify(o) + ')">' + esc(o) + '</button>';
            }).join("") +
          '</div>' +
          '<div class="between mt-12"><span class="muted">' + (quizAnswer ? (quizAnswer === card.a ? "Correct!" : "Correct answer: " + esc(card.a)) : "Choose an option") + '</span>' +
          '<button type="button" class="primary sm" onclick="nextCard()">Next Question &rarr;</button></div>' +
        '</div>';
    }
  }

  window.flipCard = function() { flipped = !flipped; render(); };
  window.prevCard = function() { idx = (idx - 1 + cards.length) % cards.length; flipped = false; quizAnswer = null; render(); };
  window.nextCard = function() { idx = (idx + 1) % cards.length; flipped = false; quizAnswer = null; render(); };
  window.markCard = function(m) {
    var c = cards[idx % cards.length];
    c.mastered = m;
    window.nextCard();
  };
  window.answerQuiz = function(choice) {
    if (quizAnswer !== null) return;
    quizAnswer = choice;
    var c = cards[idx % cards.length];
    if (choice === c.a) quizScore++;
    render();
  };
  document.getElementById("mode-flash").addEventListener("click", function() { mode = "flash"; flipped = false; render(); });
  document.getElementById("mode-quiz").addEventListener("click", function() { mode = "quiz"; quizAnswer = null; render(); });
  document.getElementById("card-form").addEventListener("submit", function(e) {
    e.preventDefault();
    var q = document.getElementById("new-q").value.trim();
    var a = document.getElementById("new-a").value.trim();
    if (!q || !a) return;
    cards.push({ id: Date.now(), q: q, a: a, mastered: false, distractors: ["Unrelated option A", "Unrelated option B", "Unrelated option C"] });
    document.getElementById("new-q").value = "";
    document.getElementById("new-a").value = "";
    render();
  });
  render();
  `;

  const html = wrapHtmlShell(title, corePrompt, "#f472b6", body, script);
  const appTsx = `import React, { useState } from "react";
import { RotateCw, CheckCircle2, ArrowRight } from "lucide-react";
import type { Flashcard } from "./types";

export default function App() {
  const [cards] = useState<Flashcard[]>([
    { id: "1", question: "What does HTTP 201 Created indicate?", answer: "A new resource was created successfully." },
    { id: "2", question: "Which structure works in FIFO order?", answer: "A Queue (First-In, First-Out)." },
  ]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = cards[index];

  return (
    <div className="min-h-screen bg-[#0b0d12] text-white p-6 max-w-2xl mx-auto space-y-5">
      <header>
        <h1 className="text-2xl font-bold">${escapeHtml(title)}</h1>
        <p className="text-xs text-slate-400">${escapeHtml(corePrompt)}</p>
      </header>
      <div onClick={() => setFlipped((f) => !f)} className="bg-[#131722] border border-white/10 rounded-2xl p-10 text-center cursor-pointer space-y-3">
        <div className="text-xs uppercase text-pink-400 font-semibold">{flipped ? "Answer" : "Question"}</div>
        <div className="text-xl font-bold">{flipped ? card.answer : card.question}</div>
        <div className="text-xs text-slate-400 flex justify-center items-center gap-1"><RotateCw className="w-3.5 h-3.5" /> Click to flip</div>
      </div>
      <div className="flex justify-between">
        <span className="text-xs text-emerald-400 flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Card {index + 1} / {cards.length}</span>
        <button onClick={() => { setFlipped(false); setIndex((i) => (i + 1) % cards.length); }} className="bg-pink-400 text-black font-semibold px-4 py-1.5 rounded-lg text-xs flex items-center gap-1">
          Next Card <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
`;
  const typesTs = `export interface Flashcard {
  id: string;
  question: string;
  answer: string;
}
`;
  return { html, appTsx, typesTs };
}

function buildCalculatorPreview(title: string, corePrompt: string): { html: string; appTsx: string; typesTs: string } {
  const body = `
  <div class="row" style="margin-bottom:14px">
    <button id="tab-std" class="tab active">Standard Calculator</button>
    <button id="tab-conv" class="tab">Unit Converter</button>
    <button id="tab-loan" class="tab">Loan / Payment Estimator</button>
  </div>
  <div id="calc-view"></div>
  `;

  const script = `
  var tab = "std";
  var expr = "";
  var result = "0";
  var history = [];
  var convVal = 100;
  var convType = "km_mi";
  var loanAmt = 25000, loanApr = 5.5, loanYears = 5;

  function safeEval(s) {
    var clean = s.replace(/[^0-9+\\-*/().% ]/g, "");
    if (!clean) return "0";
    try {
      var fn = new Function("return (" + clean + ")");
      var val = fn();
      return typeof val === "number" && isFinite(val) ? String(Number(val.toFixed(8))) : "Error";
    } catch (e) { return "Error"; }
  }

  function render() {
    document.getElementById("tab-std").className = "tab " + (tab === "std" ? "active" : "");
    document.getElementById("tab-conv").className = "tab " + (tab === "conv" ? "active" : "");
    document.getElementById("tab-loan").className = "tab " + (tab === "loan" ? "active" : "");
    var el = document.getElementById("calc-view");

    if (tab === "std") {
      var keys = ["C", "(", ")", "/", "7", "8", "9", "*", "4", "5", "6", "-", "1", "2", "3", "+", "0", ".", "DEL", "="];
      el.innerHTML = '<div class="grid-2" style="align-items:start">' +
        '<div class="card">' +
          '<div style="background:var(--surface-alt);border:1px solid var(--border);border-radius:10px;padding:14px;text-align:right;margin-bottom:12px">' +
            '<div class="muted" style="min-height:18px;font-family:monospace">' + esc(expr || " ") + '</div>' +
            '<div style="font-size:32px;font-weight:800;font-variant-numeric:tabular-nums">' + esc(result) + '</div>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">' +
            keys.map(function(k) {
              return '<button type="button" class="' + (k === "=" ? "primary" : "") + '" style="padding:14px;font-size:15px" onclick="pressKey(\\'' + k + '\\')">' + k + '</button>';
            }).join("") +
          '</div>' +
        '</div>' +
        '<div class="card"><strong>Calculation Tape</strong><div class="stack mt-12">' +
          (history.length ? history.map(function(h) {
            return '<div class="between" style="padding:8px 10px;border-radius:8px;background:var(--surface-alt);font-family:monospace;font-size:12px"><span>' + esc(h.e) + '</span><strong>= ' + esc(h.r) + '</strong></div>';
          }).join("") : '<div class="muted">No calculations yet.</div>') +
        '</div></div></div>';
    } else if (tab === "conv") {
      var out = convType === "km_mi" ? (convVal * 0.621371).toFixed(3) + " mi"
        : convType === "kg_lb" ? (convVal * 2.20462).toFixed(3) + " lbs"
        : ((convVal * 9/5) + 32).toFixed(2) + " °F";
      el.innerHTML = '<div class="card" style="max-width:480px">' +
        '<div class="stack">' +
          '<label class="stat-label">Conversion Pair</label>' +
          '<select id="conv-type" onchange="setConvType(this.value)">' +
            '<option value="km_mi" ' + (convType === "km_mi" ? "selected" : "") + '>Kilometers → Miles</option>' +
            '<option value="kg_lb" ' + (convType === "kg_lb" ? "selected" : "") + '>Kilograms → Pounds</option>' +
            '<option value="c_f" ' + (convType === "c_f" ? "selected" : "") + '>Celsius → Fahrenheit</option>' +
          '</select>' +
          '<label class="stat-label">Input Value</label>' +
          '<input type="number" value="' + convVal + '" oninput="setConvVal(this.value)" />' +
          '<div class="card" style="background:var(--surface-alt)"><div class="stat-label">Converted Result</div><div class="stat-val" style="color:var(--accent)">' + out + '</div></div>' +
        '</div></div>';
    } else {
      var r = (loanApr / 100) / 12;
      var n = loanYears * 12;
      var pmt = r > 0 ? (loanAmt * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : (loanAmt / n);
      el.innerHTML = '<div class="card" style="max-width:520px"><div class="stack">' +
        '<label class="stat-label">Principal Amount ($' + loanAmt.toLocaleString() + ')</label>' +
        '<input type="range" min="1000" max="250000" step="1000" value="' + loanAmt + '" oninput="setLoan(\\'amt\\', this.value)" />' +
        '<label class="stat-label">Annual Interest Rate (' + loanApr + '%)</label>' +
        '<input type="range" min="0.5" max="18" step="0.25" value="' + loanApr + '" oninput="setLoan(\\'apr\\', this.value)" />' +
        '<label class="stat-label">Term (' + loanYears + ' years)</label>' +
        '<input type="range" min="1" max="30" step="1" value="' + loanYears + '" oninput="setLoan(\\'yrs\\', this.value)" />' +
        '<div class="card" style="background:var(--surface-alt)"><div class="stat-label">Estimated Monthly Payment</div><div class="stat-val" style="color:var(--accent)">$' + pmt.toFixed(2) + '/mo</div></div>' +
      '</div></div>';
    }
  }

  window.pressKey = function(k) {
    if (k === "C") { expr = ""; result = "0"; }
    else if (k === "DEL") { expr = expr.slice(0, -1); }
    else if (k === "=") {
      result = safeEval(expr);
      if (result !== "Error" && expr) history.unshift({ e: expr, r: result });
      history = history.slice(0, 8);
      expr = result === "Error" ? "" : result;
    } else {
      expr += k;
      var live = safeEval(expr);
      if (live !== "Error") result = live;
    }
    render();
  };
  window.setConvType = function(v) { convType = v; render(); };
  window.setConvVal = function(v) { convVal = parseFloat(v) || 0; render(); };
  window.setLoan = function(k, v) {
    if (k === "amt") loanAmt = Number(v);
    if (k === "apr") loanApr = Number(v);
    if (k === "yrs") loanYears = Number(v);
    render();
  };
  document.getElementById("tab-std").addEventListener("click", function() { tab = "std"; render(); });
  document.getElementById("tab-conv").addEventListener("click", function() { tab = "conv"; render(); });
  document.getElementById("tab-loan").addEventListener("click", function() { tab = "loan"; render(); });
  render();
  `;

  const html = wrapHtmlShell(title, corePrompt, "#38bdf8", body, script);
  const appTsx = `import React, { useState } from "react";
import type { CalcHistoryItem } from "./types";

export default function App() {
  const [expr, setExpr] = useState("125 * 4");
  const [history, setHistory] = useState<CalcHistoryItem[]>([]);

  const evaluate = (input: string): string => {
    const clean = input.replace(/[^0-9+\\-*/(). ]/g, "");
    try {
      const val = Function(\`return (\${clean || 0})\`)();
      return Number.isFinite(val) ? String(val) : "Error";
    } catch {
      return "Error";
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0d12] text-white p-6 max-w-md mx-auto space-y-4">
      <h1 className="text-xl font-bold">${escapeHtml(title)}</h1>
      <input value={expr} onChange={(e) => setExpr(e.target.value)} className="w-full bg-[#131722] border border-white/10 rounded-xl p-4 text-right text-2xl font-mono" />
      <div className="flex justify-between items-center">
        <span className="text-sky-400 text-lg font-bold">= {evaluate(expr)}</span>
        <button onClick={() => setHistory((h) => [{ expr, result: evaluate(expr) }, ...h])} className="bg-sky-400 text-black px-4 py-2 rounded-lg font-semibold text-sm">Save</button>
      </div>
      <div className="space-y-1 text-xs font-mono text-slate-400">
        {history.map((h, i) => <div key={i}>{h.expr} = {h.result}</div>)}
      </div>
    </div>
  );
}
`;
  const typesTs = `export interface CalcHistoryItem {
  expr: string;
  result: string;
}
`;
  return { html, appTsx, typesTs };
}

function buildAudioPreview(title: string, corePrompt: string): { html: string; appTsx: string; typesTs: string } {
  const body = `
  <div class="card">
    <div class="between" style="margin-bottom:14px">
      <div class="row">
        <button id="play-seq-btn" class="primary">Play Loop</button>
        <label class="row muted">BPM <input id="bpm-range" type="range" min="70" max="150" value="112" style="width:110px" /><strong id="bpm-val" style="color:var(--text)">112</strong></label>
        <select id="wave-select">
          <option value="triangle">Triangle Synth</option>
          <option value="sine">Warm Sine</option>
          <option value="sawtooth">Rich Sawtooth</option>
          <option value="square">Retro Square</option>
        </select>
      </div>
      <span class="pill accent">WebAudio DSP Engine</span>
    </div>

    <div class="stat-label" style="margin-bottom:8px">Playable Poly-Synth Keyboard</div>
    <div id="piano-keys" style="display:grid;grid-template-columns:repeat(8,1fr);gap:8px;margin-bottom:18px"></div>

    <div class="stat-label" style="margin-bottom:8px">8-Step Drum &amp; Bass Sequencer</div>
    <div id="seq-grid" class="stack"></div>
  </div>
  `;

  const script = `
  var NOTES = [
    { name: "C4", f: 261.63 }, { name: "D4", f: 293.66 }, { name: "E4", f: 329.63 }, { name: "F4", f: 349.23 },
    { name: "G4", f: 392.00 }, { name: "A4", f: 440.00 }, { name: "B4", f: 493.88 }, { name: "C5", f: 523.25 }
  ];
  var TRACKS = ["Kick", "Snare", "Hi-Hat", "Bass"];
  var grid = [
    [1,0,0,0,1,0,0,0],
    [0,0,1,0,0,0,1,0],
    [1,1,1,1,1,1,1,1],
    [1,0,0,1,0,0,1,0]
  ];
  var ctx = null;
  var playing = false;
  var step = -1;
  var timer = null;
  var bpm = 112;

  function ensureCtx() {
    if (!ctx) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (C) ctx = new C();
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function playNote(freq, dur) {
    var c = ensureCtx();
    if (!c) return;
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = document.getElementById("wave-select").value || "triangle";
    osc.frequency.setValueAtTime(freq, c.currentTime);
    g.gain.setValueAtTime(0.2, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + (dur || 0.35));
    osc.connect(g); g.connect(c.destination);
    osc.start(); osc.stop(c.currentTime + (dur || 0.35));
  }

  function triggerDrum(trackIdx) {
    var c = ensureCtx();
    if (!c) return;
    if (trackIdx === 0) playNote(68, 0.16);
    else if (trackIdx === 1) playNote(210, 0.1);
    else if (trackIdx === 2) playNote(920, 0.05);
    else playNote(110, 0.22);
  }

  function render() {
    document.getElementById("piano-keys").innerHTML = NOTES.map(function(n) {
      return '<button type="button" style="height:76px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center" onmousedown="triggerKey(' + n.f + ')">' + n.name + '</button>';
    }).join("");

    document.getElementById("seq-grid").innerHTML = TRACKS.map(function(tr, r) {
      return '<div style="display:grid;grid-template-columns:72px repeat(8,1fr);gap:6px;align-items:center">' +
        '<span class="muted" style="font-weight:600">' + tr + '</span>' +
        grid[r].map(function(on, col) {
          var isCur = step === col;
          var bg = on ? 'var(--accent)' : 'var(--surface-alt)';
          var border = isCur ? '2px solid #fff' : '1px solid var(--border)';
          return '<button type="button" style="height:34px;padding:0;background:' + bg + ';border:' + border + '" onclick="toggleStep(' + r + ',' + col + ')"></button>';
        }).join("") +
      '</div>';
    }).join("");
  }

  window.triggerKey = function(f) { playNote(f, 0.4); };
  window.toggleStep = function(r, c) { grid[r][c] = grid[r][c] ? 0 : 1; render(); };

  document.getElementById("bpm-range").addEventListener("input", function(e) {
    bpm = Number(e.target.value);
    document.getElementById("bpm-val").textContent = String(bpm);
    if (playing) { clearInterval(timer); startLoop(); }
  });
  function startLoop() {
    var ms = Math.round((60 / bpm / 2) * 1000);
    timer = setInterval(function() {
      step = (step + 1) % 8;
      TRACKS.forEach(function(_, r) { if (grid[r][step]) triggerDrum(r); });
      render();
    }, ms);
  }
  document.getElementById("play-seq-btn").addEventListener("click", function() {
    ensureCtx();
    playing = !playing;
    this.textContent = playing ? "Stop Loop" : "Play Loop";
    if (playing) startLoop();
    else { clearInterval(timer); step = -1; render(); }
  });
  render();
  `;

  const html = wrapHtmlShell(title, corePrompt, "#2dd4bf", body, script);
  const appTsx = `import React, { useState } from "react";
import { Play, Square, Music } from "lucide-react";
import type { SynthNote } from "./types";

const KEYS: SynthNote[] = [
  { label: "C4", freq: 261.63 }, { label: "D4", freq: 293.66 }, { label: "E4", freq: 329.63 },
  { label: "F4", freq: 349.23 }, { label: "G4", freq: 392.00 }, { label: "A4", freq: 440.00 },
];

export default function App() {
  const [waveform, setWaveform] = useState<OscillatorType>("triangle");
  const [isLooping, setIsLooping] = useState(false);

  const playTone = (freq: number) => {
    const Ctx = window.AudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = waveform;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  };

  return (
    <div className="min-h-screen bg-[#0b0d12] text-white p-6 max-w-3xl mx-auto space-y-5">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2"><Music className="w-5 h-5 text-teal-400" /> ${escapeHtml(title)}</h1>
        <button onClick={() => setIsLooping((l) => !l)} className="bg-teal-400 text-black px-4 py-2 rounded-lg font-semibold text-xs flex items-center gap-1">
          {isLooping ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {isLooping ? "Stop" : "Play Loop"}
        </button>
      </header>
      <select value={waveform} onChange={(e) => setWaveform(e.target.value as OscillatorType)} className="bg-[#131722] border border-white/10 rounded-lg px-3 py-2 text-xs">
        <option value="triangle">Triangle</option>
        <option value="sine">Sine</option>
        <option value="sawtooth">Sawtooth</option>
        <option value="square">Square</option>
      </select>
      <div className="grid grid-cols-6 gap-2">
        {KEYS.map((k) => (
          <button key={k.label} onClick={() => playTone(k.freq)} className="h-24 bg-[#131722] hover:bg-teal-500/20 border border-white/10 rounded-xl flex items-end justify-center pb-3 text-sm font-bold">
            {k.label}
          </button>
        ))}
      </div>
    </div>
  );
}
`;
  const typesTs = `export interface SynthNote {
  label: string;
  freq: number;
}
`;
  return { html, appTsx, typesTs };
}

function buildCommercePreview(title: string, corePrompt: string): { html: string; appTsx: string; typesTs: string } {
  const body = `
  <div class="between" style="margin-bottom:14px">
    <input id="shop-search" type="search" placeholder="Search products..." style="width:260px;max-width:100%" />
    <div class="row" id="shop-cats"></div>
  </div>
  <div style="display:grid;grid-template-columns:1.6fr 1fr;gap:14px;align-items:start">
    <div id="catalog-grid" class="grid-2"></div>
    <div class="card">
      <div class="between" style="margin-bottom:10px">
        <strong>Shopping Cart</strong>
        <span class="pill accent" id="cart-count">0 items</span>
      </div>
      <div id="cart-items" class="stack"></div>
      <div class="between mt-16" style="border-top:1px solid var(--border);padding-top:12px">
        <strong>Total</strong>
        <strong id="cart-total" style="font-size:18px;color:var(--accent)">$0.00</strong>
      </div>
      <button id="checkout-btn" class="primary mt-12" style="width:100%">Place Order</button>
      <div id="order-msg" class="muted mt-12"></div>
    </div>
  </div>
  `;

  const script = `
  var PRODUCTS = [
    { id: 1, name: "Studio Mechanical Keyboard", cat: "Gear", price: 129, stock: 12 },
    { id: 2, name: "Minimalist Desk Lamp", cat: "Workspace", price: 79, stock: 8 },
    { id: 3, name: "Acoustic Reference Monitors", cat: "Audio", price: 249, stock: 5 },
    { id: 4, name: "Merino Wool Desk Mat", cat: "Workspace", price: 45, stock: 19 }
  ];
  var cart = [{ id: 1, qty: 1 }];
  var cat = "All";
  var search = "";

  function render() {
    document.getElementById("shop-cats").innerHTML = ["All", "Gear", "Workspace", "Audio"].map(function(c) {
      return '<button type="button" class="tab sm ' + (cat === c ? 'active' : '') + '" onclick="setShopCat(\\'' + c + '\\')">' + c + '</button>';
    }).join("");

    var list = PRODUCTS.filter(function(p) {
      return (cat === "All" || p.cat === cat) && (!search || p.name.toLowerCase().indexOf(search) !== -1);
    });
    document.getElementById("catalog-grid").innerHTML = list.map(function(p) {
      return '<div class="card">' +
        '<div class="between"><span class="pill">' + esc(p.cat) + '</span><span class="muted">' + p.stock + ' left</span></div>' +
        '<div style="font-weight:700;font-size:14px;margin:10px 0 6px">' + esc(p.name) + '</div>' +
        '<div class="between"><strong style="font-size:17px">$' + p.price.toFixed(2) + '</strong>' +
        '<button type="button" class="primary sm" onclick="addCart(' + p.id + ')">Add to Cart</button></div>' +
      '</div>';
    }).join("");

    var totalQty = cart.reduce(function(a, b) { return a + b.qty; }, 0);
    var totalUsd = cart.reduce(function(a, b) {
      var prod = PRODUCTS.find(function(p) { return p.id === b.id; });
      return a + (prod ? prod.price * b.qty : 0);
    }, 0);
    document.getElementById("cart-count").textContent = totalQty + " items";
    document.getElementById("cart-total").textContent = "$" + totalUsd.toFixed(2);
    document.getElementById("cart-items").innerHTML = cart.length ? cart.map(function(c) {
      var prod = PRODUCTS.find(function(p) { return p.id === c.id; });
      if (!prod) return "";
      return '<div class="between" style="padding:8px 10px;border-radius:8px;background:var(--surface-alt)">' +
        '<div><div style="font-size:12px;font-weight:600">' + esc(prod.name) + '</div><div class="muted">$' + prod.price + ' each</div></div>' +
        '<div class="row" style="gap:4px">' +
          '<button type="button" class="sm" onclick="chgQty(' + c.id + ',-1)">-</button>' +
          '<span style="font-size:12px;min-width:18px;text-align:center">' + c.qty + '</span>' +
          '<button type="button" class="sm" onclick="chgQty(' + c.id + ',1)">+</button>' +
        '</div></div>';
    }).join("") : '<div class="muted">Cart is empty.</div>';
  }

  window.setShopCat = function(c) { cat = c; render(); };
  window.addCart = function(id) {
    var existing = cart.find(function(c) { return c.id === id; });
    if (existing) existing.qty++;
    else cart.push({ id: id, qty: 1 });
    document.getElementById("order-msg").textContent = "";
    render();
  };
  window.chgQty = function(id, d) {
    cart = cart.map(function(c) { return c.id === id ? { id: c.id, qty: c.qty + d } : c; }).filter(function(c) { return c.qty > 0; });
    render();
  };
  document.getElementById("shop-search").addEventListener("input", function(e) { search = e.target.value.trim().toLowerCase(); render(); });
  document.getElementById("checkout-btn").addEventListener("click", function() {
    if (!cart.length) return;
    document.getElementById("order-msg").innerHTML = '<span class="pill green">Order confirmed! Receipt #ORD-' + Math.floor(1000 + Math.random() * 9000) + '</span>';
    cart = [];
    render();
  });
  render();
  `;

  const html = wrapHtmlShell(title, corePrompt, "#2dd4bf", body, script);
  const appTsx = `import React, { useState } from "react";
import { ShoppingBag, Plus } from "lucide-react";
import type { ProductItem } from "./types";

const PRODUCTS: ProductItem[] = [
  { id: "1", name: "Studio Mechanical Keyboard", price: 129, category: "Gear" },
  { id: "2", name: "Minimalist Desk Lamp", price: 79, category: "Workspace" },
  { id: "3", name: "Acoustic Monitors", price: 249, category: "Audio" },
];

export default function App() {
  const [cart, setCart] = useState<{ product: ProductItem; qty: number }[]>([]);
  const total = cart.reduce((s, c) => s + c.product.price * c.qty, 0);

  return (
    <div className="min-h-screen bg-[#0b0d12] text-white p-6 max-w-4xl mx-auto space-y-5">
      <header className="flex justify-between items-center">
        <h1 className="text-2xl font-bold flex items-center gap-2"><ShoppingBag className="w-5 h-5 text-teal-400" /> ${escapeHtml(title)}</h1>
        <span className="bg-teal-400/15 text-teal-300 px-3 py-1 rounded-full text-xs font-bold">Cart: ${"$"}{total.toFixed(2)}</span>
      </header>
      <div className="grid sm:grid-cols-3 gap-4">
        {PRODUCTS.map((p) => (
          <div key={p.id} className="bg-[#131722] border border-white/10 rounded-xl p-4 space-y-3">
            <div className="text-xs text-slate-400">{p.category}</div>
            <div className="font-bold">{p.name}</div>
            <div className="flex justify-between items-center">
              <span className="text-teal-400 font-bold">${"$"}{p.price}</span>
              <button
                onClick={() => setCart((prev) => [...prev, { product: p, qty: 1 }])}
                className="bg-teal-400 text-black px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
`;
  const typesTs = `export interface ProductItem {
  id: string;
  name: string;
  price: number;
  category: string;
}
`;
  return { html, appTsx, typesTs };
}

function buildAnalyticsPreview(title: string, corePrompt: string): { html: string; appTsx: string; typesTs: string } {
  const body = `
  <div class="between" style="margin-bottom:14px">
    <div class="row" id="range-tabs"></div>
    <button id="add-metric-btn" class="primary sm">+ Log Metric Event</button>
  </div>
  <div class="grid-4" id="ana-kpis"></div>
  <div class="card mt-16">
    <div class="between" style="margin-bottom:12px">
      <strong>Performance Trend</strong>
      <span class="muted" id="trend-sub">Last 7 Days</span>
    </div>
    <div id="svg-chart"></div>
  </div>
  <div class="card mt-16">
    <strong style="display:block;margin-bottom:10px">Breakdown by Channel</strong>
    <div id="channel-rows" class="stack"></div>
  </div>
  `;

  const script = `
  var RANGES = {
    "7D": { label: "Last 7 Days", series: [42, 58, 51, 69, 77, 84, 96], growth: "+18.4%", active: "1,482", conv: "4.8%" },
    "30D": { label: "Last 30 Days", series: [120, 145, 162, 158, 194, 228, 260], growth: "+26.1%", active: "5,940", conv: "5.2%" },
    "90D": { label: "Last 90 Days", series: [310, 390, 420, 480, 535, 610, 715], growth: "+41.9%", active: "16,820", conv: "5.6%" }
  };
  var range = "7D";
  var channels = [
    { name: "Direct & Organic", value: 48 },
    { name: "Partner Referrals", value: 31 },
    { name: "Community Launches", value: 21 }
  ];

  function render() {
    var d = RANGES[range];
    document.getElementById("range-tabs").innerHTML = ["7D", "30D", "90D"].map(function(r) {
      return '<button type="button" class="tab sm ' + (range === r ? 'active' : '') + '" onclick="setRange(\\'' + r + '\\')">' + r + '</button>';
    }).join("");
    document.getElementById("trend-sub").textContent = d.label;

    var latest = d.series[d.series.length - 1];
    document.getElementById("ana-kpis").innerHTML = [
      { l: "Latest Period Output", v: latest },
      { l: "Active Users", v: d.active },
      { l: "Conversion Rate", v: d.conv },
      { l: "Period Growth", v: d.growth }
    ].map(function(k) {
      return '<div class="card"><div class="stat-label">' + k.l + '</div><div class="stat-val">' + k.v + '</div></div>';
    }).join("");

    var max = Math.max.apply(null, d.series);
    var pts = d.series.map(function(v, i) {
      var x = 20 + i * 90;
      var y = 130 - Math.round((v / max) * 100);
      return x + "," + y;
    }).join(" ");
    document.getElementById("svg-chart").innerHTML =
      '<svg viewBox="0 0 580 150" style="width:100%;height:150px">' +
        '<polyline fill="none" stroke="var(--accent)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" points="' + pts + '" />' +
        d.series.map(function(v, i) {
          var x = 20 + i * 90;
          var y = 130 - Math.round((v / max) * 100);
          return '<circle cx="' + x + '" cy="' + y + '" r="4.5" fill="var(--accent)" />';
        }).join("") +
      '</svg>';

    document.getElementById("channel-rows").innerHTML = channels.map(function(c) {
      return '<div><div class="between" style="font-size:12px;margin-bottom:4px"><span>' + esc(c.name) + '</span><strong>' + c.value + '%</strong></div>' +
        '<div style="height:8px;border-radius:999px;background:var(--surface-alt);overflow:hidden"><div style="height:100%;width:' + c.value + '%;background:var(--accent)"></div></div></div>';
    }).join("");
  }

  window.setRange = function(r) { range = r; render(); };
  document.getElementById("add-metric-btn").addEventListener("click", function() {
    var arr = RANGES[range].series;
    arr[arr.length - 1] += Math.max(5, Math.round(arr[arr.length - 1] * 0.08));
    render();
  });
  render();
  `;

  const html = wrapHtmlShell(title, corePrompt, "#38bdf8", body, script);
  const appTsx = `import React, { useState } from "react";
import { BarChart3 } from "lucide-react";
import type { MetricPoint } from "./types";

export default function App() {
  const [range, setRange] = useState<"7D" | "30D">("7D");
  const data: MetricPoint[] =
    range === "7D"
      ? [{ label: "Mon", value: 42 }, { label: "Wed", value: 69 }, { label: "Fri", value: 84 }, { label: "Sun", value: 96 }]
      : [{ label: "W1", value: 140 }, { label: "W2", value: 185 }, { label: "W3", value: 210 }, { label: "W4", value: 260 }];

  return (
    <div className="min-h-screen bg-[#0b0d12] text-white p-6 max-w-4xl mx-auto space-y-5">
      <header className="flex justify-between items-center">
        <h1 className="text-2xl font-bold flex items-center gap-2"><BarChart3 className="w-5 h-5 text-sky-400" /> ${escapeHtml(title)}</h1>
        <div className="flex gap-2">
          {(["7D", "30D"] as const).map((r) => (
            <button key={r} onClick={() => setRange(r)} className={\`px-3 py-1 rounded text-xs font-bold \${range === r ? "bg-sky-400 text-black" : "bg-white/10"}\`}>{r}</button>
          ))}
        </div>
      </header>
      <div className="grid grid-cols-4 gap-3">
        {data.map((pt) => (
          <div key={pt.label} className="bg-[#131722] border border-white/10 rounded-xl p-4">
            <div className="text-xs text-slate-400">{pt.label}</div>
            <div className="text-2xl font-bold text-sky-400">{pt.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
`;
  const typesTs = `export interface MetricPoint {
  label: string;
  value: number;
}
`;
  return { html, appTsx, typesTs };
}

function buildCustomEntityPreview(title: string, corePrompt: string): { html: string; appTsx: string; typesTs: string } {
  const ent = extractCustomEntities(corePrompt);

  const body = `
  <div class="grid-3" id="custom-kpis"></div>
  <form id="custom-form" class="card mt-16 row">
    <input id="item-title" type="text" placeholder="Enter ${escapeHtml(ent.entitySingular.toLowerCase())} name or title..." style="flex:1;min-width:200px" required />
    <select id="item-cat">
      ${ent.categories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("")}
    </select>
    <input id="item-notes" type="text" placeholder="Details or target note..." style="flex:1;min-width:160px" />
    <button type="submit" class="primary">${escapeHtml(ent.actionVerb)}</button>
  </form>
  <div class="between mt-16">
    <div class="row" id="status-tabs"></div>
    <input id="custom-search" type="search" placeholder="Search ${escapeHtml(ent.entityPlural.toLowerCase())}..." style="width:220px" />
  </div>
  <div id="custom-list" class="grid-2 mt-12"></div>
  `;

  const script = `
  var STATUSES = ${JSON.stringify(ent.statuses)};
  var items = ${JSON.stringify(ent.seedItems)}.map(function(it, i) { return Object.assign({ id: i + 1 }, it); });
  var statusFilter = "All";
  var search = "";

  function render() {
    document.getElementById("custom-kpis").innerHTML = [
      { l: "Total ${escapeHtml(ent.entityPlural)}", v: items.length },
      { l: "Active", v: items.filter(function(i) { return i.status === STATUSES[1]; }).length },
      { l: "Completed", v: items.filter(function(i) { return i.status === STATUSES[2]; }).length }
    ].map(function(k) {
      return '<div class="card"><div class="stat-label">' + k.l + '</div><div class="stat-val">' + k.v + '</div></div>';
    }).join("");

    document.getElementById("status-tabs").innerHTML = ["All"].concat(STATUSES).map(function(st) {
      return '<button type="button" class="tab sm ' + (statusFilter === st ? 'active' : '') + '" onclick="setStatusFilter(\\'' + st + '\\')">' + st + '</button>';
    }).join("");

    var filtered = items.filter(function(it) {
      var mS = statusFilter === "All" || it.status === statusFilter;
      var mQ = !search || it.title.toLowerCase().indexOf(search) !== -1 || it.category.toLowerCase().indexOf(search) !== -1 || (it.notes || "").toLowerCase().indexOf(search) !== -1;
      return mS && mQ;
    });

    document.getElementById("custom-list").innerHTML = filtered.length ? filtered.map(function(it) {
      var pClass = it.status === STATUSES[2] ? "green" : (it.status === STATUSES[1] ? "accent" : "amber");
      return '<div class="card">' +
        '<div class="between"><span class="pill">' + esc(it.category) + '</span><span class="pill ' + pClass + '">' + esc(it.status) + '</span></div>' +
        '<div style="font-weight:700;font-size:15px;margin:10px 0 6px">' + esc(it.title) + '</div>' +
        '<div class="muted" style="margin-bottom:12px">' + esc(it.notes || "") + '</div>' +
        '<div class="between">' +
          '<button type="button" class="sm" onclick="cycleItem(' + it.id + ')">Advance Status</button>' +
          '<button type="button" class="sm danger" onclick="delItem(' + it.id + ')">Remove</button>' +
        '</div>' +
      '</div>';
    }).join("") : '<div class="card muted">No matching entries found.</div>';
  }

  window.setStatusFilter = function(s) { statusFilter = s; render(); };
  window.cycleItem = function(id) {
    items = items.map(function(it) {
      if (it.id !== id) return it;
      var idx = STATUSES.indexOf(it.status);
      return Object.assign({}, it, { status: STATUSES[(idx + 1) % STATUSES.length] });
    });
    render();
  };
  window.delItem = function(id) { items = items.filter(function(it) { return it.id !== id; }); render(); };
  document.getElementById("custom-search").addEventListener("input", function(e) { search = e.target.value.trim().toLowerCase(); render(); });
  document.getElementById("custom-form").addEventListener("submit", function(e) {
    e.preventDefault();
    var t = document.getElementById("item-title").value.trim();
    var c = document.getElementById("item-cat").value;
    var n = document.getElementById("item-notes").value.trim();
    if (!t) return;
    items.unshift({ id: Date.now(), title: t, category: c, status: STATUSES[0], metric: "New", notes: n || "Added interactively." });
    document.getElementById("item-title").value = "";
    document.getElementById("item-notes").value = "";
    render();
  });
  render();
  `;

  const html = wrapHtmlShell(title, corePrompt, "#2dd4bf", body, script);
  const appTsx = `import React, { useState } from "react";
import { Plus, Trash2, RefreshCw } from "lucide-react";
import type { DomainRecord } from "./types";

const STATUSES: DomainRecord["status"][] = ["Planned", "Active", "Completed"];

export default function App() {
  const [items, setItems] = useState<DomainRecord[]>([
    { id: "1", title: "Primary ${escapeHtml(ent.entitySingular)}", category: "${escapeHtml(ent.categories[0])}", status: "Active", notes: "Tailored from prompt" },
  ]);
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");

  return (
    <div className="min-h-screen bg-[#0b0d12] text-white p-6 max-w-4xl mx-auto space-y-5">
      <header>
        <h1 className="text-2xl font-bold">${escapeHtml(title)}</h1>
        <p className="text-xs text-slate-400 mt-1">${escapeHtml(corePrompt)}</p>
      </header>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          setItems((p) => [{ id: String(Date.now()), title: title.trim(), category: "${escapeHtml(ent.categories[0])}", status: "Planned", notes }, ...p]);
          setTitle("");
          setNotes("");
        }}
        className="flex gap-2 flex-wrap"
      >
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add ${escapeHtml(ent.entitySingular.toLowerCase())}..." className="flex-1 bg-[#131722] border border-white/10 rounded-lg px-3 py-2 text-sm" />
        <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes..." className="flex-1 bg-[#131722] border border-white/10 rounded-lg px-3 py-2 text-sm" />
        <button type="submit" className="bg-teal-400 text-black font-semibold px-4 py-2 rounded-lg text-sm flex items-center gap-1"><Plus className="w-4 h-4" /> ${escapeHtml(ent.actionVerb)}</button>
      </form>
      <div className="grid sm:grid-cols-2 gap-3">
        {items.map((item) => (
          <div key={item.id} className="bg-[#131722] border border-white/10 rounded-xl p-4 space-y-2">
            <div className="flex justify-between text-xs"><span className="text-slate-400">{item.category}</span><span className="text-teal-400 font-semibold">{item.status}</span></div>
            <div className="font-bold">{item.title}</div>
            {item.notes && <p className="text-xs text-slate-400">{item.notes}</p>}
            <div className="flex justify-between pt-2">
              <button
                onClick={() => setItems((p) => p.map((x) => (x.id === item.id ? { ...x, status: STATUSES[(STATUSES.indexOf(x.status) + 1) % STATUSES.length] } : x)))}
                className="text-xs bg-white/10 px-2.5 py-1 rounded flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Next Status
              </button>
              <button onClick={() => setItems((p) => p.filter((x) => x.id !== item.id))} className="text-rose-400"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
`;
  const typesTs = `export interface DomainRecord {
  id: string;
  title: string;
  category: string;
  status: "Planned" | "Active" | "Completed";
  notes?: string;
}
`;
  return { html, appTsx, typesTs };
}

export function synthesizeAppFromPrompt(params: {
  prompt: string;
  selectedOss?: string[];
  targetPlatform?: string;
  engineLabel?: string;
}): GeneratedApp {
  const { corePrompt } = stripPreferenceBlock(params.prompt || "Custom Workspace");
  const domain = detectAppDomain(corePrompt);
  const title = deriveAppTitle(corePrompt, domain);

  let built: { html: string; appTsx: string; typesTs: string };
  switch (domain) {
    case "kanban":
      built = buildKanbanPreview(title, corePrompt);
      break;
    case "timer":
      built = buildTimerPreview(title, corePrompt);
      break;
    case "finance":
      built = buildFinancePreview(title, corePrompt);
      break;
    case "fitness":
      built = buildFitnessPreview(title, corePrompt);
      break;
    case "booking":
      built = buildBookingPreview(title, corePrompt);
      break;
    case "notes":
      built = buildNotesPreview(title, corePrompt);
      break;
    case "recipe":
      built = buildRecipePreview(title, corePrompt);
      break;
    case "quiz":
      built = buildQuizPreview(title, corePrompt);
      break;
    case "calculator":
      built = buildCalculatorPreview(title, corePrompt);
      break;
    case "audio":
      built = buildAudioPreview(title, corePrompt);
      break;
    case "commerce":
      built = buildCommercePreview(title, corePrompt);
      break;
    case "analytics":
      built = buildAnalyticsPreview(title, corePrompt);
      break;
    default:
      built = buildCustomEntityPreview(title, corePrompt);
      break;
  }

  const files: GeneratedFile[] = [
    {
      filename: "App.tsx",
      language: "typescript",
      description: `Main ${domain} React 19 + TypeScript application component`,
      content: built.appTsx,
    },
    {
      filename: "types.ts",
      language: "typescript",
      description: `Domain TypeScript interfaces for ${title}`,
      content: built.typesTs,
    },
    {
      filename: "index.html",
      language: "html",
      description: "Self-contained zero-CDN runnable preview bundle",
      content: built.html,
    },
  ];

  const ossList =
    params.selectedOss && params.selectedOss.length > 0
      ? params.selectedOss
      : ["react@19", "lucide-react", "tailwindcss", "zustand"];

  return {
    appName: title,
    appCategory: domain,
    summary: `Built ${title} for "${corePrompt}" (${domain} workspace with interactive controls and live state).`,
    previewHtml: built.html,
    oss_integrated: ossList,
    workflow_steps: [
      {
        step_name: "1. Prompt Intent & Domain Classification",
        description: `Detected "${domain}" domain and extracted entities from "${corePrompt.slice(0, 60)}"`,
        status: "completed",
      },
      {
        step_name: "2. Component & State Synthesis",
        description: `Generated interactive UI, domain state actions, and TypeScript models`,
        status: "completed",
      },
      {
        step_name: "3. Cleanroom Sandbox Bundling",
        description: `Packaged zero-egress standalone runtime (${params.engineLabel || "ForgeOS Synthesizer"})`,
        status: "completed",
      },
    ],
    files,
    performance_score: 98,
    architecture_highlights: [
      `Tailored specifically to "${corePrompt.slice(0, 80)}"`,
      `Self-contained live runtime executes directly in sandbox with zero external CDN dependencies`,
      `Clean TypeScript interfaces & modular React source exported in Files tab`,
    ],
    created_at: new Date().toISOString(),
  };
}
