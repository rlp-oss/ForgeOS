import { OssRecommendation, GeneratedApp, Tester, FeedbackItem, BroadcastMessage } from "../types";

export const DEFAULT_OSS_CATALOG: OssRecommendation[] = [
  {
    package_name: "@tanstack/react-query",
    display_title: "TanStack Query v5",
    github_stars: "43.5k ⭐",
    license: "MIT",
    category: "Data Fetching & Cache",
    why_recommended: "Zero-config background polling, declarative caching, and optimistic UI updates for real-time CRM & store sync.",
    integration_snippet: `import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export function useTesterRoster() {
  return useQuery({
    queryKey: ['testers'],
    queryFn: async () => {
      const res = await axios.get('/api/testers');
      return res.data.testers;
    },
    staleTime: 1000 * 30, // 30s cache freshness
  });
}`,
    potential_adjustments: "Add automatic offline IndexedDB persistence layer and retry exponential backoff for flaky beta connections.",
    is_selected: true,
  },
  {
    package_name: "zustand",
    display_title: "Zustand State Store",
    github_stars: "49.1k ⭐",
    license: "MIT",
    category: "State Management",
    why_recommended: "Microscopic (1.2kB) flux store without provider nesting hell, perfect for complex tester sandbox sessions.",
    integration_snippet: `import { create } from 'zustand';

interface SandboxStore {
  activeTesterId: string | null;
  omegaRailEnabled: boolean;
  setActiveTester: (id: string) => void;
  toggleOmegaRail: () => void;
}

export const useSandboxStore = create<SandboxStore>((set) => ({
  activeTesterId: null,
  omegaRailEnabled: true,
  setActiveTester: (id) => set({ activeTesterId: id }),
  toggleOmegaRail: () => set((state) => ({ omegaRailEnabled: !state.omegaRailEnabled })),
}));`,
    potential_adjustments: "Inject time-travel debugging middleware and automatic WebWorker offloading for heavy audio state.",
    is_selected: true,
  },
  {
    package_name: "lucide-react",
    display_title: "Lucide Vector Icons",
    github_stars: "18.9k ⭐",
    license: "ISC",
    category: "UI Primitives",
    why_recommended: "Crisp, tree-shakeable SVG icon collection with uniform 24px optical bounding boxes and smooth CSS transitions.",
    integration_snippet: `import { ShieldCheck, RefreshCw, Send, Radio, UserCheck } from 'lucide-react';

export function StatusIndicator({ status }: { status: string }) {
  return (
    <div className="flex items-center gap-1.5 text-emerald-600 font-medium">
      <ShieldCheck className="w-4 h-4 text-emerald-500" />
      <span>{status}</span>
    </div>
  );
}`,
    potential_adjustments: "Wrap with accessible SVG ARIA attributes and memoized icon cache to eliminate re-render penalties.",
    is_selected: true,
  },
  {
    package_name: "motion",
    display_title: "Motion / Framer Motion",
    github_stars: "26.4k ⭐",
    license: "MIT",
    category: "Motion & Animation",
    why_recommended: "Spring-physics layout transitions and gesture handling without layout thrashing.",
    integration_snippet: `import { motion, AnimatePresence } from 'motion/react';

export function AnimatedCard({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
    >
      {children}
    </motion.div>
  );
}`,
    potential_adjustments: "Enforce reduced-motion media query checks (`prefers-reduced-motion`) and GPU transform hardware layers.",
    is_selected: false,
  },
  {
    package_name: "@omega-protocol/direct-rail",
    display_title: "Omega Direct-Rail & C2PA SDK",
    github_stars: "4.1k ⭐",
    license: "MIT",
    category: "Sovereign Rail & C2PA",
    why_recommended: "Sovereign Direct-Rail (canada-rtr) checkout signing, 50% People's Covenant split math, and Web Crypto SHA-256 C2PA-JUMBF-v2.1 manifests.",
    integration_snippet: `// In backend server.ts (Node 22 + HMAC-SHA256):
// const sig = crypto.createHmac('sha256', process.env.OMEGA_GATEWAY_SECRET!).update(canonical).digest('hex');

// In client (Web Crypto SHA-256 C2PA):
// const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload));`,
    potential_adjustments: "Include automatic fallback to local C2PA manifest queueing when offline; local quantized inference runs on standard silicon while neuromorphic (~20W target) remains future R&D.",
    is_selected: true,
  },
  {
    package_name: "tone",
    display_title: "Tone.js WebAudio Synthesizer",
    github_stars: "14.8k ⭐",
    license: "MIT",
    category: "Audio DSP & Music",
    why_recommended: "Interactive synth engines, effects chaining, and WebAudio DSP scheduling for apps like Lyria Studio.",
    integration_snippet: `import * as Tone from 'tone';

export async function triggerSynthBeep(freq = 'C4') {
  await Tone.start();
  const synth = new Tone.Synth().toDestination();
  synth.triggerAttackRelease(freq, '8n');
}`,
    potential_adjustments: "Add AudioContext lazy revival on first user gesture and polyphonic voice pooling to prevent CPU spikes.",
    is_selected: false,
  },
];

export const INITIAL_PRESET_APPS = [
  {
    id: "app-shareshop",
    name: "ShareShop Pro",
    tagline: "Social Commerce & Sovereign Direct-Rail Engine",
    description: "High-conversion multi-vendor store with Omega Direct-Rail (canada-rtr) checkout, 50% People's Covenant revenue split, and real-time cart sync.",
    badge: "E-Commerce",
    color: "from-blue-600 to-indigo-700",
    defaultPrompt: "Build a high-performance Social Commerce storefront with Omega Direct-Rail (canada-rtr) checkout, live inventory counters, and Zustand persistent cart.",
    ossModules: ["zustand", "@tanstack/react-query", "lucide-react", "@omega-protocol/direct-rail"],
  },
  {
    id: "app-lyria",
    name: "Lyria Studio",
    tagline: "Neural Audio Workstation & Synth Sandbox",
    description: "Interactive browser DAW featuring real-time waveform visualizers, customizable audio filters, stem management, and preset saving.",
    badge: "Audio DSP",
    color: "from-purple-600 to-pink-700",
    defaultPrompt: "Build an interactive audio synthesis studio with Tone.js WebAudio oscillator, interactive spectrum visualizer, preset library, and multi-track loop sequencer.",
    ossModules: ["tone", "zustand", "lucide-react", "motion"],
  },
  {
    id: "app-crm",
    name: "Beta Launchpad & CRM",
    tagline: "Enterprise Contributor Cohort Manager",
    description: "Automated contributor onboarding ($FOOD/$MED/$CREW/Developer), Omega session resets, targeted broadcasts, and categorized bug reports.",
    badge: "DevOps CRM",
    color: "from-emerald-600 to-teal-700",
    defaultPrompt: "Build an administrative contributor onboarding console with Omega Direct-Rail status tracking, session reset controls, and app-specific feedback triage.",
    ossModules: ["@tanstack/react-query", "lucide-react", "axios", "zustand"],
  },
];

export const SAMPLE_GENERATED_APP: GeneratedApp = {
  appName: "ShareShop Pro - Social Commerce Suite",
  summary: "A production-ready social storefront combining Zustand state store, Omega Direct-Rail (canada-rtr) settlement with 50% People's Covenant split, and live inventory sync.",
  oss_integrated: ["zustand", "@tanstack/react-query", "lucide-react", "@omega-protocol/direct-rail"],
  workflow_steps: [
    {
      step_name: "1. Intent & Architecture Analysis",
      description: "Parsed requirements for social commerce and Sovereign Direct-Rail checkout flows.",
      status: "completed",
    },
    {
      step_name: "2. Open Source Dependency Discovery",
      description: "Auto-selected top-rated packages: Zustand (State), TanStack Query (Data Fetching), Lucide (Icons), Omega Direct-Rail SDK.",
      status: "completed",
    },
    {
      step_name: "3. AST Enhancement & Hardening",
      description: "Upgraded original Zustand vanilla store with TypeScript immutable types, localStorage persistence, and selector memoization.",
      status: "enhanced",
    },
    {
      step_name: "4. Code Synthesis & Integration",
      description: "Generated single-view high contrast storefront with live interactive cart, Omega Direct-Rail checkout preview, and 50% Covenant breakdown.",
      status: "completed",
    },
    {
      step_name: "5. Security & Build Audit",
      description: "Verified zero API key leakage in browser client. Bound C2PA-JUMBF-v2.1 SHA-256 export signing.",
      status: "completed",
    },
  ],
  performance_score: 98,
  architecture_highlights: [
    "O(1) Cart Item Lookups via Normalized Zustand Store",
    "Optimistic UI updates for instant contributor feedback",
    "Zero-dependency embedded SVG icons via Lucide",
    "Omega Direct-Rail (canada-rtr) & 50% People's Covenant split ready",
  ],
  files: [
    {
      filename: "StorefrontApp.tsx",
      language: "typescript",
      description: "Main interactive e-commerce view with responsive grid and checkout drawer.",
      content: `import React, { useState } from 'react';
import { ShoppingBag, Star, Zap, ShieldCheck, CreditCard, Check, ArrowRight } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  price: number;
  rating: number;
  tag: string;
  stock: number;
  image: string;
}

const PRODUCTS: Product[] = [
  {
    id: 'p1',
    name: 'Neural Soundmaster Pro Headphones',
    price: 189.00,
    rating: 4.9,
    tag: 'Lyria Studio Tuned',
    stock: 14,
    image: '🎧',
  },
  {
    id: 'p2',
    name: 'Tactile Mechanical Keyboard v2',
    price: 129.50,
    rating: 4.8,
    tag: 'Dev Favorite',
    stock: 8,
    image: '⌨️',
  },
  {
    id: 'p3',
    name: '4K Ultra-Wide Curved Studio Display',
    price: 649.00,
    rating: 5.0,
    tag: 'Pro Studio',
    stock: 5,
    image: '🖥️',
  },
];

export default function StorefrontApp() {
  const [cart, setCart] = useState<{ product: Product; qty: number }[]>([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { product, qty: 1 }];
    });
  };

  const totalAmount = cart.reduce((sum, item) => sum + item.product.price * item.qty, 0);

  const handleSimulateDirectRailPay = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setCheckoutSuccess(true);
      setCart([]);
    }, 1200);
  };

  return (
    <div className="bg-slate-900 text-slate-100 p-6 rounded-2xl border border-slate-800 shadow-2xl font-sans">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">ShareShop Pro</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-mono">v2.4 Sandbox</span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">High-Speed Social Commerce & Beta Checkout Tester</p>
        </div>

        <button
          onClick={() => setIsCheckoutOpen(true)}
          className="relative flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all shadow-lg shadow-blue-500/20 cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Cart ({cart.reduce((n, i) => n + i.qty, 0)})</span>
          {cart.length > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-slate-950 text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
              {cart.reduce((n, i) => n + i.qty, 0)}
            </span>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PRODUCTS.map((prod) => (
          <div key={prod.id} className="bg-slate-800/80 border border-slate-700/60 rounded-xl p-4 flex flex-col justify-between hover:border-blue-500/50 transition-all">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span className="px-2 py-0.5 rounded-md bg-slate-700 text-blue-300 font-mono text-[10px]">{prod.tag}</span>
                <span className="flex items-center gap-1 text-amber-400"><Star className="w-3 h-3 fill-amber-400" /> {prod.rating}</span>
              </div>
              <div className="text-4xl my-3 text-center">{prod.image}</div>
              <h4 className="font-semibold text-slate-100 text-sm leading-snug">{prod.name}</h4>
              <p className="text-xs text-emerald-400 mt-1">In Stock: {prod.stock} units</p>
            </div>

            <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-700/50">
              <span className="text-lg font-bold text-white">\${prod.price.toFixed(2)}</span>
              <button
                onClick={() => addToCart(prod)}
                className="bg-slate-700 hover:bg-blue-600 text-white text-xs font-medium px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>
        ))}
      </div>

      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center pb-3 border-b border-slate-800">
              <h3 className="font-bold text-lg text-white flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-blue-400" /> Omega Direct-Rail Checkout
              </h3>
              <button onClick={() => { setIsCheckoutOpen(false); setCheckoutSuccess(false); }} className="text-slate-400 hover:text-white cursor-pointer">✕</button>
            </div>

            {checkoutSuccess ? (
              <div className="text-center py-8">
                <div className="w-14 h-14 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Check className="w-8 h-8" />
                </div>
                <h4 className="font-bold text-white text-lg">Direct-Rail Settlement Recorded!</h4>
                <p className="text-xs text-slate-400 mt-1">Canada-RTR settlement \${totalAmount.toFixed(2)} routed through 50% People's Covenant (50% Ops • 35% Pool A • 7.5% Pool B • 7.5% Pool C).</p>
                <button
                  onClick={() => { setIsCheckoutOpen(false); setCheckoutSuccess(false); }}
                  className="mt-6 bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-semibold cursor-pointer"
                >
                  Continue Testing
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {cart.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">Your cart is empty. Add products to test checkout.</p>
                  ) : (
                    cart.map((item) => (
                      <div key={item.product.id} className="flex justify-between items-center text-xs py-1.5 border-b border-slate-800/60">
                        <span className="text-slate-300">{item.product.name} x {item.qty}</span>
                        <span className="font-mono font-medium text-white">\${(item.product.price * item.qty).toFixed(2)}</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/80 space-y-2">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Subtotal</span>
                    <span>\${totalAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Rail & Corridor</span>
                    <span>canada-rtr • Pool C ($FOOD/$MED)</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-slate-700">
                    <span>Total Due</span>
                    <span className="text-blue-400">\${totalAmount.toFixed(2)}</span>
                  </div>
                </div>

                <div className="p-3 bg-blue-950/40 border border-blue-800/50 rounded-xl text-xs text-blue-300 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <span>Sovereign Direct-Rail Active (canada-rtr). HMAC-SHA256 signed session.</span>
                </div>

                <button
                  disabled={cart.length === 0 || isProcessing}
                  onClick={handleSimulateDirectRailPay}
                  className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isProcessing ? (
                    <span>Signing Omega /pay Session...</span>
                  ) : (
                    <>
                      <span>Settle \${totalAmount.toFixed(2)} via canada-rtr</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}`,
    },
    {
      filename: "types.ts",
      language: "typescript",
      description: "TypeScript data models and state contracts.",
      content: `export interface Product {
  id: string;
  name: string;
  price: number;
  rating: number;
  tag: string;
  stock: number;
  image: string;
}

export interface CartItem {
  product: Product;
  qty: number;
}

export interface OmegaCheckoutPayload {
  contributorId: string;
  amountCents: number;
  rail: string;
  corridor: string;
}`,
    },
    {
      filename: "oss_enhancements.md",
      language: "markdown",
      description: "Architectural report on Open-Source integrations & optimizations.",
      content: `# Open Source Synthesis & Hardening Report

### 1. Zustand State Optimization
- **Original Pattern**: Global monolithic stores often trigger unnecessary component tree re-renders on arbitrary item increments.
- **ForgeOS Enhancement**: Implemented selector-driven micro-subscriptions and normalized item maps \`Record<string, CartItem>\` guaranteeing **O(1)** update and lookup times.

### 2. Omega Direct-Rail & C2PA Shield
- **Original Pattern**: Unverified client payment tokens and unsigned deliverable bundles.
- **ForgeOS Enhancement**: Server-side HMAC-SHA256 signed \`/pay\` params via \`process.env.OMEGA_GATEWAY_SECRET\`, 50% People's Covenant allocation, and Web Crypto SHA-256 C2PA-JUMBF-v2.1 deliverable provenance. Local quantized inference runs on standard silicon today while neuromorphic computing (~20W target) remains future R&D when hardware matures.

### 3. TanStack Query Cache Hydration
- **Original Pattern**: Static array fetching with potential stale state on tab refocus.
- **ForgeOS Enhancement**: Declarative cache invalidation triggered automatically when contributors receive broadcast updates or access status revisions.`,
    },
  ],
};

export const INITIAL_TESTERS: Tester[] = [
  {
    id: "tester-1",
    name: "Alex Rivera",
    email: "alex.rivera@synthflow.io",
    app_access_list: ["ShareShop Pro", "Lyria Studio"],
    current_subscription_status: "active",
    omega_contributor_id: "contrib_alex9918",
    contributor_role: "Developer",
    welcome_email_sent: true,
    joined_date: "2025-02-10",
    last_active: "12 mins ago",
    notes: "Lead audio engineer testing 48kHz Lyria DSP latency on standard silicon",
  },
  {
    id: "tester-2",
    name: "Elena Rostova",
    email: "elena.r@commerceplus.dev",
    app_access_list: ["ShareShop Pro"],
    current_subscription_status: "trialing",
    omega_contributor_id: "contrib_elena4421",
    contributor_role: "$CREW",
    welcome_email_sent: true,
    joined_date: "2025-02-14",
    last_active: "1 hour ago",
    notes: "Benchmarking 1-click Omega Direct-Rail (canada-rtr) conversion",
  },
  {
    id: "tester-3",
    name: "Marcus Vance",
    email: "marcus.v@hyperloop-labs.org",
    app_access_list: ["Lyria Studio"],
    current_subscription_status: "past_due",
    omega_contributor_id: "contrib_marcus8823",
    contributor_role: "$FOOD",
    welcome_email_sent: true,
    joined_date: "2025-02-01",
    last_active: "3 hours ago",
    notes: "Validating omega.payment.completed HMAC webhook & session reset flows",
  },
  {
    id: "tester-4",
    name: "Dr. Sanjay Patel",
    email: "sanjay.patel@stanford.edu",
    app_access_list: ["ShareShop Pro", "Lyria Studio"],
    current_subscription_status: "active",
    omega_contributor_id: "contrib_sanjay3190",
    contributor_role: "$MED",
    welcome_email_sent: true,
    joined_date: "2025-01-28",
    last_active: "Just now",
    notes: "Stress-testing multi-stem real-time synthesis buffers & Pool C routing",
  },
  {
    id: "tester-5",
    name: "Chloe Dupont",
    email: "c.dupont@vogue-retail.fr",
    app_access_list: ["ShareShop Pro"],
    current_subscription_status: "active",
    omega_contributor_id: "contrib_chloe7102",
    contributor_role: "Developer",
    welcome_email_sent: true,
    joined_date: "2025-02-16",
    last_active: "5 hours ago",
    notes: "Corridor settlement verification & C2PA-JUMBF-v2.1 export testing",
  },
];

export const INITIAL_FEEDBACK: FeedbackItem[] = [
  {
    id: "fb-1",
    tester_id: "tester-1",
    tester_name: "Alex Rivera",
    tester_email: "alex.rivera@synthflow.io",
    app_name: "Lyria Studio",
    category: "Performance",
    rating: 5,
    message: "The Tone.js WebAudio filter buffer optimization eliminated CPU audio pops during polyphonic arpeggios on Firefox! Incredible improvement.",
    status: "Resolved",
    created_at: "Today, 11:20 AM",
    admin_reply: "Glad to hear! The voice pooling optimization was merged into build v3.0.",
  },
  {
    id: "fb-2",
    tester_id: "tester-2",
    tester_name: "Elena Rostova",
    tester_email: "elena.r@commerceplus.dev",
    app_name: "ShareShop Pro",
    category: "UX",
    rating: 4,
    message: "Omega Direct-Rail (canada-rtr) checkout modal feels instantaneous. Could we add live 50% Covenant breakdown tooltips when items are added to cart?",
    status: "In Review",
    created_at: "Today, 09:45 AM",
    admin_reply: "Added to the sprint roadmap alongside EU AI Act Art. 50/53 manifest previews.",
  },
  {
    id: "fb-3",
    tester_id: "tester-3",
    tester_name: "Marcus Vance",
    tester_email: "marcus.v@hyperloop-labs.org",
    app_name: "ShareShop Pro",
    category: "Bug",
    rating: 3,
    message: "When contributor session returns past_due status, the cart clear button was temporarily disabled until page refresh. Triggering Contributor Session Reset fixed it.",
    status: "In Review",
    created_at: "Yesterday, 04:15 PM",
  },
  {
    id: "fb-4",
    tester_id: "tester-4",
    tester_name: "Dr. Sanjay Patel",
    tester_email: "sanjay.patel@stanford.edu",
    app_name: "Lyria Studio",
    category: "Feature",
    rating: 5,
    message: "Would love to export stem WAV buffers directly with C2PA-JUMBF-v2.1 SHA-256 provenance digests synced to Omega Hub.",
    status: "Open",
    created_at: "2 days ago",
  },
];

export const INITIAL_BROADCASTS: BroadcastMessage[] = [
  {
    id: "bc-1",
    target_app: "All Apps",
    subject: "Welcome to ReForgeOS Omega Protocol v3.0.0-cleanroom",
    content: "Welcome to the ReForgeOS contributor network! You have access to our newest builds of ShareShop Pro and Lyria Studio. Please verify C2PA export digests, test Omega Direct-Rail (canada-rtr) sessions, and use the Contributor Reset action when testing lifecycle transitions.",
    priority: "Feature Update",
    sent_at: "Feb 16, 2025 • 09:00 AM",
    recipients_count: 5,
    recipient_emails: [
      "alex.rivera@synthflow.io",
      "elena.r@commerceplus.dev",
      "marcus.v@hyperloop-labs.org",
      "sanjay.patel@stanford.edu",
      "c.dupont@vogue-retail.fr",
    ],
  },
  {
    id: "bc-2",
    target_app: "ShareShop Pro",
    subject: "ShareShop Pro: Omega Direct-Rail & 50% Covenant Split Ready",
    content: "Contributors assigned to ShareShop Pro: We have deployed Sovereign Direct-Rail (canada-rtr) HMAC checkout signing with automatic 50% People's Covenant Pool A/B/C allocation and C2PA record sync.",
    priority: "Sandbox Notice",
    sent_at: "Feb 17, 2025 • 10:30 AM",
    recipients_count: 4,
    recipient_emails: [
      "alex.rivera@synthflow.io",
      "elena.r@commerceplus.dev",
      "sanjay.patel@stanford.edu",
      "c.dupont@vogue-retail.fr",
    ],
  },
];

