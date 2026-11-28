import { useUiSoundStore } from '../../shared/audio/uiSoundEngine';

let matchAudioCtx: AudioContext | null = null;

function ctxOrNull(): AudioContext | null {
  if (useUiSoundStore.getState().muted) return null;
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!matchAudioCtx) {
    matchAudioCtx = new Ctor();
  }
  if (matchAudioCtx.state === 'suspended') {
    matchAudioCtx.resume().catch(() => {});
  }
  return matchAudioCtx;
}

/** Batida seca no couro da bola (escala grave + impacto conforme força 0..1) */
export function playBallKickSfx(power01 = 0.7): void {
  const ctx = ctxOrNull();
  if (!ctx) return;
  const t0 = ctx.currentTime;
  const p = Math.max(0.2, Math.min(1, power01));

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(135 + p * 65, t0);
  osc.frequency.exponentialRampToValueAtTime(42, t0 + 0.095);

  gain.gain.setValueAtTime(0.001, t0);
  gain.gain.linearRampToValueAtTime(0.09 + p * 0.14, t0 + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + 0.12);
}

/** Batida metálica oca quando a bola explode na trave ou travessão! */
export function playPostClangSfx(): void {
  const ctx = ctxOrNull();
  if (!ctx) return;
  const t0 = ctx.currentTime;

  for (const [freq, dur, vol] of [
    [485, 0.28, 0.11],
    [910, 0.19, 0.07],
    [1360, 0.12, 0.04],
  ] as const) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.94, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.01);
  }
}

/** Chiado da rede estufando + explosão vibrante da arquibancada ao marcar GOL! */
export function playGoalRoarSfx(): void {
  const ctx = ctxOrNull();
  if (!ctx) return;
  const t0 = ctx.currentTime;

  const bufSize = Math.floor(ctx.sampleRate * 1.65);
  const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.85;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1400, t0);
  filter.frequency.exponentialRampToValueAtTime(520, t0 + 0.22);
  filter.Q.setValueAtTime(0.85, t0);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, t0);
  gain.gain.linearRampToValueAtTime(0.18, t0 + 0.05);
  gain.gain.linearRampToValueAtTime(0.14, t0 + 0.55);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.62);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(t0);
  noise.stop(t0 + 1.65);
}

/** Reação coletiva "UUUUUUH!" da arquibancada quando um chute tira tinta da trave! */
export function playCrowdNearMissSfx(): void {
  const ctx = ctxOrNull();
  if (!ctx) return;
  const t0 = ctx.currentTime;

  const bufSize = Math.floor(ctx.sampleRate * 0.92);
  const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.75;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(690, t0);
  filter.frequency.exponentialRampToValueAtTime(295, t0 + 0.78);
  filter.Q.setValueAtTime(2.1, t0);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, t0);
  gain.gain.linearRampToValueAtTime(0.11, t0 + 0.11);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(t0);
  noise.stop(t0 + 0.92);
}

/** Explosão curta e aplauso da torcida após grande defesa do goleiro! */
export function playCrowdSaveApplauseSfx(): void {
  const ctx = ctxOrNull();
  if (!ctx) return;
  const t0 = ctx.currentTime;

  const bufSize = Math.floor(ctx.sampleRate * 0.75);
  const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.7;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(920, t0);
  filter.frequency.exponentialRampToValueAtTime(480, t0 + 0.68);
  filter.Q.setValueAtTime(1.1, t0);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, t0);
  gain.gain.linearRampToValueAtTime(0.095, t0 + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.72);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(t0);
  noise.stop(t0 + 0.75);
}

/** Apito curto de árbitro ao iniciar jogada ou encerrar sessão */
export function playWhistleSfx(doubleWhistle = false): void {
  const ctx = ctxOrNull();
  if (!ctx) return;

  const blow = (delay: number, len: number) => {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(2780, t0);

    lfo.frequency.setValueAtTime(38, t0);
    lfoGain.gain.setValueAtTime(75, t0);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.linearRampToValueAtTime(0.065, t0 + 0.02);
    gain.gain.setValueAtTime(0.06, t0 + len - 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + len);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    lfo.start(t0);
    osc.stop(t0 + len + 0.01);
    lfo.stop(t0 + len + 0.01);
  };

  blow(0, doubleWhistle ? 0.16 : 0.24);
  if (doubleWhistle) {
    blow(0.22, 0.34);
  }
}

/** Estrondo pirotécnico de fogos e canhões de confete na hora em que o capitão ergue a taça! */
export function playPyroFireworkBoomSfx(): void {
  const ctx = ctxOrNull();
  if (!ctx) return;
  const t0 = ctx.currentTime;

  for (const delay of [0, 0.22, 0.48]) {
    const start = t0 + delay;
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(115, start);
    thump.frequency.exponentialRampToValueAtTime(32, start + 0.36);
    thumpGain.gain.setValueAtTime(0.16, start);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.38);
    thump.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thump.start(start);
    thump.stop(start + 0.4);
  }
}

/** Acorde triunfal de metais (estilo hino de campeão FIFA) na hora da levantada da taça! */
export function playChampionshipFanfareSfx(): void {
  const ctx = ctxOrNull();
  if (!ctx) return;
  const t0 = ctx.currentTime;

  const notes: [number, number, number][] = [
    [261.63, 0.0, 0.35], // C4
    [329.63, 0.18, 0.35], // E4
    [392.0, 0.36, 0.42], // G4
    [523.25, 0.62, 1.65], // C5 triunfal sustentado
    [659.25, 0.62, 1.65], // E5
    [783.99, 0.62, 1.65], // G5
  ];

  for (const [freq, delay, dur] of notes) {
    const start = t0 + delay;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, start);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1450, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.042, start + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }
}

export interface CrowdAmbienceHandle {
  update: (boxDanger01: number, mutedOrPaused: boolean) => void;
  dispose: () => void;
}

/**
 * Cama Sonora Contínua de Estádio (Canto & Murmúrio Vivo durante os 90 minutos!):
 * - Escala volume/energia conforme o tamanho do palco (Série B discreta vs Final de Libertadores ensurdecedora)
 * - Cresce organicamente sempre que um time invade a grande área (`boxDanger01` 0..1)!
 */
export function createLiveCrowdAmbience(atmosphereScale01 = 0.65): CrowdAmbienceHandle {
  let noiseNode: AudioBufferSourceNode | null = null;
  let chantLfo: OscillatorNode | null = null;
  let masterGain: GainNode | null = null;
  let roarFilter: BiquadFilterNode | null = null;
  let disposed = false;

  const ensureStarted = () => {
    if (disposed || noiseNode) return;
    const ctx = ctxOrNull();
    if (!ctx) return;

    const seconds = 4;
    const len = ctx.sampleRate * seconds;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    // Ruído rosa suave p/ soar como multidão humana de verdade (zero chiado agudo!)
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      ch[i] = (b0 + b1 + b2 + w * 0.1848) * 0.16;
    }

    noiseNode = ctx.createBufferSource();
    noiseNode.buffer = buf;
    noiseNode.loop = true;

    roarFilter = ctx.createBiquadFilter();
    roarFilter.type = 'bandpass';
    roarFilter.frequency.value = 320 + atmosphereScale01 * 120;
    roarFilter.Q.value = 0.95;

    chantLfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    // Cadência rítmica de arquibancada cantando (~1.4 Hz em jogos grandes!)
    chantLfo.frequency.value = 0.85 + atmosphereScale01 * 0.75;
    lfoGain.gain.value = 45 + atmosphereScale01 * 55;
    chantLfo.connect(lfoGain);
    lfoGain.connect(roarFilter.frequency);

    masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;

    noiseNode.connect(roarFilter);
    roarFilter.connect(masterGain);
    masterGain.connect(ctx.destination);

    noiseNode.start();
    chantLfo.start();
  };

  return {
    update: (boxDanger01: number, mutedOrPaused: boolean) => {
      if (disposed) return;
      const isGlobalMuted = useUiSoundStore.getState().muted;
      if (isGlobalMuted || mutedOrPaused) {
        if (masterGain && matchAudioCtx) {
          masterGain.gain.setTargetAtTime(0.0001, matchAudioCtx.currentTime, 0.08);
        }
        return;
      }

      ensureStarted();
      if (!masterGain || !roarFilter || !matchAudioCtx) return;

      const danger = Math.max(0, Math.min(1, boxDanger01));
      const baseVol = 0.016 + atmosphereScale01 * 0.028;
      const targetVol = baseVol + danger * (0.022 + atmosphereScale01 * 0.022);
      const targetFreq = 310 + atmosphereScale01 * 110 + danger * 240;

      masterGain.gain.setTargetAtTime(targetVol, matchAudioCtx.currentTime, 0.16);
      roarFilter.frequency.setTargetAtTime(targetFreq, matchAudioCtx.currentTime, 0.18);
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      try {
        noiseNode?.stop();
        chantLfo?.stop();
        noiseNode?.disconnect();
        chantLfo?.disconnect();
        roarFilter?.disconnect();
        masterGain?.disconnect();
      } catch {
        // Ignora desconexão duplicada
      }
      noiseNode = null;
      chantLfo = null;
      roarFilter = null;
      masterGain = null;
    },
  };
}
