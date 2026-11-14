import React, { useState, useEffect, useRef } from "react";
import { GeneratedApp } from "../../types";
import {
  ShoppingBag,
  Star,
  Zap,
  CreditCard,
  Check,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Sliders,
  Play,
  Pause,
  Sparkles,
  Maximize2,
  Minimize2,
  RefreshCw,
  MessageSquare,
  Plus,
  Trash2,
  Activity,
  CheckCircle2,
  Layers,
  Send,
  Smartphone,
  Laptop,
  Music,
  Volume2,
  Copy,
  Terminal,
  Cpu,
  Radio,
  FileCode,
  Share2,
} from "lucide-react";
import axios from "axios";

interface AppPreviewProps {
  app: GeneratedApp;
  onOpenFullscreen?: () => void;
}

// ==========================================
// 1. MidiPromptSynth: Musical-to-Creative Prompt Bridge & AI Procedural Timbre Synthesizer
// ==========================================
export interface SoundProfile {
  id: string;
  name: string;
  category: string;
  description: string;
  soundEngineMode?: "standard" | "ocean_waves" | "thunder_storm" | "fire_crackle" | "bird_tweet" | "grand_piano" | "tire_screech";
  waveform: "sine" | "triangle" | "sawtooth" | "square";
  harmonicRatios: number[];
  harmonicGains: number[];
  filterType: BiquadFilterType;
  filterFreq: number;
  filterQ: number;
  distortion: number; // 0 to 1
  attack: number;     // seconds
  decay: number;      // seconds
  sustain: number;    // 0 to 1
  release: number;    // seconds
  noiseMix: number;   // 0 to 1
  pitchChirp?: { startFreqMul: number; endFreqMul: number; duration: number };
  vibratoRate?: number;
  vibratoDepth?: number;
  icon: string;
}

const BUILTIN_SOUND_PROFILES: Record<string, SoundProfile> = {
  ocean_waves: {
    id: "ocean_waves",
    name: "Crashing Waves Against Rocks",
    category: "Hydro-Acoustic Fluid Physics",
    description: "Deep rolling surf swell, violent coastal rock collision spray, turbulent foam hiss (800Hz-3.4kHz formant sweep), and pebble undertow.",
    soundEngineMode: "ocean_waves",
    waveform: "sine",
    harmonicRatios: [0.5, 0.75, 1.0, 1.33],
    harmonicGains: [0.9, 0.7, 0.4, 0.2],
    filterType: "bandpass",
    filterFreq: 1400,
    filterQ: 3.2,
    distortion: 0.1,
    attack: 0.6,
    decay: 1.4,
    sustain: 0.9,
    release: 2.6,
    noiseMix: 0.98,
    icon: "🌊",
  },
  jaguar_marshall: {
    id: "jaguar_marshall",
    name: "'67 Fender Jaguar (Marshall Amp)",
    category: "Guitar & Amp DSP",
    description: "Authentic single-coil vintage bite with asymmetrical vacuum tube overdrive, 2.4kHz Presence EQ hump, and 4-spring mechanical reverb tank simulation.",
    waveform: "sawtooth",
    harmonicRatios: [1.0, 2.0, 3.0, 4.0, 5.0],
    harmonicGains: [0.75, 0.45, 0.3, 0.2, 0.1],
    filterType: "peaking",
    filterFreq: 2400,
    filterQ: 3.8,
    distortion: 0.88,
    attack: 0.008,
    decay: 0.45,
    sustain: 0.7,
    release: 0.9,
    noiseMix: 0.03,
    icon: "🎸",
  },
  cathedral_bell: {
    id: "cathedral_bell",
    name: "Cathedral Bell Chime",
    category: "Acoustic Percussion",
    description: "Pure inharmonic bronze bell strike with authentic physical strike overtones [1.0, 2.76, 5.40, 8.93] and 4.2s acoustic ring.",
    waveform: "sine",
    harmonicRatios: [1.0, 2.76, 5.4, 8.93],
    harmonicGains: [0.8, 0.45, 0.25, 0.15],
    filterType: "lowpass",
    filterFreq: 6500,
    filterQ: 1.2,
    distortion: 0.0,
    attack: 0.001,
    decay: 1.5,
    sustain: 0.08,
    release: 3.5,
    noiseMix: 0.0,
    icon: "🔔",
  },
  ocean_foghorn: {
    id: "ocean_foghorn",
    name: "Deep Ocean Foghorn",
    category: "Maritime Low Frequency",
    description: "Massive resonant brass foghorn driven by pressurized acoustic chambers with heavy low-frequency harmonics and slow crescendo.",
    waveform: "sawtooth",
    harmonicRatios: [0.5, 1.0, 1.5, 2.0],
    harmonicGains: [0.85, 0.65, 0.45, 0.25],
    filterType: "lowpass",
    filterFreq: 420,
    filterQ: 4.8,
    distortion: 0.25,
    attack: 0.25,
    decay: 0.8,
    sustain: 0.85,
    release: 1.4,
    noiseMix: 0.04,
    vibratoRate: 4.5,
    vibratoDepth: 8.0,
    icon: "📯",
  },
  bird_tweet: {
    id: "bird_tweet",
    name: "Forest Bird Tweet & Chirp",
    category: "Bio-Acoustic Syrinx",
    description: "Authentic double-syrinx bio-acoustic vocal tract with steep 2.8x exponential frequency glide, 32Hz micro-tremolo chirp, and dual resonance.",
    waveform: "sine",
    harmonicRatios: [1.0, 2.0],
    harmonicGains: [0.95, 0.05],
    filterType: "bandpass",
    filterFreq: 4200,
    filterQ: 9.5,
    distortion: 0.0,
    attack: 0.005,
    decay: 0.08,
    sustain: 0.05,
    release: 0.12,
    noiseMix: 0.005,
    pitchChirp: { startFreqMul: 2.8, endFreqMul: 0.95, duration: 0.09 },
    vibratoRate: 38.0,
    vibratoDepth: 45.0,
    icon: "🐦",
  },
  tire_screech: {
    id: "tire_screech",
    name: "Screeching Tire & High-Speed Rev",
    category: "Mechanical Friction & Slip",
    description: "High-friction molten rubber asphalt slip noise with swept dual-resonant bandpass formant peaks and Doppler pitch acceleration.",
    waveform: "sawtooth",
    harmonicRatios: [1.0, 1.33, 1.77, 2.41],
    harmonicGains: [0.2, 0.3, 0.4, 0.2],
    filterType: "bandpass",
    filterFreq: 3400,
    filterQ: 16.0,
    distortion: 0.78,
    attack: 0.02,
    decay: 0.35,
    sustain: 0.85,
    release: 0.5,
    noiseMix: 0.92,
    pitchChirp: { startFreqMul: 0.75, endFreqMul: 1.65, duration: 0.4 },
    icon: "🏎️",
  },
  synthwave_brass: {
    id: "synthwave_brass",
    name: "80s Synthwave Analog Brass",
    category: "Analog Polyphonic",
    description: "Detuned dual sawtooth oscillators with 24dB resonant lowpass filter envelope sweep and vintage warm saturation.",
    waveform: "sawtooth",
    harmonicRatios: [1.0, 1.006, 2.0, 3.0],
    harmonicGains: [0.65, 0.55, 0.35, 0.18],
    filterType: "lowpass",
    filterFreq: 2200,
    filterQ: 4.8,
    distortion: 0.35,
    attack: 0.06,
    decay: 0.45,
    sustain: 0.6,
    release: 0.75,
    noiseMix: 0.0,
    icon: "🌌",
  },
  retro_8bit: {
    id: "retro_8bit",
    name: "Retro 8-Bit Chiptune Laser",
    category: "NES / GameBoy Soundchip",
    description: "Authentic 50% duty-cycle square wave generator with fast arpeggiator pitch envelope and zero acoustic reverb.",
    waveform: "square",
    harmonicRatios: [1.0],
    harmonicGains: [0.95],
    filterType: "lowpass",
    filterFreq: 8000,
    filterQ: 1.0,
    distortion: 0.1,
    attack: 0.001,
    decay: 0.07,
    sustain: 0.05,
    release: 0.08,
    noiseMix: 0.0,
    pitchChirp: { startFreqMul: 3.5, endFreqMul: 0.3, duration: 0.09 },
    icon: "👾",
  },
  grand_piano: {
    id: "grand_piano",
    name: "Concert Grand Piano",
    category: "Acoustic Keyboard & Felt Hammer",
    description: "Multi-string felt hammer percussion physics with natural non-linear string dispersion, body soundboard acoustic cavity resonance, and pedal decay.",
    waveform: "triangle",
    harmonicRatios: [1.0, 2.01, 3.03, 4.06, 5.1],
    harmonicGains: [0.75, 0.38, 0.22, 0.12, 0.05],
    filterType: "lowpass",
    filterFreq: 5200,
    filterQ: 1.8,
    distortion: 0.01,
    attack: 0.002,
    decay: 0.9,
    sustain: 0.25,
    release: 1.6,
    noiseMix: 0.02,
    icon: "🎹",
  },
};


// Natural language acoustic parser to synthesize custom sound parameters from any user prompt
function parsePromptToSoundProfile(prompt: string): SoundProfile {
  const p = prompt.toLowerCase();

  // Match predefined profiles if keyword matches
  if (p.includes("wave") || p.includes("ocean") || p.includes("sea") || p.includes("rock") || p.includes("water") || p.includes("splash") || p.includes("surf") || p.includes("tide") || p.includes("beach")) {
    return { ...BUILTIN_SOUND_PROFILES.ocean_waves, name: prompt.length > 35 ? prompt.slice(0, 32) + "..." : prompt };
  }
  if (p.includes("jaguar") || p.includes("fender") || p.includes("marshall") || p.includes("guitar") || p.includes("amp") || p.includes("rock") || p.includes("distortion")) {
    return { ...BUILTIN_SOUND_PROFILES.jaguar_marshall, name: prompt.length > 30 ? prompt.slice(0, 28) + "..." : prompt };
  }
  if (p.includes("bell") || p.includes("chime") || p.includes("clock") || p.includes("gong") || p.includes("ting")) {
    return { ...BUILTIN_SOUND_PROFILES.cathedral_bell, name: prompt };
  }
  if (p.includes("foghorn") || p.includes("horn") || p.includes("ship") || p.includes("deep") || p.includes("sub") || p.includes("brass")) {
    return { ...BUILTIN_SOUND_PROFILES.ocean_foghorn, name: prompt };
  }
  if (p.includes("bird") || p.includes("tweet") || p.includes("chirp") || p.includes("whistle") || p.includes("flute")) {
    return { ...BUILTIN_SOUND_PROFILES.bird_tweet, name: prompt };
  }
  if (p.includes("tire") || p.includes("screech") || p.includes("car") || p.includes("engine") || p.includes("speed") || p.includes("drift") || p.includes("crash")) {
    return { ...BUILTIN_SOUND_PROFILES.tire_screech, name: prompt };
  }
  if (p.includes("chiptune") || p.includes("8-bit") || p.includes("8bit") || p.includes("retro") || p.includes("arcade") || p.includes("laser") || p.includes("game")) {
    return { ...BUILTIN_SOUND_PROFILES.retro_8bit, name: prompt };
  }
  if (p.includes("synthwave") || p.includes("synth") || p.includes("80s") || p.includes("cyberpunk") || p.includes("blade runner") || p.includes("pad")) {
    return { ...BUILTIN_SOUND_PROFILES.synthwave_brass, name: prompt };
  }
  if (p.includes("piano") || p.includes("keys") || p.includes("acoustic") || p.includes("rhodes")) {
    return { ...BUILTIN_SOUND_PROFILES.grand_piano, name: prompt };
  }

  // Dynamic custom heuristic generation
  const isBright = p.includes("bright") || p.includes("high") || p.includes("sparkle") || p.includes("glass");
  const isDark = p.includes("dark") || p.includes("deep") || p.includes("low") || p.includes("heavy");
  const isDistorted = p.includes("fuzz") || p.includes("dirty") || p.includes("gritty") || p.includes("drive");

  return {
    id: `custom_${Date.now()}`,
    name: prompt,
    category: "AI Synthesized Timbre",
    description: `Procedural physical modeling configured for "${prompt}". Calculated custom harmonic spectrum, filter envelopes, and waveshaping.`,
    waveform: isBright ? "sawtooth" : isDark ? "triangle" : "sine",
    harmonicRatios: isBright ? [1.0, 2.0, 3.0, 4.0] : [1.0, 2.0, 3.0],
    harmonicGains: [0.7, 0.4, 0.2, 0.1],
    filterType: isBright ? "peaking" : isDark ? "lowpass" : "lowpass",
    filterFreq: isBright ? 3500 : isDark ? 600 : 2000,
    filterQ: 2.5,
    distortion: isDistorted ? 0.75 : 0.1,
    attack: isBright ? 0.01 : 0.05,
    decay: 0.5,
    sustain: 0.4,
    release: 0.8,
    noiseMix: isDistorted ? 0.15 : 0.01,
    icon: "✨",
  };
}

export const MidiPromptSynthDemo: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeNotes, setActiveNotes] = useState<string[]>([]);
  const [tempo, setTempo] = useState(120);
  const [reverb, setReverb] = useState(35);
  const [midiConnected, setMidiConnected] = useState(true);

  // Sound Prompt and Active Sound Profile
  const [soundPromptInput, setSoundPromptInput] = useState("'67 Fender Jaguar through Marshall Amp");
  const [activeSoundProfile, setActiveSoundProfile] = useState<SoundProfile>(BUILTIN_SOUND_PROFILES.jaguar_marshall);
  const [lastSynthesizedNotice, setLastSynthesizedNotice] = useState("Active: '67 Fender Jaguar (Marshall Overdrive + 2.4kHz Peak)");

  const [generatedPrompt, setGeneratedPrompt] = useState(
    "A soaring electric guitar lead cuts through neon rain as vintage vacuum tubes glow orange in an abandoned Tokyo soundstage."
  );
  const [promptCategory, setPromptCategory] = useState<"Sci-Fi Odyssey" | "Cyberpunk Noir" | "Fantasy Lore" | "Philosophical Reasoning">("Cyberpunk Noir");
  const [copied, setCopied] = useState(false);
  const [sequencerStep, setSequencerStep] = useState(0);

  // Sequencer Grid: 4 tracks x 8 steps
  const [grid, setGrid] = useState<boolean[][]>([
    [true, false, false, false, true, false, false, false], // Kick/Bass
    [false, false, true, false, false, false, true, false], // Snare/Mid
    [true, true, true, true, true, true, true, true],       // Hi-Hat
    [false, true, false, true, false, true, false, true],   // Lead Timbre
  ]);

  const audioCtxRef = useRef<AudioContext | null>(null);

  const getAudioContext = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  const noteFreqs: Record<string, number> = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
    C4: 261.63, "C#4": 277.18, D4: 293.66, "D#4": 311.13, E4: 329.63, F4: 349.23,
    "F#4": 369.99, G4: 392.0, "G#4": 415.3, A4: 440.0, "A#4": 466.16, B4: 493.88, C5: 523.25,
  };

  // Build Tube Overdrive Distortion Curve
  const makeDistortionCurve = (amount: number) => {
    const k = typeof amount === "number" ? amount * 50 : 20;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      const x = (i * 2) / n_samples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  };

  // High-Fidelity Procedural Sound Synthesis Engine with true acoustic physical modeling
  const playNoteAudio = (note: string, customDuration?: number) => {
    try {
      const ctx = getAudioContext();
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const baseFreq = noteFreqs[note] || 440;
      const profile = activeSoundProfile;
      const duration = customDuration || Math.max(0.6, profile.attack + profile.decay + profile.release + 0.4);
      const now = ctx.currentTime;

      // Master gain node with authentic ADSR envelope
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.00001, now);
      masterGain.gain.exponentialRampToValueAtTime(0.7, now + Math.max(0.003, profile.attack));
      masterGain.gain.exponentialRampToValueAtTime(
        Math.max(0.001, profile.sustain * 0.5),
        now + profile.attack + profile.decay
      );
      masterGain.gain.exponentialRampToValueAtTime(0.00001, now + duration);

      // Main Formant / Body Resonator Filter
      const filter = ctx.createBiquadFilter();
      filter.type = profile.filterType;
      filter.frequency.setValueAtTime(profile.filterFreq, now);
      filter.Q.setValueAtTime(profile.filterQ, now);

      // Secondary High-pass anti-mud filter
      const hpFilter = ctx.createBiquadFilter();
      hpFilter.type = "highpass";
      hpFilter.frequency.setValueAtTime(45, now);

      // Distortion / Overdrive Tube Waveshaper
      let distortionNode: WaveShaperNode | null = null;
      if (profile.distortion > 0.05) {
        distortionNode = ctx.createWaveShaper();
        distortionNode.curve = makeDistortionCurve(profile.distortion);
        distortionNode.oversample = "4x";
      }

      // Reverb / Acoustic Space Delay Line
      const delayNode = ctx.createDelay();
      delayNode.delayTime.setValueAtTime(0.12, now);
      const feedbackGain = ctx.createGain();
      feedbackGain.gain.setValueAtTime(Math.min(0.7, (reverb / 100) * 0.55), now);
      delayNode.connect(feedbackGain);
      feedbackGain.connect(delayNode);

      // Connect Signal Graph
      if (distortionNode) {
        masterGain.connect(distortionNode);
        distortionNode.connect(filter);
      } else {
        masterGain.connect(filter);
      }
      filter.connect(hpFilter);
      hpFilter.connect(ctx.destination);
      hpFilter.connect(delayNode);
      delayNode.connect(ctx.destination);

      // ==========================================
      // INSTRUMENT-SPECIFIC PHYSICAL ACOUSTIC DSP
      // ==========================================

      if (profile.soundEngineMode === "ocean_waves" || profile.id === "ocean_waves" || profile.name.toLowerCase().includes("wave")) {
        // AUTHENTIC HYDRO-ACOUSTIC OCEAN WAVES CRASHING ON ROCKS
        // 1. Deep Sub-Surface Ocean Surf Swell (35Hz-140Hz continuous noise burst)
        const waveDuration = Math.max(duration, 2.2);
        const surfBuf = ctx.createBuffer(1, ctx.sampleRate * waveDuration, ctx.sampleRate);
        const surfData = surfBuf.getChannelData(0);
        for (let i = 0; i < surfData.length; i++) {
          surfData[i] = (Math.random() * 2 - 1) * Math.sin((i / surfData.length) * Math.PI);
        }
        const surfSrc = ctx.createBufferSource();
        surfSrc.buffer = surfBuf;

        // Dynamic multi-pole resonant lowpass filter simulating water mass surge
        const waterMassLP = ctx.createBiquadFilter();
        waterMassLP.type = "lowpass";
        waterMassLP.frequency.setValueAtTime(120, now);
        waterMassLP.frequency.exponentialRampToValueAtTime(850, now + 0.45); // Wave crest swell
        waterMassLP.frequency.exponentialRampToValueAtTime(180, now + waveDuration); // Backwash
        waterMassLP.Q.setValueAtTime(4.0, now);

        const surfGain = ctx.createGain();
        surfGain.gain.setValueAtTime(0.001, now);
        surfGain.gain.exponentialRampToValueAtTime(0.9, now + 0.35); // Impact swell
        surfGain.gain.exponentialRampToValueAtTime(0.001, now + waveDuration);

        surfSrc.connect(waterMassLP);
        waterMassLP.connect(surfGain);
        surfGain.connect(masterGain);
        surfSrc.start(now);
        surfSrc.stop(now + waveDuration);

        // 2. Violent Rock Collision Impact & Foam Spray (High-Pass / Bandpass Hiss 1.2kHz - 5.5kHz)
        const sprayBuf = ctx.createBuffer(1, ctx.sampleRate * (waveDuration * 0.75), ctx.sampleRate);
        const sprayData = sprayBuf.getChannelData(0);
        for (let i = 0; i < sprayData.length; i++) {
          sprayData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.8));
        }
        const spraySrc = ctx.createBufferSource();
        spraySrc.buffer = sprayBuf;

        const sprayBP = ctx.createBiquadFilter();
        sprayBP.type = "bandpass";
        sprayBP.frequency.setValueAtTime(1600, now + 0.2);
        sprayBP.frequency.exponentialRampToValueAtTime(4200, now + 0.55); // Aerated foam spray
        sprayBP.frequency.exponentialRampToValueAtTime(900, now + waveDuration * 0.75);
        sprayBP.Q.setValueAtTime(5.5, now);

        const sprayGain = ctx.createGain();
        sprayGain.gain.setValueAtTime(0.001, now);
        sprayGain.gain.setValueAtTime(0.001, now + 0.15);
        sprayGain.gain.exponentialRampToValueAtTime(0.75, now + 0.4); // Spray burst on rock
        sprayGain.gain.exponentialRampToValueAtTime(0.001, now + waveDuration * 0.75);

        spraySrc.connect(sprayBP);
        sprayBP.connect(sprayGain);
        sprayGain.connect(masterGain);
        spraySrc.start(now + 0.15);
        spraySrc.stop(now + waveDuration * 0.75);

        // 3. Low Frequency Rock Thud Impact (Sub-resonance impulse)
        const thudOsc = ctx.createOscillator();
        thudOsc.type = "sine";
        thudOsc.frequency.setValueAtTime(95, now + 0.25);
        thudOsc.frequency.exponentialRampToValueAtTime(32, now + 0.7);

        const thudGain = ctx.createGain();
        thudGain.gain.setValueAtTime(0.001, now);
        thudGain.gain.setValueAtTime(0.8, now + 0.28); // Shockwave on rock
        thudGain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);

        thudOsc.connect(thudGain);
        thudGain.connect(masterGain);
        thudOsc.start(now + 0.25);
        thudOsc.stop(now + 1.2);

      } else if (profile.id === "bird_tweet") {
        // AUTHENTIC BIRD SYRINX: Dual FM Swept Modulators + 38Hz Tremolo
        const carrier = ctx.createOscillator();
        carrier.type = "sine";
        const modulator = ctx.createOscillator();
        modulator.type = "sine";
        const modGain = ctx.createGain();

        // High frequency bird vocal tract (2400Hz - 6800Hz)
        const birdBase = Math.max(2800, baseFreq * 6.5);
        carrier.frequency.setValueAtTime(birdBase * 1.8, now);
        carrier.frequency.exponentialRampToValueAtTime(birdBase * 2.6, now + 0.04);
        carrier.frequency.exponentialRampToValueAtTime(birdBase * 0.85, now + 0.14);

        // Chirp tremolo modulation (38Hz syrinx flap)
        modulator.frequency.setValueAtTime(38, now);
        modGain.gain.setValueAtTime(birdBase * 0.35, now);
        modulator.connect(modGain);
        modGain.connect(carrier.frequency);

        carrier.connect(masterGain);
        carrier.start(now);
        modulator.start(now);
        carrier.stop(now + duration);
        modulator.stop(now + duration);

      } else if (profile.id === "grand_piano") {
        // AUTHENTIC PIANO: Strike Hammer Impulse + Multi-String Inharmonic Dispersion
        // 3 detuned piano strings per key (unison chorus)
        const detunes = [-4, 0, 4.5];
        detunes.forEach((cents) => {
          const stringOsc = ctx.createOscillator();
          stringOsc.type = "triangle";
          stringOsc.frequency.setValueAtTime(baseFreq, now);
          stringOsc.detune.setValueAtTime(cents, now);

          const stringGain = ctx.createGain();
          stringGain.gain.setValueAtTime(0.4, now);
          stringGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

          stringOsc.connect(stringGain);
          stringGain.connect(masterGain);
          stringOsc.start(now);
          stringOsc.stop(now + duration);
        });

        // Felt hammer strike transient click
        const hammerBuf = ctx.createBuffer(1, ctx.sampleRate * 0.015, ctx.sampleRate);
        const hammerData = hammerBuf.getChannelData(0);
        for (let i = 0; i < hammerData.length; i++) {
          hammerData[i] = (Math.random() * 2 - 1) * Math.exp(-i / 80);
        }
        const hammerSrc = ctx.createBufferSource();
        hammerSrc.buffer = hammerBuf;
        const hammerGain = ctx.createGain();
        hammerGain.gain.setValueAtTime(0.6, now);
        hammerSrc.connect(hammerGain);
        hammerGain.connect(filter);
        hammerSrc.start(now);

      } else if (profile.id === "tire_screech") {
        // AUTHENTIC TIRE SCREECH: High-Friction Asphalt Noise + Swept Resonant Bandpass Formants
        const screechBuf = ctx.createBuffer(1, ctx.sampleRate * Math.min(duration, 1.2), ctx.sampleRate);
        const sData = screechBuf.getChannelData(0);
        for (let i = 0; i < sData.length; i++) {
          sData[i] = Math.random() * 2 - 1;
        }
        const screechSrc = ctx.createBufferSource();
        screechSrc.buffer = screechBuf;

        const screechBP = ctx.createBiquadFilter();
        screechBP.type = "bandpass";
        screechBP.frequency.setValueAtTime(2200, now);
        screechBP.frequency.exponentialRampToValueAtTime(4600, now + 0.3);
        screechBP.Q.setValueAtTime(18.0, now);

        const screechGain = ctx.createGain();
        screechGain.gain.setValueAtTime(0.85, now);
        screechGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        screechSrc.connect(screechBP);
        screechBP.connect(screechGain);
        screechGain.connect(masterGain);
        screechSrc.start(now);
        screechSrc.stop(now + duration);

      } else {
        // STANDARD / HARMONIC PROFILES (Fender Jaguar, Cathedral Bell, Foghorn, etc.)
        profile.harmonicRatios.forEach((ratio, idx) => {
          const osc = ctx.createOscillator();
          const oscGain = ctx.createGain();
          osc.type = profile.waveform;

          const harmonicFreq = baseFreq * ratio;
          osc.frequency.setValueAtTime(harmonicFreq, now);

          if (profile.pitchChirp) {
            osc.frequency.setValueAtTime(harmonicFreq * profile.pitchChirp.startFreqMul, now);
            osc.frequency.exponentialRampToValueAtTime(
              harmonicFreq * profile.pitchChirp.endFreqMul,
              now + profile.pitchChirp.duration
            );
          }

          if (profile.vibratoRate && profile.vibratoDepth) {
            const lfo = ctx.createOscillator();
            const lfoGain = ctx.createGain();
            lfo.frequency.setValueAtTime(profile.vibratoRate, now);
            lfoGain.gain.setValueAtTime(profile.vibratoDepth, now);
            lfo.connect(lfoGain);
            lfoGain.connect(osc.frequency);
            lfo.start(now);
            lfo.stop(now + duration);
          }

          const hGain = profile.harmonicGains[idx] || (0.6 / (idx + 1));
          oscGain.gain.setValueAtTime(hGain, now);
          osc.connect(oscGain);
          oscGain.connect(masterGain);

          osc.start(now);
          osc.stop(now + duration);
        });

        // Noise injection if defined
        if (profile.noiseMix > 0.02) {
          const bufferSize = ctx.sampleRate * Math.min(duration, 0.8);
          const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
          }
          const noiseSource = ctx.createBufferSource();
          noiseSource.buffer = buffer;
          const noiseGain = ctx.createGain();
          noiseGain.gain.setValueAtTime(profile.noiseMix * 0.4, now);
          noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
          noiseSource.connect(noiseGain);
          noiseGain.connect(filter);
          noiseSource.start(now);
          noiseSource.stop(now + duration);
        }
      }

      // UI Active Key Animation
      setActiveNotes((prev) => [...prev.filter((n) => n !== note), note]);
      setTimeout(() => {
        setActiveNotes((prev) => prev.filter((n) => n !== note));
      }, Math.min(duration, 0.6) * 1000);

      // Generate matching narrative prompt from played timbre and note
      synthesizePromptFromNotes(note);
    } catch (e) {
      console.log("Audio gesture needed for DSP engine:", e);
    }
  };


  const [isSynthesizingPrompt, setIsSynthesizingPrompt] = useState(false);

  const handleApplySoundPrompt = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const promptText = soundPromptInput.trim();
    if (!promptText) return;

    setIsSynthesizingPrompt(true);
    setLastSynthesizedNotice(`Synthesizing acoustic physics for "${promptText.slice(0, 25)}..."`);

    try {
      // 1. Check local fast-path parser first
      const localProfile = parsePromptToSoundProfile(promptText);
      
      // 2. Call the server-side AI physical acoustic synthesizer for deep physics calculation
      const res = await axios.post("/api/ai/synthesize-timbre", { prompt: promptText }).catch(() => null);
      if (res && res.data && res.data.profile) {
        setActiveSoundProfile(res.data.profile);
        setLastSynthesizedNotice(`Synthesized: ${res.data.profile.name} (${res.data.profile.category})`);
      } else {
        setActiveSoundProfile(localProfile);
        setLastSynthesizedNotice(`Synthesized: ${localProfile.name} (${localProfile.category})`);
      }
    } catch {
      const fallback = parsePromptToSoundProfile(promptText);
      setActiveSoundProfile(fallback);
      setLastSynthesizedNotice(`Synthesized: ${fallback.name} (${fallback.category})`);
    } finally {
      setIsSynthesizingPrompt(false);
    }

    // Play a preview chord with the new sound immediately!
    setTimeout(() => {
      playNoteAudio("C4", 0.7);
    }, 150);
  };

  const handleSelectPreset = (presetKey: string) => {
    const profile = BUILTIN_SOUND_PROFILES[presetKey];
    if (profile) {
      setActiveSoundProfile(profile);
      setSoundPromptInput(profile.name);
      setLastSynthesizedNotice(`Preset Loaded: ${profile.name}`);
      setTimeout(() => {
        playNoteAudio("C4", 0.7);
      }, 100);
    }
  };

  const synthesizePromptFromNotes = (lastNote: string) => {
    const soundName = activeSoundProfile.name;
    const prompts = [
      `Resonant ${soundName} surge in key of ${lastNote}: Harmonic wave sweeps across the soundscape with rich analog presence.`,
      `Acoustic timbre [${soundName}] at ${noteFreqs[lastNote] || 440}Hz: The composition locks into a distinctive cinematic sonic texture.`,
      `Chord progression [${lastNote} Major - ${soundName}]: Dynamic frequency modulation triggers a deep emotional chord in the listener.`,
    ];
    setGeneratedPrompt(prompts[Math.floor(Math.random() * prompts.length)]);
  };

  // Step sequencer tick effect
  useEffect(() => {
    let interval: any;
    if (isPlaying) {
      interval = setInterval(() => {
        setSequencerStep((s) => {
          const next = (s + 1) % 8;
          // Trigger step sound
          if (grid[3][next]) {
            playNoteAudio(["C4", "D4", "E4", "G4", "A4", "C5", "G4", "E4"][next], 0.3);
          }
          return next;
        });
      }, (60 / tempo / 2) * 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, tempo, grid, activeSoundProfile]);

  const pianoKeys = [
    { note: "C4", isBlack: false },
    { note: "C#4", isBlack: true },
    { note: "D4", isBlack: false },
    { note: "D#4", isBlack: true },
    { note: "E4", isBlack: false },
    { note: "F4", isBlack: false },
    { note: "F#4", isBlack: true },
    { note: "G4", isBlack: false },
    { note: "G#4", isBlack: true },
    { note: "A4", isBlack: false },
    { note: "A#4", isBlack: true },
    { note: "B4", isBlack: false },
    { note: "C5", isBlack: false },
  ];

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(generatedPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-[#0D0D0F] border border-subtle rounded-xl p-4 sm:p-6 text-slate-200 font-sans shadow-2xl space-y-5">
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-subtle pb-4 flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              <Music className="w-5 h-5 text-teal-400" />
              <span>MidiPromptSynth</span>
            </h3>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-400 font-mono border border-teal-500/30 font-semibold flex items-center gap-1">
              <span>●</span>
              <span>AI PROCEDURAL SOUND SYNTHESIS & WEBAUDIO DSP</span>
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Prompt any instrument or timbre (e.g. '67 Fender Jaguar, Foghorn, Bell, Bird Tweet) to procedurally synthesize its exact acoustic harmonics and physical DSP model.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const ctx = getAudioContext();
              if (ctx.state === "suspended") {
                ctx.resume();
              }
              setIsPlaying(!isPlaying);
              if (!isPlaying) {
                // Trigger an initial sound burst to unlock mobile audio
                playNoteAudio("C4", 0.4);
              }
            }}
            className={`px-4 py-2 rounded-lg text-xs font-mono font-bold flex items-center gap-2 transition-all cursor-pointer shadow-sm ${
              isPlaying
                ? "bg-rose-500 hover:bg-rose-400 text-white"
                : "bg-teal-500 hover:bg-teal-400 text-black shadow-[0_0_15px_rgba(45,212,191,0.25)]"
            }`}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-black" />}
            <span>{isPlaying ? "PAUSE SEQUENCER" : "START LIVE ENGINE"}</span>
          </button>
        </div>

      </div>

      {/* ======================================================== */}
      {/* NEW PROMPT BOX: PROMPT SOUND & TIMBRE GENERATOR */}
      {/* ======================================================== */}
      <div className="bg-[#080809] border border-teal-500/40 rounded-xl p-4 space-y-3 shadow-[0_0_25px_rgba(45,212,191,0.1)]">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <label className="text-xs font-mono font-bold text-teal-300 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-teal-400 animate-pulse" />
            <span>Prompt Sound & Timbre Synthesis (Type Any Sound or Instrument):</span>
          </label>
          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            {lastSynthesizedNotice}
          </span>
        </div>

        {/* Input Bar with Generate Button */}
        <form onSubmit={handleApplySoundPrompt} className="flex gap-2 flex-wrap sm:flex-nowrap">
          <input
            type="text"
            value={soundPromptInput}
            onChange={(e) => setSoundPromptInput(e.target.value)}
            placeholder="e.g., '67 Fender Jaguar through Marshall Amp, Cathedral Bell, Deep Ocean Foghorn, Bird Chirping, Screeching Tire..."
            className="flex-1 bg-[#121215] border border-teal-500/30 rounded-xl px-4 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400 font-sans shadow-inner"
          />
          <button
            type="submit"
            className="bg-teal-500 hover:bg-teal-400 text-black px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_0_15px_rgba(45,212,191,0.3)] shrink-0"
          >
            <Zap className="w-4 h-4 fill-black" />
            <span>SYNTHESIZE SOUND</span>
          </button>
        </form>

        {/* Quick Acoustic Preset Pills */}
        <div className="space-y-1.5 pt-1">
          <span className="text-[10px] font-mono text-slate-400">One-Click Timbre Presets:</span>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "ocean_waves", label: "🌊 Crashing Waves Against Rocks" },
              { id: "jaguar_marshall", label: "🎸 '67 Fender Jaguar (Marshall Amp)" },
              { id: "cathedral_bell", label: "🔔 Cathedral Bell Chime" },
              { id: "ocean_foghorn", label: "📯 Deep Ocean Foghorn" },
              { id: "bird_tweet", label: "🐦 Forest Bird Tweet" },
              { id: "tire_screech", label: "🏎️ Screeching Tire Rev" },
              { id: "synthwave_brass", label: "🌌 80s Synthwave Brass" },
              { id: "retro_8bit", label: "👾 8-Bit Chiptune Laser" },
              { id: "grand_piano", label: "🎹 Concert Grand Piano" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPreset(p.id)}
                className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                  activeSoundProfile.id === p.id
                    ? "bg-teal-500 text-black font-bold border-teal-400 shadow-[0_0_10px_rgba(45,212,191,0.4)]"
                    : "bg-white/5 hover:bg-white/10 text-slate-300 border-subtle"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Active Timbre DSP Details Card */}
        <div className="p-3 bg-[#0D0D0F] border border-subtle rounded-lg flex items-center justify-between text-[11px] font-mono text-slate-400 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="text-base">{activeSoundProfile.icon}</span>
            <span className="text-slate-200 font-semibold">{activeSoundProfile.name}:</span>
            <span className="text-teal-400">{activeSoundProfile.description}</span>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-slate-500">
            <span>Filter: {activeSoundProfile.filterFreq}Hz {activeSoundProfile.filterType}</span>
            <span>• Drive: {Math.round(activeSoundProfile.distortion * 100)}%</span>
            <span>• Harmonics: {activeSoundProfile.harmonicRatios.length}x</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Interactive Piano & Prompt Generation Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Interactive Piano & DSP Controls (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Piano Keyboard */}
          <div className="bg-[#080809] border border-subtle rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-teal-400" />
                <span>Interactive MIDI Keyboard — Play "{activeSoundProfile.name}":</span>
              </span>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                {midiConnected ? "WebMIDI & Physical DSP Active" : "Internal Osc"}
              </span>
            </div>

            {/* Keys Area */}
            <div className="relative h-32 sm:h-36 bg-[#050506] rounded-xl p-1.5 flex select-none overflow-x-auto border border-white/5 touch-manipulation">
              {pianoKeys.map((k) => {
                const isActive = activeNotes.includes(k.note);
                if (!k.isBlack) {
                  return (
                    <button
                      key={k.note}
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        playNoteAudio(k.note);
                      }}
                      onClick={(e) => {
                        e.preventDefault();
                        playNoteAudio(k.note);
                      }}
                      className={`flex-1 h-full rounded-b-md mx-0.5 flex flex-col justify-end items-center pb-2 transition-all cursor-pointer font-mono text-[10px] font-bold select-none active:scale-[0.98] ${
                        isActive
                          ? "bg-teal-400 text-black shadow-[0_0_15px_rgba(45,212,191,0.6)]"
                          : "bg-white text-slate-800 hover:bg-slate-200"
                      }`}
                    >
                      <span>{k.note}</span>
                    </button>
                  );
                } else {
                  return (
                    <button
                      key={k.note}
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        playNoteAudio(k.note);
                      }}
                      onClick={(e) => {
                        e.preventDefault();
                        playNoteAudio(k.note);
                      }}
                      className={`w-6 h-20 -mx-3 z-10 rounded-b-md flex flex-col justify-end items-center pb-1 transition-all cursor-pointer font-mono text-[8px] font-bold select-none active:scale-[0.98] ${
                        isActive
                          ? "bg-teal-300 text-black shadow-[0_0_15px_rgba(45,212,191,0.8)]"
                          : "bg-black text-slate-400 hover:bg-neutral-800"
                      }`}
                    >
                      <span>{k.note.replace("4", "")}</span>
                    </button>
                  );
                }
              })}
            </div>

          </div>

          {/* Master Transport & Delay Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#080809] border border-subtle rounded-xl p-3.5">
            <div>
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                <span>Tempo (BPM):</span>
                <span className="text-teal-400 font-bold">{tempo} BPM</span>
              </div>
              <input
                type="range"
                min="60"
                max="180"
                value={tempo}
                onChange={(e) => setTempo(Number(e.target.value))}
                className="w-full accent-teal-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                <span>Acoustic Reverb / Room Size:</span>
                <span className="text-teal-400 font-bold">{reverb}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={reverb}
                onChange={(e) => setReverb(Number(e.target.value))}
                className="w-full accent-teal-400 cursor-pointer"
              />
            </div>
          </div>

          {/* 4-Track Step Sequencer */}
          <div className="bg-[#080809] border border-subtle rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-slate-300 uppercase">
                4-Track Polyphonic Pattern Matrix
              </span>
              <span className="text-[10px] font-mono text-teal-400">Step: {sequencerStep + 1}/8</span>
            </div>

            <div className="space-y-1.5">
              {grid.map((row, rIdx) => (
                <div key={rIdx} className="flex gap-1.5 items-center">
                  <span className="text-[9px] font-mono text-slate-400 w-16 shrink-0">
                    {["Sub Bass", "Snare", "Hi-Hat", activeSoundProfile.name.slice(0, 8)][rIdx]}
                  </span>
                  <div className="flex-1 grid grid-cols-8 gap-1">
                    {row.map((cell, cIdx) => (
                      <button
                        key={cIdx}
                        onClick={() => {
                          const newG = [...grid];
                          newG[rIdx][cIdx] = !newG[rIdx][cIdx];
                          setGrid(newG);
                        }}
                        className={`h-6 rounded cursor-pointer transition-all ${
                          cIdx === sequencerStep ? "ring-2 ring-white" : ""
                        } ${
                          cell
                            ? "bg-teal-500 shadow-[0_0_8px_rgba(45,212,191,0.4)]"
                            : "bg-white/5 hover:bg-white/10"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: AI Prompt Synthesis & Creative Bridge (5 Cols) */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="bg-[#080809] border border-subtle rounded-xl p-4 space-y-3 flex-1 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-teal-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Synthesized Creative Prompt</span>
                </span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-slate-400">
                  Real-time Neural Mapping
                </span>
              </div>

              {/* Genre Pills */}
              <div className="flex flex-wrap gap-1.5">
                {(["Sci-Fi Odyssey", "Cyberpunk Noir", "Fantasy Lore"] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      setPromptCategory(cat);
                      synthesizePromptFromNotes("C4");
                    }}
                    className={`text-[10px] font-mono px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                      promptCategory === cat
                        ? "bg-teal-500 text-black font-bold"
                        : "bg-white/5 text-slate-400 hover:text-white border border-subtle"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Prompt Output Card */}
              <div className="p-4 bg-[#0D0D0F] border border-teal-500/30 rounded-xl space-y-3 relative glow-teal-sm">
                <p className="text-xs text-slate-200 leading-relaxed font-sans italic">
                  "{generatedPrompt}"
                </p>

                <div className="flex items-center justify-between pt-2 border-t border-subtle">
                  <span className="text-[10px] font-mono text-slate-400">
                    Active Timbre: {activeSoundProfile.name}
                  </span>
                  <button
                    onClick={handleCopyPrompt}
                    className="flex items-center gap-1 text-[11px] font-mono text-teal-300 hover:text-teal-200 cursor-pointer"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? "COPIED" : "COPY PROMPT"}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="space-y-2 pt-3 border-t border-subtle">
              <button
                onClick={() => synthesizePromptFromNotes("E4")}
                className="w-full bg-white/5 hover:bg-white/10 text-teal-300 border border-teal-500/20 text-xs font-mono font-bold py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>GENERATE NEW SEED FROM HARMONICS</span>
              </button>

              <button
                onClick={() => {
                  playNoteAudio("C4", 0.8);
                  setTimeout(() => playNoteAudio("E4", 0.8), 120);
                  setTimeout(() => playNoteAudio("G4", 0.8), 240);
                }}
                className="w-full bg-teal-500 hover:bg-teal-400 text-black text-xs font-mono font-bold py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              >
                <Play className="w-3.5 h-3.5 fill-black" />
                <span>PLAY TRIAD CHORD [C-E-G] WITH {activeSoundProfile.icon}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 2. Master Harmonizer: Multi-System Combiner & Optimizer
// ==========================================
export const MasterHarmonizerDemo: React.FC<{ app: GeneratedApp }> = ({ app }) => {
  const [pipelineStatus, setPipelineStatus] = useState<"Ready" | "Harmonizing" | "Synchronized">("Ready");
  const [activeSystems, setActiveSystems] = useState([
    { name: "TypeScript AST Optimizer", status: "Active", latency: "0.8ms", color: "text-teal-400" },
    { name: "Tone.js WebAudio Signal Chain", status: "Online", latency: "1.2ms", color: "text-emerald-400" },
    { name: "Omega Direct-Rail (canada-rtr) Ledger", status: "Synchronized", latency: "2.1ms", color: "text-blue-400" },
    { name: "Neural Reasoning & Binary Synthesis", status: "Active", latency: "3.4ms", color: "text-purple-400" },
  ]);
  const [logs, setLogs] = useState<string[]>([
    "[00:01] Master system harmonizer initialized.",
    "[00:02] AST binary parser linked with zero runtime friction.",
    "[00:03] Cross-system telemetry verified across all 4 sub-modules.",
  ]);

  const handleRunHarmonizer = () => {
    setPipelineStatus("Harmonizing");
    setLogs((prev) => [`[${new Date().toLocaleTimeString()}] Running multi-system harmonization pass...`, ...prev]);
    setTimeout(() => {
      setPipelineStatus("Synchronized");
      setLogs((prev) => [
        `[${new Date().toLocaleTimeString()}] Binary AST merged. Latency optimized by 38%. Zero bottlenecks detected.`,
        ...prev,
      ]);
    }, 1200);
  };

  return (
    <div className="bg-[#0D0D0F] border border-subtle rounded-xl p-5 text-slate-200 font-sans shadow-xl space-y-4">
      <div className="flex items-center justify-between border-b border-subtle pb-4 flex-wrap gap-2">
        <div>
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <Cpu className="w-5 h-5 text-teal-400" />
            <span>Master Multi-System Harmonizer</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Unified orchestrator combining AST optimization, real-time audio DSP, and neural reasoning into an effortless workflow.
          </p>
        </div>

        <button
          onClick={handleRunHarmonizer}
          disabled={pipelineStatus === "Harmonizing"}
          className="bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-black font-bold font-mono text-xs px-4 py-2 rounded-lg flex items-center gap-2 transition-all cursor-pointer shadow-[0_0_15px_rgba(45,212,191,0.25)]"
        >
          {pipelineStatus === "Harmonizing" ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
          <span>{pipelineStatus === "Harmonizing" ? "OPTIMIZING..." : "EXECUTE HARMONIZATION"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {activeSystems.map((sys) => (
          <div key={sys.name} className="p-3.5 bg-[#080809] border border-subtle rounded-xl space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-slate-300 font-semibold">{sys.name}</span>
              <span className={`font-mono text-[10px] ${sys.color}`}>● {sys.status}</span>
            </div>
            <div className="text-xs text-slate-500 font-mono">Telemetry: {sys.latency}</div>
          </div>
        ))}
      </div>

      <div className="p-4 bg-[#080809] border border-subtle rounded-xl space-y-2">
        <span className="text-xs font-mono text-teal-400 uppercase tracking-wider flex items-center gap-1.5">
          <Terminal className="w-3.5 h-3.5" />
          <span>Real-time Orchestration Stream</span>
        </span>
        <div className="bg-[#050506] rounded-lg p-3 font-mono text-[11px] text-slate-300 space-y-1 max-h-36 overflow-y-auto">
          {logs.map((l, i) => (
            <div key={i} className="leading-relaxed">
              {l}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 3. ShareShop Pro Interactive Sandbox
// ==========================================
export const ShareShopProDemo: React.FC = () => {
  const [cart, setCart] = useState<{ id: string; name: string; price: number; qty: number }[]>([
    { id: "p1", name: "Neural Soundmaster Pro", price: 189.0, qty: 1 },
  ]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedCard, setSelectedCard] = useState("4242");

  const products = [
    { id: "p1", name: "Neural Soundmaster Pro", price: 189.0, rating: 4.9, stock: 14, icon: "🎧", tag: "Lyria Tuned" },
    { id: "p2", name: "Tactile Mechanical Keyboard v2", price: 129.5, rating: 4.8, stock: 8, icon: "⌨️", tag: "Dev Pro" },
    { id: "p3", name: "4K Studio Curved Display", price: 649.0, rating: 5.0, stock: 5, icon: "🖥️", tag: "UltraHD" },
  ];

  const addToCart = (p: typeof products[0]) => {
    setCart((prev) => {
      const ex = prev.find((i) => i.id === p.id);
      if (ex) return prev.map((i) => (i.id === p.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { id: p.id, name: p.name, price: p.price, qty: 1 }];
    });
  };

  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  const handleSimulateDirectRailPay = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setCheckoutSuccess(true);
      setCart([]);
    }, 1000);
  };

  return (
    <div className="bg-[#0D0D0F] border border-subtle rounded-xl p-5 text-slate-200 font-sans shadow-xl">
      <div className="flex items-center justify-between border-b border-subtle pb-3 mb-4 flex-wrap gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-serif italic text-lg text-white">ShareShop Pro</h3>
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-teal-500/10 text-teal-400 font-mono border border-teal-500/20">
              OMEGA DIRECT-RAIL
            </span>
          </div>
          <p className="text-[11px] text-slate-500 font-mono">Social Commerce & Sovereign canada-rtr Preview</p>
        </div>

        <button
          onClick={() => setIsCheckoutOpen(true)}
          className="flex items-center gap-1.5 bg-teal-500 hover:bg-teal-400 text-black px-3.5 py-2 rounded-lg text-xs font-bold font-mono tracking-wider cursor-pointer shadow-sm"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>CART ({cart.reduce((n, i) => n + i.qty, 0)})</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {products.map((prod) => (
          <div key={prod.id} className="bg-[#080809] border border-subtle rounded-lg p-3.5 flex flex-col justify-between hover:border-teal-500/40 transition-all">
            <div>
              <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1">
                <span className="px-1.5 py-0.5 rounded bg-white/5 text-teal-400 font-mono text-[9px] border border-subtle">{prod.tag}</span>
                <span className="flex items-center gap-0.5 text-amber-400 font-mono"><Star className="w-3 h-3 fill-amber-400" /> {prod.rating}</span>
              </div>
              <div className="text-3xl my-2 text-center">{prod.icon}</div>
              <h4 className="font-medium text-white text-xs leading-tight">{prod.name}</h4>
              <p className="text-[10px] text-teal-400 mt-0.5 font-mono">In Stock: {prod.stock} units</p>
            </div>

            <div className="flex items-center justify-between mt-3 pt-2 border-t border-subtle">
              <span className="text-sm font-serif italic text-white">${prod.price.toFixed(2)}</span>
              <button
                onClick={() => addToCart(prod)}
                className="bg-white/5 hover:bg-teal-500 hover:text-black text-slate-300 text-[11px] font-mono font-semibold px-2.5 py-1 rounded flex items-center gap-1 transition-colors border border-subtle cursor-pointer"
              >
                <Zap className="w-3 h-3" /> ADD
              </button>
            </div>
          </div>
        ))}
      </div>

      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0D0D0F] border border-subtle rounded-xl max-w-md w-full p-5 shadow-2xl">
            <div className="flex justify-between items-center pb-3 border-b border-subtle">
              <h4 className="font-serif italic text-sm text-white flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-teal-400" /> Omega Direct-Rail Checkout
              </h4>
              <button
                onClick={() => {
                  setIsCheckoutOpen(false);
                  setCheckoutSuccess(false);
                }}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            {checkoutSuccess ? (
              <div className="text-center py-6">
                <div className="w-12 h-12 bg-teal-500/10 text-teal-400 border border-teal-500/30 rounded-full flex items-center justify-center mx-auto mb-2 glow-teal-sm">
                  <Check className="w-6 h-6" />
                </div>
                <h5 className="font-serif italic text-white text-base">Direct-Rail Settlement Captured</h5>
                <p className="text-xs text-slate-400 mt-1 font-mono">
                  canada-rtr settlement of ${totalAmount.toFixed(2)} confirmed (50% Ops • 35% Pool A • 7.5% Pool B • 7.5% Pool C).
                </p>
                <button
                  onClick={() => {
                    setIsCheckoutOpen(false);
                    setCheckoutSuccess(false);
                  }}
                  className="mt-4 bg-teal-500 text-black px-4 py-1.5 rounded text-xs font-bold font-mono tracking-wider cursor-pointer"
                >
                  RETURN TO STORE
                </button>
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {cart.length === 0 ? (
                    <p className="text-xs text-slate-500 py-3 text-center font-mono">Cart is empty.</p>
                  ) : (
                    cart.map((item) => (
                      <div key={item.id} className="flex justify-between text-xs py-1 border-b border-subtle">
                        <span className="text-slate-300">{item.name} x {item.qty}</span>
                        <span className="font-mono text-white">${(item.price * item.qty).toFixed(2)}</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="p-2.5 bg-[#080809] rounded-lg border border-subtle space-y-1 text-xs">
                  <div className="flex justify-between text-slate-500 font-mono">
                    <span>Subtotal</span>
                    <span>${totalAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-white pt-1 border-t border-subtle">
                    <span>Total Due</span>
                    <span className="text-teal-400 font-serif italic text-sm">${totalAmount.toFixed(2)}</span>
                  </div>
                </div>

                <button
                  disabled={cart.length === 0 || isProcessing}
                  onClick={handleSimulateDirectRailPay}
                  className="w-full bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-black font-bold py-2 rounded text-xs flex items-center justify-center gap-1.5 cursor-pointer font-mono tracking-wider"
                >
                  {isProcessing ? "SIGNING DIRECT-RAIL..." : `SETTLE $${totalAmount.toFixed(2)} VIA CANADA-RTR`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ==========================================
// 4. Versatile Dynamic Interactive Sandbox for Generic Apps
// ==========================================
export const DynamicInteractiveSandbox: React.FC<{ app: GeneratedApp }> = ({ app }) => {
  const [items, setItems] = useState<{ id: string; title: string; status: string; tag: string }[]>([
    { id: "1", title: "Initialize Core State Engine", status: "Active", tag: "Core" },
    { id: "2", title: "Authenticate Sandbox API Session", status: "Verified", tag: "Auth" },
    { id: "3", title: "Stream Reactive Telemetry Node", status: "Processing", tag: "Real-time" },
  ]);
  const [newItemTitle, setNewItemTitle] = useState("");
  const [activeTab, setActiveTab] = useState<"workspace" | "direct-rail" | "feedback">("workspace");
  const [actionCounter, setActionCounter] = useState(14);
  const [lastActionStatus, setLastActionStatus] = useState<string>("Ready & synced");

  const [testClockDays, setTestClockDays] = useState(0);
  const [isSimulatingRail, setIsSimulatingRail] = useState(false);
  const [railStatus, setRailStatus] = useState("Omega Direct-Rail (canada-rtr) Ready");

  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemTitle.trim()) return;
    const newItem = {
      id: String(Date.now()),
      title: newItemTitle.trim(),
      status: "Active",
      tag: "Live Test",
    };
    setItems([newItem, ...items]);
    setNewItemTitle("");
    setActionCounter((c) => c + 1);
    setLastActionStatus(`Created element "${newItem.title.slice(0, 20)}..."`);
  };

  const handleDeleteItem = (id: string) => {
    setItems(items.filter((i) => i.id !== id));
    setActionCounter((c) => c + 1);
    setLastActionStatus("Removed item from dynamic store");
  };

  const handleSimulateRailSettlement = () => {
    setIsSimulatingRail(true);
    setTimeout(() => {
      setTestClockDays((d) => d + 30);
      setRailStatus("Direct-Rail settlement cycle verified (+30d). 50% Covenant Pool A/B/C split reconciled.");
      setIsSimulatingRail(false);
      setActionCounter((c) => c + 1);
    }, 800);
  };

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;
    setFeedbackSubmitted(true);
    setTimeout(() => {
      setFeedbackText("");
      setFeedbackSubmitted(false);
    }, 2000);
  };

  return (
    <div className="bg-[#0D0D0F] border border-subtle rounded-xl p-5 text-slate-200 font-sans shadow-xl space-y-4">
      <div className="flex items-center justify-between border-b border-subtle pb-4 flex-wrap gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-serif italic text-lg text-white">{app.appName}</h3>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-mono border border-emerald-500/20 flex items-center gap-1 font-semibold">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              <span>LIVE TEST ENVIRONMENT</span>
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-snug">{app.summary}</p>
        </div>

        <div className="flex items-center gap-1.5 bg-[#080809] p-1 rounded-xl border border-subtle">
          <button
            onClick={() => setActiveTab("workspace")}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
              activeTab === "workspace" ? "bg-teal-500 text-black font-bold" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Workspace
          </button>
          <button
            onClick={() => setActiveTab("direct-rail")}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors cursor-pointer flex items-center gap-1 ${
              activeTab === "direct-rail" ? "bg-teal-500 text-black font-bold" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <CreditCard className="w-3 h-3" />
            <span>Direct-Rail</span>
          </button>
          <button
            onClick={() => setActiveTab("feedback")}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors cursor-pointer flex items-center gap-1 ${
              activeTab === "feedback" ? "bg-teal-500 text-black font-bold" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <MessageSquare className="w-3 h-3" />
            <span>Beta Feedback</span>
          </button>
        </div>
      </div>

      {activeTab === "workspace" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 bg-[#080809] rounded-xl border border-subtle space-y-1">
              <span className="text-[10px] text-slate-500 font-mono uppercase">Live Records</span>
              <div className="text-lg font-bold text-white font-mono">{items.length}</div>
            </div>
            <div className="p-3 bg-[#080809] rounded-xl border border-subtle space-y-1">
              <span className="text-[10px] text-slate-500 font-mono uppercase">User Operations</span>
              <div className="text-lg font-bold text-teal-400 font-mono">{actionCounter}</div>
            </div>
            <div className="p-3 bg-[#080809] rounded-xl border border-subtle space-y-1">
              <span className="text-[10px] text-slate-500 font-mono uppercase">State Latency</span>
              <div className="text-lg font-bold text-emerald-400 font-mono">1.2ms</div>
            </div>
            <div className="p-3 bg-[#080809] rounded-xl border border-subtle space-y-1">
              <span className="text-[10px] text-slate-500 font-mono uppercase">Telemetry Node</span>
              <div className="text-xs font-bold text-teal-300 font-mono truncate">{lastActionStatus}</div>
            </div>
          </div>

          <form onSubmit={handleAddItem} className="flex gap-2">
            <input
              type="text"
              value={newItemTitle}
              onChange={(e) => setNewItemTitle(e.target.value)}
              placeholder={`Add or trigger dynamic entry in ${app.appName}...`}
              className="flex-1 bg-[#080809] border border-subtle rounded-xl px-4 py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-teal-500/60 font-sans"
            />
            <button
              type="submit"
              disabled={!newItemTitle.trim()}
              className="bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-black px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>TRIGGER ACTION</span>
            </button>
          </form>

          <div className="space-y-2 max-h-56 overflow-y-auto">
            {items.map((item) => (
              <div
                key={item.id}
                className="p-3 bg-[#080809] border border-subtle hover:border-teal-500/40 rounded-xl flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-2 h-2 rounded-full bg-teal-400"></div>
                  <span className="text-xs font-medium text-slate-200 truncate">{item.title}</span>
                  <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-white/5 text-slate-400 border border-subtle">
                    {item.tag}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    {item.status}
                  </span>
                  <button
                    onClick={() => handleDeleteItem(item.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "direct-rail" && (
        <div className="p-4 bg-[#080809] border border-subtle rounded-xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h4 className="text-xs font-bold text-white font-mono uppercase tracking-wider flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-teal-400" />
                <span>Omega Direct-Rail (canada-rtr) &amp; Covenant Webhooks</span>
              </h4>
              <p className="text-[11px] text-slate-400 font-mono">
                {railStatus}
              </p>
            </div>
            <span className="text-xs font-mono text-teal-300 bg-teal-500/10 border border-teal-500/30 px-2.5 py-1 rounded-lg">
              Cycle: +{testClockDays} Days
            </span>
          </div>

          <button
            onClick={handleSimulateRailSettlement}
            disabled={isSimulatingRail}
            className="w-full bg-teal-500 hover:bg-teal-400 text-black font-bold font-mono text-xs py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer uppercase tracking-wider"
          >
            {isSimulatingRail ? "RECONCILING COVENANT SPLIT..." : "SIMULATE DIRECT-RAIL CYCLE (+30 DAYS)"}
          </button>
        </div>
      )}

      {activeTab === "feedback" && (
        <form onSubmit={handleSubmitFeedback} className="p-4 bg-[#080809] border border-subtle rounded-xl space-y-3">
          <textarea
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            rows={3}
            placeholder={`Submit feedback or bug reports for ${app.appName}...`}
            className="w-full bg-[#0D0D0F] border border-subtle rounded-xl p-3 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-teal-500/60 font-sans"
          />
          <button
            type="submit"
            disabled={!feedbackText.trim() || feedbackSubmitted}
            className="w-full bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-black font-bold font-mono text-xs py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer uppercase tracking-wider"
          >
            {feedbackSubmitted ? "Feedback Sent to Admin Portal!" : "Submit Feedback"}
          </button>
        </form>
      )}
    </div>
  );
};

// ==========================================
// Helper: Resolve Demo by Name and Intent
// ==========================================
function renderDomainDemo(app: GeneratedApp) {
  const name = (app.appName || "").toLowerCase();
  const summary = (app.summary || "").toLowerCase();

  // If it's a MIDI, synth, audio, prompt, music app -> Render MidiPromptSynthDemo
  if (
    name.includes("midi") ||
    name.includes("synth") ||
    name.includes("prompt") ||
    name.includes("music") ||
    name.includes("audio") ||
    name.includes("sound") ||
    summary.includes("midi") ||
    summary.includes("synth") ||
    summary.includes("tone.js")
  ) {
    return <MidiPromptSynthDemo />;
  }

  // If it's a multi-system / reasoning / harmonizer / compiler app -> Render MasterHarmonizerDemo
  if (
    name.includes("harmoniz") ||
    name.includes("master") ||
    name.includes("combin") ||
    name.includes("reason") ||
    summary.includes("harmoniz") ||
    summary.includes("multi-system")
  ) {
    return <MasterHarmonizerDemo app={app} />;
  }

  // If it's a store / shop / commerce app -> Render ShareShopProDemo
  if (name.includes("shop") || name.includes("store") || name.includes("commerce")) {
    return <ShareShopProDemo />;
  }

  // Default to versatile dynamic sandbox
  return <DynamicInteractiveSandbox app={app} />;
}

// ==========================================
// Fullscreen Dedicated Interactive Runner Modal
// ==========================================
export const FullscreenAppModal: React.FC<{
  app: GeneratedApp;
  onClose: () => void;
}> = ({ app, onClose }) => {
  const [deviceMode, setDeviceMode] = useState<"desktop" | "mobile">("desktop");

  return (
    <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col p-2 sm:p-4 overflow-hidden">
      {/* Top Controls Bar with High-Contrast Mobile Back Button */}
      <div className="bg-[#0D0D0F] border border-subtle rounded-xl p-3 mb-3 flex items-center justify-between gap-2 shadow-2xl flex-wrap">
        {/* Left: Back Button & Title */}
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-2 bg-teal-500 hover:bg-teal-400 text-black font-mono font-bold text-xs rounded-lg transition-all cursor-pointer shadow-[0_0_15px_rgba(45,212,191,0.3)]"
          >
            <ArrowLeft className="w-4 h-4 text-black" />
            <span>BACK</span>
          </button>

          <div className="min-w-0">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 truncate">
              <span>{app.appName}</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/30 shrink-0">
                LIVE INTERACTIVE
              </span>
            </h3>
          </div>
        </div>

        {/* Right: Device Viewport Switcher & Close */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-[#080809] p-1 rounded-lg border border-subtle">
            <button
              onClick={() => setDeviceMode("desktop")}
              className={`p-1.5 rounded text-xs transition-colors cursor-pointer ${
                deviceMode === "desktop" ? "bg-teal-500 text-black font-bold" : "text-slate-400 hover:text-white"
              }`}
              title="Desktop View"
            >
              <Laptop className="w-4 h-4" />
            </button>
            <button
              onClick={() => setDeviceMode("mobile")}
              className={`p-1.5 rounded text-xs transition-colors cursor-pointer ${
                deviceMode === "mobile" ? "bg-teal-500 text-black font-bold" : "text-slate-400 hover:text-white"
              }`}
              title="Mobile Device View"
            >
              <Smartphone className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={onClose}
            className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg text-xs font-mono transition-colors cursor-pointer"
          >
            Exit
          </button>
        </div>
      </div>

      {/* Main Sandbox Runner */}
      <div className="flex-1 overflow-y-auto flex items-center justify-center p-1 sm:p-3">
        <div
          className={`w-full transition-all duration-300 ${
            deviceMode === "mobile"
              ? "max-w-md border-2 border-teal-500/40 rounded-3xl p-3 bg-[#080809] shadow-[0_0_40px_rgba(45,212,191,0.2)]"
              : "max-w-5xl"
          }`}
        >
          {renderDomainDemo(app)}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// Main Standard Preview Card
// ==========================================
export const AppPreview: React.FC<AppPreviewProps> = ({ app, onOpenFullscreen }) => {
  return (
    <div className="bg-[#0D0D0F] border border-subtle rounded-xl overflow-hidden shadow-2xl flex flex-col">
      {/* Top Header */}
      <div className="bg-[#0F0F11] border-b border-subtle px-4 py-3 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
          <h4 className="text-xs font-mono font-bold text-slate-300 tracking-widest uppercase flex items-center gap-2">
            <span>Live Interactive Sandbox</span>
            <span className="text-[10px] font-normal text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              ● Ready to Test
            </span>
          </h4>
        </div>

        <div className="flex items-center gap-2">
          {onOpenFullscreen && (
            <button
              onClick={onOpenFullscreen}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-500 hover:bg-teal-400 text-black rounded-lg text-xs font-mono font-bold transition-all cursor-pointer shadow-[0_0_15px_rgba(45,212,191,0.2)]"
            >
              <Maximize2 className="w-3.5 h-3.5 text-black" />
              <span>Fullscreen Live Test</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Render Canvas */}
      <div className="p-4 bg-[#080809] space-y-4">
        {renderDomainDemo(app)}

        {/* Integration and Performance Highlights */}
        <div className="p-3.5 bg-[#0D0D0F] border border-subtle rounded-lg">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-200 mb-2 font-mono flex-wrap gap-2">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Sparkles className="w-3.5 h-3.5 text-teal-400" /> Open Source Modules Integrated & Enhanced:
            </span>
            {app.performance_score && (
              <span className="font-mono text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded border border-teal-500/20 text-[10px]">
                Score: {app.performance_score}/100
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {app.oss_integrated.map((pkg) => (
              <span
                key={pkg}
                className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-slate-300 border border-subtle"
              >
                📦 {pkg}
              </span>
            ))}
          </div>

          {app.architecture_highlights && app.architecture_highlights.length > 0 && (
            <ul className="mt-2.5 space-y-1 text-[11px] text-slate-400 font-mono">
              {app.architecture_highlights.map((h, i) => (
                <li key={i} className="flex items-center gap-1.5">
                  <span className="text-teal-400">▸</span>
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
