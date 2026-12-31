/**
 * =====================================================================
 *  OUR FOREVER BEGINS WITH YOU ❤️💍 — MAIN APPLICATION CONTROLLER
 * =====================================================================
 */

(function () {
  const STORAGE_KEY = "forever_2027_config_v1";
  const DEFAULT_CONFIG = JSON.parse(JSON.stringify(window.SITE_CONFIG));

  // Runtime memory for uploaded local Object URLs (videos / large photos)
  const runtimeMedia = {
    hero: null,
    timeline: {},
    photos: {},
    videos: {},
  };

  let config = loadConfig();
  let lenisInstance = null;
  let countdownInterval = null;
  let activeLightboxIndex = 0;
  let currentStudioTab = "general";
  let pendingUploadSlot = null;

  /* -----------------------------------------------------------------
     CONFIG LOAD / SAVE / HELPERS
     ----------------------------------------------------------------- */
  function deepMerge(base, override) {
    if (!override || typeof override !== "object") return base;
    const out = Array.isArray(base) ? base.slice() : { ...base };
    Object.keys(override).forEach((k) => {
      if (Array.isArray(override[k])) {
        out[k] = override[k];
      } else if (override[k] && typeof override[k] === "object" && base[k] && typeof base[k] === "object") {
        out[k] = deepMerge(base[k], override[k]);
      } else {
        out[k] = override[k];
      }
    });
    return out;
  }

  function loadConfig() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return deepMerge(JSON.parse(JSON.stringify(DEFAULT_CONFIG)), JSON.parse(saved));
      }
    } catch (_) {}
    return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  }

  function saveConfig(showNotice = true) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
      if (showNotice) showToast("Saved to this browser ✨ Use Export config.js to keep permanently.");
    } catch (_) {
      if (showNotice) showToast("Text saved! Tip: keep large photos inside assets/photos/ for permanent hosting.");
    }
  }

  function esc(str) {
    const div = document.createElement("div");
    div.textContent = str == null ? "" : String(str);
    return div.innerHTML;
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(el._timer);
    el._timer = setTimeout(() => {
      el.hidden = true;
    }, 3400);
  }

  function resolvePhotoSrc(slotType, id, fallbackSrc) {
    if (slotType === "hero") return runtimeMedia.hero || fallbackSrc || "";
    if (slotType === "timeline") return runtimeMedia.timeline[id] || fallbackSrc || "";
    if (slotType === "photo") return runtimeMedia.photos[id] || fallbackSrc || "";
    return fallbackSrc || "";
  }

  function resolveVideoSrc(id, fallbackSrc) {
    return runtimeMedia.videos[id] || fallbackSrc || "";
  }

  function buildPlaceholderHTML(title, hint, suggestedPath, icon = "📸") {
    return `
      <div class="media-placeholder">
        <div class="ph-icon" aria-hidden="true">${icon}</div>
        <div class="ph-title">${esc(title)}</div>
        <div class="ph-hint">${esc(hint)}</div>
        ${suggestedPath ? `<div class="ph-path">${esc(suggestedPath)}</div>` : ""}
      </div>
    `;
  }

  /* -----------------------------------------------------------------
     RENDER ALL SECTIONS FROM CONFIG
     ----------------------------------------------------------------- */
  function renderAll() {
    document.title = config.meta.siteTitle || "Our Forever Begins With You ❤️💍";

    // Loader
    setText("loader-message", config.loader.message);
    setText("loader-subtext", config.loader.subtext);

    // Header / Footer
    setText("header-brand", `${config.meta.coupleNames.includes("[") ? "Our Forever • 2027" : config.meta.coupleNames}`);
    setText("footer-her-name", config.meta.herName);

    // Hero
    setText("hero-eyebrow", config.hero.eyebrow);
    setText("hero-title", config.hero.title);
    setText("hero-subtitle", config.hero.subtitle);
    setText("hero-couple-names", config.meta.coupleNames);
    setText("hero-btn-text", config.hero.buttonText);
    setText("hero-photo-caption", config.hero.photo.caption);
    renderHeroMedia();

    // Countdown
    setText("countdown-eyebrow", config.countdown.eyebrow);
    setText("countdown-title", config.countdown.title);
    setText("countdown-subtitle", config.countdown.subtitle);
    setText("countdown-note", config.countdown.note);
    setText("countdown-complete-title", config.countdown.completedTitle);
    setText("countdown-complete-subtitle", config.countdown.completedSubtitle);
    updateCountdown();

    // Timeline
    setText("timeline-eyebrow", config.timeline.eyebrow);
    setText("timeline-title", config.timeline.title);
    setText("timeline-subtitle", config.timeline.subtitle);
    renderTimeline();

    // Letter
    setText("letter-eyebrow", config.letter.eyebrow);
    setText("letter-title", config.letter.title);
    setText("letter-hint", config.letter.hint);
    setText("letter-salutation", config.letter.salutation);
    const letterBody = document.getElementById("letter-body");
    if (letterBody) {
      letterBody.innerHTML = config.letter.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("");
    }
    setText("letter-closing", config.letter.closing);
    setText("letter-signature", config.letter.signature);

    // Future Wife
    setText("fw-eyebrow", config.futureWife.eyebrow);
    setText("fw-title", config.futureWife.title);
    const fwCopy = document.getElementById("fw-copy");
    if (fwCopy) {
      fwCopy.innerHTML = config.futureWife.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("");
    }
    setText("fw-badge", config.futureWife.badge);
    setText("fw-note", config.futureWife.note);

    // Gallery
    setText("gallery-eyebrow", config.gallery.eyebrow);
    setText("gallery-title", config.gallery.title);
    setText("gallery-subtitle", config.gallery.subtitle);
    renderGallery();

    // Music
    setText("music-caption", config.music.caption);
    updateMusicUI({
      isPlaying: window.romanticAudio.isPlaying,
      trackName: window.romanticAudio.trackName || config.music.defaultTrackName,
    });

    // Fireworks
    setText("fwk-eyebrow", config.fireworks.eyebrow);
    setText("fwk-year", config.fireworks.year);
    setText("fwk-title", config.fireworks.title);
    setText("fwk-subtitle", config.fireworks.subtitle);
    setText("fwk-btn-text", config.fireworks.buttonText);

    // Final Surprise
    setText("final-eyebrow", config.finalSurprise.eyebrow);
    const finalLines = document.getElementById("final-lines");
    if (finalLines) {
      finalLines.innerHTML = config.finalSurprise.lines
        .map((line) => (line.trim() === "" ? `<p class="spacer" aria-hidden="true"></p>` : `<p>${esc(line)}</p>`))
        .join("");
    }
    setText("final-closing", config.finalSurprise.closing);
    setText("final-btn-text", config.finalSurprise.buttonText);
    setText("proposal-title", config.finalSurprise.revealTitle);
    setText("proposal-subtitle", config.finalSurprise.revealSubtitle);
    setText("proposal-yes-text", config.finalSurprise.yesButtonText);

    attachQuickUploadHandlers();
    observeReveals();
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el && val != null) el.textContent = val;
  }

  function renderHeroMedia() {
    const frame = document.getElementById("hero-photo-frame");
    const box = document.getElementById("hero-media-container");
    if (!box || !frame) return;
    const src = resolvePhotoSrc("hero", "hero", config.hero.photo.src);
    if (src) {
      frame.classList.add("has-media");
      box.innerHTML = `<img src="${esc(src)}" alt="${esc(config.hero.photo.alt || "Our favorite photo")}" style="object-position: ${esc(config.hero.photo.objectPosition || "center 25%")}" />`;
      const img = box.querySelector("img");
      img.addEventListener("error", () => {
        frame.classList.remove("has-media");
        box.innerHTML = buildPlaceholderHTML("Add Your Couple Photo", "Upload your favorite portrait of the two of you", config.hero.photo.suggestedPath, "💑");
      });
    } else {
      frame.classList.remove("has-media");
      box.innerHTML = buildPlaceholderHTML("Your Couple Portrait", "Click 'Add Photo' or drop your photo into assets/photos/", config.hero.photo.suggestedPath, "❤️");
    }
  }

  function renderTimeline() {
    const container = document.getElementById("timeline-items");
    if (!container) return;
    container.innerHTML = config.timeline.milestones
      .map((item, idx) => {
        const src = resolvePhotoSrc("timeline", item.id, item.photo.src);
        const mediaHtml = src
          ? `<img src="${esc(src)}" alt="${esc(item.photo.alt || item.title)}" loading="lazy" style="object-position: ${esc(item.photo.objectPosition || "center 25%")}" />`
          : buildPlaceholderHTML(item.title, "Upload a real photo for this chapter", item.photo.suggestedPath, "✨");
        return `
          <article class="timeline-item reveal-fade" data-story-id="${esc(item.id)}">
            <div class="tl-media ${src ? "has-media" : ""}">
              ${mediaHtml}
              <button type="button" class="slot-quick-upload" data-upload-slot="timeline:${esc(item.id)}" title="Add photo for ${esc(item.title)}">
                <span>📷 Add Photo</span>
              </button>
            </div>
            <div class="tl-content">
              <div class="tl-tag">${esc(item.tag || `Chapter ${idx + 1}`)}</div>
              <span class="tl-date">${esc(item.date)}</span>
              <h3 class="tl-title">${esc(item.title)}</h3>
              <p class="tl-desc">${esc(item.description)}</p>
            </div>
          </article>
        `;
      })
      .join("");

    // Graceful broken image handling
    container.querySelectorAll(".tl-media img").forEach((img, idx) => {
      const item = config.timeline.milestones[idx];
      img.addEventListener("error", () => {
        img.parentElement.classList.remove("has-media");
        img.replaceWith(createElFromHTML(buildPlaceholderHTML(item.title, "Upload a real photo for this chapter", item.photo.suggestedPath, "✨")));
      });
    });
  }

  function renderGallery() {
    const pGrid = document.getElementById("polaroid-grid");
    if (pGrid) {
      pGrid.innerHTML = config.gallery.photos
        .map((photo, idx) => {
          const src = resolvePhotoSrc("photo", photo.id, photo.src);
          const mediaHtml = src
            ? `<img src="${esc(src)}" alt="${esc(photo.caption)}" loading="lazy" style="object-position: ${esc(photo.objectPosition || "center 20%")}" />`
            : buildPlaceholderHTML(`Memory ${idx + 1}`, "Tap 'Add Photo' to place your real picture here", photo.suggestedPath, "🌹");
          return `
            <figure class="polaroid-card reveal-fade ${src ? "has-media" : ""}" data-photo-index="${idx}">
              <div class="polaroid-media">${mediaHtml}</div>
              <figcaption class="polaroid-meta">
                <div class="polaroid-caption">${esc(photo.caption)}</div>
                <div class="polaroid-date">${esc(photo.date)}</div>
              </figcaption>
              <button type="button" class="slot-quick-upload" data-upload-slot="photo:${esc(photo.id)}" title="Upload memory photo">
                <span>📷 Add</span>
              </button>
            </figure>
          `;
        })
        .join("");

      pGrid.querySelectorAll(".polaroid-card").forEach((card, idx) => {
        const img = card.querySelector("img");
        if (img) {
          const photo = config.gallery.photos[idx];
          img.addEventListener("error", () => {
            card.classList.remove("has-media");
            img.replaceWith(createElFromHTML(buildPlaceholderHTML(`Memory ${idx + 1}`, "Tap 'Add Photo' to place your real picture here", photo.suggestedPath, "🌹")));
          });
        }
        card.addEventListener("click", (e) => {
          if (e.target.closest(".slot-quick-upload")) return;
          window.romanticFX.spawnHeartBurst(e.clientX, e.clientY, 14);
          openLightbox(idx);
        });
      });
    }

    const vGrid = document.getElementById("video-grid");
    if (vGrid) {
      vGrid.innerHTML = config.gallery.videos
        .map((vid, idx) => {
          const src = resolveVideoSrc(vid.id, vid.src);
          const mediaHtml = src
            ? `<video src="${esc(src)}" ${vid.poster ? `poster="${esc(vid.poster)}"` : ""} controls playsinline preload="metadata"></video>`
            : buildPlaceholderHTML(`Video Memory ${idx + 1}`, "Upload an MP4/MOV video in the Customize panel or drop into assets/videos/", vid.suggestedPath, "🎬");
          return `
            <article class="video-card reveal-fade">
              <div class="video-media">${mediaHtml}</div>
              <div class="video-body">
                <h4 class="video-title">${esc(vid.title)}</h4>
                <p class="video-caption">${esc(vid.caption)}</p>
                <span class="video-date">${esc(vid.date)}</span>
              </div>
            </article>
          `;
        })
        .join("");
    }
  }

  function createElFromHTML(html) {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstChild;
  }

  /* -----------------------------------------------------------------
     CINEMATIC LOADING SCREEN
     ----------------------------------------------------------------- */
  function initLoader() {
    const loader = document.getElementById("loader");
    const bar = document.getElementById("loader-progress");
    const enterBtn = document.getElementById("loader-enter-btn");
    if (!loader || !bar) return;

    let pct = 0;
    const timer = setInterval(() => {
      pct = Math.min(100, pct + Math.random() * 18 + 8);
      bar.style.width = `${pct}%`;
      if (pct >= 100) {
        clearInterval(timer);
        if (enterBtn) enterBtn.hidden = false;
        // Also gracefully reveal automatically if user doesn't click within 2.8s
        loader._autoHide = setTimeout(() => dismissLoader(false), 2800);
      }
    }, 180);

    if (enterBtn) {
      enterBtn.addEventListener("click", () => {
        clearTimeout(loader._autoHide);
        dismissLoader(true);
      });
    }
  }

  function dismissLoader(startMusic) {
    const loader = document.getElementById("loader");
    if (!loader || loader.classList.contains("is-hidden")) return;
    loader.classList.add("is-hidden");
    document.body.classList.remove("is-loading");
    if (startMusic && window.romanticAudio) {
      window.romanticAudio.play();
    }
    if (window.romanticFX && window.romanticFX.heroFireworks) {
      setTimeout(() => window.romanticFX.heroFireworks.barrage(2), 450);
    }
    // Kick off hero entrance animation
    if (typeof window.gsap !== "undefined") {
      gsap.from(".hero-copy > *", { y: 28, opacity: 0, duration: 0.9, stagger: 0.12, ease: "power3.out" });
      gsap.from(".hero-frame-card", { y: 36, opacity: 0, scale: 0.96, duration: 1.1, ease: "power3.out", delay: 0.15 });
    }
  }

  /* -----------------------------------------------------------------
     COUNTDOWN TO JANUARY 1, 2027
     ----------------------------------------------------------------- */
  function updateCountdown() {
    const live = document.getElementById("countdown-live");
    const done = document.getElementById("countdown-complete");
    if (!live || !done) return;

    const target = new Date(config.meta.targetDate || "2027-01-01T00:00:00").getTime();
    const diff = target - Date.now();

    if (isNaN(target) || diff <= 0) {
      live.hidden = true;
      done.hidden = false;
      if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
      }
      return;
    }

    live.hidden = false;
    done.hidden = true;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    setText("cd-days", String(days).padStart(2, "0"));
    setText("cd-hours", String(hours).padStart(2, "0"));
    setText("cd-minutes", String(minutes).padStart(2, "0"));
    setText("cd-seconds", String(seconds).padStart(2, "0"));
  }

  /* -----------------------------------------------------------------
     SMOOTH SCROLL (LENIS + FALLBACK) & SCROLL ANIMATIONS (GSAP)
     ----------------------------------------------------------------- */
  function initScrollingAndMotion() {
    if (typeof window.Lenis !== "undefined") {
      lenisInstance = new Lenis({
        duration: 1.25,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      function raf(time) {
        lenisInstance.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);
    }

    if (typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined") {
      gsap.registerPlugin(ScrollTrigger);
      if (lenisInstance) {
        lenisInstance.on("scroll", ScrollTrigger.update);
      }
      // Spine fill progress along timeline
      gsap.to("#timeline-spine-fill", {
        height: "100%",
        ease: "none",
        scrollTrigger: {
          trigger: ".timeline-wrapper",
          start: "top 75%",
          end: "bottom 65%",
          scrub: true,
        },
      });
    }

    // Header state, progress line, active dot
    const header = document.getElementById("site-header");
    const progLine = document.getElementById("scroll-progress-line");
    const sectionIds = ["hero", "countdown", "story", "letter", "future-wife", "memories", "fireworks", "final-surprise"];
    const dots = document.querySelectorAll(".chapter-dot");
    const navLinks = document.querySelectorAll(".header-nav a");

    const onScroll = () => {
      const sy = window.scrollY || document.documentElement.scrollTop;
      if (header) header.classList.toggle("is-scrolled", sy > 48);

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (progLine) progLine.style.width = `${Math.min(100, (sy / maxScroll) * 100)}%`;

      let current = "hero";
      sectionIds.forEach((id) => {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.42) {
          current = id;
        }
      });

      dots.forEach((d) => d.classList.toggle("is-active", d.dataset.scrollTo === `#${current}`));
      navLinks.forEach((a) => a.classList.toggle("is-active", a.dataset.scrollTo === `#${current}`));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // Smooth scroll links & buttons
    document.querySelectorAll("[data-scroll-to]").forEach((el) => {
      el.addEventListener("click", (e) => {
        const target = el.getAttribute("data-scroll-to");
        if (!target) return;
        e.preventDefault();
        scrollToTarget(target);
      });
    });

    // Subtle 3D tilt on Hero Photo Frame
    const tiltCard = document.querySelector(".tilt-card");
    if (tiltCard) {
      tiltCard.addEventListener("pointermove", (e) => {
        const r = tiltCard.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        tiltCard.style.transform = `perspective(1000px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg) translateY(-4px)`;
      });
      tiltCard.addEventListener("pointerleave", () => {
        tiltCard.style.transform = "";
      });
    }
  }

  function scrollToTarget(selector) {
    const el = document.querySelector(selector);
    if (!el) return;
    if (lenisInstance) {
      lenisInstance.scrollTo(el, { offset: -54, duration: 1.3 });
    } else {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  let revealObserver = null;
  function observeReveals() {
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(".reveal-fade").forEach((el) => el.classList.add("is-visible"));
      return;
    }
    if (revealObserver) revealObserver.disconnect();
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );
    document.querySelectorAll(".reveal-fade").forEach((el) => revealObserver.observe(el));
  }

  /* -----------------------------------------------------------------
     ENVELOPE LOVE LETTER INTERACTION
     ----------------------------------------------------------------- */
  function initEnvelope() {
    const env = document.getElementById("love-envelope");
    const paper = document.getElementById("letter-paper-wrap");
    const toggleBtn = document.getElementById("letter-toggle-btn");
    const closeBtn = document.getElementById("close-letter-btn");
    if (!env || !paper) return;

    const setOpen = (open) => {
      env.classList.toggle("is-open", open);
      env.setAttribute("aria-expanded", String(open));
      if (toggleBtn) {
        toggleBtn.querySelector("span").textContent = open ? "Fold Letter Back" : "Open My Letter 💌";
      }
      if (open) {
        const rect = env.getBoundingClientRect();
        window.romanticFX.spawnHeartBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 18);
        setTimeout(() => {
          paper.hidden = false;
          scrollToTarget("#letter-paper-wrap");
        }, 560);
      } else {
        paper.hidden = true;
      }
    };

    env.addEventListener("click", () => setOpen(!env.classList.contains("is-open")));
    env.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setOpen(!env.classList.contains("is-open"));
      }
    });
    if (toggleBtn) toggleBtn.addEventListener("click", () => setOpen(!env.classList.contains("is-open")));
    if (closeBtn) closeBtn.addEventListener("click", () => setOpen(false));
  }

  /* -----------------------------------------------------------------
     GALLERY FILTERS, SWIPE & FULLSCREEN LIGHTBOX
     ----------------------------------------------------------------- */
  function initGalleryControls() {
    const tabs = document.querySelectorAll(".gallery-tab");
    const pStage = document.getElementById("polaroid-stage");
    const vWrap = document.getElementById("video-gallery-wrap");
    const track = document.getElementById("polaroid-grid");
    const prevBtn = document.getElementById("gallery-prev");
    const nextBtn = document.getElementById("gallery-next");

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        tabs.forEach((t) => {
          t.classList.toggle("is-active", t === tab);
          t.setAttribute("aria-selected", String(t === tab));
        });
        const f = tab.dataset.filter;
        if (pStage) pStage.hidden = f === "videos";
        if (vWrap) vWrap.hidden = f === "photos";
      });
    });

    if (prevBtn && track) {
      prevBtn.addEventListener("click", () => track.scrollBy({ left: -340, behavior: "smooth" }));
    }
    if (nextBtn && track) {
      nextBtn.addEventListener("click", () => track.scrollBy({ left: 340, behavior: "smooth" }));
    }

    // Lightbox events
    document.getElementById("lightbox-close")?.addEventListener("click", closeLightbox);
    document.getElementById("lightbox-backdrop")?.addEventListener("click", closeLightbox);
    document.getElementById("lightbox-prev")?.addEventListener("click", () => stepLightbox(-1));
    document.getElementById("lightbox-next")?.addEventListener("click", () => stepLightbox(1));

    document.addEventListener("keydown", (e) => {
      const lb = document.getElementById("lightbox");
      if (lb && !lb.hidden) {
        if (e.key === "Escape") closeLightbox();
        if (e.key === "ArrowLeft") stepLightbox(-1);
        if (e.key === "ArrowRight") stepLightbox(1);
      }
      const pm = document.getElementById("proposal-modal");
      if (pm && !pm.hidden && e.key === "Escape") closeProposal();
      const st = document.getElementById("studio-drawer");
      if (st && !st.hidden && e.key === "Escape") closeStudio();
    });
  }

  function openLightbox(index) {
    const lb = document.getElementById("lightbox");
    if (!lb) return;
    activeLightboxIndex = index;
    renderLightboxSlide();
    lb.hidden = false;
  }

  function closeLightbox() {
    const lb = document.getElementById("lightbox");
    if (lb) lb.hidden = true;
  }

  function stepLightbox(dir) {
    const len = config.gallery.photos.length;
    if (!len) return;
    activeLightboxIndex = (activeLightboxIndex + dir + len) % len;
    renderLightboxSlide();
  }

  function renderLightboxSlide() {
    const photo = config.gallery.photos[activeLightboxIndex];
    if (!photo) return;
    const box = document.getElementById("lightbox-media-box");
    const src = resolvePhotoSrc("photo", photo.id, photo.src);
    if (box) {
      box.innerHTML = src
        ? `<img src="${esc(src)}" alt="${esc(photo.caption)}" />`
        : buildPlaceholderHTML(`Memory ${activeLightboxIndex + 1}`, "Upload your photo via the Customize studio", photo.suggestedPath, "❤️");
    }
    setText("lightbox-caption", photo.caption);
    setText("lightbox-date", photo.date);
  }

  /* -----------------------------------------------------------------
     MUSIC CONTROLS & UPLOAD
     ----------------------------------------------------------------- */
  function initMusicControls() {
    const audio = window.romanticAudio;
    audio.setVolume(config.music.volume ?? 0.65);

    if (config.music.src) {
      audio.loadAudioUrl(config.music.src, config.music.defaultTrackName || "Our Special Song");
    }

    audio.onStateChange = updateMusicUI;

    document.getElementById("dock-play-btn")?.addEventListener("click", () => audio.toggle());
    document.getElementById("music-feature-toggle")?.addEventListener("click", () => audio.toggle());
    document.getElementById("hero-sound-btn")?.addEventListener("click", () => {
      audio.toggle();
      showToast(audio.isPlaying ? "Playing our romantic soundtrack 🎵" : "Music paused");
    });

    const volSlider = document.getElementById("dock-volume-slider");
    if (volSlider) {
      volSlider.value = config.music.volume ?? 0.65;
      volSlider.addEventListener("input", (e) => audio.setVolume(e.target.value));
    }

    const fileInput = document.getElementById("song-upload-input");
    document.getElementById("dock-upload-btn")?.addEventListener("click", () => fileInput?.click());
    fileInput?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      audio.loadUploadedFile(file);
      showToast(`Now playing: ${file.name} 🎵`);
    });
  }

  function updateMusicUI({ isPlaying, trackName }) {
    const dockBtn = document.getElementById("dock-play-btn");
    const vinyl = document.getElementById("vinyl-disc");
    const featBtn = document.getElementById("music-feature-toggle-text");
    const heroSound = document.getElementById("hero-sound-label");

    if (dockBtn) {
      dockBtn.classList.toggle("is-playing", !!isPlaying);
      dockBtn.setAttribute("aria-pressed", String(!!isPlaying));
    }
    if (vinyl) vinyl.classList.toggle("is-spinning", !!isPlaying);
    if (featBtn) featBtn.textContent = isPlaying ? "Pause Music ❚❚" : "Play Romantic Music ▶";
    if (heroSound) heroSound.textContent = isPlaying ? "Pause Song" : "Play Our Song";

    if (trackName) {
      setText("dock-track-name", trackName);
      setText("music-track-name", `${isPlaying ? "Now playing" : "Ready"}: ${trackName}`);
    }
  }

  /* -----------------------------------------------------------------
     FIREWORKS & FINAL PROPOSAL MODAL
     ----------------------------------------------------------------- */
  function initCelebrationInteractions() {
    document.getElementById("hero-open-btn")?.addEventListener("click", (e) => {
      window.romanticFX.spawnHeartBurst(e.clientX, e.clientY, 18);
      if (!window.romanticAudio.isPlaying) {
        window.romanticAudio.play();
      }
      scrollToTarget("#countdown");
    });

    const fwkSection = document.getElementById("fireworks");
    fwkSection?.addEventListener("click", (e) => {
      if (e.target.closest("button")) return;
      const rect = fwkSection.getBoundingClientRect();
      window.romanticFX.mainFireworks?.launchAt(e.clientX - rect.left, e.clientY - rect.top);
      window.romanticFX.spawnHeartBurst(e.clientX, e.clientY, 8);
    });

    document.getElementById("launch-fireworks-btn")?.addEventListener("click", (e) => {
      window.romanticFX.mainFireworks?.barrage(6);
      window.romanticFX.spawnHeartBurst(e.clientX, e.clientY, 16);
    });

    const modal = document.getElementById("proposal-modal");
    const answerEl = document.getElementById("proposal-answer");
    document.getElementById("final-promise-btn")?.addEventListener("click", (e) => {
      if (!modal) return;
      modal.hidden = false;
      if (answerEl) answerEl.hidden = true;
      window.romanticFX.spawnHeartBurst(e.clientX, e.clientY, 22);
      setTimeout(() => window.romanticFX.proposalFireworks?.barrage(5), 200);
    });

    document.getElementById("proposal-close")?.addEventListener("click", closeProposal);
    document.getElementById("proposal-backdrop")?.addEventListener("click", closeProposal);

    document.getElementById("proposal-yes-btn")?.addEventListener("click", (e) => {
      if (answerEl) {
        answerEl.textContent = config.finalSurprise.yesMessage;
        answerEl.hidden = false;
      }
      window.romanticFX.spawnHeartBurst(e.clientX, e.clientY, 32);
      window.romanticFX.proposalFireworks?.barrage(8);
    });
  }

  function closeProposal() {
    const modal = document.getElementById("proposal-modal");
    if (modal) modal.hidden = true;
  }

  /* -----------------------------------------------------------------
     QUICK PHOTO SLOT UPLOADS
     ----------------------------------------------------------------- */
  function attachQuickUploadHandlers() {
    const input = document.getElementById("quick-slot-file-input");
    document.querySelectorAll("[data-upload-slot]").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        pendingUploadSlot = btn.getAttribute("data-upload-slot");
        if (input) {
          input.value = "";
          input.click();
        }
      };
    });
  }

  function initQuickUploadInput() {
    const input = document.getElementById("quick-slot-file-input");
    input?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file || !pendingUploadSlot) return;
      handleImageUploadForSlot(pendingUploadSlot, file);
    });
  }

  function handleImageUploadForSlot(slot, file) {
    const url = URL.createObjectURL(file);
    if (slot === "hero") {
      runtimeMedia.hero = url;
      renderHeroMedia();
    } else if (slot.startsWith("timeline:")) {
      const id = slot.split(":")[1];
      runtimeMedia.timeline[id] = url;
      renderTimeline();
    } else if (slot.startsWith("photo:")) {
      const id = slot.split(":")[1];
      runtimeMedia.photos[id] = url;
      renderGallery();
    }
    attachQuickUploadHandlers();
    observeReveals();
    showToast("Photo added to preview! Save originals in assets/photos/ before deploying.");
  }

  /* -----------------------------------------------------------------
     CUSTOMIZE STUDIO DRAWER (LIVE EDIT ALL TEXT, DATES & MEDIA)
     ----------------------------------------------------------------- */
  function initStudio() {
    const drawer = document.getElementById("studio-drawer");
    document.getElementById("open-studio-btn")?.addEventListener("click", () => {
      if (!drawer) return;
      drawer.hidden = false;
      renderStudioTab(currentStudioTab);
    });
    document.getElementById("studio-close")?.addEventListener("click", closeStudio);
    document.getElementById("studio-backdrop")?.addEventListener("click", closeStudio);

    document.querySelectorAll(".studio-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        currentStudioTab = tab.dataset.studioTab;
        document.querySelectorAll(".studio-tab").forEach((t) => t.classList.toggle("is-active", t === tab));
        renderStudioTab(currentStudioTab);
      });
    });

    document.getElementById("studio-save-btn")?.addEventListener("click", () => {
      saveConfig(true);
      renderAll();
      closeStudio();
    });

    document.getElementById("studio-reset-btn")?.addEventListener("click", () => {
      if (!confirm("Reset all text and captions back to defaults?")) return;
      localStorage.removeItem(STORAGE_KEY);
      config = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
      runtimeMedia.hero = null;
      runtimeMedia.timeline = {};
      runtimeMedia.photos = {};
      runtimeMedia.videos = {};
      renderAll();
      renderStudioTab(currentStudioTab);
      showToast("Reset to default content.");
    });

    document.getElementById("studio-export-btn")?.addEventListener("click", exportConfigFile);
  }

  function closeStudio() {
    const drawer = document.getElementById("studio-drawer");
    if (drawer) drawer.hidden = true;
  }

  function renderStudioTab(tab) {
    const body = document.getElementById("studio-body");
    if (!body) return;
    body.innerHTML = "";

    const addGroup = (title) => {
      const g = document.createElement("div");
      g.className = "studio-group";
      g.innerHTML = `<h4>${esc(title)}</h4>`;
      body.appendChild(g);
      return g;
    };

    const addField = (parent, label, value, onChange, multiline = false) => {
      const wrap = document.createElement("label");
      wrap.className = "field-label";
      wrap.innerHTML = `<span>${esc(label)}</span>`;
      const input = document.createElement(multiline ? "textarea" : "input");
      input.className = multiline ? "field-textarea" : "field-input";
      input.value = value ?? "";
      input.addEventListener("input", (e) => {
        onChange(e.target.value);
        renderAll();
      });
      wrap.appendChild(input);
      parent.appendChild(wrap);
    };

    if (tab === "general") {
      const g1 = addGroup("Names & Countdown");
      addField(g1, "Your Name", config.meta.yourName, (v) => (config.meta.yourName = v));
      addField(g1, "Her Name", config.meta.herName, (v) => (config.meta.herName = v));
      addField(g1, "Couple Display Names", config.meta.coupleNames, (v) => (config.meta.coupleNames = v));
      addField(g1, "Target Countdown Date (ISO)", config.meta.targetDate, (v) => (config.meta.targetDate = v));

      const g2 = addGroup("Hero Section");
      addField(g2, "Hero Title", config.hero.title, (v) => (config.hero.title = v));
      addField(g2, "Hero Subtitle", config.hero.subtitle, (v) => (config.hero.subtitle = v), true);
      addField(g2, "Hero Photo Caption", config.hero.photo.caption, (v) => (config.hero.photo.caption = v));
      addField(g2, "Hero Button Text", config.hero.buttonText, (v) => (config.hero.buttonText = v));

      const g3 = addGroup("Future Wife Section");
      addField(g3, "Heading", config.futureWife.title, (v) => (config.futureWife.title = v));
      addField(g3, "Badge Text", config.futureWife.badge, (v) => (config.futureWife.badge = v));
    } else if (tab === "story") {
      config.timeline.milestones.forEach((m, i) => {
        const g = addGroup(`Chapter ${i + 1}: ${m.title}`);
        addField(g, "Chapter Title", m.title, (v) => (m.title = v));
        addField(g, "Date / Milestone", m.date, (v) => (m.date = v));
        addField(g, "Story Description", m.description, (v) => (m.description = v), true);
      });
    } else if (tab === "letter") {
      const g1 = addGroup("Heartfelt Love Letter");
      addField(g1, "Salutation", config.letter.salutation, (v) => (config.letter.salutation = v));
      addField(g1, "Letter Paragraphs (blank line separates paragraphs)", config.letter.paragraphs.join("\n\n"), (v) => {
        config.letter.paragraphs = v.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
      }, true);
      addField(g1, "Closing Line", config.letter.closing, (v) => (config.letter.closing = v));
      addField(g1, "Signature", config.letter.signature, (v) => (config.letter.signature = v));

      const g2 = addGroup("Final Surprise & Proposal");
      addField(g2, "Final Lines (one per line)", config.finalSurprise.lines.join("\n"), (v) => {
        config.finalSurprise.lines = v.split("\n");
      }, true);
      addField(g2, "Proposal Reveal Title", config.finalSurprise.revealTitle, (v) => (config.finalSurprise.revealTitle = v));
    } else if (tab === "media") {
      const gHero = addGroup("Hero Couple Photo");
      addUploadRow(gHero, "Upload Hero Photo", "image/*", (file) => handleImageUploadForSlot("hero", file));
      addField(gHero, "Or Relative Path (e.g. assets/photos/hero.jpg)", config.hero.photo.src, (v) => (config.hero.photo.src = v));

      const gStory = addGroup("Love Story Chapter Photos");
      config.timeline.milestones.forEach((m, idx) => {
        addUploadRow(gStory, `Chapter ${idx + 1}: ${m.title}`, "image/*", (file) => handleImageUploadForSlot(`timeline:${m.id}`, file));
        addField(gStory, `Chapter ${idx + 1} Path`, m.photo.src, (v) => (m.photo.src = v));
      });

      const gPhotos = addGroup("Polaroid Gallery Captions & Photos");
      config.gallery.photos.forEach((p, idx) => {
        addField(gPhotos, `Memory ${idx + 1} Caption`, p.caption, (v) => (p.caption = v));
        addField(gPhotos, `Memory ${idx + 1} Date`, p.date, (v) => (p.date = v));
        addUploadRow(gPhotos, `Upload Memory ${idx + 1}`, "image/*", (file) => handleImageUploadForSlot(`photo:${p.id}`, file));
      });

      const gVideos = addGroup("Video Memories");
      config.gallery.videos.forEach((vid, idx) => {
        addField(gVideos, `Video ${idx + 1} Title`, vid.title, (v) => (vid.title = v));
        addField(gVideos, `Video ${idx + 1} Caption`, vid.caption, (v) => (vid.caption = v));
        addUploadRow(gVideos, `Upload Video ${idx + 1} (MP4/MOV)`, "video/*", (file) => {
          runtimeMedia.videos[vid.id] = URL.createObjectURL(file);
          renderGallery();
          showToast(`Video ${idx + 1} loaded for preview 🎬`);
        });
      });

      const gSong = addGroup("Romantic Song");
      addUploadRow(gSong, "Upload MP3 / WAV Song", "audio/*", (file) => {
        window.romanticAudio.loadUploadedFile(file);
        showToast(`Now playing: ${file.name} 🎵`);
      });
    }
  }

  function addUploadRow(parent, label, accept, onFile) {
    const row = document.createElement("div");
    row.className = "media-upload-row";
    const btn = document.createElement("label");
    btn.className = "btn-ghost file-label";
    btn.textContent = `📁 ${label}`;
    const inp = document.createElement("input");
    inp.type = "file";
    inp.accept = accept;
    inp.hidden = true;
    inp.addEventListener("change", (e) => {
      const f = e.target.files?.[0];
      if (f) onFile(f);
    });
    btn.appendChild(inp);
    row.appendChild(btn);
    parent.appendChild(row);
  }

  function exportConfigFile() {
    const content = `/**\n * Exported from Customize Studio — Our Forever Begins With You ❤️💍\n * Replace js/config.js with this file before deploying to Vercel or Netlify.\n */\n\nwindow.SITE_CONFIG = ${JSON.stringify(config, null, 2)};\n`;
    const blob = new Blob([content], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "config.js";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Downloaded updated config.js! Drop it into your js/ folder.");
  }

  /* -----------------------------------------------------------------
     SHARED /SURPRISE/:ID & /LOVE/:ID LOADER & PREVIEW API HOOKS
     ----------------------------------------------------------------- */
  function getSharedSiteId() {
    const m = window.location.pathname.match(/^\/(?:surprise|love)\/([a-zA-Z0-9_-]+)\/?$/);
    return m ? m[1] : null;
  }

  function applyRecipientViewIsolation() {
    ["hero-create-btn", "open-creator-btn", "open-dashboard-btn", "open-studio-btn"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.hidden = true;
    });
    document.querySelectorAll(".slot-quick-upload").forEach((el) => {
      el.hidden = true;
    });
    const rcy = document.getElementById("recipient-create-yours-section");
    if (rcy) rcy.hidden = false;
  }

  function applyWebsiteStyle(styleName) {
    document.body.classList.remove(
      "site-style-romantic",
      "site-style-cute",
      "site-style-emotional",
      "site-style-cinematic",
      "site-style-friendship",
      "site-style-luxury",
      "site-style-custom"
    );
    if (styleName) {
      document.body.classList.add(`site-style-${String(styleName).toLowerCase()}`);
    }
  }

  function applyExternalConfig(newConfig, styleName) {
    config = deepMerge(JSON.parse(JSON.stringify(DEFAULT_CONFIG)), newConfig);
    runtimeMedia.hero = null;
    runtimeMedia.timeline = {};
    runtimeMedia.photos = {};
    runtimeMedia.videos = {};
    applyWebsiteStyle(styleName || config.meta?.websiteStyle);
    renderAll();
    if (getSharedSiteId()) {
      applyRecipientViewIsolation();
    }
    if (config.music?.src && window.romanticAudio) {
      window.romanticAudio.loadAudioUrl(config.music.src, config.music.defaultTrackName || "Our Special Song");
    }
    if (countdownInterval) clearInterval(countdownInterval);
    countdownInterval = setInterval(updateCountdown, 1000);
  }

  async function loadSharedSiteIfNeeded(siteId) {
    applyRecipientViewIsolation();
    try {
      const res = await fetch(`/api/websites/${encodeURIComponent(siteId)}`);
      const data = await res.json();
      if (res.status === 403 && data.disabled) {
        showToast(data.error || "This surprise website is currently unavailable.");
        return;
      }
      if (!res.ok) {
        showToast(data.error || "This surprise link was not found.");
        return;
      }
      if (data.protected) {
        openPasswordGate(siteId, data);
        return;
      }
      if (data.config) {
        applyExternalConfig(data.config, data.websiteStyle);
      }
    } catch (_) {
      showToast("Could not load this surprise website. Please refresh.");
    }
  }

  function openPasswordGate(siteId, meta) {
    const modal = document.getElementById("password-gate-modal");
    const form = document.getElementById("password-gate-form");
    const input = document.getElementById("gate-password-input");
    const toggleBtn = document.getElementById("gate-pw-toggle");
    const errEl = document.getElementById("gate-error");
    const titleEl = document.getElementById("gate-title");
    const subEl = document.getElementById("gate-subtitle");
    const hintEl = document.getElementById("gate-hint");
    const rcy = document.getElementById("recipient-create-yours-section");
    if (rcy) rcy.hidden = true;
    if (!modal || !form) return;

    if (titleEl) {
      titleEl.textContent = meta?.welcomeText
        ? meta.welcomeText
        : "Someone created a beautiful surprise just for you ❤️";
    }
    if (subEl) {
      subEl.textContent = "Enter the secret password to unlock your little universe 💌";
    }
    if (hintEl) {
      if (meta?.passwordHint) {
        hintEl.textContent = `Hint: ${meta.passwordHint}`;
        hintEl.hidden = false;
      } else {
        hintEl.hidden = true;
      }
    }
    if (toggleBtn && input) {
      toggleBtn.onclick = () => {
        input.type = input.type === "password" ? "text" : "password";
      };
    }

    modal.hidden = false;
    input?.focus();

    form.onsubmit = async (e) => {
      e.preventDefault();
      if (errEl) errEl.hidden = true;
      const password = input?.value || "";
      try {
        const res = await fetch(`/api/websites/${encodeURIComponent(siteId)}/unlock`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password }),
        });
        const data = await res.json();
        if (!res.ok || !data.unlocked) {
          if (errEl) {
            errEl.textContent = data.error || "Incorrect password 💔 Please try again.";
            errEl.hidden = false;
          }
          return;
        }
        modal.hidden = true;
        applyExternalConfig(data.config, data.websiteStyle);
        showToast("Unlocked! Welcome to your surprise ❤️");
      } catch (_) {
        if (errEl) {
          errEl.textContent = "Network error. Please try again.";
          errEl.hidden = false;
        }
      }
    };
  }

  window.SurpriseApp = {
    applyPreviewConfig(newConfig, styleName) {
      applyExternalConfig(newConfig, styleName);
    },
    restoreDefaultConfig() {
      config = loadConfig();
      applyWebsiteStyle("");
      renderAll();
    },
    getConfig() {
      return config;
    },
    showToast,
    isSharedSite() {
      return Boolean(getSharedSiteId());
    },
  };

  /* -----------------------------------------------------------------
     BOOT SEQUENCE
     ----------------------------------------------------------------- */
  async function init() {
    const sharedId = getSharedSiteId();
    window.romanticFX.init();
    if (sharedId) {
      await loadSharedSiteIfNeeded(sharedId);
    } else {
      renderAll();
    }
    initLoader();
    initScrollingAndMotion();
    initEnvelope();
    initGalleryControls();
    initMusicControls();
    initCelebrationInteractions();
    initQuickUploadInput();
    initStudio();

    if (!countdownInterval) {
      countdownInterval = setInterval(updateCountdown, 1000);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
