/**
 * DYRONIX ADMIN PORTAL CONTROLLER
 * Zero hardcoded credentials; relies strictly on server-side session cookies.
 */
(function () {
  const $ = (id) => document.getElementById(id);
  let overviewData = null;

  function esc(str) {
    const d = document.createElement("div");
    d.textContent = str == null ? "" : String(str);
    return d.innerHTML;
  }

  function fmtDate(iso) {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleString();
    } catch (_) {
      return iso;
    }
  }

  function showView(viewId) {
    ["admin-login-view", "admin-change-pw-view", "admin-dashboard-view"].forEach((id) => {
      const el = $(id);
      if (el) el.hidden = id !== viewId;
    });
  }

  async function checkSession() {
    try {
      const res = await fetch("/api/admin/me");
      if (!res.ok) {
        showView("admin-login-view");
        return;
      }
      const me = await res.json();
      if ($("admin-email-badge")) $("admin-email-badge").textContent = me.email;
      if (me.mustChangePassword) {
        showView("admin-change-pw-view");
      } else {
        showView("admin-dashboard-view");
        await loadOverview();
      }
    } catch (_) {
      showView("admin-login-view");
    }
  }

  async function loadOverview() {
    const res = await fetch("/api/admin/overview");
    if (res.status === 401) return showView("admin-login-view");
    if (res.status === 403) return showView("admin-change-pw-view");
    if (!res.ok) return;

    overviewData = await res.json();
    renderOverview();
    populateOccasionFilter();
    renderWebsitesTable();
    renderUsersTable();
    renderLogs();
  }

  function renderOverview() {
    const s = overviewData.stats;
    const cards = [
      { label: "Total Registered Users", val: s.totalUsers },
      { label: "Total Created Websites", val: s.totalWebsites },
      { label: "Active Websites", val: s.activeWebsites },
      { label: "Password-Protected", val: s.passwordProtectedWebsites },
      { label: "Total Website Views", val: s.totalWebsiteViews },
      { label: "Created Today", val: s.websitesCreatedToday },
    ];
    $("stats-grid").innerHTML = cards
      .map(
        (c) => `
        <div class="glass-card stat-card">
          <div class="stat-label">${esc(c.label)}</div>
          <div class="stat-val">${esc(c.val)}</div>
        </div>`
      )
      .join("");

    const occEntries = Object.entries(overviewData.occasionStats || {});
    $("occasion-stats-list").innerHTML = occEntries.length
      ? occEntries.map(([k, v]) => `<div class="mini-row"><span>${esc(k)}</span><strong>${v}</strong></div>`).join("")
      : `<div class="mini-row"><span>No websites yet</span></div>`;

    const recent = (overviewData.websites || []).slice(0, 6);
    $("recent-creations-list").innerHTML = recent.length
      ? recent
          .map(
            (w) =>
              `<div class="mini-row"><span>${esc(w.id)} • ${esc(w.occasion)}</span><span>${esc(w.your_name)} → ${esc(w.loved_one_name)}</span></div>`
          )
          .join("")
      : `<div class="mini-row"><span>No creations yet</span></div>`;

    const sec = (overviewData.securityEvents || []).slice(0, 6);
    $("recent-security-list").innerHTML = sec.length
      ? sec
          .map(
            (e) =>
              `<div class="mini-row"><span>${esc(e.event_type)}</span><span class="${e.status === "success" ? "pill-ok" : "pill-bad"}">${esc(e.status)}</span></div>`
          )
          .join("")
      : `<div class="mini-row"><span>No events yet</span></div>`;
  }

  function populateOccasionFilter() {
    const sel = $("filter-occasion");
    if (!sel) return;
    const current = sel.value;
    const occasions = [...new Set((overviewData.websites || []).map((w) => w.occasion))];
    sel.innerHTML = `<option value="">All Occasions</option>` + occasions.map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join("");
    sel.value = current;
  }

  function renderWebsitesTable() {
    const q = ($("filter-search")?.value || "").toLowerCase();
    const occ = $("filter-occasion")?.value || "";
    const dateVal = $("filter-date")?.value || "";
    const sortVal = $("filter-sort")?.value || "newest";

    let list = (overviewData.websites || []).filter((w) => {
      if (occ && w.occasion !== occ) return false;
      if (dateVal && !String(w.created_at).startsWith(dateVal)) return false;
      if (q) {
        const hay = `${w.id} ${w.title} ${w.creator_name} ${w.creator_email} ${w.loved_one_name} ${w.occasion}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortVal === "oldest") {
      list = list.slice().sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    } else if (sortVal === "views") {
      list = list.slice().sort((a, b) => (b.views_count || 0) - (a.views_count || 0));
    }

    $("websites-tbody").innerHTML = list.length
      ? list
          .map(
            (w) => `
          <tr>
            <td><code>${esc(w.id)}</code></td>
            <td><strong>${esc(w.title)}</strong><br/><small>${esc(w.occasion)}</small></td>
            <td>${esc(w.creator_name)}<br/><small>${esc(w.creator_email || w.user_id)}</small></td>
            <td>${esc(w.loved_one_name)}</td>
            <td>${Number(w.views_count || 0)}</td>
            <td class="${w.status === "active" ? "pill-ok" : "pill-bad"}">${esc(w.status)}</td>
            <td>${esc(fmtDate(w.created_at))}</td>
            <td class="actions-cell">
              <button type="button" class="btn-outline" data-w-act="meta" data-id="${esc(w.id)}">Metadata</button>
              <a href="${esc(w.url)}" target="_blank" rel="noopener noreferrer" class="btn-outline">Open</a>
              <button type="button" class="btn-outline" data-w-act="copy" data-url="${esc(w.url)}">Copy</button>
              <button type="button" class="btn-outline" data-w-act="toggle" data-id="${esc(w.id)}" data-status="${esc(w.status)}">
                ${w.status === "active" ? "Disable" : "Activate"}
              </button>
              <button type="button" class="btn-outline btn-danger" data-w-act="delete" data-id="${esc(w.id)}">Delete</button>
            </td>
          </tr>`
          )
          .join("")
      : `<tr><td colspan="8">No websites match the current filters.</td></tr>`;

    $("websites-tbody").querySelectorAll("[data-w-act]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const act = btn.dataset.wAct;
        const id = btn.dataset.id;
        if (act === "copy") {
          await navigator.clipboard.writeText(btn.dataset.url);
        } else if (act === "meta") {
          const item = (overviewData.websites || []).find((x) => x.id === id);
          if (item) openMetaModal(item);
        } else if (act === "toggle") {
          const next = btn.dataset.status === "active" ? "disabled" : "active";
          await fetch(`/api/admin/websites/${encodeURIComponent(id)}/status`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: next }),
          });
          await loadOverview();
        } else if (act === "delete") {
          if (!confirm(`Delete website ${id} permanently?`)) return;
          await fetch(`/api/admin/websites/${encodeURIComponent(id)}`, { method: "DELETE" });
          await loadOverview();
        }
      });
    });
  }

  function renderUsersTable() {
    const q = ($("user-search")?.value || "").toLowerCase();
    const siteCounts = {};
    (overviewData.websites || []).forEach((w) => {
      siteCounts[w.user_id] = (siteCounts[w.user_id] || 0) + 1;
    });

    const list = (overviewData.users || []).filter((u) => {
      if (!q) return true;
      return `${u.id} ${u.name} ${u.email}`.toLowerCase().includes(q);
    });

    $("users-tbody").innerHTML = list.length
      ? list
          .map(
            (u) => `
          <tr>
            <td><code>${esc(u.id)}</code></td>
            <td>${esc(u.name || "—")}</td>
            <td>${esc(u.email || "Anonymous")}</td>
            <td>${siteCounts[u.id] || 0}</td>
            <td class="${u.status === "active" ? "pill-ok" : "pill-bad"}">${esc(u.status)}</td>
            <td>${esc(fmtDate(u.created_at))}</td>
            <td>
              <button type="button" class="btn-outline" data-u-toggle="${esc(u.id)}" data-status="${esc(u.status)}">
                ${u.status === "active" ? "Suspend" : "Reactivate"}
              </button>
            </td>
          </tr>`
          )
          .join("")
      : `<tr><td colspan="7">No creators registered yet.</td></tr>`;

    $("users-tbody").querySelectorAll("[data-u-toggle]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.uToggle;
        const next = btn.dataset.status === "active" ? "suspended" : "active";
        await fetch(`/api/admin/users/${encodeURIComponent(id)}/status`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: next }),
        });
        await loadOverview();
      });
    });
  }

  function renderLogs() {
    $("security-logs-tbody").innerHTML = (overviewData.securityEvents || [])
      .map(
        (e) => `
        <tr>
          <td>${esc(e.event_type)}</td>
          <td><code>${esc(e.website_id || "—")}</code></td>
          <td class="${e.status === "success" ? "pill-ok" : "pill-bad"}">${esc(e.status)}</td>
          <td>${esc(e.detail || "—")}</td>
          <td>${esc(fmtDate(e.created_at))}</td>
        </tr>`
      )
      .join("");

    $("audit-logs-tbody").innerHTML = (overviewData.auditLogs || [])
      .map(
        (a) => `
        <tr>
          <td>${esc(a.action)}</td>
          <td>${esc(a.target_type)} ${esc(a.target_id || "")}</td>
          <td class="${a.status === "success" ? "pill-ok" : "pill-bad"}">${esc(a.status)}</td>
          <td>${esc(fmtDate(a.created_at))}</td>
        </tr>`
      )
      .join("");
  }

  function openMetaModal(w) {
    $("meta-body").innerHTML = `
      <div><strong>Website ID:</strong> <code>${esc(w.id)}</code></div>
      <div><strong>Title:</strong> ${esc(w.title)}</div>
      <div><strong>Occasion:</strong> ${esc(w.occasion)}</div>
      <div><strong>Creator ID:</strong> <code>${esc(w.user_id)}</code></div>
      <div><strong>Creator Email:</strong> ${esc(w.creator_email || "Not provided")}</div>
      <div><strong>Status:</strong> ${esc(w.status)}</div>
      <div><strong>Password Protected:</strong> Yes (bcrypt hashed)</div>
      <div><strong>Total Views:</strong> ${Number(w.views_count || 0)}</div>
      <div><strong>Successful Unlocks:</strong> ${Number(w.unlock_success_count || 0)}</div>
      <div><strong>Failed Attempts:</strong> ${Number(w.unlock_failed_count || 0)}</div>
      <div><strong>Last Activity:</strong> ${esc(fmtDate(w.last_activity_at))}</div>
      <div><strong>URL:</strong> <a href="${esc(w.url)}" target="_blank" rel="noopener noreferrer" style="color:var(--gold)">${esc(w.url)}</a></div>
    `;
    $("meta-modal").hidden = false;
  }

  function init() {
    $("admin-login-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      $("admin-login-error").hidden = true;
      const email = $("admin-email").value.trim();
      const password = $("admin-password").value;
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        $("admin-login-error").textContent = data.error || "Login failed";
        $("admin-login-error").hidden = false;
        return;
      }
      await checkSession();
    });

    $("admin-change-pw-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      $("admin-cpw-error").hidden = true;
      const newPassword = $("new-admin-pw").value;
      const confirmPassword = $("confirm-admin-pw").value;
      const res = await fetch("/api/admin/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        $("admin-cpw-error").textContent = data.error || "Could not update password";
        $("admin-cpw-error").hidden = false;
        return;
      }
      await checkSession();
    });

    $("admin-logout-btn")?.addEventListener("click", async () => {
      await fetch("/api/admin/logout", { method: "POST" });
      showView("admin-login-view");
    });

    document.querySelectorAll(".nav-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".nav-tab").forEach((t) => t.classList.toggle("is-active", t === tab));
        document.querySelectorAll(".tab-pane").forEach((p) => p.classList.toggle("is-active", p.dataset.pane === tab.dataset.tab));
      });
    });

    [$("filter-search"), $("filter-occasion"), $("filter-date"), $("filter-sort")].forEach((el) => {
      el?.addEventListener("input", renderWebsitesTable);
      el?.addEventListener("change", renderWebsitesTable);
    });
    $("user-search")?.addEventListener("input", renderUsersTable);

    $("meta-close")?.addEventListener("click", () => ($("meta-modal").hidden = true));
    $("meta-backdrop")?.addEventListener("click", () => ($("meta-modal").hidden = true));

    checkSession();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
