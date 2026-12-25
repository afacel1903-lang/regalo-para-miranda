const TOTAL_TAPS = 5;
const EXTENSIONS = ['.webp', '.png', '.jpg', '.jpeg', ''];
let taps = 0;
let opened = false;
let cabinUnlocked = false;
let letterUnlocked = false;
let audioCtx = null;

function syncNavUnlocks(activeScreen) {
    document.querySelectorAll('.fn-nav-item').forEach(btn => {
        const target = btn.dataset.nav;
        btn.classList.remove('active', 'locked');

        if (target === 'cabin' && !cabinUnlocked) btn.classList.add('locked');
        if (target === 'reveal' && !letterUnlocked) btn.classList.add('locked');
        if (target === activeScreen) btn.classList.add('active');
    });
}

function buildCandidates(bases) {
    const list = [];
    for (const base of bases) {
        for (const ext of EXTENSIONS) {
            list.push(base + ext);
        }
    }
    return list;
}

function resolveImg(img, candidates) {
    const idx = Number(img.dataset.tryIdx || 0);
    if (idx >= candidates.length) return;
    img.dataset.tryIdx = String(idx + 1);
    img.src = encodeURI(candidates[idx]);
}

function tryGiftExt(img) {
    resolveImg(img, buildCandidates([
        'Assets/Regalo de Miranda',
        'Assets/regalo de miranda',
        'Assets/regalo'
    ]));
}

function tryPoemExt(img) {
    resolveImg(img, buildCandidates([
        'Poema para Miranda',
        'Assets/Poema para Miranda',
        'poema'
    ]));
}

function applyBackground(selector, bases) {
    const layers = document.querySelectorAll(selector);
    if (!layers.length) return;
    const candidates = buildCandidates(bases);
    let i = 0;

    function testNext() {
        if (i >= candidates.length) return;
        const encoded = encodeURI(candidates[i++]);
        const probe = new Image();
        probe.onload = () => {
            layers.forEach(layer => {
                layer.style.setProperty('--bg-url', `url("${encoded}")`);
            });
        };
        probe.onerror = testNext;
        probe.src = encoded;
    }
    testNext();
}

window.addEventListener('DOMContentLoaded', () => {
    syncNavUnlocks('lobby');

    applyBackground('.lobby-bg', [
        'Assets/fondo de nieve',
        'Assets/lobby-nieve',
        'Assets/Lobby nieve'
    ]);

    applyBackground('.cabin-bg', [
        'Assets/fondo de cabaña',
        'Assets/cabana-limpia',
        'Assets/Cabana limpia'
    ]);

    const giftImg = document.getElementById('giftSprite');
    if (giftImg) tryGiftExt(giftImg);

    const poemImg = document.getElementById('poemImg');
    if (poemImg) tryPoemExt(poemImg);
});

function transitionTo(targetId) {
    if (targetId === 'cabin' && !cabinUnlocked) return;
    if (targetId === 'reveal' && !letterUnlocked) return;

    const veil = document.getElementById('veil');
    veil.classList.add('active');
    setTimeout(() => {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById(targetId).classList.add('active');
        syncNavUnlocks(targetId);
        requestAnimationFrame(() => veil.classList.remove('active'));
    }, 340);
}

function enterCabin() {
    cabinUnlocked = true;
    transitionTo('cabin');
}

function bindParallax(layerId, strength) {
    const layer = document.getElementById(layerId);
    if (!layer) return;
    window.addEventListener('pointermove', e => {
        const nx = (e.clientX / window.innerWidth - 0.5) * -strength;
        const ny = (e.clientY / window.innerHeight - 0.5) * -strength;
        layer.style.setProperty('--px', nx.toFixed(1) + 'px');
        layer.style.setProperty('--py', ny.toFixed(1) + 'px');
    }, { passive: true });
}
bindParallax('lobbyBg', 24);
bindParallax('cabinBg', 14);

function startSnow(canvasId, count) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w, h, flakes = [];

    function resize() {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < count; i++) {
        flakes.push({
            x: Math.random() * w,
            y: Math.random() * h,
            r: 1.1 + Math.random() * 3.8,
            v: 1.1 + Math.random() * 2.5,
            d: (Math.random() - 0.5) * 1.35,
            a: 0.45 + Math.random() * 0.55
        });
    }

    function draw() {
        ctx.clearRect(0, 0, w, h);
        for (const f of flakes) {
            ctx.fillStyle = `rgba(255,255,255,${f.a})`;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fill();
            f.y += f.v;
            f.x += f.d + Math.sin(f.y * 0.015) * 0.35;
            if (f.y > h) { f.y = -8; f.x = Math.random() * w; }
            if (f.x > w) f.x = 0;
            if (f.x < 0) f.x = w;
        }
        requestAnimationFrame(draw);
    }
    draw();
}
startSnow('snowLobby', 240);

function playTone(finalChord = false) {
    try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        if (!audioCtx) audioCtx = new Ctx();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const now = audioCtx.currentTime;
        const notes = finalChord ? [523.25, 659.25, 783.99, 1046.5] : [240 + taps * 65];
        notes.forEach((freq, i) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = finalChord ? 'triangle' : 'sine';
            osc.frequency.setValueAtTime(freq, now + i * 0.07);
            gain.gain.setValueAtTime(0.09, now + i * 0.07);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + (finalChord ? 0.55 : 0.14));
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(now + i * 0.07);
            osc.stop(now + i * 0.07 + (finalChord ? 0.6 : 0.16));
        });
    } catch (_) {}
}

function burst(x, y, count) {
    const icons = ['✦', '✨', '💛', '♡'];
    for (let i = 0; i < count; i++) {
        const el = document.createElement('div');
        el.className = 'burst-fx';
        el.textContent = icons[i % icons.length];
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const dist = 60 + Math.random() * 95;
        el.style.left = x + 'px';
        el.style.top = y + 'px';
        el.style.setProperty('--tx', Math.cos(ang) * dist + 'px');
        el.style.setProperty('--ty', Math.sin(ang) * dist - 20 + 'px');
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 920);
    }
}

function handleGiftTap(e) {
    if (opened) return;
    taps++;

    const zone = document.getElementById('giftZone');
    const sprite = document.getElementById('giftSprite');
    const tag = document.getElementById('fromTag');
    const hud = document.querySelector('.cabin-hud');
    const rect = sprite.getBoundingClientRect();
    const cx = e.clientX || rect.left + rect.width / 2;
    const cy = e.clientY || rect.top + rect.height / 2;

    zone.classList.add('centered');
    hud.classList.add('visible');
    tag.classList.add('show');
    playTone(false);
    burst(cx, cy, 9);

    sprite.animate([
        { transform: 'scale(1, 1) rotate(0deg)' },
        { transform: 'scale(1.22, 0.8) rotate(-6deg)' },
        { transform: 'scale(0.86, 1.18) rotate(6deg)' },
        { transform: `scale(${1 + taps * 0.05}, ${1 + taps * 0.05}) rotate(0deg)` }
    ], { duration: 300, fill: 'forwards' });

    document.getElementById('meterFill').style.width = `${(taps / TOTAL_TAPS) * 100}%`;
    document.getElementById('meterCount').textContent = `${taps} / ${TOTAL_TAPS} TOQUES`;
    document.getElementById('cabinText').textContent =
        taps < TOTAL_TAPS ? 'De: Alonso tu enamorado — ¡sigue tocando!' : '¡Abriendo tu regalo!';

    if (taps >= TOTAL_TAPS) {
        opened = true;
        letterUnlocked = true;
        sprite.classList.add('opened');
        playTone(true);
        burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 26);
        setTimeout(() => transitionTo('reveal'), 1150);
    }
}

function resetGiftAndGoCabin() {
    taps = 0;
    opened = false;
    const zone = document.getElementById('giftZone');
    const sprite = document.getElementById('giftSprite');
    const hud = document.querySelector('.cabin-hud');
    zone.classList.remove('centered');
    hud.classList.remove('visible');
    sprite.classList.remove('opened');
    sprite.style.transform = '';
    document.getElementById('fromTag').classList.remove('show');
    document.getElementById('meterFill').style.width = '0%';
    document.getElementById('meterCount').textContent = '0 / 5 TOQUES';
    document.getElementById('cabinText').textContent = 'Toca o haz clic en el regalo para centrarlo y abrirlo';
    transitionTo('cabin');
}