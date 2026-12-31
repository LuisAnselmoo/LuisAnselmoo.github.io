// =========================================================================
// Referencias del DOM y estado
// =========================================================================
const canvas = document.getElementById('sky-canvas');
const ctx = canvas.getContext('2d');
const frontCanvas = document.getElementById('card-sparkle-canvas');
const fctx = frontCanvas.getContext('2d');
const launchDock = document.getElementById('launch-dock');

const entryScreen = document.getElementById('entry-screen');
const transitionScreen = document.getElementById('transition-screen');
const celebrationScreen = document.getElementById('celebration-screen');
const exitScreen = document.getElementById('exit-screen');
const greetingCard = document.getElementById('greeting-card');
const tapHint = document.getElementById('tap-hint');
const skyFlash = document.getElementById('sky-flash');

const nameForm = document.getElementById('name-form');
const nameInput = document.getElementById('name-input');
const recipientHeading = document.getElementById('recipient-heading');
const dedicationMessage = document.getElementById('dedication-message');
const cycleMessageBtn = document.getElementById('cycle-message-btn');
const messageCounter = document.getElementById('message-counter');
const transitionYear = document.getElementById('transition-year');
const transitionCaption = document.getElementById('transition-caption');

const finaleBtn = document.getElementById('finale-btn');
const exitBtn = document.getElementById('exit-btn');
const reopenBtn = document.getElementById('reopen-btn');
const audioToggle = document.getElementById('audio-toggle');
const audioIcon = document.getElementById('audio-icon');
const audioLabel = document.getElementById('audio-label');

// Mensajes
const MOTIVATING_MESSAGES = [
    'Este 2027 no vengo a prometerte, ni a prometerme un año perfecto, sin tropiezos ni días grises. La vida real no funciona así. Vengo a desear que tengamos la calma para aceptar lo que no podemos controlar, la valentía para cambiar lo que sí, y la ternura suficiente para abrazarnos en los días difíciles. ¡Feliz 2027!',
    'Si este año que termina te dejó un vacío en la mesa o un silencio difícil de llenar, quiero enviarte un abrazo muy fuerte. Despedir a alguien que amamos es lo más duro que nos toca vivir, y aunque el calendario cambie, el amor y los recuerdos que construyeron no se van a ninguna parte. Que este 2027 te traiga mucha paz en el corazón, consuelo en los días de nostalgia y la certeza de que su luz sigue acompañando tu camino.',
    'El año pasado nos demostró que no importa qué tan bien hagamos nuestros planes: los imprevistos siempre llegan. Hubo giros inesperados, pausas obligadas y cambios de rumbo que nadie pidió. Sin embargo, aquí estamos. Que este 2027 nos recuerde que un desvío no es el final del camino, y que siempre tenemos la capacidad de adaptarnos, sacudirnos el polvo y continuar.',
    'Antes de empezar a hacer una lista de nuevos propósitos para el 2027, tómate un minuto para reconocerte todo lo que lograste aguantar en 2026. Superaste días en los que sentías que ya no podías más, resolviste problemas en silencio y saliste adelante. Esa misma fuerza que te trajo hasta aquí es la que te ayudará a seguir creciendo y mejorando este nuevo año. Siéntete muy orgulloso de ti.',
    'Deseo que el 2027 te sorprenda con cosas sencillas pero inmensas: cafés que no se enfríen, charlas que te devuelvan el alma al cuerpo, risas que te hagan doler la panza y abrazos que se sientan como casa. Que encuentres belleza en lo cotidiano y que nunca te falten motivos para sonreír. ¡Feliz año nuevo 2027!',
    'Sé amable contigo. Estás haciendo lo mejor que puedes con lo que sabes hoy, y eso ya es suficiente para empezar de nuevo.',
    'En medio del invierno, por fin aprendí que había en mí un verano invencible. — El verano'
];
let currentMessageIndex = 0;

function renderMessage() {
    dedicationMessage.style.opacity = '0';
    setTimeout(() => {
        dedicationMessage.textContent = MOTIVATING_MESSAGES[currentMessageIndex];
        messageCounter.textContent = `Mensaje ${currentMessageIndex + 1} de ${MOTIVATING_MESSAGES.length}`;
        dedicationMessage.style.opacity = '1';
    }, 160);
}

let width = window.innerWidth;
let height = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 2);
let inCelebration = false;
let autoFireworkTimer = null;
let finaleLock = false;

// =========================================================================
// Motor de Audio Sintetizado (Web Audio API - sin archivos externos)
// =========================================================================
let audioCtx = null;
let soundEnabled = true;
let ambientGain = null;
let noiseBufferCache = null;

function updateAudioUI() {
    audioIcon.textContent = soundEnabled ? '🔊' : '🔇';
    audioLabel.textContent = soundEnabled ? 'Sonido on' : 'Sonido';
}

function applyAmbientVolume() {
    if (!audioCtx || !ambientGain) return;
    const now = audioCtx.currentTime;
    ambientGain.gain.cancelScheduledValues(now);
    ambientGain.gain.setTargetAtTime(soundEnabled ? 0.9 : 0, now, 0.35);
}

function tryStartAudio() {
    initAudio();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') {
        audioCtx.resume().then(() => {
            applyAmbientVolume();
        }).catch(() => {});
    } else {
        applyAmbientVolume();
    }
    updateAudioUI();
}

function toggleSound() {
    initAudio();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    soundEnabled = !soundEnabled;
    applyAmbientVolume();
    updateAudioUI();
}

function destroyAudio() {
    soundEnabled = false;
    updateAudioUI();
    if (ambientGain && audioCtx) {
        try {
            ambientGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.02);
        } catch (_) {}
    }
    if (audioCtx) {
        const ctxToClose = audioCtx;
        audioCtx = null;
        ambientGain = null;
        noiseBufferCache = null;
        ctxToClose.close().catch(() => {});
    }
}

function getNoiseBuffer() {
    if (noiseBufferCache) return noiseBufferCache;
    const sampleRate = audioCtx.sampleRate;
    const len = Math.floor(sampleRate * 1.4);
    const buf = audioCtx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
    }
    noiseBufferCache = buf;
    return buf;
}

function initAudio() {
    if (audioCtx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    audioCtx = new AudioContext();

    const masterComp = audioCtx.createDynamicsCompressor();
    masterComp.threshold.value = -14;
    masterComp.ratio.value = 4;
    masterComp.connect(audioCtx.destination);

    ambientGain = audioCtx.createGain();
    ambientGain.gain.value = 0;
    ambientGain.connect(masterComp);

    const freqs = [98, 146.83, 196, 293.66];
    freqs.forEach((f, idx) => {
        const osc = audioCtx.createOscillator();
        const filter = audioCtx.createBiquadFilter();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        filter.type = 'lowpass';
        filter.frequency.value = 340;
        const g = audioCtx.createGain();
        g.gain.value = 0.016;
        osc.connect(filter);
        filter.connect(g);
        g.connect(ambientGain);
        osc.start();
    });

    audioCtx._master = masterComp;
}

function playRocketLaunch(travelSeconds = 0.72) {
    if (!soundEnabled || !audioCtx) return;
    const now = audioCtx.currentTime;
    const dest = audioCtx._master || audioCtx.destination;

    const noise = audioCtx.createBufferSource();
    noise.buffer = getNoiseBuffer();
    const bandpass = audioCtx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.Q.value = 3.2;
    bandpass.frequency.setValueAtTime(420, now);
    bandpass.frequency.exponentialRampToValueAtTime(2600, now + travelSeconds);

    const nGain = audioCtx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.075, now + travelSeconds * 0.45);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + travelSeconds);

    noise.connect(bandpass);
    bandpass.connect(nGain);
    nGain.connect(dest);
    noise.start(now);
    noise.stop(now + travelSeconds + 0.04);

    const whistle = audioCtx.createOscillator();
    whistle.type = 'sine';
    const basePitch = 620 + Math.random() * 260;
    whistle.frequency.setValueAtTime(basePitch, now);
    whistle.frequency.exponentialRampToValueAtTime(basePitch * 2.15, now + travelSeconds);

    const wGain = audioCtx.createGain();
    wGain.gain.setValueAtTime(0.0008, now);
    wGain.gain.linearRampToValueAtTime(0.022, now + travelSeconds * 0.55);
    wGain.gain.exponentialRampToValueAtTime(0.0008, now + travelSeconds);

    whistle.connect(wGain);
    wGain.connect(dest);
    whistle.start(now);
    whistle.stop(now + travelSeconds + 0.04);
}

function playFireworkBoom(intensity = 1, delaySeconds = 0) {
    if (!soundEnabled || !audioCtx) return;
    const now = audioCtx.currentTime + Math.max(0, delaySeconds);
    const dest = audioCtx._master || audioCtx.destination;

    const sub = audioCtx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125 * Math.min(1.2, intensity), now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.34);

    const subGain = audioCtx.createGain();
    subGain.gain.setValueAtTime(0.24 * intensity, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    sub.connect(subGain);
    subGain.connect(dest);
    sub.start(now);
    sub.stop(now + 0.42);

    const duration = 0.95;
    const noise = audioCtx.createBufferSource();
    noise.buffer = getNoiseBuffer();

    const lowpass = audioCtx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(1850 * intensity, now);
    lowpass.frequency.exponentialRampToValueAtTime(190, now + duration);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.22 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(dest);
    noise.start(now);
    noise.stop(now + duration + 0.05);

    const crackle = audioCtx.createBufferSource();
    crackle.buffer = getNoiseBuffer();
    const highpass = audioCtx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 2800;

    const cGain = audioCtx.createGain();
    cGain.gain.setValueAtTime(0.0001, now + 0.14);
    cGain.gain.linearRampToValueAtTime(0.055 * intensity, now + 0.24);
    cGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.15);

    crackle.connect(highpass);
    highpass.connect(cGain);
    cGain.connect(dest);
    crackle.start(now + 0.12);
    crackle.stop(now + 1.2);
}

function playChime(freq = 523.25) {
    if (!soundEnabled || !audioCtx) return;
    const now = audioCtx.currentTime;
    const dest = audioCtx._master || audioCtx.destination;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 1.5);
}

audioToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleSound();
});

const unlockAudioOnFirstGesture = () => {
    if (soundEnabled) {
        tryStartAudio();
    }
};
window.addEventListener('pointerdown', unlockAudioOnFirstGesture, { once: true });
window.addEventListener('keydown', unlockAudioOnFirstGesture, { once: true });

let stars = [];
let cursorDust = [];
let dissolveParticles = [];
let rockets = [];
let sparks = [];
let shockwaves = [];
let frontFlashes = [];
let confetti = [];
let balloons = [];

const fireworkPalettes = {
    gold: ['#fef08a', '#facc15', '#d4af37', '#ffffff'],
    peony: ['#fda4af', '#fb7185', '#fef08a', '#ffffff'],
    sapphire: ['#bae6fd', '#38bdf8', '#fde047', '#ffffff'],
    amethyst: ['#e9d5ff', '#c084fc', '#fde68a', '#ffffff'],
    emerald: ['#a7f3d0', '#34d399', '#fef08a', '#ffffff']
};
const paletteKeys = Object.keys(fireworkPalettes);

const ROCKET_TYPES = [
    { id: 'gold', color: '#facc15', tip: '#fef08a', pattern: 'chrysanthemum', label: 'Dorado' },
    { id: 'peony', color: '#fb7185', tip: '#ffe4e6', pattern: 'peony', label: 'Rosa' },
    { id: 'sapphire', color: '#38bdf8', tip: '#e0f2fe', pattern: 'ring', label: 'Zafiro' },
    { id: 'amethyst', color: '#c084fc', tip: '#f3e8ff', pattern: 'glitter', label: 'Amatista' },
    { id: 'emerald', color: '#34d399', tip: '#d1fae5', pattern: 'willow', label: 'Esmeralda' }
];
let dockQueue = [];
let nextDockTypeIdx = 0;

function createRocketSVG(type) {
    return `
        <svg class="dock-rocket" viewBox="0 0 24 44" aria-hidden="true">
          <polygon points="12,1 4,14 20,14" fill="${type.tip}" />
          <rect x="6" y="14" width="12" height="19" rx="2" fill="${type.color}" />
          <rect x="6" y="21" width="12" height="4" fill="rgba(255,255,255,0.45)" />
          <polygon points="6,27 1,35 6,33" fill="${type.tip}" />
          <polygon points="18,27 23,35 18,33" fill="${type.tip}" />
          <rect x="11" y="33" width="2" height="10" fill="#cbd5e1" opacity="0.7" />
        </svg>
    `;
}

function initLaunchDock() {
    if (!launchDock) return;
    launchDock.innerHTML = '';
    dockQueue = [];
    const slotCount = 5;
    for (let i = 0; i < slotCount; i++) {
        const type = ROCKET_TYPES[i % ROCKET_TYPES.length];
        const slot = document.createElement('div');
        slot.className = 'dock-slot';
        slot.innerHTML = createRocketSVG(type);
        launchDock.appendChild(slot);
        dockQueue.push({ slot, type });
    }
    nextDockTypeIdx = slotCount % ROCKET_TYPES.length;
}

function fireFromDockSlot(slotIndex = 0) {
    if (!dockQueue.length) initLaunchDock();
    const idx = slotIndex % dockQueue.length;
    const entry = dockQueue[idx];
    const svg = entry.slot.querySelector('.dock-rocket');
    const rect = entry.slot.getBoundingClientRect();
    const startX = rect.left + rect.width / 2;

    if (svg) svg.classList.add('launching');

    const tx = width * (0.2 + Math.random() * 0.6);
    const ty = height * (0.14 + Math.random() * 0.28);
    launchFirework(tx, ty, {
        pattern: entry.type.pattern,
        paletteKey: entry.type.id,
        heavy: true,
        startX
    });

    setTimeout(() => {
        nextDockTypeIdx = (nextDockTypeIdx + 1) % ROCKET_TYPES.length;
        const newType = ROCKET_TYPES[nextDockTypeIdx];
        entry.type = newType;
        entry.slot.innerHTML = createRocketSVG(newType);
        const newSvg = entry.slot.querySelector('.dock-rocket');
        if (newSvg) {
            newSvg.classList.add('refilling');
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    newSvg.classList.remove('refilling');
                });
            });
        }
    }, 480);
}

function spawnCardSparkles(color, count = 14) {
    const palette = [color, '#fef08a', '#ffffff'];
    const cardRect = greetingCard.getBoundingClientRect();
    const baseX = cardRect.width ? cardRect.left : width * 0.15;
    const baseW = cardRect.width ? cardRect.width : width * 0.7;
    const baseY = cardRect.height ? cardRect.top : height * 0.2;
    const baseH = cardRect.height ? cardRect.height : height * 0.5;

    for (let i = 0; i < count; i++) {
        frontFlashes.push({
            x: baseX + Math.random() * baseW,
            y: baseY + Math.random() * baseH,
            r: 6 + Math.random() * 14,
            life: 0.72,
            decay: 0.014 + Math.random() * 0.012,
            color: palette[Math.floor(Math.random() * palette.length)],
            spin: Math.random() * Math.PI
        });
    }
}

function spawnConfetti(amount = 42) {
    const colors = ['#fde047', '#fb7185', '#38bdf8', '#34d399', '#c084fc', '#ffffff'];
    for (let i = 0; i < amount; i++) {
        confetti.push({
            x: Math.random() * width,
            y: -15 - Math.random() * 80,
            w: 6 + Math.random() * 6,
            h: 4 + Math.random() * 5,
            vx: (Math.random() - 0.5) * 2.2,
            vy: 1.8 + Math.random() * 2.6,
            rot: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 0.18,
            wobble: Math.random() * Math.PI * 2,
            color: colors[Math.floor(Math.random() * colors.length)],
            life: 1,
            decay: 0.0028 + Math.random() * 0.0018
        });
    }
}

function spawnBalloons(amount = 6) {
    const colors = ['#fb7185', '#facc15', '#38bdf8', '#c084fc', '#34d399'];
    for (let i = 0; i < amount; i++) {
        balloons.push({
            x: width * (0.08 + Math.random() * 0.84),
            y: height + 30 + Math.random() * 70,
            r: 14 + Math.random() * 10,
            vy: -(1.0 + Math.random() * 1.1),
            sway: Math.random() * Math.PI * 2,
            color: colors[Math.floor(Math.random() * colors.length)],
            life: 1
        });
    }
}

function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    frontCanvas.width = Math.floor(width * dpr);
    frontCanvas.height = Math.floor(height * dpr);
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = width < 600 ? 70 : 120;
    stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.6 + Math.random() * 1.5,
        phase: Math.random() * Math.PI * 2,
        speed: 0.01 + Math.random() * 0.025,
        driftY: -(0.04 + Math.random() * 0.08)
    }));
}

window.addEventListener('resize', resizeCanvas);

function emitCursorDust(x, y, amount = 3) {
    for (let i = 0; i < amount; i++) {
        cursorDust.push({
            x,
            y,
            vx: (Math.random() - 0.5) * 1.2,
            vy: (Math.random() - 0.5) * 1.2 - 0.25,
            r: 1 + Math.random() * 2,
            life: 1,
            decay: 0.025 + Math.random() * 0.02,
            color: Math.random() > 0.35 ? '#fde047' : '#ffffff'
        });
    }
}

function spawnYearDisintegration() {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const count = width < 600 ? 60 : 110;
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.2 + Math.random() * 4.2;
        dissolveParticles.push({
            x: cx + (Math.random() - 0.5) * Math.min(260, width * 0.6),
            y: cy + (Math.random() - 0.5) * 70,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.5,
            r: 1.4 + Math.random() * 2.4,
            life: 1,
            decay: 0.012 + Math.random() * 0.012,
            color: Math.random() > 0.3 ? '#fef08a' : '#d4af37'
        });
    }
}

function launchFirework(targetX, targetY, options = {}) {
    const pattern = options.pattern || 'peony';
    const heavy = Boolean(options.heavy);
    const startX = options.startX !== undefined ? options.startX : width * (0.16 + Math.random() * 0.68);
    const startY = height + 12;
    const tx = targetX !== undefined ? targetX : width * (0.14 + Math.random() * 0.72);
    const ty = targetY !== undefined ? targetY : height * (0.12 + Math.random() * 0.34);
    const travelFrames = options.travelFrames || (38 + Math.floor(Math.random() * 14));
    const travelSeconds = travelFrames / 60;

    const paletteKey = options.paletteKey || paletteKeys[Math.floor(Math.random() * paletteKeys.length)];

    playRocketLaunch(travelSeconds);

    rockets.push({
        x: startX,
        y: startY,
        tx,
        ty,
        vx: (tx - startX) / travelFrames,
        vy: (ty - startY) / travelFrames,
        life: travelFrames,
        trail: [],
        pattern,
        heavy,
        palette: fireworkPalettes[paletteKey]
    });
}

function triggerSkyFlash(strength = 0.75) {
    skyFlash.style.opacity = String(Math.min(1, strength));
    clearTimeout(triggerSkyFlash._t);
    triggerSkyFlash._t = setTimeout(() => {
        skyFlash.style.opacity = '0';
    }, 120);
}

function triggerMicroShake() {
    celebrationScreen.classList.remove('stage-shake');
    void celebrationScreen.offsetWidth;
    celebrationScreen.classList.add('stage-shake');
}

function explode(x, y, palette, pattern = 'peony', heavy = false) {
    const mobileScale = width < 600 ? 0.68 : 1;
    const intensity = heavy ? 1.32 : 0.95;

    playFireworkBoom(intensity, 0);
    triggerSkyFlash(heavy ? 0.95 : 0.42);
    spawnCardSparkles(palette[0], heavy ? 16 : 7);

    if (heavy) {
        triggerMicroShake();
        shockwaves.push({
            x,
            y,
            radius: 8,
            maxRadius: Math.min(width, height) * 0.36,
            life: 1,
            decay: 0.028,
            color: '#fde047'
        });
    }

    const pushSpark = (angle, speed, opts = {}) => {
        sparks.push({
            x,
            y,
            prevX: x,
            prevY: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            gravity: opts.gravity ?? 0.055,
            drag: opts.drag ?? 0.972,
            life: 1,
            decay: opts.decay ?? (0.01 + Math.random() * 0.011),
            r: (opts.r ?? (1.4 + Math.random() * 1.9)) * (heavy ? 1.18 : 1),
            color: opts.color || palette[Math.floor(Math.random() * palette.length)],
            twinkle: opts.twinkle ?? (Math.random() > 0.6),
            glitter: opts.glitter ?? false
        });
    };

    if (pattern === 'ring') {
        const ringCount = Math.round(44 * mobileScale);
        for (let i = 0; i < ringCount; i++) {
            const a = (Math.PI * 2 * i) / ringCount;
            pushSpark(a, 4.3 * intensity, { gravity: 0.025, drag: 0.968, r: 2.1, color: palette[0] });
        }
        const coreCount = Math.round(24 * mobileScale);
        for (let i = 0; i < coreCount; i++) {
            const a = (Math.PI * 2 * i) / coreCount;
            pushSpark(a, 1.8 * intensity, { color: '#ffffff', twinkle: true });
        }
    } else if (pattern === 'willow') {
        const count = Math.round(78 * mobileScale);
        for (let i = 0; i < count; i++) {
            const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.1;
            const spd = 2.4 + Math.random() * 3.4;
            pushSpark(a, spd, {
                gravity: 0.095,
                drag: 0.952,
                decay: 0.0075 + Math.random() * 0.005,
                r: 1.5,
                color: i % 3 === 0 ? '#ffffff' : '#facc15',
                glitter: true
            });
        }
    } else if (pattern === 'chrysanthemum') {
        const count = Math.round(96 * mobileScale);
        for (let i = 0; i < count; i++) {
            const a = (Math.PI * 2 * i) / count;
            const tier = i % 2 === 0 ? 1 : 0.62;
            pushSpark(a, (3.2 + Math.random() * 2.8) * tier * intensity, {
                gravity: 0.05,
                drag: 0.976,
                decay: 0.011,
                twinkle: true
            });
        }
    } else if (pattern === 'glitter') {
        const count = Math.round(88 * mobileScale);
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 1.2 + Math.random() * 5.8 * intensity;
            pushSpark(a, spd, {
                gravity: 0.068,
                drag: 0.96,
                decay: 0.009 + Math.random() * 0.008,
                glitter: true,
                twinkle: true
            });
        }
    } else {
        const count = Math.round(72 * mobileScale);
        for (let i = 0; i < count; i++) {
            const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
            const spd = 1.7 + Math.random() * 4.8 * intensity;
            pushSpark(a, spd, { gravity: 0.058, drag: 0.97 });
        }
    }
}

function launchGrandFinale() {
    if (finaleLock) return;
    finaleLock = true;
    setTimeout(() => { finaleLock = false; }, 1400);

    fireFromDockSlot(0);
    setTimeout(() => fireFromDockSlot(2), 200);
    setTimeout(() => fireFromDockSlot(4), 400);
    setTimeout(() => fireFromDockSlot(1), 850);
    setTimeout(() => fireFromDockSlot(3), 1080);

    spawnConfetti(55);
    spawnBalloons(6);
}

function drawFrontEffects() {
    fctx.clearRect(0, 0, width, height);

    for (let i = frontFlashes.length - 1; i >= 0; i--) {
        const f = frontFlashes[i];
        f.life -= f.decay;
        f.spin += 0.03;
        if (f.life <= 0) {
            frontFlashes.splice(i, 1);
            continue;
        }
        fctx.save();
        fctx.translate(f.x, f.y);
        fctx.rotate(f.spin);
        fctx.globalAlpha = Math.max(0, f.life * 0.48);
        fctx.fillStyle = f.color;
        fctx.beginPath();
        fctx.moveTo(0, -f.r);
        fctx.quadraticCurveTo(f.r * 0.16, -f.r * 0.16, f.r, 0);
        fctx.quadraticCurveTo(f.r * 0.16, f.r * 0.16, 0, f.r);
        fctx.quadraticCurveTo(-f.r * 0.16, f.r * 0.16, -f.r, 0);
        fctx.quadraticCurveTo(-f.r * 0.16, -f.r * 0.16, 0, -f.r);
        fctx.fill();
        fctx.restore();
    }

    for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i];
        c.wobble += 0.08;
        c.x += c.vx + Math.sin(c.wobble) * 0.9;
        c.y += c.vy;
        c.rot += c.rotSpeed;
        c.life -= c.decay;
        if (c.life <= 0 || c.y > height + 30) {
            confetti.splice(i, 1);
            continue;
        }
        fctx.save();
        fctx.translate(c.x, c.y);
        fctx.rotate(c.rot);
        fctx.globalAlpha = Math.max(0, c.life * 0.85);
        fctx.fillStyle = c.color;
        fctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        fctx.restore();
    }

    for (let i = balloons.length - 1; i >= 0; i--) {
        const b = balloons[i];
        b.sway += 0.03;
        b.x += Math.sin(b.sway) * 0.6;
        b.y += b.vy;
        if (b.y < -60) {
            balloons.splice(i, 1);
            continue;
        }
        fctx.save();
        fctx.globalAlpha = 0.62;
        fctx.strokeStyle = 'rgba(255,255,255,0.45)';
        fctx.lineWidth = 1;
        fctx.beginPath();
        fctx.moveTo(b.x, b.y + b.r * 1.15);
        fctx.lineTo(b.x + Math.sin(b.sway) * 4, b.y + b.r * 1.15 + 26);
        fctx.stroke();
        fctx.fillStyle = b.color;
        fctx.beginPath();
        fctx.ellipse(b.x, b.y, b.r * 0.85, b.r * 1.1, 0, 0, Math.PI * 2);
        fctx.fill();
        fctx.fillStyle = 'rgba(255,255,255,0.45)';
        fctx.beginPath();
        fctx.ellipse(b.x - b.r * 0.3, b.y - b.r * 0.35, b.r * 0.18, b.r * 0.32, -0.35, 0, Math.PI * 2);
        fctx.fill();
        fctx.restore();
    }
}

function animate() {
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, width, height);

    for (const s of stars) {
        s.phase += s.speed;
        s.y += s.driftY;
        if (s.y < -4) {
            s.y = height + 4;
            s.x = Math.random() * width;
        }
        const alpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(s.phase));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.globalCompositeOperation = 'lighter';

    for (let i = cursorDust.length - 1; i >= 0; i--) {
        const p = cursorDust[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;
        if (p.life <= 0) {
            cursorDust.splice(i, 1);
            continue;
        }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
    }

    for (let i = dissolveParticles.length - 1; i >= 0; i--) {
        const p = dissolveParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;
        if (p.life <= 0) {
            dissolveParticles.splice(i, 1);
            continue;
        }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 10) r.trail.shift();

        r.x += r.vx;
        r.y += r.vy;

        for (let t = 0; t < r.trail.length; t++) {
            const pt = r.trail[t];
            ctx.globalAlpha = (t / r.trail.length) * 0.65;
            ctx.fillStyle = '#fde68a';
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 1.2 + (t / r.trail.length) * 1.4, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
        ctx.fill();

        r.life -= 1;
        if (Math.hypot(r.tx - r.x, r.ty - r.y) < 18 || r.y <= r.ty || r.life <= 0) {
            explode(r.x, r.y, r.palette, r.pattern, r.heavy);
            rockets.splice(i, 1);
        }
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
        const w = shockwaves[i];
        w.radius += (w.maxRadius - w.radius) * 0.085;
        w.life -= w.decay;
        if (w.life <= 0) {
            shockwaves.splice(i, 1);
            continue;
        }
        ctx.globalAlpha = w.life * 0.55;
        ctx.strokeStyle = w.color;
        ctx.lineWidth = 2.2 * w.life;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
        ctx.stroke();
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.prevX = s.x;
        s.prevY = s.y;
        s.vx *= s.drag;
        s.vy = s.vy * s.drag + s.gravity;
        s.x += s.vx;
        s.y += s.vy;
        s.life -= s.decay;

        if (s.life <= 0) {
            sparks.splice(i, 1);
            continue;
        }

        const flicker = (s.twinkle || s.glitter) ? (0.35 + Math.random() * 0.65) : 1;
        ctx.globalAlpha = Math.max(0, s.life * flicker);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.glitter ? s.r * 1.25 : s.r;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.prevX, s.prevY);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
    }

    ctx.globalAlpha = 1;
    drawFrontEffects();
    requestAnimationFrame(animate);
}

// =========================================================================
// Interacciones (mouse, touch y botones)
// =========================================================================
canvas.addEventListener('pointermove', (e) => {
    emitCursorDust(e.clientX, e.clientY, 2);
});

canvas.addEventListener('pointerdown', (e) => {
    emitCursorDust(e.clientX, e.clientY, 8);
    if (inCelebration) {
        const randomPattern = ['ring', 'peony', 'willow', 'glitter'][Math.floor(Math.random() * 4)];
        launchFirework(e.clientX, e.clientY, { pattern: randomPattern });
    }
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function setScreenVisible(screenEl, visible) {
    if (!screenEl) return;
    screenEl.classList.toggle('hidden-screen', !visible);
    screenEl.style.pointerEvents = visible ? 'auto' : 'none';
}

async function startExperience(name) {
    recipientHeading.textContent = `Para ${name},`;
    currentMessageIndex = 0;
    dedicationMessage.textContent = MOTIVATING_MESSAGES[0];
    messageCounter.textContent = `Mensaje 1 de ${MOTIVATING_MESSAGES.length}`;

    setScreenVisible(entryScreen, false);
    await wait(650);

    transitionYear.textContent = '2026';
    transitionYear.classList.remove('year-dissolve');
    transitionCaption.textContent = 'Dejando atrás lo vivido';
    transitionCaption.style.opacity = '1';
    setScreenVisible(transitionScreen, true);
    playChime(392.0);

    await wait(1400);

    transitionYear.classList.add('year-dissolve');
    spawnYearDisintegration();
    playChime(523.25);
    await wait(950);

    transitionCaption.textContent = 'Un nuevo comienzo te espera';
    transitionYear.textContent = '2027';
    transitionYear.classList.remove('year-dissolve');
    playChime(659.25);
    launchFirework(width * 0.25, height * 0.25);
    launchFirework(width * 0.75, height * 0.25);

    await wait(1700);

    setScreenVisible(transitionScreen, false);
    setScreenVisible(celebrationScreen, true);
    inCelebration = true;

    await wait(350);
    greetingCard.classList.add('visible');
    tapHint.classList.add('visible');
    initLaunchDock();
    launchDock.classList.add('visible');
    launchGrandFinale();

    clearInterval(autoFireworkTimer);
    autoFireworkTimer = setInterval(() => {
        if (!inCelebration) return;
        const patterns = ['peony', 'ring', 'willow', 'glitter'];
        const p = patterns[Math.floor(Math.random() * patterns.length)];
        launchFirework(undefined, undefined, { pattern: p });
    }, 2600);
}

nameForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const cleanName = nameInput.value.trim().replace(/\s+/g, ' ');
    if (!cleanName) {
        nameInput.focus();
        return;
    }
    if (soundEnabled) tryStartAudio();
    startExperience(cleanName);
});

cycleMessageBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    currentMessageIndex = (currentMessageIndex + 1) % MOTIVATING_MESSAGES.length;
    renderMessage();
    playChime(587.33 + currentMessageIndex * 65);
});

finaleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    launchGrandFinale();
});

function exitExperience() {
    inCelebration = false;
    clearInterval(autoFireworkTimer);
    autoFireworkTimer = null;
    rockets = [];
    sparks = [];
    shockwaves = [];
    confetti = [];
    balloons = [];
    frontFlashes = [];
    destroyAudio();

    greetingCard.classList.remove('visible');
    tapHint.classList.remove('visible');
    launchDock.classList.remove('visible');
    setScreenVisible(celebrationScreen, false);
    setScreenVisible(transitionScreen, false);
    setScreenVisible(entryScreen, false);
    audioToggle.classList.add('hidden');
    setScreenVisible(exitScreen, true);

    try {
        window.open('', '_self');
        window.close();
    } catch (_) {}
}

if (exitBtn) {
    exitBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        exitExperience();
    });
}

if (reopenBtn) {
    reopenBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setScreenVisible(exitScreen, false);
        setScreenVisible(celebrationScreen, false);
        setScreenVisible(transitionScreen, false);
        audioToggle.classList.remove('hidden');
        setScreenVisible(entryScreen, true);
        nameInput.value = '';
        soundEnabled = true;
        tryStartAudio();
        setTimeout(() => nameInput.focus(), 300);
    });
}

document.addEventListener('visibilitychange', () => {
    if (document.hidden && audioCtx && audioCtx.state === 'running') {
        audioCtx.suspend().catch(() => {});
    } else if (!document.hidden && soundEnabled && audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
    }
});

window.addEventListener('pagehide', () => {
    clearInterval(autoFireworkTimer);
    destroyAudio();
});

window.onload = function () {
    setScreenVisible(entryScreen, true);
    setScreenVisible(transitionScreen, false);
    setScreenVisible(celebrationScreen, false);
    setScreenVisible(exitScreen, false);
    resizeCanvas();
    animate();
    tryStartAudio();
};