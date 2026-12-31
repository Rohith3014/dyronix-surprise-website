/**
 * =====================================================================
 *  DYRONIX — MULTI-OCCASION CREATOR, PREVIEW, SHARE & CREATOR DASHBOARD
 * =====================================================================
 */
(function () {
  const CREATOR_TOKEN_KEY = "love_creator_token_v1";

  function getCreatorToken() {
    let token = localStorage.getItem(CREATOR_TOKEN_KEY);
    if (!token) {
      token =
        window.crypto && crypto.randomUUID
          ? crypto.randomUUID()
          : `cr_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(CREATOR_TOKEN_KEY, token);
    }
    return token;
  }

  const state = {
    currentStep: 0,
    editingId: null,
    existingMedia: null,
    variationSeed: 0,
    isSubmitting: false,
    files: {
      couplePhotos: [],
      memoryPhotos: [],
      videos: [],
      music: null,
    },
    objectUrls: [],
  };

  function $(id) {
    return document.getElementById(id);
  }

  function toast(msg) {
    if (window.SurpriseApp && typeof window.SurpriseApp.showToast === "function") {
      window.SurpriseApp.showToast(msg);
    }
  }

  function esc(str) {
    const div = document.createElement("div");
    div.textContent = str == null ? "" : String(str);
    return div.innerHTML;
  }

  function revokePreviewUrls() {
    state.objectUrls.forEach((u) => {
      try {
        URL.revokeObjectURL(u);
      } catch (_) {}
    });
    state.objectUrls = [];
  }

  function buildWhatsAppTemplate(url, occasion) {
    const occ = occasion || "New Year Surprise";
    return `I made something special just for you ❤️

Open this ${occ} and enter the password I shared with you.

Your surprise:
${url}

Can't wait for you to see it! 🥹❤️`;
  }

  /* -----------------------------------------------------------------
     STEP NAVIGATION, OCCASIONS & PASSWORD STRENGTH
     ----------------------------------------------------------------- */
  function setStep(step) {
    state.currentStep = Math.max(0, Math.min(3, step));
    document.querySelectorAll(".creator-step").forEach((btn) => {
      btn.classList.toggle("is-active", Number(btn.dataset.step) === state.currentStep);
    });
    document.querySelectorAll(".creator-step-pane").forEach((pane) => {
      pane.classList.toggle("is-active", Number(pane.dataset.stepPane) === state.currentStep);
    });
    const prevBtn = $("creator-prev-btn");
    const nextBtn = $("creator-next-btn");
    if (prevBtn) prevBtn.hidden = state.currentStep === 0;
    if (nextBtn) nextBtn.hidden = state.currentStep === 3;
  }

  function selectOccasion(occasionName) {
    if ($("cf-occasion")) $("cf-occasion").value = occasionName;
    document.querySelectorAll(".occasion-card").forEach((card) => {
      card.classList.toggle("is-selected", card.dataset.occasion === occasionName);
    });
    const customWrap = $("cf-custom-occasion-wrap");
    if (customWrap) {
      customWrap.hidden = occasionName !== "Custom Special Occasion";
    }
  }

  function updatePasswordStrength(pw) {
    const fill = $("cf-pw-strength-fill");
    const label = $("cf-pw-strength-label");
    if (!fill || !label) return;
    let score = 0;
    if (pw.length >= 6) score += 1;
    if (pw.length >= 10) score += 1;
    if (/[A-Z]/.test(pw) && /[0-9]/.test(pw)) score += 1;
    if (/[^A-Za-z0-9]/.test(pw)) score += 1;

    const levels = [
      { w: "0%", c: "transparent", t: "Enter at least 6 characters" },
      { w: "28%", c: "#f87171", t: "Weak — add numbers or symbols" },
      { w: "55%", c: "#fbbf24", t: "Fair — getting stronger" },
      { w: "80%", c: "#34d399", t: "Strong password" },
      { w: "100%", c: "#10b981", t: "Very strong password 🔒" },
    ];
    const lvl = pw.length === 0 ? levels[0] : levels[Math.max(1, score)];
    fill.style.width = lvl.w;
    fill.style.background = lvl.c;
    label.textContent = lvl.t;
  }

  function readFormData() {
    return {
      occasion: $("cf-occasion")?.value || "New Year Surprise",
      customOccasion: $("cf-custom-occasion")?.value.trim() || "",
      yourName: $("cf-your-name")?.value.trim() || "",
      creatorEmail: $("cf-creator-email")?.value.trim() || "",
      lovedOneName: $("cf-loved-name")?.value.trim() || "",
      relationshipType: $("cf-relationship")?.value || "Girlfriend",
      nickname: $("cf-nickname")?.value.trim() || "",
      yourAge: $("cf-your-age")?.value.trim() || "",
      lovedOneAge: $("cf-loved-age")?.value.trim() || "",
      newYear: $("cf-new-year")?.value.trim() || "2027",
      personalMessage: $("cf-personal-msg")?.value.trim() || "",
      specialMemories: $("cf-special-memories")?.value.trim() || "",
      futureDreams: $("cf-future-dreams")?.value.trim() || "",
      marriagePromise: $("cf-marriage-promise")?.value.trim() || "",
      favoriteSong: $("cf-favorite-song")?.value.trim() || "",
      websiteStyle: $("cf-style")?.value || "Romantic",
      password: $("cf-password")?.value || "",
      confirmPassword: $("cf-confirm-password")?.value || "",
      passwordHint: $("cf-password-hint")?.value.trim() || "",
      welcomeText: $("cf-welcome-text")?.value.trim() || "",
    };
  }

  function validateForm(requirePassword = true) {
    const data = readFormData();
    if (!data.yourName) {
      setStep(1);
      $("cf-your-name")?.focus();
      toast("Please enter Your Name.");
      return false;
    }
    if (!data.lovedOneName) {
      setStep(1);
      $("cf-loved-name")?.focus();
      toast("Please enter Your Loved One's Name.");
      return false;
    }
    if (requirePassword && !state.editingId) {
      if (!data.password || data.password.length < 6) {
        setStep(2);
        $("cf-password")?.focus();
        toast("Please set a private website password (minimum 6 characters).");
        return false;
      }
      if (data.password !== data.confirmPassword) {
        setStep(2);
        $("cf-confirm-password")?.focus();
        toast("Passwords do not match.");
        return false;
      }
    } else if (data.password && data.password.length > 0) {
      if (data.password.length < 6) {
        setStep(2);
        $("cf-password")?.focus();
        toast("New password must be at least 6 characters.");
        return false;
      }
      if (data.password !== data.confirmPassword) {
        setStep(2);
        $("cf-confirm-password")?.focus();
        toast("Passwords do not match.");
        return false;
      }
    }
    return true;
  }

  function resetCreatorForm() {
    state.editingId = null;
    state.existingMedia = null;
    state.variationSeed = 0;
    state.files = { couplePhotos: [], memoryPhotos: [], videos: [], music: null };
    revokePreviewUrls();
    $("creator-form")?.reset();
    selectOccasion("New Year Surprise");
    updatePasswordStrength("");
    if ($("cf-new-year")) $("cf-new-year").value = "2027";
    if ($("creator-modal-heading")) {
      $("creator-modal-heading").textContent = "Create Your Own Surprise Website ❤️";
    }
    if ($("creator-submit-text")) {
      $("creator-submit-text").textContent = "Generate My Website ❤️";
    }
    renderFileLists();
    setStep(0);
  }

  function populateFormForEdit(website) {
    resetCreatorForm();
    state.editingId = website.id;
    state.existingMedia = website.media || {};
    const f = website.formData || {};
    selectOccasion(f.occasion || website.occasion || "New Year Surprise");
    if ($("cf-custom-occasion")) $("cf-custom-occasion").value = f.customOccasion || "";
    if ($("cf-your-name")) $("cf-your-name").value = f.yourName || website.yourName || "";
    if ($("cf-creator-email")) $("cf-creator-email").value = f.creatorEmail || "";
    if ($("cf-loved-name")) $("cf-loved-name").value = f.lovedOneName || website.lovedOneName || "";
    if ($("cf-relationship")) $("cf-relationship").value = f.relationshipType || website.relationshipType || "Girlfriend";
    if ($("cf-nickname")) $("cf-nickname").value = f.nickname || "";
    if ($("cf-loved-age")) $("cf-loved-age").value = f.lovedOneAge || "";
    if ($("cf-new-year")) $("cf-new-year").value = f.newYear || website.newYear || "2027";
    if ($("cf-personal-msg")) $("cf-personal-msg").value = f.personalMessage || "";
    if ($("cf-special-memories")) $("cf-special-memories").value = f.specialMemories || "";
    if ($("cf-future-dreams")) $("cf-future-dreams").value = f.futureDreams || "";
    if ($("cf-marriage-promise")) $("cf-marriage-promise").value = f.marriagePromise || "";
    if ($("cf-favorite-song")) $("cf-favorite-song").value = f.favoriteSong || "";
    if ($("cf-style")) $("cf-style").value = f.websiteStyle || website.websiteStyle || "Romantic";
    if ($("cf-password-hint")) $("cf-password-hint").value = f.passwordHint || "";
    if ($("cf-welcome-text")) $("cf-welcome-text").value = f.welcomeText || "";
    if ($("cf-password")) $("cf-password").placeholder = "Leave blank to keep existing password";
    if ($("creator-modal-heading")) {
      $("creator-modal-heading").textContent = `Edit Surprise for ${f.lovedOneName || website.lovedOneName} ✨`;
    }
    if ($("creator-submit-text")) {
      $("creator-submit-text").textContent = "Save Updated Website ❤️";
    }
    renderFileLists();
    setStep(1);
  }

  /* -----------------------------------------------------------------
     FILE UPLOAD CHIPS & MANAGEMENT
     ----------------------------------------------------------------- */
  function renderFileLists() {
    renderChipList("list-couple-photos", state.files.couplePhotos, state.existingMedia?.couplePhotos, (idx) => {
      state.files.couplePhotos.splice(idx, 1);
      renderFileLists();
    });
    renderChipList("list-memory-photos", state.files.memoryPhotos, state.existingMedia?.memoryPhotos, (idx) => {
      state.files.memoryPhotos.splice(idx, 1);
      renderFileLists();
    });
    renderChipList("list-videos", state.files.videos, state.existingMedia?.videos, (idx) => {
      state.files.videos.splice(idx, 1);
      renderFileLists();
    });
    const musicList = $("list-music");
    if (musicList) {
      musicList.innerHTML = "";
      if (state.files.music) {
        musicList.appendChild(
          makeChip(state.files.music.name, () => {
            state.files.music = null;
            renderFileLists();
          })
        );
      } else if (state.existingMedia?.music?.originalName) {
        musicList.appendChild(makeChip(`Saved: ${state.existingMedia.music.originalName}`, null));
      }
    }
  }

  function renderChipList(containerId, fileArr, existingArr, onRemove) {
    const el = $(containerId);
    if (!el) return;
    el.innerHTML = "";
    if (fileArr && fileArr.length > 0) {
      fileArr.forEach((file, idx) => {
        el.appendChild(makeChip(file.name, () => onRemove(idx)));
      });
    } else if (existingArr && existingArr.length > 0) {
      existingArr.forEach((item, idx) => {
        el.appendChild(makeChip(item.originalName || `Saved file #${idx + 1}`, null));
      });
    }
  }

  function makeChip(label, onRemove) {
    const chip = document.createElement("div");
    chip.className = "upload-chip";
    chip.innerHTML = `<span title="${esc(label)}">${esc(label)}</span>`;
    if (onRemove) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "×";
      btn.setAttribute("aria-label", "Remove file");
      btn.onclick = onRemove;
      chip.appendChild(btn);
    }
    return chip;
  }

  function initFileInputs() {
    $("cf-couple-photos")?.addEventListener("change", (e) => {
      const files = Array.from(e.target.files || []).slice(0, 10);
      if (files.length) state.files.couplePhotos = files;
      renderFileLists();
    });
    $("cf-memory-photos")?.addEventListener("change", (e) => {
      const files = Array.from(e.target.files || []).slice(0, 20);
      if (files.length) state.files.memoryPhotos = files;
      renderFileLists();
    });
    $("cf-videos")?.addEventListener("change", (e) => {
      const files = Array.from(e.target.files || []).slice(0, 6);
      if (files.length) state.files.videos = files;
      renderFileLists();
    });
    $("cf-music")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0] || null;
      if (file) state.files.music = file;
      renderFileLists();
    });
  }

  /* -----------------------------------------------------------------
     LIVE WEBSITE PREVIEW
     ----------------------------------------------------------------- */
  function buildPreviewMediaPayload() {
    revokePreviewUrls();
    const token = getCreatorToken();
    const withToken = (arr) =>
      (arr || []).map((item) => ({
        ...item,
        url: item.url.includes("?") ? `${item.url}&creatorToken=${encodeURIComponent(token)}` : `${item.url}?creatorToken=${encodeURIComponent(token)}`,
      }));

    const toPreviewList = (files, fallback) => {
      if (files && files.length > 0) {
        return files.map((f) => {
          const url = URL.createObjectURL(f);
          state.objectUrls.push(url);
          return { url, originalName: f.name };
        });
      }
      return withToken(fallback);
    };

    let music = state.existingMedia?.music ? { ...state.existingMedia.music, url: `${state.existingMedia.music.url}?creatorToken=${encodeURIComponent(token)}` } : null;
    if (state.files.music) {
      const url = URL.createObjectURL(state.files.music);
      state.objectUrls.push(url);
      music = { url, originalName: state.files.music.name };
    }

    return {
      couplePhotos: toPreviewList(state.files.couplePhotos, state.existingMedia?.couplePhotos),
      memoryPhotos: toPreviewList(state.files.memoryPhotos, state.existingMedia?.memoryPhotos),
      videos: toPreviewList(state.files.videos, state.existingMedia?.videos),
      music,
    };
  }

  async function launchLivePreview() {
    if (!validateForm(false)) return;
    const formData = readFormData();
    const media = buildPreviewMediaPayload();
    try {
      const res = await fetch("/api/preview-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formData, media, variationSeed: state.variationSeed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Preview failed");

      window.SurpriseApp.applyPreviewConfig(data.config, formData.websiteStyle);
      closeCreatorModal();
      const bar = $("preview-bar");
      if (bar) bar.hidden = false;
      window.scrollTo({ top: 0, behavior: "smooth" });
      toast("Live Preview active! Scroll through to inspect your personalized website ✨");
    } catch (err) {
      toast(err.message || "Could not generate preview.");
    }
  }

  /* -----------------------------------------------------------------
     CREATE / UPDATE WEBSITE & RESULT + WHATSAPP SHARE
     ----------------------------------------------------------------- */
  async function submitWebsite() {
    if (state.isSubmitting) return;
    if (!validateForm(true)) return;

    state.isSubmitting = true;
    const submitBtn = $("creator-submit-btn");
    const submitText = $("creator-submit-text");
    const previewConfirmBtn = $("preview-confirm-btn");
    if (submitBtn) submitBtn.disabled = true;
    if (previewConfirmBtn) previewConfirmBtn.disabled = true;
    if (submitText) submitText.textContent = "Encrypting & Creating... 🔐✨";

    try {
      const form = readFormData();
      const fd = new FormData();
      fd.append("creatorToken", getCreatorToken());
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append("variationSeed", String(state.variationSeed));

      state.files.couplePhotos.forEach((f) => fd.append("couplePhotos", f));
      state.files.memoryPhotos.forEach((f) => fd.append("memoryPhotos", f));
      state.files.videos.forEach((f) => fd.append("videos", f));
      if (state.files.music) fd.append("music", state.files.music);

      const isEdit = Boolean(state.editingId);
      const endpoint = isEdit ? `/api/websites/${encodeURIComponent(state.editingId)}` : "/api/websites";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(endpoint, { method, body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save website");

      closeCreatorModal();
      const bar = $("preview-bar");
      if (bar) bar.hidden = true;

      openShareResultModal(data.url, data.occasion || form.occasion);
      toast(isEdit ? "Website updated successfully! ❤️" : "Your Surprise Website is ready & password-protected! 🔐❤️");
    } catch (err) {
      toast(err.message || "Error creating website. Please try again.");
    } finally {
      state.isSubmitting = false;
      if (submitBtn) submitBtn.disabled = false;
      if (previewConfirmBtn) previewConfirmBtn.disabled = false;
      if (submitText) {
        submitText.textContent = state.editingId ? "Save Updated Website ❤️" : "Generate My Website ❤️";
      }
    }
  }

  function openShareResultModal(url, occasion) {
    const modal = $("share-result-modal");
    const urlInput = $("generated-url-input");
    const openBtn = $("open-generated-url-btn");
    const msgInput = $("whatsapp-message-input");
    if (!modal) return;

    if (urlInput) urlInput.value = url;
    if (openBtn) openBtn.href = url;
    if (msgInput) msgInput.value = buildWhatsAppTemplate(url, occasion);
    modal.hidden = false;
  }

  /* -----------------------------------------------------------------
     CREATOR DASHBOARD
     ----------------------------------------------------------------- */
  async function openDashboard() {
    const modal = $("dashboard-modal");
    const list = $("dashboard-list");
    const countEl = $("dashboard-count");
    if (!modal || !list) return;

    modal.hidden = false;
    list.innerHTML = `<div class="dashboard-empty">Loading your surprise websites... ✨</div>`;

    try {
      const res = await fetch(`/api/websites?creatorToken=${encodeURIComponent(getCreatorToken())}`);
      const data = await res.json();
      const sites = data.websites || [];
      if (countEl) {
        countEl.textContent = `${sites.length} ${sites.length === 1 ? "website" : "websites"} created`;
      }

      if (sites.length === 0) {
        list.innerHTML = `
          <div class="dashboard-empty">
            <p>You haven't created any personalized surprise websites yet.</p>
          </div>`;
        return;
      }

      list.innerHTML = sites
        .map(
          (site) => `
          <article class="dashboard-item" data-site-id="${esc(site.id)}">
            <div class="dashboard-item-info">
              <h4>${esc(site.yourName)} &amp; ${esc(site.lovedOneName)}</h4>
              <div class="dashboard-item-meta">
                <span class="dash-pill">${esc(site.occasion)}</span>
                <span class="dash-pill">${esc(site.relationshipType)}</span>
                <span class="dash-pill">🔐 Password Protected</span>
                <span class="dash-pill">👁️ ${Number(site.viewsCount || 0)} views</span>
                <span class="dash-pill">${site.status === "disabled" ? "⛔ Disabled" : "✅ Active"}</span>
              </div>
              <div class="dashboard-item-url">${esc(site.url)}</div>
            </div>
            <div class="dashboard-item-actions">
              <a href="${esc(site.url)}" target="_blank" rel="noopener noreferrer" class="btn-luxury btn-sm">Open</a>
              <button type="button" class="btn-ghost btn-sm" data-dash-action="copy" data-url="${esc(site.url)}">Copy Link</button>
              <button type="button" class="btn-ghost btn-sm" data-dash-action="whatsapp" data-url="${esc(site.url)}" data-occasion="${esc(site.occasion)}">WhatsApp</button>
              <button type="button" class="btn-ghost btn-sm" data-dash-action="edit" data-id="${esc(site.id)}">Edit / Password</button>
              <button type="button" class="btn-ghost btn-sm danger" data-dash-action="delete" data-id="${esc(site.id)}">Delete</button>
            </div>
          </article>
        `
        )
        .join("");

      list.querySelectorAll("[data-dash-action]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const action = btn.dataset.dashAction;
          const id = btn.dataset.id;
          if (action === "copy") {
            await copyText(btn.dataset.url);
            toast("Link copied to clipboard! ❤️");
          } else if (action === "whatsapp") {
            modal.hidden = true;
            openShareResultModal(btn.dataset.url, btn.dataset.occasion);
          } else if (action === "edit") {
            const target = sites.find((s) => s.id === id);
            if (target) {
              modal.hidden = true;
              populateFormForEdit(target);
              openCreatorModal(1);
            }
          } else if (action === "delete") {
            if (!confirm("Delete this personalized surprise website permanently?")) return;
            const delRes = await fetch(
              `/api/websites/${encodeURIComponent(id)}?creatorToken=${encodeURIComponent(getCreatorToken())}`,
              { method: "DELETE" }
            );
            if (delRes.ok) {
              toast("Website deleted.");
              openDashboard();
            } else {
              toast("Failed to delete website.");
            }
          }
        });
      });
    } catch (_) {
      list.innerHTML = `<div class="dashboard-empty">Could not load dashboard. Please try again.</div>`;
    }
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const tmp = document.createElement("textarea");
      tmp.value = text;
      document.body.appendChild(tmp);
      tmp.select();
      document.execCommand("copy");
      tmp.remove();
    }
  }

  function openCreatorModal(step = 0) {
    const modal = $("creator-modal");
    if (!modal) return;
    modal.hidden = false;
    setStep(step);
  }

  function closeCreatorModal() {
    const modal = $("creator-modal");
    if (modal) modal.hidden = true;
  }

  /* -----------------------------------------------------------------
     INIT BINDINGS
     ----------------------------------------------------------------- */
  function init() {
    initFileInputs();

    // Occasion cards
    document.querySelectorAll(".occasion-card").forEach((card) => {
      card.addEventListener("click", () => selectOccasion(card.dataset.occasion));
    });

    // Password toggles & strength
    document.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const inp = $(btn.dataset.togglePw);
        if (inp) inp.type = inp.type === "password" ? "text" : "password";
      });
    });
    $("cf-password")?.addEventListener("input", (e) => updatePasswordStrength(e.target.value));

    // Open Creator buttons (only active on homepage)
    [$("hero-create-btn"), $("open-creator-btn")].forEach((btn) => {
      btn?.addEventListener("click", () => {
        resetCreatorForm();
        openCreatorModal(0);
      });
    });

    $("dashboard-create-btn")?.addEventListener("click", () => {
      $("dashboard-modal").hidden = true;
      resetCreatorForm();
      openCreatorModal(0);
    });

    $("result-create-another-btn")?.addEventListener("click", () => {
      $("share-result-modal").hidden = true;
      resetCreatorForm();
      openCreatorModal(0);
    });

    $("creator-close-btn")?.addEventListener("click", closeCreatorModal);
    $("creator-backdrop")?.addEventListener("click", closeCreatorModal);

    // Stepper clicks
    document.querySelectorAll(".creator-step").forEach((btn) => {
      btn.addEventListener("click", () => setStep(Number(btn.dataset.step)));
    });
    $("creator-prev-btn")?.addEventListener("click", () => setStep(state.currentStep - 1));
    $("creator-next-btn")?.addEventListener("click", () => setStep(state.currentStep + 1));

    // Preview & Submit
    $("creator-preview-btn")?.addEventListener("click", launchLivePreview);
    $("creator-submit-btn")?.addEventListener("click", submitWebsite);

    // Live Preview Bar controls
    $("preview-edit-btn")?.addEventListener("click", () => openCreatorModal(1));
    $("preview-media-btn")?.addEventListener("click", () => openCreatorModal(3));
    $("preview-regen-btn")?.addEventListener("click", () => {
      state.variationSeed += 1;
      launchLivePreview();
    });
    $("preview-confirm-btn")?.addEventListener("click", submitWebsite);

    // Result & WhatsApp Share controls
    $("share-result-close")?.addEventListener("click", () => ($("share-result-modal").hidden = true));
    $("share-result-backdrop")?.addEventListener("click", () => ($("share-result-modal").hidden = true));
    $("copy-generated-url-btn")?.addEventListener("click", async () => {
      const url = $("generated-url-input")?.value || "";
      await copyText(url);
      toast("Surprise link copied! ❤️");
    });
    $("share-whatsapp-btn")?.addEventListener("click", () => {
      const msg = $("whatsapp-message-input")?.value || "";
      const waUrl = `https://wa.me/?text=${encodeURIComponent(msg)}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
    });
    $("result-dashboard-btn")?.addEventListener("click", () => {
      $("share-result-modal").hidden = true;
      openDashboard();
    });

    // Dashboard controls
    $("open-dashboard-btn")?.addEventListener("click", openDashboard);
    $("dashboard-close-btn")?.addEventListener("click", () => ($("dashboard-modal").hidden = true));
    $("dashboard-backdrop")?.addEventListener("click", () => ($("dashboard-modal").hidden = true));

    // Auto-open creator if redirected from recipient's final "Create Your Own Surprise ❤️" button
    if (!window.SurpriseApp?.isSharedSite() && new URLSearchParams(window.location.search).get("create") === "1") {
      setTimeout(() => {
        resetCreatorForm();
        openCreatorModal(0);
      }, 500);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
