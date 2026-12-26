const CONTENT = {
    vy: {
        paragraphs: [
            "Možná má Karel Čapek pravdu. Když se nad tím zamyslíme, vydařený rok nevznikne jen tak přes noc. Vzniká tichou prací, která je podpořena trpělivostí a trochou víry, že z toho, co dnes je pouhým semínkem, jednou vyroste něco pořádného.",
            "Do roku 2027 Vám přeji, ať se Vám daří pečovat o to, na čem Vám skutečně záleží. Ať máte dostatek jasných dní, dobrých lidí kolem sebe a klidu na věci, které se nedají uspěchat.",
            "Kdyby však přece jen přišel nějaký ten zahradnický mráz, ať rychle přejde, a ať na konci roku můžete s úsměvem říci, že to pravé skutečně bylo před Vámi."
        ],
        signoff: "S úctou a nadějí, že nám ty sazenice letos vzejdou,<br/>Karel Třešňák"
    },
    ty: {
        paragraphs: [
            "Možná má Karel Čapek pravdu. Když se nad tím zamyslíme, vydařený rok nevznikne jen tak přes noc. Vzniká tichou prací, která je podpořena trpělivostí a trochou víry, že z toho, co dnes je pouhým semínkem, jednou vyroste něco pořádného.",
            "Do roku 2027 Ti přeji, ať se Ti daří pečovat o to, na čem Ti skutečně záleží. Ať máš dostatek jasných dní, dobrých lidí kolem sebe a klidu na věci, které se nedají uspěchat.",
            "Kdyby však přece jen přišel nějaký ten zahradnický mráz, ať rychle přejde, a ať na konci roku můžeš s úsměvem říci, že to pravé skutečně bylo před Tebou."
        ],
        signoff: "S úctou a nadějí, že nám ty sazenice letos vzejdou,<br/>Karel Třešňák"
    }
};

function initContent() {
    const params = new URLSearchParams(window.location.search);
    const rawMode = (params.get("t") || "vy").toLowerCase();
    const mode = rawMode === "ty" ? "ty" : "vy";
    const data = CONTENT[mode];

    document.getElementById("personal-message").innerHTML = data.paragraphs
        .map((p) => `<p>${p}</p>`)
        .join("");
    document.getElementById("signoff").innerHTML = data.signoff;
}

// 2. Správa stránek na mobilu + automatické otočení listu po přečtení básně
const mobileQuery = window.matchMedia("(max-width: 720px)");
let autoFlipTimer = null;
let userFlippedManually = false;

function setMobilePage(pageIndex) {
    const book = document.getElementById("book");
    const prevBtn = document.getElementById("prev-page");
    const nextBtn = document.getElementById("next-page");
    const indicator = document.getElementById("mobile-page-indicator");

    const isSecond = pageIndex === 1;
    book.classList.toggle("page-flipped", isSecond);
    prevBtn.disabled = !isSecond;
    nextBtn.disabled = isSecond;
    indicator.textContent = isSecond ? "II / II" : "I / II";
}

function initMobileBook() {
    const prevBtn = document.getElementById("prev-page");
    const nextBtn = document.getElementById("next-page");

    setMobilePage(0);

    prevBtn.addEventListener("click", () => {
        userFlippedManually = true;
        clearTimeout(autoFlipTimer);
        setMobilePage(0);
    });

    nextBtn.addEventListener("click", () => {
        userFlippedManually = true;
        clearTimeout(autoFlipTimer);
        setMobilePage(1);
    });
}

// 3. Autopilot sekvence (spustí se po potvrzení vstupní brány)
function runSequence() {
    const intro = document.getElementById("intro");

    window.scrollTo({ top: 0, behavior: "instant" });
    document.body.classList.remove("intro-playing", "stage-visible");
    intro.classList.remove("is-done");
    void intro.offsetWidth;

    requestAnimationFrame(() => {
        document.body.classList.add("intro-playing");
    });

    setTimeout(() => {
        intro.classList.add("is-done");
        document.body.classList.add("stage-visible");

        // Na telefonu se po rozsvícení básně (~4,5 s) + chvilce na dočtení (~4,5 s) list sám otočí
        if (mobileQuery.matches && !userFlippedManually) {
            autoFlipTimer = setTimeout(() => {
                if (!userFlippedManually) {
                    setMobilePage(1);
                }
            }, 40000);
        }
    }, 3150);
}

// 4. Vstupní brána s požadavkem na fullscreen
function initGate() {
    const gate = document.getElementById("gate");
    const enterBtn = document.getElementById("enter-btn");
    const skipBtn = document.getElementById("enter-normal-btn");
    const docEl = document.documentElement;

    const canFullscreen = !!(docEl.requestFullscreen || docEl.webkitRequestFullscreen);
    if (!canFullscreen) {
        enterBtn.textContent = "Otevřít přání";
        skipBtn.style.display = "none";
    }

    function start(useFullscreen) {
        if (useFullscreen) {
            const req = docEl.requestFullscreen
                ? docEl.requestFullscreen()
                : docEl.webkitRequestFullscreen?.();
            if (req && typeof req.catch === "function") {
                req.catch(() => { });
            }
        }
        gate.classList.add("is-hidden");
        runSequence();
    }

    enterBtn.addEventListener("click", () => start(canFullscreen));
    skipBtn.addEventListener("click", () => start(false));
}

// 5. Jemný 3D náklon knihy a odlesk světla podle kurzoru (desktop)
function initBook3D() {
    const book = document.getElementById("book");

    book.addEventListener("pointermove", (e) => {
        if (mobileQuery.matches) return;
        const rect = book.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;

        const tiltY = (px - 0.5) * 6;
        const tiltX = (0.5 - py) * 5;

        book.style.setProperty("--mouse-x", `${px * 100}%`);
        book.style.setProperty("--mouse-y", `${py * 100}%`);
        book.style.setProperty("--tilt-x", `${tiltX.toFixed(2)}deg`);
        book.style.setProperty("--tilt-y", `${tiltY.toFixed(2)}deg`);
    });

    book.addEventListener("pointerleave", () => {
        book.style.setProperty("--tilt-x", "0deg");
        book.style.setProperty("--tilt-y", "0deg");
    });
}

// 6. Zlatý prach + občasné měkké stoupající jiskry
function initDust() {
    const canvas = document.getElementById("dust-canvas");
    const ctx = canvas.getContext("2d");
    let particles = [];

    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    function createParticles() {
        const count = Math.min(75, Math.floor(window.innerWidth / 18));
        particles = Array.from({ length: count }, () => {
            const isSpark = Math.random() < 0.2;
            return {
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                r: isSpark ? Math.random() * 2.2 + 1.1 : Math.random() * 1.4 + 0.35,
                vy: isSpark ? Math.random() * 0.45 + 0.18 : Math.random() * 0.18 + 0.05,
                vx: (Math.random() - 0.5) * 0.16,
                alpha: Math.random() * 0.45 + 0.15,
                phase: Math.random() * Math.PI * 2,
                speed: Math.random() * 0.02 + 0.008,
                isSpark
            };
        });
    }

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const p of particles) {
            p.y -= p.vy;
            p.x += p.vx + Math.sin(p.phase) * 0.08;
            p.phase += p.speed;

            if (p.y < -10) {
                p.y = canvas.height + 10;
                p.x = Math.random() * canvas.width;
            }

            const twinkle = 0.65 + 0.35 * Math.sin(p.phase * 2);
            const a = p.alpha * twinkle;

            if (p.isSpark) {
                const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3);
                g.addColorStop(0, `rgba(247, 230, 178, ${a})`);
                g.addColorStop(1, "rgba(223, 192, 109, 0)");
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r * 3, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(244, 223, 158, ${a})`;
                ctx.fill();
            }
        }
        requestAnimationFrame(animate);
    }

    resize();
    createParticles();
    animate();
    window.addEventListener("resize", () => {
        resize();
        createParticles();
    });
}

initContent();
initMobileBook();
initGate();
initBook3D();
initDust();