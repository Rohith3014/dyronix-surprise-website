/**
 * =====================================================================
 *  IMMERSIVE VISUAL EFFECTS ENGINE
 *  - Three.js 3D Starfield + Floating Romantic Dust (2D fallback)
 *  - Floating Rose Petals & Glowing Sparkles Canvas
 *  - Interactive Click-Heart Burst Canvas
 *  - Loader Floating Hearts & Shimmer Particles
 *  - Spectacular New Year 2027 Fireworks Engine (Hero, Sky, Proposal)
 * =====================================================================
 */

(function () {
  const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function sizeCanvas(canvas) {
    if (!canvas) return { w: 0, h: 0, dpr: 1 };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width || window.innerWidth));
    const h = Math.max(1, Math.floor(rect.height || window.innerHeight));
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h, ctx };
  }

  /* -----------------------------------------------------------------
     1. THREE.JS 3D STARFIELD & ROMANTIC NEBULA PARTICLES
     ----------------------------------------------------------------- */
  function initThreeStarfield() {
    const mount = document.getElementById("three-bg");
    if (!mount) return;

    if (typeof window.THREE === "undefined" || prefersReduced) {
      // Graceful 2D starfield fallback
      const cv = document.createElement("canvas");
      cv.style.width = "100%";
      cv.style.height = "100%";
      mount.appendChild(cv);
      let state = sizeCanvas(cv);
      const stars = Array.from({ length: 120 }, () => ({
        x: Math.random() * state.w,
        y: Math.random() * state.h,
        r: Math.random() * 1.6 + 0.4,
        a: Math.random(),
        s: Math.random() * 0.015 + 0.004,
      }));
      window.addEventListener("resize", () => (state = sizeCanvas(cv)));
      const draw = () => {
        state.ctx.clearRect(0, 0, state.w, state.h);
        stars.forEach((st) => {
          st.a += st.s;
          const alpha = 0.25 + (Math.sin(st.a) * 0.5 + 0.5) * 0.65;
          state.ctx.fillStyle = `rgba(255, 232, 200, ${alpha.toFixed(2)})`;
          state.ctx.beginPath();
          state.ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
          state.ctx.fill();
        });
        requestAnimationFrame(draw);
      };
      draw();
      return;
    }

    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
      camera.position.z = 120;

      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      mount.appendChild(renderer.domElement);

      const starCount = 1100;
      const positions = new Float32Array(starCount * 3);
      const colors = new Float32Array(starCount * 3);
      const palette = [
        new THREE.Color("#fff3d1"),
        new THREE.Color("#ff9ebc"),
        new THREE.Color("#c9a0ff"),
        new THREE.Color("#f3d58d"),
        new THREE.Color("#ffffff"),
      ];

      for (let i = 0; i < starCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 340;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 260;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 220;
        const c = palette[Math.floor(Math.random() * palette.length)];
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

      const mat = new THREE.PointsMaterial({
        size: 1.55,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const stars = new THREE.Points(geo, mat);
      scene.add(stars);

      let targetX = 0;
      let targetY = 0;
      window.addEventListener("pointermove", (e) => {
        targetX = (e.clientX / window.innerWidth - 0.5) * 14;
        targetY = (e.clientY / window.innerHeight - 0.5) * 10;
      }, { passive: true });

      window.addEventListener("resize", () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      });

      const animate = () => {
        requestAnimationFrame(animate);
        stars.rotation.y += 0.00038;
        stars.rotation.x += 0.00014;
        camera.position.x += (targetX - camera.position.x) * 0.02;
        camera.position.y += (-targetY - camera.position.y) * 0.02;
        camera.lookAt(scene.position);
        renderer.render(scene, camera);
      };
      animate();
    } catch (_) {
      // Fail quietly if WebGL disabled
    }
  }

  /* -----------------------------------------------------------------
     2. FLOATING ROSE PETALS & AMBIENT HEARTS
     ----------------------------------------------------------------- */
  function initPetals() {
    const canvas = document.getElementById("petals-canvas");
    if (!canvas || prefersReduced) return;
    let state = sizeCanvas(canvas);
    window.addEventListener("resize", () => (state = sizeCanvas(canvas)));

    const petalCount = window.innerWidth < 768 ? 16 : 28;
    const petals = Array.from({ length: petalCount }, () => ({
      x: Math.random() * state.w,
      y: Math.random() * state.h,
      size: Math.random() * 8 + 6,
      vx: (Math.random() - 0.5) * 0.45,
      vy: Math.random() * 0.65 + 0.35,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.02,
      sway: Math.random() * Math.PI * 2,
      color: Math.random() > 0.35 ? "rgba(235, 92, 134, 0.38)" : "rgba(243, 213, 141, 0.28)",
    }));

    const drawPetal = (ctx, p) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.bezierCurveTo(p.size * 0.9, -p.size * 0.6, p.size * 0.85, p.size * 0.7, 0, p.size);
      ctx.bezierCurveTo(-p.size * 0.85, p.size * 0.7, -p.size * 0.9, -p.size * 0.6, 0, -p.size);
      ctx.fill();
      ctx.restore();
    };

    const tick = () => {
      state.ctx.clearRect(0, 0, state.w, state.h);
      for (const p of petals) {
        p.sway += 0.014;
        p.x += p.vx + Math.sin(p.sway) * 0.42;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y > state.h + 24) {
          p.y = -24;
          p.x = Math.random() * state.w;
        }
        if (p.x > state.w + 24) p.x = -24;
        if (p.x < -24) p.x = state.w + 24;
        drawPetal(state.ctx, p);
      }
      requestAnimationFrame(tick);
    };
    tick();
  }

  /* -----------------------------------------------------------------
     3. LOADER FLOATING PARTICLES & HEARTS
     ----------------------------------------------------------------- */
  function initLoaderParticles() {
    const canvas = document.getElementById("loader-canvas");
    if (!canvas) return;
    let state = sizeCanvas(canvas);
    window.addEventListener("resize", () => (state = sizeCanvas(canvas)));

    const items = Array.from({ length: 34 }, () => ({
      x: Math.random() * state.w,
      y: Math.random() * state.h,
      vy: -(Math.random() * 0.6 + 0.25),
      size: Math.random() * 6 + 3,
      alpha: Math.random() * 0.6 + 0.25,
      isHeart: Math.random() > 0.62,
      phase: Math.random() * Math.PI * 2,
    }));

    const tick = () => {
      const loader = document.getElementById("loader");
      if (!loader || loader.classList.contains("is-hidden")) return;
      state.ctx.clearRect(0, 0, state.w, state.h);
      items.forEach((p) => {
        p.phase += 0.02;
        p.y += p.vy;
        p.x += Math.sin(p.phase) * 0.35;
        if (p.y < -20) {
          p.y = state.h + 20;
          p.x = Math.random() * state.w;
        }
        state.ctx.save();
        state.ctx.globalAlpha = p.alpha;
        if (p.isHeart) {
          state.ctx.fillStyle = "#ff9ebb";
          state.ctx.font = `${p.size * 2.1}px serif`;
          state.ctx.fillText("♥", p.x, p.y);
        } else {
          state.ctx.fillStyle = "#f7e09f";
          state.ctx.beginPath();
          state.ctx.arc(p.x, p.y, p.size * 0.35, 0, Math.PI * 2);
          state.ctx.fill();
        }
        state.ctx.restore();
      });
      requestAnimationFrame(tick);
    };
    tick();
  }

  /* -----------------------------------------------------------------
     4. INTERACTIVE FLOATING HEART BURSTS (GLOBAL OVERLAY)
     ----------------------------------------------------------------- */
  let fxState = null;
  const burstHearts = [];

  function initGlobalHeartBursts() {
    const canvas = document.getElementById("global-fx-canvas");
    if (!canvas) return;
    fxState = sizeCanvas(canvas);
    window.addEventListener("resize", () => (fxState = sizeCanvas(canvas)));

    const tick = () => {
      if (fxState && burstHearts.length) {
        fxState.ctx.clearRect(0, 0, fxState.w, fxState.h);
        for (let i = burstHearts.length - 1; i >= 0; i--) {
          const h = burstHearts[i];
          h.x += h.vx;
          h.y += h.vy;
          h.vy += 0.045;
          h.life -= h.decay;
          h.rot += h.vrot;
          if (h.life <= 0) {
            burstHearts.splice(i, 1);
            continue;
          }
          fxState.ctx.save();
          fxState.ctx.globalAlpha = Math.max(0, h.life);
          fxState.ctx.translate(h.x, h.y);
          fxState.ctx.rotate(h.rot);
          fxState.ctx.font = `${h.size}px serif`;
          fxState.ctx.textAlign = "center";
          fxState.ctx.fillText(h.glyph, 0, 0);
          fxState.ctx.restore();
        }
      } else if (fxState) {
        fxState.ctx.clearRect(0, 0, fxState.w, fxState.h);
      }
      requestAnimationFrame(tick);
    };
    tick();
  }

  function spawnHeartBurst(x, y, count = 12) {
    const glyphs = ["❤️", "💕", "💗", "✨", "💖", "🌹"];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = Math.random() * 3.8 + 1.8;
      burstHearts.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.6,
        rot: (Math.random() - 0.5) * 0.4,
        vrot: (Math.random() - 0.5) * 0.04,
        size: Math.random() * 14 + 14,
        life: 1,
        decay: Math.random() * 0.012 + 0.012,
        glyph: glyphs[Math.floor(Math.random() * glyphs.length)],
      });
    }
  }

  /* -----------------------------------------------------------------
     5. CINEMATIC FIREWORKS ENGINE (Gold, Rose Pink, Soft Purple)
     ----------------------------------------------------------------- */
  function createFireworksController(canvasId, options = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return { launch: () => {}, barrage: () => {} };

    let state = sizeCanvas(canvas);
    window.addEventListener("resize", () => (state = sizeCanvas(canvas)));

    const palettes = [
      ["#fff0bf", "#f3d58d", "#e3a94b"],
      ["#ffd6e4", "#ff8fab", "#e05780"],
      ["#e6d2ff", "#b78aff", "#7d4fd8"],
      ["#fff7df", "#ffabc2", "#f3d58d"],
    ];

    const rockets = [];
    const sparks = [];
    const maxParticles = options.maxParticles || 45;
    let autoTimer = 0;

    function launchAt(tx, ty) {
      const startX = tx + (Math.random() - 0.5) * 140;
      const startY = state.h + 10;
      const palette = palettes[Math.floor(Math.random() * palettes.length)];
      rockets.push({
        x: startX,
        y: startY,
        tx,
        ty,
        vx: (tx - startX) / 42,
        vy: (ty - startY) / 42,
        life: 42,
        color: palette[0],
        palette,
      });
    }

    function explode(r) {
      const count = options.subtle ? 26 : maxParticles;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        const speed = (Math.random() * 2.8 + 1.4) * (options.subtle ? 0.72 : 1.15);
        sparks.push({
          x: r.x,
          y: r.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: r.palette[i % r.palette.length],
          alpha: 1,
          size: Math.random() * 2.2 + 1.1,
          decay: Math.random() * 0.014 + 0.009,
          drag: 0.975,
        });
      }
    }

    function barrage(count = 4) {
      for (let i = 0; i < count; i++) {
        setTimeout(() => {
          launchAt(
            state.w * (0.18 + Math.random() * 0.64),
            state.h * (0.16 + Math.random() * 0.36)
          );
        }, i * 240);
      }
    }

    const tick = () => {
      const ctx = state.ctx;
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = options.subtle ? "rgba(0,0,0,0.2)" : "rgba(0,0,0,0.16)";
      ctx.fillRect(0, 0, state.w, state.h);
      ctx.globalCompositeOperation = "lighter";

      autoTimer++;
      const interval = options.interval || 85;
      if (!prefersReduced && autoTimer >= interval) {
        autoTimer = 0;
        if (Math.random() > 0.2) {
          launchAt(
            state.w * (0.14 + Math.random() * 0.72),
            state.h * (0.14 + Math.random() * 0.4)
          );
        }
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += r.vx;
        r.y += r.vy;
        r.life--;
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (r.life <= 0) {
          explode(r);
          rockets.splice(i, 1);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.vx *= s.drag;
        s.vy *= s.drag;
        s.vy += 0.032;
        s.x += s.vx;
        s.y += s.vy;
        s.alpha -= s.decay;
        if (s.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      requestAnimationFrame(tick);
    };
    tick();

    return { launchAt, barrage };
  }

  window.romanticFX = {
    init() {
      initThreeStarfield();
      initPetals();
      initLoaderParticles();
      initGlobalHeartBursts();
      this.heroFireworks = createFireworksController("hero-fireworks-canvas", { subtle: true, interval: 160, maxParticles: 24 });
      this.mainFireworks = createFireworksController("fireworks-canvas", { subtle: false, interval: 68, maxParticles: 54 });
      this.proposalFireworks = createFireworksController("proposal-canvas", { subtle: false, interval: 90, maxParticles: 48 });
    },
    spawnHeartBurst,
  };
})();
