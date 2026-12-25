const form = document.getElementById("name-form");
const nameInput = document.getElementById("name-input");
const formView = document.getElementById("form-view");
const greetingView = document.getElementById("greeting-view");
const greetingTitle = document.getElementById("greeting-title");
const greetingMessage = document.getElementById("greeting-message");
const resetBtn = document.getElementById("reset-btn");

form.addEventListener("submit", (event) => {
    event.preventDefault();
    const cleanName = nameInput.value.trim().replace(/\s+/g, " ");
    if (!cleanName) {
        nameInput.focus();
        return;
    }

    greetingTitle.textContent = `¡Feliz Navidad, ${cleanName}!`;
    //   greetingMessage.textContent =
    //     `Que esta Navidad llene tu hogar de paz, salud, abrazos sinceros y mucha alegría.`;
    greetingMessage.textContent =
        `En estas fechas tan significativas quiero enviarte un saludo muy sincero. ` +
        `Deseo de corazón que esta Navidad traiga a tu vida y a la de tu familia ` +
        `salud plena, tranquilidad, motivos para sonreír y la certeza de que cada ` +
        `esfuerzo realizado durante el año ha valido la pena. Que el próximo ciclo ` +
        `llegue acompañado de nuevos proyectos, aprendizajes y momentos que perduren.`;
    formView.classList.remove("active");
    greetingView.classList.add("active");
});

resetBtn.addEventListener("click", () => {
    greetingView.classList.remove("active");
    formView.classList.add("active");
    nameInput.value = "";
    nameInput.focus();
});

// Adornos en movimiento: copos de nieve y destellos en canvas
const canvas = document.getElementById("snow-canvas");
const ctx = canvas.getContext("2d");
const symbols = ["❄", "✦", "❅", "✶"];
let flakes = [];

function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function createFlakes() {
    const count = window.innerWidth < 600 ? 28 : 48;
    flakes = Array.from({ length: count }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        size: 12 + Math.random() * 14,
        speedY: 0.7 + Math.random() * 1.4,
        drift: (Math.random() - 0.5) * 0.8,
        phase: Math.random() * Math.PI * 2,
        char: symbols[Math.floor(Math.random() * symbols.length)],
        alpha: 0.45 + Math.random() * 0.5
    }));
}

function animateSnow() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (const f of flakes) {
        f.phase += 0.02;
        f.y += f.speedY;
        f.x += f.drift + Math.sin(f.phase) * 0.45;

        if (f.y > window.innerHeight + 24) {
            f.y = -24;
            f.x = Math.random() * window.innerWidth;
        }
        if (f.x < -24) f.x = window.innerWidth + 24;
        if (f.x > window.innerWidth + 24) f.x = -24;

        ctx.globalAlpha = f.alpha;
        ctx.font = `${f.size}px system-ui, -apple-system, sans-serif`;
        ctx.fillStyle = f.char.includes("✦") || f.char.includes("✶") ? "#ffd166" : "#ffffff";
        ctx.fillText(f.char, f.x, f.y);
    }

    requestAnimationFrame(animateSnow);
}

resizeCanvas();
createFlakes();
animateSnow();

window.addEventListener("resize", () => {
    resizeCanvas();
    createFlakes();
});