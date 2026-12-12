/* ==========================================================
   Para ti, mi universo — lógica de la página
   - Cielo con estrellas, constelaciones y corazones flotantes
   - Explosión de corazones al tocar
   - Sobre que se abre, música y mensaje con máquina de escribir
   - Lluvia de corazones para el abrazo
   ========================================================== */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const HEART_COLORS = ["#ff6fa8", "#ff8fb8", "#ffb3cf", "#ff4d8d", "#ffd479", "#ff9a8b"];

  /* ---------- Utilidades ---------- */
  const rand = (min, max) => Math.random() * (max - min) + min;
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];

  function setupCanvas(canvas) {
    const ctx = canvas.getContext("2d");
    const resize = () => {
      canvas.width = Math.round(window.innerWidth * DPR);
      canvas.height = Math.round(window.innerHeight * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    };
    resize();
    return { ctx, resize };
  }

  // Dibuja un corazón centrado en (0,0) de "tamaño" s
  function heartPath(ctx, s) {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s * 0.05, s * 0.3, -s * 0.5, s * 0.05, -s * 0.5, -s * 0.18);
    ctx.bezierCurveTo(-s * 0.5, -s * 0.42, -s * 0.22, -s * 0.52, 0, -s * 0.28);
    ctx.bezierCurveTo(s * 0.22, -s * 0.52, s * 0.5, -s * 0.42, s * 0.5, -s * 0.18);
    ctx.bezierCurveTo(s * 0.5, s * 0.05, s * 0.05, s * 0.3, 0, s * 0.35);
    ctx.closePath();
  }

  // Sprites pre-renderizados (mucho más rápido que dibujar curvas cada frame)
  const SPRITE_SIZE = 64;
  const heartSprites = {};
  HEART_COLORS.forEach((color) => {
    const c = document.createElement("canvas");
    c.width = c.height = SPRITE_SIZE;
    const g = c.getContext("2d");
    g.translate(SPRITE_SIZE / 2, SPRITE_SIZE / 2 + 2);
    g.shadowColor = color;
    g.shadowBlur = 8;
    g.fillStyle = color;
    heartPath(g, SPRITE_SIZE * 0.78);
    g.fill();
    heartSprites[color] = c;
  });

  function drawHeart(ctx, x, y, size, color, alpha, rot) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.drawImage(heartSprites[color], -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  /* ==========================================================
     1) CIELO: estrellas, constelaciones, estrellas fugaces y
        corazones flotantes
     ========================================================== */
  const sky = document.getElementById("sky");
  const skyCanvas = setupCanvas(sky);
  const sctx = skyCanvas.ctx;

  let W = window.innerWidth;
  let H = window.innerHeight;
  let stars = [];
  let floaters = [];
  let shooting = null;

  // Constelaciones en coordenadas normalizadas (0..1) dentro de su caja
  const CONSTELLATIONS = [
    {
      // Un corazón de estrellas
      box: [0.08, 0.06, 0.34, 0.2],
      points: [[0.5, 0.25], [0.25, 0], [0, 0.2], [0.1, 0.55], [0.5, 1], [0.9, 0.55], [1, 0.2], [0.75, 0]],
      lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]],
    },
    {
      // "Osa" estilizada
      box: [0.58, 0.1, 0.36, 0.14],
      points: [[0, 0.2], [0.22, 0.05], [0.45, 0.25], [0.6, 0.55], [0.62, 1], [0.95, 0.95], [1, 0.5]],
      lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
    },
    {
      // Una "A" de Alondra entre las estrellas
      box: [0.7, 0.62, 0.2, 0.18],
      points: [[0, 1], [0.5, 0], [1, 1], [0.25, 0.55], [0.75, 0.55]],
      lines: [[0, 1], [1, 2], [3, 4]],
    },
    {
      // Cinturón tipo Orión
      box: [0.06, 0.7, 0.3, 0.16],
      points: [[0.1, 0], [0.9, 0.08], [0.4, 0.45], [0.5, 0.5], [0.6, 0.55], [0, 1], [1, 0.95]],
      lines: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]],
    },
  ];
  let constellationStars = [];

  function buildSky() {
    W = window.innerWidth;
    H = window.innerHeight;

    const count = Math.round(Math.min(220, (W * H) / 3500));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: rand(0.3, 1.4),
      base: rand(0.3, 0.9),
      speed: rand(0.5, 2),
      phase: Math.random() * Math.PI * 2,
      warm: Math.random() < 0.15,
    }));

    constellationStars = CONSTELLATIONS.map((c) => {
      const [bx, by, bw, bh] = c.box;
      return {
        lines: c.lines,
        phase: Math.random() * Math.PI * 2,
        pts: c.points.map(([px, py]) => ({
          x: (bx + px * bw) * W,
          y: (by + py * bh) * H,
          r: rand(1.2, 2),
        })),
      };
    });

    const heartCount = W < 500 ? 14 : 22;
    floaters = Array.from({ length: heartCount }, () => newFloater(true));
  }

  function newFloater(anywhere) {
    return {
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : H + 30,
      size: rand(10, 26),
      vy: rand(0.25, 0.7),
      sway: rand(0.4, 1.2),
      phase: Math.random() * Math.PI * 2,
      alpha: rand(0.25, 0.6),
      color: pick(HEART_COLORS),
    };
  }

  function drawSky(t) {
    sctx.clearRect(0, 0, W, H);

    // Nebulosa suave
    const neb = sctx.createRadialGradient(W * 0.7, H * 0.3, 0, W * 0.7, H * 0.3, Math.max(W, H) * 0.6);
    neb.addColorStop(0, "rgba(255, 111, 168, 0.10)");
    neb.addColorStop(0.5, "rgba(120, 70, 200, 0.06)");
    neb.addColorStop(1, "rgba(0, 0, 0, 0)");
    sctx.fillStyle = neb;
    sctx.fillRect(0, 0, W, H);

    // Estrellas titilando
    for (const s of stars) {
      const a = reduceMotion ? s.base : s.base * (0.55 + 0.45 * Math.sin(t * 0.001 * s.speed + s.phase));
      sctx.globalAlpha = a;
      sctx.fillStyle = s.warm ? "#ffe2b0" : "#ffffff";
      sctx.beginPath();
      sctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      sctx.fill();
    }

    // Constelaciones
    sctx.lineWidth = 0.8;
    for (const c of constellationStars) {
      const glow = reduceMotion ? 0.35 : 0.25 + 0.15 * Math.sin(t * 0.0008 + c.phase);
      sctx.globalAlpha = glow;
      sctx.strokeStyle = "#ffd6e7";
      sctx.beginPath();
      for (const [a, b] of c.lines) {
        sctx.moveTo(c.pts[a].x, c.pts[a].y);
        sctx.lineTo(c.pts[b].x, c.pts[b].y);
      }
      sctx.stroke();

      for (const p of c.pts) {
        sctx.globalAlpha = 0.9;
        sctx.fillStyle = "#fff6ee";
        sctx.shadowColor = "#ffb3cf";
        sctx.shadowBlur = 8;
        sctx.beginPath();
        sctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        sctx.fill();
      }
      sctx.shadowBlur = 0;
    }

    // Estrella fugaz ocasional
    if (!reduceMotion) {
      if (!shooting && Math.random() < 0.003) {
        shooting = { x: rand(W * 0.2, W), y: rand(0, H * 0.4), len: rand(80, 160), life: 1, speed: rand(6, 10) };
      }
      if (shooting) {
        const s = shooting;
        const grad = sctx.createLinearGradient(s.x, s.y, s.x + s.len, s.y - s.len * 0.45);
        grad.addColorStop(0, "rgba(255,255,255,0.9)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        sctx.globalAlpha = s.life;
        sctx.strokeStyle = grad;
        sctx.lineWidth = 1.6;
        sctx.beginPath();
        sctx.moveTo(s.x, s.y);
        sctx.lineTo(s.x + s.len, s.y - s.len * 0.45);
        sctx.stroke();
        s.x -= s.speed;
        s.y += s.speed * 0.45;
        s.life -= 0.015;
        if (s.life <= 0) shooting = null;
      }
    }

    sctx.globalAlpha = 1;

    // Jardín de flores (crece después de abrir el sobre)
    if (window.Garden) window.Garden.draw(sctx, t);

    // Corazones flotantes que suben
    for (let i = 0; i < floaters.length; i++) {
      const f = floaters[i];
      if (!reduceMotion) {
        f.y -= f.vy;
        f.phase += 0.015;
      }
      const x = f.x + Math.sin(f.phase) * 12 * f.sway;
      drawHeart(sctx, x, f.y, f.size, f.color, f.alpha, Math.sin(f.phase) * 0.25);
      if (f.y < -40) floaters[i] = newFloater(false);
    }
  }

  /* ==========================================================
     2) EFECTOS: explosión al tocar y lluvia de abrazos
     ========================================================== */
  const fx = document.getElementById("fx");
  const fxCanvas = setupCanvas(fx);
  const fctx = fxCanvas.ctx;
  const particles = [];
  const MAX_PARTICLES = 450;

  function burst(x, y, amount = 18) {
    for (let i = 0; i < amount && particles.length < MAX_PARTICLES; i++) {
      const angle = (Math.PI * 2 * i) / amount + rand(-0.2, 0.2);
      const speed = rand(2, 6.5);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        g: 0.12,
        drag: 0.97,
        size: rand(10, 22),
        rot: rand(-0.5, 0.5),
        vr: rand(-0.08, 0.08),
        life: 1,
        decay: rand(0.012, 0.022),
        color: pick(HEART_COLORS),
      });
    }
  }

  let rainUntil = 0;
  function hugRain(duration = 3500) {
    rainUntil = performance.now() + duration;
    // Un "apretón" inicial desde el centro
    burst(W / 2, H / 2, 36);
  }

  function spawnRain(now) {
    if (now > rainUntil) return;
    const perFrame = W < 500 ? 4 : 6;
    for (let i = 0; i < perFrame && particles.length < MAX_PARTICLES; i++) {
      particles.push({
        x: Math.random() * W,
        y: -30,
        vx: rand(-0.8, 0.8),
        vy: rand(3, 7),
        g: 0.05,
        drag: 1,
        size: rand(14, 34),
        rot: rand(-0.4, 0.4),
        vr: rand(-0.04, 0.04),
        life: 1,
        decay: 0.004,
        color: pick(HEART_COLORS),
      });
    }
  }

  function drawFx(now) {
    fctx.clearRect(0, 0, W, H);
    spawnRain(now);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.g;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.life -= p.decay;
      if (p.life <= 0 || p.y > H + 50) {
        particles.splice(i, 1);
        continue;
      }
      drawHeart(fctx, p.x, p.y, p.size, p.color, p.life, p.rot);
    }
  }

  /* ---------- Bucle principal ---------- */
  function loop(now) {
    drawSky(now);
    drawFx(now);
    requestAnimationFrame(loop);
  }

  buildSky();
  requestAnimationFrame(loop);

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      skyCanvas.resize();
      fxCanvas.resize();
      buildSky();
      if (window.Garden && !message.hidden) window.Garden.build(W, H, gardenCeiling());
    }, 150);
  });

  // Toques en cualquier parte (menos en botones) => explosión de corazones
  document.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    burst(e.clientX, e.clientY);
  });

  /* ==========================================================
     3) SOBRE, MÚSICA Y MENSAJE
     ========================================================== */
  const intro = document.getElementById("intro");
  const envelope = document.getElementById("envelope");
  const message = document.getElementById("message");
  const typed = document.getElementById("typed");
  const caret = document.querySelector(".caret");
  const signature = document.getElementById("signature");
  const hugBtn = document.getElementById("hug");
  const musicBtn = document.getElementById("music");
  const musicIcon = musicBtn.querySelector(".music-btn__icon");
  const song = document.getElementById("song");

  const TEXT = window.MENSAJE || "";

  function gardenCeiling() {
    return hugBtn.getBoundingClientRect().bottom + 12;
  }

  function updateMusicButton() {
    const playing = !song.paused;
    musicIcon.textContent = playing ? "⏸" : "▶";
    musicBtn.setAttribute("aria-label", playing ? "Pausar música" : "Reanudar música");
    musicBtn.classList.toggle("is-playing", playing);
  }

  // Saltar al coro. En iOS hay que esperar a que se carguen los metadatos.
  const START_AT = Number(window.INICIO_CANCION) || 0;
  function seekToChorus() {
    if (!START_AT) return;
    const go = () => {
      if (song.duration && START_AT < song.duration) song.currentTime = START_AT;
    };
    if (song.readyState >= 1) go();
    else song.addEventListener("loadedmetadata", go, { once: true });
  }

  function playSong() {
    song.volume = 0;
    seekToChorus();
    const p = song.play();
    if (p && p.catch) {
      p.catch(() => {
        // Si no hay archivo o el navegador lo bloquea, se queda en pausa
        updateMusicButton();
      });
    }
    // Subida suave de volumen
    let v = 0;
    const fade = setInterval(() => {
      v = Math.min(0.8, v + 0.05);
      song.volume = v;
      if (v >= 0.8) clearInterval(fade);
    }, 120);
  }

  song.addEventListener("play", updateMusicButton);
  song.addEventListener("pause", updateMusicButton);

  musicBtn.addEventListener("click", () => {
    if (song.paused) {
      song.play().catch(() => {});
    } else {
      song.pause();
    }
  });

  function typeWriter(text, el, done) {
    if (reduceMotion) {
      el.textContent = text;
      done();
      return;
    }
    let i = 0;
    const step = () => {
      el.textContent = text.slice(0, ++i);
      if (i >= text.length) {
        done();
        return;
      }
      const ch = text[i - 1];
      const delay = ch === "," ? 380 : ch === " " ? 70 : rand(45, 85);
      setTimeout(step, delay);
    };
    step();
  }

  let opened = false;
  envelope.addEventListener("click", () => {
    if (opened) return;
    opened = true;

    // La música debe iniciarse dentro del gesto del usuario (requisito en móviles)
    playSong();

    envelope.classList.add("is-open");
    intro.classList.add("is-open");

    const rect = envelope.getBoundingClientRect();
    setTimeout(() => burst(rect.left + rect.width / 2, rect.top + rect.height * 0.2, 30), 700);

    setTimeout(() => {
      message.hidden = false;
      musicBtn.hidden = false;
      updateMusicButton();
      // El jardín crece en el espacio libre debajo del mensaje
      if (window.Garden) {
        window.Garden.build(W, H, gardenCeiling());
        window.Garden.start(performance.now());
      }
      setTimeout(() => {
        typeWriter(TEXT, typed, () => {
          caret.classList.add("is-done");
          signature.classList.add("is-visible");
          setTimeout(() => hugBtn.classList.add("is-visible"), 500);
        });
      }, 600);
    }, 1700);

    setTimeout(() => {
      intro.hidden = true;
    }, 2200);
  });

  hugBtn.addEventListener("click", () => {
    hugRain();
    if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
  });
})();
