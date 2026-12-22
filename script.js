const file = document.getElementById("file");
const audio = document.getElementById("audio");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let audioCtx;
let analyzer;
let data;
let currentObjectUrl = null;
let animationId = null;

// Keep canvas sharp on resize & HiDPI displays
function resize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resize);
resize();

file.onchange = () => {
    if (!file.files.length) return;
    if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);

    currentObjectUrl = URL.createObjectURL(file.files[0]);
    audio.src = currentObjectUrl;
    audio.play().catch(() => {});
};

audio.onplay = () => {
    if (!audioCtx) {
        audioCtx = new AudioContext();
        const source = audioCtx.createMediaElementSource(audio);
        analyzer = audioCtx.createAnalyser();

        source.connect(analyzer);
        analyzer.connect(audioCtx.destination);

        analyzer.fftSize = 256;
        analyzer.smoothingTimeConstant = 0.82;
        data = new Uint8Array(analyzer.frequencyBinCount);
    }
    audioCtx.resume();
    if (!animationId) draw();
};

function draw() {
    animationId = requestAnimationFrame(draw);
    analyzer.getByteFrequencyData(data);

    const width = canvas.getBoundingClientRect().width;
    const height = canvas.getBoundingClientRect().height;

    ctx.clearRect(0, 0, width, height);

    const barCount = Math.floor(data.length * 0.75);
    const gap = 3;
    const totalGap = gap * (barCount - 1);
    const barWidth = Math.max(2, (width - totalGap) / barCount);

    const baseline = height * 0.68; // Splits the screen for the reflection
    const maxBarHeight = height * 0.58;

    for (let i = 0; i < barCount; i++) {
        const value = data[i] / 255;
        const barHeight = Math.max(2, value * maxBarHeight);
        const x = i * (barWidth + gap);
        const y = baseline - barHeight;

        // Main black bar
        ctx.fillStyle = "#000000";
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, [3, 3, 0, 0]);
        ctx.fill();

        // Mirrored reflection below baseline
        ctx.fillStyle = `rgba(0, 0, 0, ${0.14 + value * 0.14})`;
        ctx.beginPath();
        ctx.roundRect(x, baseline + 2, barWidth, barHeight * 0.4, [0, 0, 3, 3]);
        ctx.fill();
    }
}