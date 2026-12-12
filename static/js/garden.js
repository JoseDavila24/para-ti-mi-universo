/* ==========================================================
   Jardín de flores que crecen desde abajo
   - Tallos que suben con curva, hojas que se despliegan
   - Flores que florecen con brillo y se mecen con el viento
   - Pasto y luciérnagas doradas
   Se dibuja dentro del canvas del cielo (lo llama main.js).
   ========================================================== */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rand = (min, max) => Math.random() * (max - min) + min;
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutBack = (t) => {
    const c1 = 1.5;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };

  /* ---------- Cabezas de flor pre-renderizadas ---------- */
  const SPRITE = 200; // px del sprite (se dibuja más pequeño => nítido en pantallas retina)
  const R = 62; // radio de la flor dentro del sprite

  function makeSprite(draw, glow) {
    const c = document.createElement("canvas");
    c.width = c.height = SPRITE;
    const g = c.getContext("2d");
    g.translate(SPRITE / 2, SPRITE / 2);
    g.shadowColor = glow;
    g.shadowBlur = 22;
    draw(g);
    return c;
  }

  function petalPath(g, len, wid, pointed) {
    g.beginPath();
    g.moveTo(0, 0);
    if (pointed) {
      g.quadraticCurveTo(wid, -len * 0.45, 0, -len);
      g.quadraticCurveTo(-wid, -len * 0.45, 0, 0);
    } else {
      g.bezierCurveTo(wid, -len * 0.25, wid, -len, 0, -len);
      g.bezierCurveTo(-wid, -len, -wid, -len * 0.25, 0, 0);
    }
    g.closePath();
  }

  function radialPetals(g, n, len, wid, colors, pointed, offset = 0) {
    for (let i = 0; i < n; i++) {
      g.save();
      g.rotate((Math.PI * 2 * i) / n + offset);
      const grad = g.createLinearGradient(0, 0, 0, -len);
      grad.addColorStop(0, colors[0]);
      grad.addColorStop(1, colors[1]);
      g.fillStyle = grad;
      petalPath(g, len, wid, pointed);
      g.fill();
      g.restore();
    }
  }

  function center(g, r, c1, c2, dots) {
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
    if (dots) {
      g.shadowBlur = 0;
      g.fillStyle = "rgba(255, 240, 200, 0.7)";
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4;
        const d = Math.sqrt(i / 14) * r * 0.75;
        g.beginPath();
        g.arc(Math.cos(a) * d, Math.sin(a) * d, 1.6, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  const FLOWER_TYPES = [
    {
      // Flor amarilla (tipo girasol / margarita dorada)
      name: "amarilla",
      sprite: makeSprite((g) => {
        radialPetals(g, 14, R, 11, ["#ffb300", "#ffe680"], true, 0.22);
        radialPetals(g, 14, R * 0.85, 10, ["#ffc928", "#fff3a8"], true);
        center(g, R * 0.32, "#8a4b12", "#4a2408", true);
      }, "#ffd54a"),
      glow: "#ffd54a",
    },
    {
      // Margarita blanca-rosada
      name: "margarita",
      sprite: makeSprite((g) => {
        radialPetals(g, 16, R, 9, ["#ffd9e8", "#ffffff"], false);
        center(g, R * 0.26, "#ffe36e", "#f5a623", true);
      }, "#ffc2dc"),
      glow: "#ffc2dc",
    },
    {
      // Flor rosa de pétalos anchos (cosmos)
      name: "cosmos",
      sprite: makeSprite((g) => {
        radialPetals(g, 8, R, 22, ["#ff4d8d", "#ffb3cf"], false);
        radialPetals(g, 8, R * 0.55, 14, ["#ff2e7a", "#ff8fb8"], false, Math.PI / 8);
        center(g, R * 0.2, "#fff0a0", "#ffb300", true);
      }, "#ff6fa8"),
      glow: "#ff6fa8",
    },
    {
      // Flor lila de cinco pétalos, estilo estrella
      name: "lila",
      sprite: makeSprite((g) => {
        radialPetals(g, 5, R, 26, ["#9b6bff", "#e3c7ff"], false);
        radialPetals(g, 5, R * 0.5, 12, ["#ffffff", "#d7b8ff"], true, Math.PI / 5);
        center(g, R * 0.16, "#fffbe0", "#ffd479", false);
      }, "#c79bff"),
      glow: "#c79bff",
    },
    {
      // Tulipán (vista de lado)
      name: "tulipan",
      sprite: makeSprite((g) => {
        const cup = (dx, rot, c1, c2) => {
          g.save();
          g.translate(dx, R * 0.35);
          g.rotate(rot);
          const grad = g.createLinearGradient(0, 0, 0, -R);
          grad.addColorStop(0, c1);
          grad.addColorStop(1, c2);
          g.fillStyle = grad;
          petalPath(g, R * 1.05, 24, false);
          g.fill();
          g.restore();
        };
        cup(-12, -0.28, "#e0306f", "#ff8fb8");
        cup(12, 0.28, "#e0306f", "#ff8fb8");
        cup(0, 0, "#ff4d8d", "#ffc2d8");
      }, "#ff6fa8"),
      glow: "#ff6fa8",
      sideView: true,
    },
  ];

  // Luciérnaga
  const firefly = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, "rgba(255, 250, 210, 1)");
    grad.addColorStop(0.25, "rgba(255, 214, 110, 0.8)");
    grad.addColorStop(1, "rgba(255, 180, 60, 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 32, 32);
    return c;
  })();

  /* ---------- Estado ---------- */
  let W = 0;
  let H = 0;
  let flowers = [];
  let grass = [];
  let flies = [];
  let startTime = null; // null = todavía no empieza a crecer

  // ceiling: coordenada Y hasta donde pueden subir las flores (debajo del contenido)
  function build(width, height, ceiling) {
    W = width;
    H = height;
    const mobile = W < 600;
    const top = typeof ceiling === "number" ? ceiling : H * 0.55;
    const avail = Math.max(H - top, H * 0.24);

    // Flores: fila trasera (más pequeñas y tenues) y fila delantera
    const rows = [
      { n: mobile ? 5 : 8, hMin: 0.72, hMax: 0.95, size: [34, 48], alpha: 0.7, back: true },
      { n: mobile ? 5 : 9, hMin: 0.4, hMax: 0.72, size: [44, 64], alpha: 1, back: false },
    ];

    flowers = [];
    rows.forEach((row, r) => {
      for (let i = 0; i < row.n; i++) {
        const slot = (i + 0.5 + (r ? 0 : 0.5)) / (row.n + (r ? 0 : 0.5));
        const x = slot * W + rand(-W / row.n / 4, W / row.n / 4);
        const h = avail * rand(row.hMin, row.hMax);
        const type = pick(FLOWER_TYPES);
        const leaves = [];
        const leafCount = h > 180 ? 3 : 2;
        for (let k = 0; k < leafCount; k++) {
          leaves.push({
            t: 0.2 + (k * 0.55) / leafCount + rand(-0.04, 0.04),
            side: k % 2 ? 1 : -1,
            len: rand(16, 26) * (row.back ? 0.8 : 1),
          });
        }
        flowers.push({
          x,
          h,
          bend: rand(-0.18, 0.18) * h,
          ctrl: rand(-0.2, 0.2) * h,
          type,
          size: rand(row.size[0], row.size[1]),
          alpha: row.alpha,
          back: row.back,
          width: row.back ? 2.2 : 3,
          leaves,
          delay: rand(0, 2.2) + (row.back ? 0 : 0.6),
          growDur: rand(2.2, 3.2),
          bloomDur: 1.4,
          swayAmp: rand(6, 14),
          swaySpeed: rand(0.6, 1.1),
          phase: rand(0, Math.PI * 2),
          spin: rand(-0.3, 0.3),
        });
      }
    });
    // Las de atrás se dibujan primero
    flowers.sort((a, b) => (a.back === b.back ? 0 : a.back ? -1 : 1));

    // Pasto
    const blades = Math.round(W / (mobile ? 7 : 9));
    grass = Array.from({ length: blades }, () => ({
      x: rand(-10, W + 10),
      h: rand(14, mobile ? 52 : 70),
      lean: rand(-0.5, 0.5),
      phase: rand(0, Math.PI * 2),
      delay: rand(0, 1.2),
      color: pick(["#1f7a55", "#2a9466", "#38b07a", "#176047"]),
    }));
  }

  function start(now) {
    if (startTime === null) startTime = now;
  }

  /* ---------- Dibujo ---------- */
  function bezier(p0, p1, p2, t) {
    const u = 1 - t;
    return u * u * p0 + 2 * u * t * p1 + t * t * p2;
  }

  function drawGround(ctx) {
    const grad = ctx.createLinearGradient(0, H - H * 0.22, 0, H);
    grad.addColorStop(0, "rgba(20, 60, 60, 0)");
    grad.addColorStop(1, "rgba(30, 90, 80, 0.45)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, H - H * 0.22, W, H * 0.22);
  }

  function drawGrass(ctx, elapsed, time) {
    ctx.lineCap = "round";
    ctx.lineWidth = 2;
    for (const b of grass) {
      const g = easeOutCubic(clamp01((elapsed - b.delay) / 1.6));
      if (g <= 0) continue;
      const sway = reduceMotion ? 0 : Math.sin(time * 1.3 + b.phase) * 4;
      const h = b.h * g;
      ctx.strokeStyle = b.color;
      ctx.beginPath();
      ctx.moveTo(b.x, H + 2);
      ctx.quadraticCurveTo(b.x + b.lean * h * 0.3, H - h * 0.6, b.x + b.lean * h + sway, H - h);
      ctx.stroke();
    }
  }

  function drawLeaf(ctx, x, y, angle, len, scale) {
    if (scale <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#2fa775";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -len * 0.38, len, 0);
    ctx.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0);
    ctx.fill();
    ctx.strokeStyle = "rgba(180, 255, 210, 0.45)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len * 0.85, 0);
    ctx.stroke();
    ctx.restore();
  }

  function drawFlower(ctx, f, elapsed, time) {
    const local = elapsed - f.delay;
    if (local <= 0) return;

    const g = easeOutCubic(clamp01(local / f.growDur));
    const bloomT = clamp01((local - f.growDur * 0.92) / f.bloomDur);
    const sway = reduceMotion ? 0 : Math.sin(time * f.swaySpeed + f.phase) * f.swayAmp * g;

    const x0 = f.x;
    const y0 = H + 4;
    const x1 = f.x + f.ctrl + sway * 0.4;
    const y1 = H - f.h * 0.5;
    const x2 = f.x + f.bend + sway;
    const y2 = H - f.h;

    ctx.save();
    ctx.globalAlpha = f.alpha;

    // Tallo: dos trazos (uno ancho y tenue + uno fino) para un brillo suave
    const steps = 22;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * g;
      pts.push([bezier(x0, x1, x2, t), bezier(y0, y1, y2, t)]);
    }
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const [w, color] of [[f.width + 4, "rgba(80, 220, 160, 0.18)"], [f.width, "#3fbf86"]]) {
      ctx.lineWidth = w;
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    }

    // Hojas
    for (const leaf of f.leaves) {
      if (g < leaf.t) continue;
      const s = easeOutBack(clamp01((g - leaf.t) / 0.25));
      const lx = bezier(x0, x1, x2, leaf.t);
      const ly = bezier(y0, y1, y2, leaf.t);
      const dx = 2 * (1 - leaf.t) * (x1 - x0) + 2 * leaf.t * (x2 - x1);
      const dy = 2 * (1 - leaf.t) * (y1 - y0) + 2 * leaf.t * (y2 - y1);
      // El tallo apunta hacia arriba; la hoja sale inclinada a su lado
      const stemAngle = Math.atan2(dy, dx);
      drawLeaf(ctx, lx, ly, stemAngle + leaf.side * 1.1, leaf.len, s);
    }

    // Cabeza de la flor
    if (bloomT > 0) {
      const s = easeOutBack(bloomT);
      const size = f.size * s;
      const tilt = Math.atan2(x2 - x1, y1 - y2) * 0.6;
      const spin = f.type.sideView ? 0 : (1 - bloomT) * -1.2 + f.spin;
      const breathe = reduceMotion ? 1 : 1 + Math.sin(time * 1.6 + f.phase) * 0.025 * bloomT;
      ctx.translate(x2, y2);
      ctx.rotate(tilt + spin);
      const d = size * (SPRITE / (R * 2)) * breathe;
      ctx.drawImage(f.type.sprite, -d / 2, -d / 2, d, d);
    } else if (g > 0.85) {
      // Capullo antes de abrir
      ctx.fillStyle = f.type.glow;
      ctx.beginPath();
      ctx.arc(x2, y2, 3 + (g - 0.85) * 20, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    f.headX = x2;
    f.headY = y2;
    f.bloomed = bloomT >= 1;
  }

  function updateFlies(ctx, time) {
    const bloomed = flowers.filter((f) => f.bloomed);
    if (!reduceMotion && bloomed.length && flies.length < (W < 600 ? 22 : 36) && Math.random() < 0.08) {
      const f = pick(bloomed);
      flies.push({
        x: f.headX + rand(-10, 10),
        y: f.headY + rand(-10, 10),
        vy: rand(-0.6, -0.25),
        drift: rand(0.4, 1.2),
        phase: rand(0, Math.PI * 2),
        life: 1,
        decay: rand(0.003, 0.007),
        size: rand(6, 12),
      });
    }

    for (let i = flies.length - 1; i >= 0; i--) {
      const p = flies[i];
      p.y += p.vy;
      p.x += Math.sin(time * 1.5 + p.phase) * p.drift * 0.5;
      p.life -= p.decay;
      if (p.life <= 0) {
        flies.splice(i, 1);
        continue;
      }
      const twinkle = 0.6 + 0.4 * Math.sin(time * 6 + p.phase);
      ctx.globalAlpha = p.life * twinkle;
      ctx.drawImage(firefly, p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function draw(ctx, now) {
    if (startTime === null) return;
    const elapsed = reduceMotion ? 999 : (now - startTime) / 1000;
    const time = now / 1000;

    drawGround(ctx);
    for (const f of flowers) drawFlower(ctx, f, elapsed, time);
    drawGrass(ctx, elapsed, time);
    updateFlies(ctx, time);
  }

  window.Garden = { build, start, draw };
})();
