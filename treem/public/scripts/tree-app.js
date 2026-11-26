
/* tree-app — path-based routing for Astro multi-page */
(function () {
  const BOOT = window.__TREEM_BOOT__ || {};
  const BASE = (BOOT.base || "/treem/").replace(/\/?$/, "/");
  const PAGE_KIND = BOOT.kind || "home"; // home | tree | sandbox | lab
  const BOOT_PART = BOOT.part || null;
  const BOOT_METRIC = BOOT.metric || null;
  const BOOT_LAB_MODE = typeof BOOT.labMode === "number" ? BOOT.labMode : 0;

  function absPath(path) {
    const p = String(path || "").replace(/^\//, "");
    return BASE + p + (p && !p.endsWith("/") ? "/" : "");
  }
  function partPath(part, metricSlug) {
    if (!part || part === "home") return absPath("");
    if (part === "sandbox") return absPath("sandbox");
    if (!metricSlug || metricSlug === "root") return absPath(part);
    return absPath(part + "/" + String(metricSlug).toLowerCase());
  }
  function metricSlugOf(node) {
    return String(node.code || node.id)
      .toLowerCase()
      .replace(/^#/, "")
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
  }
  function parsePath() {
    let path = location.pathname || "";
    if (path.startsWith(BASE.slice(0, -1))) {
      path = path.slice(BASE.length - 1); // keep leading /
    }
    path = path.replace(/\/+$/, "") || "/";
    const parts = path.split("/").filter(Boolean);
    // strip leading "treem" if base somehow duplicated
    if (parts[0] === "treem") parts.shift();
    if (!parts.length) return { kind: "home", part: "home", metricId: null, labMode: null };
    if (parts[0] === "sandbox") {
      if (parts[1] === "formulas") return { kind: "lab", part: "sandbox", metricId: null, labMode: 0 };
      if (parts[1] === "funnel") return { kind: "lab", part: "sandbox", metricId: null, labMode: 1 };
      if (parts[1] === "quiz") return { kind: "lab", part: "sandbox", metricId: null, labMode: 2 };
      return { kind: "sandbox", part: "sandbox", metricId: null, labMode: null };
    }
    const part = parts[0];
    const metricId = parts[1] || null;
    return { kind: "tree", part, metricId, labMode: null };
  }


const PART_TREES = { b2c: window.T_B2C, b2b: window.T_B2B, qa: window.T_QA, support: window.T_SUPPORT, a11y: window.T_A11Y, ai: window.T_AI, perf: window.T_PERF, priv: window.T_PRIV, games: window.T_GAMES };
    const PART_NAMES = { b2c: "B2C", b2b: "B2B", qa: "QA", support: "Support", a11y: "Accessibility", ai: "AI", perf: "Performance", priv: "Privacy", games: "Games" };
    let METRIC_TREE = window.T_B2C;

    function getPartFromHash(){
      // Legacy name kept: now reads path (with boot fallback)
      if (BOOT_PART) {
        return { part: BOOT_PART, metricId: BOOT_METRIC };
      }
      const parsed = parsePath();
      return { part: parsed.part, metricId: parsed.metricId };
    }
    function getTreeForPart(part){
      const t = PART_TREES[part];
      return t || PART_TREES.b2c;
    }
    function applyPart(part){
      const tree = getTreeForPart(part);
      if (!tree) return;
      METRIC_TREE = tree;
      state.part = part;
      indexTree(METRIC_TREE);
      state.expanded.clear();
      state.expanded.add(METRIC_TREE.id);
      for (const child of (METRIC_TREE.children || [])) state.expanded.add(child.id);
      updateTabbarActive(part);
      const headTitle = document.querySelector(".treeHeadTitle");
      const headSub = document.querySelector(".treeHeadSub");
      const headInCardTitle = document.querySelector(".treeHeadInCard .treeHeadTitle");
      const headInCardSub = document.querySelector(".treeHeadInCard .treeHeadSub");
      if (headTitle) headTitle.textContent = "Дерево метрик";
      if (headSub) headSub.textContent = "Проектируйте с вниманием к цифрам";
      if (headInCardTitle) headInCardTitle.textContent = "Дерево метрик";
      if (headInCardSub) headInCardSub.textContent = "Проектируйте с вниманием к цифрам";
    }
    function updateTabbarActive(part){
      document.querySelectorAll(".tabbar a[data-part]").forEach(a => {
        a.classList.toggle("active", a.getAttribute("data-part") === part);
      });
    }

    const $tree = document.getElementById("tree");
    const $detail = document.getElementById("detail");
    const $q = document.getElementById("q");
    const $countShown = document.getElementById("countShown");
    const $activeCode = document.getElementById("activeCode");
    const setCountShown = (v) => { if ($countShown) $countShown.textContent = v; };
    const setActiveCode = (v) => { if ($activeCode) $activeCode.textContent = v; };

    // Тултип для нод в metricGraphSvg
    const graphTooltip = document.createElement("div");
    graphTooltip.id = "graphTooltip";
    graphTooltip.className = "graphTooltip";
    const graphTooltipIcon = document.createElement("img");
    graphTooltipIcon.className = "graphTooltipIcon";
    graphTooltipIcon.alt = "";
    graphTooltipIcon.height = 20;
    graphTooltipIcon.removeAttribute("width");
    const graphTooltipText = document.createElement("span");
    graphTooltipText.className = "graphTooltipText";
    graphTooltip.appendChild(graphTooltipIcon);
    graphTooltip.appendChild(graphTooltipText);
    document.body.appendChild(graphTooltip);
    function hideGraphTooltip(){
      graphTooltip.classList.remove("is-visible");
      graphTooltipText.textContent = "";
      graphTooltipIcon.classList.remove("is-visible");
      graphTooltipIcon.removeAttribute("src");
    }
    function positionGraphTooltip(clientX, clientY){
      const pad = 12;
      const tipW = graphTooltip.offsetWidth || 200;
      const tipH = graphTooltip.offsetHeight || 40;
      let left = clientX + pad;
      let top = clientY + pad;
      if (left + tipW > window.innerWidth - 8) left = clientX - tipW - pad;
      if (top + tipH > window.innerHeight - 8) top = clientY - tipH - pad;
      if (left < 8) left = 8;
      if (top < 8) top = 8;
      graphTooltip.style.left = left + "px";
      graphTooltip.style.top = top + "px";
    }
    function getGraphTooltipIconSrc(node){
      if (!node || typeof getPath !== "function") return "";
      const path = getPath(node.id);
      const branch = path.length > 1 ? path[1] : null;
      if (!branch || branch.id === "root") return "";
      const iconSrc = getBranchIconSrc(state.part, branch.code || branch.id);
      return iconSrc;
    }
    if ($detail) {
      $detail.addEventListener("mousemove", (e) => {
        if (window.matchMedia("(max-width: 980px)").matches) {
          hideGraphTooltip();
          return;
        }
        const el = e.target.closest && e.target.closest(".graphNode");
        if (!el || !$detail.contains(el)) {
          hideGraphTooltip();
          return;
        }
        const id = el.getAttribute("data-id");
        const node = state.nodeById.get(id);
        const tip = (node && (node.short || node.name || node.code)) || "";
        if (!tip) {
          hideGraphTooltip();
          return;
        }
        if (graphTooltipText.textContent !== tip) graphTooltipText.textContent = tip;
        const iconSrc = getGraphTooltipIconSrc(node);
        if (iconSrc) {
          if (graphTooltipIcon.getAttribute("src") !== iconSrc) graphTooltipIcon.src = iconSrc;
          graphTooltipIcon.classList.add("is-visible");
        } else {
          graphTooltipIcon.classList.remove("is-visible");
          graphTooltipIcon.removeAttribute("src");
        }
        graphTooltip.classList.add("is-visible");
        positionGraphTooltip(e.clientX, e.clientY);
      });
      $detail.addEventListener("mouseleave", hideGraphTooltip);
    }

    function openTreePopup(){ document.body.classList.add("treePopupOpen"); }
    function closeTreePopup(){ document.body.classList.remove("treePopupOpen"); }
    const treeHeadLogoEl = document.getElementById("treeHeadLogo");
    if (treeHeadLogoEl) treeHeadLogoEl.addEventListener("click", () => {
      if (document.body.classList.contains("is-home")) return;
      if (document.body.classList.contains("is-sandbox")) {
        location.href = absPath("");
        return;
      }
      if (window.matchMedia("(max-width: 980px)").matches) openTreePopup();
    });
    const treeHeadInCardLogo = document.getElementById("treeHeadInCardLogo");
    if (treeHeadInCardLogo) treeHeadInCardLogo.addEventListener("click", () => { if (document.body.classList.contains("is-home")) return; if (window.matchMedia("(min-width: 981px)").matches) { location.href = absPath(""); } });
    const treeMobBtnEl = document.getElementById("treeMobBtn"); if (treeMobBtnEl) treeMobBtnEl.addEventListener("click", () => { if (window.matchMedia("(max-width: 980px)").matches) openTreePopup(); });
    const treePopupCloseEl = document.getElementById("treePopupClose"); if (treePopupCloseEl) treePopupCloseEl.addEventListener("click", closeTreePopup);
    const treePopupBackdropEl = document.getElementById("treePopupBackdrop"); if (treePopupBackdropEl) treePopupBackdropEl.addEventListener("click", closeTreePopup);

    const reportDialogOverlay = document.getElementById("reportDialogOverlay");
    const reportDialog2Overlay = document.getElementById("reportDialog2Overlay");
    const appLightboxOverlay = document.getElementById("appLightboxOverlay");
    const giftOverlay = document.getElementById("giftOverlay");
    const REPORT_TELEGRAM_URL = "https://t.me/boxypix";
    const REPORT_FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSdyiKgXUVWH0LsK-QLraWpql0xE8fP4UrMbvnwq3EScBVDbPw/viewform?fbzx=8599497846464062427";
    function openReportDialog(){
      if (reportDialogOverlay) {
        reportDialogOverlay.classList.add("is-open");
        reportDialogOverlay.setAttribute("aria-hidden", "false");
      }
    }
    function closeReportDialog(){
      if (reportDialogOverlay) {
        reportDialogOverlay.classList.remove("is-open");
        reportDialogOverlay.setAttribute("aria-hidden", "true");
      }
    }
    function openReportDialog2(){
      if (reportDialog2Overlay) {
        reportDialog2Overlay.classList.add("is-open");
        reportDialog2Overlay.setAttribute("aria-hidden", "false");
      }
    }
    function closeReportDialog2(){
      if (reportDialog2Overlay) {
        reportDialog2Overlay.classList.remove("is-open");
        reportDialog2Overlay.setAttribute("aria-hidden", "true");
      }
    }
    function openAppLightbox(){
      if (appLightboxOverlay) {
        appLightboxOverlay.classList.add("is-open");
        appLightboxOverlay.setAttribute("aria-hidden", "false");
      }
    }
    function closeAppLightbox(){
      if (appLightboxOverlay) {
        appLightboxOverlay.classList.remove("is-open");
        appLightboxOverlay.setAttribute("aria-hidden", "true");
      }
    }
    function openGiftOverlay(){
      if (giftOverlay) {
        giftOverlay.classList.add("is-open");
        giftOverlay.setAttribute("aria-hidden", "false");
      }
    }
    function closeGiftOverlay(){
      if (giftOverlay) {
        giftOverlay.classList.remove("is-open");
        giftOverlay.setAttribute("aria-hidden", "true");
      }
    }

    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".crumbsReportBtn");
      if (btn) {
        e.preventDefault();
        openReportDialog();
      }
      const appBtn = e.target.closest(".crumbsAppBtn");
      if (appBtn) {
        e.preventDefault();
        openAppLightbox();
        return;
      }
      const formBtn = e.target.closest(".crumbsFormBtn, .homeTileBtn");
      if (formBtn) {
        // Если это кнопка "Как улучшить?" или кнопка в пятой плитке на главной — открываем предупреждающий диалог
        const href = formBtn.getAttribute("href") || "";
        if (href === REPORT_FORM_URL) {
          e.preventDefault();
          openReportDialog2();
          return;
        }
      }
      const giftBtn = e.target.closest(".crumbsGiftBtn, #treeGiftBtn");
      if (giftBtn) {
        e.preventDefault();
        openGiftOverlay();
      }
    });
    const reportDialogWrite = document.getElementById("reportDialogWrite");
    const reportDialogClose = document.getElementById("reportDialogClose");
    if (reportDialogWrite) reportDialogWrite.addEventListener("click", (e) => {
      e.preventDefault();
      window.open(REPORT_TELEGRAM_URL, "_blank", "noopener,noreferrer");
      closeReportDialog();
    });
    if (reportDialogClose) reportDialogClose.addEventListener("click", closeReportDialog);
    if (reportDialogOverlay) reportDialogOverlay.addEventListener("click", (e) => {
      if (e.target === reportDialogOverlay) closeReportDialog();
    });

    const reportDialog2Continue = document.getElementById("reportDialog2Continue");
    const reportDialog2Close = document.getElementById("reportDialog2Close");
    const appLightboxClose = document.getElementById("appLightboxClose");
    if (reportDialog2Continue) {
      reportDialog2Continue.addEventListener("click", () => {
        window.open(REPORT_FORM_URL, "_blank", "noopener,noreferrer");
        closeReportDialog2();
      });
    }
    if (reportDialog2Close) {
      reportDialog2Close.addEventListener("click", closeReportDialog2);
    }
    if (reportDialog2Overlay) {
      reportDialog2Overlay.addEventListener("click", (e) => {
        if (e.target === reportDialog2Overlay) closeReportDialog2();
      });
    }

    if (appLightboxClose) {
      appLightboxClose.addEventListener("click", closeAppLightbox);
    }
    if (appLightboxOverlay) {
      appLightboxOverlay.addEventListener("click", (e) => {
        if (e.target === appLightboxOverlay) closeAppLightbox();
      });
    }
    const giftModalClose = document.getElementById("giftModalClose");
    const giftModalClaim = document.getElementById("giftModalClaim");
    if (giftModalClose) {
      giftModalClose.addEventListener("click", closeGiftOverlay);
    }
    if (giftModalClaim) {
      giftModalClaim.addEventListener("click", () => {
        closeGiftOverlay();
      });
    }
    if (giftOverlay) {
      giftOverlay.addEventListener("click", (e) => {
        if (e.target === giftOverlay) closeGiftOverlay();
      });
    }

    const state = {
      part: "b2c",
      expanded: new Set(),
      activeId: null,
      flat: [],
      parentById: new Map(),
      nodeById: new Map(),
      childrenById: new Map(),
      lastQuery: ""
    };

    function encodeHtml(str){
      return (str == null ? "" : String(str))
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    }

    function renderFatal(message){
      const safe = encodeHtml(message);
      $tree.innerHTML = `<div class="empty">Ошибка загрузки дерева: ${safe}</div>`;
      $detail.innerHTML = `<div class="empty">Проверь структуру <code>METRIC_TREE</code> в этой странице.</div>`;
      setCountShown("0");
      setActiveCode("ERR");
    }

    function validateTree(root){
      const problems = [];
      const seen = new Set();

      function walk(node, path){
        if (!node || typeof node !== "object") {
          problems.push(`${path}: узел должен быть объектом`);
          return;
        }
        if (!node.id || typeof node.id !== "string") problems.push(`${path}: отсутствует string id`);
        if (!node.name || typeof node.name !== "string") problems.push(`${path}: отсутствует string name`);
        if (!node.code || typeof node.code !== "string") problems.push(`${path}: отсутствует string code`);
        if (node.id) {
          if (seen.has(node.id)) problems.push(`${path}: дублирующийся id "${node.id}"`);
          seen.add(node.id);
        }
        const kids = node.children ?? [];
        if (!Array.isArray(kids)) {
          problems.push(`${path}: children должен быть массивом`);
          return;
        }
        for (let i = 0; i < kids.length; i++) {
          const child = kids[i];
          const idHint = child && typeof child === "object" ? (child.id || `#${i}`) : `#${i}`;
          walk(child, `${path}/${idHint}`);
        }
      }

      walk(root, "root");
      return problems;
    }

    function indexTree(root){
      state.flat = [];
      state.parentById.clear();
      state.nodeById.clear();
      state.childrenById.clear();

      function walk(node, parentId){
        state.flat.push(node);
        state.nodeById.set(node.id, node);
        state.parentById.set(node.id, parentId ?? null);
        if (node.children?.length){
          state.childrenById.set(node.id, node.children.map(c => c.id));
          for (const ch of node.children) walk(ch, node.id);
        } else {
          state.childrenById.set(node.id, []);
        }
      }
      walk(root, null);
    }

    function normalize(s){ return (s || "").toString().trim().toLowerCase(); }

    function matchesQuery(node, q){
      if (!q) return true;
      const hay = [
        node.name, node.code, node.short, node.why,
        ...(node.tags || []),
      ].map(normalize).join(" ");
      return hay.includes(q);
    }

    function hasMatchingDescendant(nodeId, q){
      const kids = state.childrenById.get(nodeId) || [];
      for (const kidId of kids){
        const kid = state.nodeById.get(kidId);
        if (!kid) continue;
        if (matchesQuery(kid, q)) return true;
        if (hasMatchingDescendant(kidId, q)) return true;
      }
      return false;
    }

    function buildVisibleSet(q){
      const visible = new Set();
      for (const node of state.flat){
        const ok = matchesQuery(node, q);
        const descendantOk = hasMatchingDescendant(node.id, q);
        if (ok || descendantOk) visible.add(node.id);
      }
      return visible;
    }

    function renderTree(){
      const q = normalize(state.lastQuery);
      const visible = buildVisibleSet(q);

      let shownCount = 0;

      function renderNode(node, depth=0){
        if (!visible.has(node.id)) return "";

        shownCount++;

        const children = node.children || [];
        const hasChildren = children.length > 0;

        const shouldExpand = q
          ? (state.expanded.has(node.id) || hasMatchingDescendant(node.id, q))
          : state.expanded.has(node.id);

        const isActive = state.activeId === node.id;
        const dotColor = getBranchColor(node);

        const tog = hasChildren
          ? `<span class="tog" data-tog="${node.id}" title="${shouldExpand ? "Свернуть" : "Развернуть"}">${shouldExpand ? "−" : "+"}</span>`
          : "";

        const html = `
          <div class="node ${isActive ? "active" : ""}" data-id="${node.id}" data-depth="${depth}">
            <span class="dot" style="opacity:${Math.max(0.35, 1 - depth*0.08)};background:${dotColor}"></span>
            <div class="meta">
              <div class="name" title="${escapeHtml(node.name)}">${escapeHtml(node.name)}</div>
              <div class="code">${escapeHtml(node.code || node.id)}</div>
            </div>
            ${tog}
          </div>
          ${hasChildren && shouldExpand
            ? `<div class="children">${children.map(ch => renderNode(ch, depth+1)).join("")}</div>`
            : ``}
        `;
        return html;
      }

      $tree.innerHTML = renderNode(METRIC_TREE);
      setCountShown(String(shownCount));
      wireTreeEvents();
    }

    function wireTreeEvents(){
      // Node click
      $tree.querySelectorAll(".node").forEach(el => {
        el.addEventListener("click", (e) => {
          const id = el.getAttribute("data-id");
          // If click on toggler, ignore here (handled below)
          if (e.target && e.target.getAttribute && e.target.getAttribute("data-tog")) return;
          setActive(id);
        });
      });

      // Toggle click
      $tree.querySelectorAll("[data-tog]").forEach(el => {
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          const id = el.getAttribute("data-tog");
          toggleExpand(id);
        });
      });
    }

    function toggleExpand(id){
      if (state.expanded.has(id)) state.expanded.delete(id);
      else state.expanded.add(id);
      renderTree();
    }

    function expandAll(){
      for (const node of state.flat){
        if ((node.children || []).length) state.expanded.add(node.id);
      }
      renderTree();
    }

    function collapseAll(){
      // Свернуть только второй уровень; первый (root) оставить развёрнутым
      state.expanded.clear();
      state.expanded.add(METRIC_TREE.id);
      renderTree();
    }

    function getPath(id){
      const path = [];
      let cur = id;
      while (cur){
        const n = state.nodeById.get(cur);
        if (!n) break;
        path.push(n);
        cur = state.parentById.get(cur);
      }
      return path.reverse();
    }

    // Цвета второго уровня дерева (ветки): dot в списке + active нода в графе
    const BRANCH_COLORS = {
      root: "#E8E8E8",
      nsm: "#09B9FF",
      acq: "#5661FF",
      act: "#9E52FF",
      eng: "#FF4997",
      ret: "#FF723A",
      mon: "#FFCB3A",
      qual: "#81FF3C",
      ue: "#23FFC8",
      // QA разделы (второй уровень дерева)
      release_quality: "#3EFF00",
      defects: "#FF4997",
      reliability: "#FF723A",
      testing_efficiency: "#09B9FF",
      automation_ci: "#9E52FF",
      customer_signals: "#93ACCB",
      // SUPPORT разделы (второй уровень дерева)
      speed_sla: "#09B9FF",
      quality_outcome: "#FF4997",
      csat_sentiment: "#FFCB3A",
      efficiency_cost: "#81FF3C",
      backlog_capacity: "#5661FF",
      escalations_risk: "#FF723A"
    };
    // Цвета разделов A11Y (второй уровень)
    const BRANCH_COLORS_A11Y = {
      root: "#E8E8E8",
      compliance_standards: "#09B9FF",
      automated_audit: "#5661FF",
      manual_testing: "#93ACCB",
      inclusive_ux: "#FF4997",
      assistive_support: "#FF723A",
      feedback_incidents: "#23FFC8",
      design_system_governance: "#FFCB3A",
      core_journeys: "#81FF3C",
      remediation: "#9E52FF"
    };
    // Цвета разделов AI (второй уровень)
    const BRANCH_COLORS_AI = {
      root: "#E8E8E8",
      hallucinations_quality: "#FF4997",
      task_success: "#09B9FF",
      latency_performance: "#5661FF",
      cost_efficiency: "#FF723A",
      safety_policy: "#FFCB3A",
      observability_evals: "#81FF3C"
    };
    // Цвета разделов Performance (второй уровень)
    const BRANCH_COLORS_PERF = {
      root: "#E8E8E8",
      core_web_vitals: "#3EFF00",
      loading_speed: "#5661FF",
      backend_api: "#9E52FF",
      runtime_frontend: "#FF4997",
      stability_reliability: "#FF723A",
      resource_delivery: "#FFCB3A"
    };
    // Цвета разделов Privacy / Security (второй уровень)
    const BRANCH_COLORS_PRIV = {
      root: "#E8E8E8",
      auth_identity: "#09B9FF",
      access_control: "#3EFF00",
      data_protection: "#9E52FF",
      consent_preferences: "#FF4997",
      threats_vulns: "#FF723A",
      incidents_response: "#FFCB3A",
      privacy_rights_transparency: "#93ACCB"
    };
    // Цвета разделов B2B (второй уровень)
    const BRANCH_COLORS_B2B = {
      root: "#E8E8E8",
      visits: "#09B9FF",
      sales_eff: "#5661FF",
      act_section: "#9E52FF",
      eng_section: "#FF4997",
      ret_section: "#FF723A",
      mon_section: "#FFCB3A",
      exp_section: "#81FF3C",
      cs_section: "#23FFC8",
      rel_section: "#FF677B",
      sys_section: "#93ACCB"
    };
    // Папки иконок по разделам (rootTilesGrid). B2B: подготовить в ic_b2b/ файлы — VISITS.svg, SALES_EFF.svg, ACT.svg, ENG.svg, RET.svg, MON.svg, EXP.svg, CS.svg, REL.svg, SYS.svg
    const ICON_DIR_BY_PART = { b2c: "ic_b2c", b2b: "ic_b2b", support: "ic_support", qa: "ic_qa", a11y: "ic_acc", ai: "ic_ai", perf: "ic_perf", priv: "ic_priv", games: "ic_games" };
    const ICON_FILE_LOWER_PARTS = new Set(["a11y", "ai", "perf", "priv"]);
    function getBranchIconFileName(part, codeOrId){
      const raw = (codeOrId || "").toString().replace(/[^A-Za-z0-9_]/g, "_");
      return ICON_FILE_LOWER_PARTS.has(part) ? raw.toLowerCase() : raw.toUpperCase();
    }
    function getBranchIconSrc(part, codeOrId){
      const iconDir = ICON_DIR_BY_PART[part] || "ic_b2c";
      return iconDir + "/" + getBranchIconFileName(part, codeOrId) + ".svg";
    }
    function getBranchId(node){
      const path = getPath(node.id);
      return path.length > 1 ? path[1].id : "root";
    }
    function getBranchColor(node){
      return branchPaletteColor(state.part, getBranchId(node));
    }
    function branchPaletteColor(part, branchId){
      const palette = part === "b2b"
        ? BRANCH_COLORS_B2B
        : part === "a11y"
        ? BRANCH_COLORS_A11Y
        : part === "ai"
        ? BRANCH_COLORS_AI
        : part === "perf"
        ? BRANCH_COLORS_PERF
        : part === "priv"
        ? BRANCH_COLORS_PRIV
        : BRANCH_COLORS;
      return palette[branchId] || palette.root;
    }
    // metric-lab.js expects these globals
    window.getBranchIconSrc = getBranchIconSrc;
    window.branchPaletteColor = branchPaletteColor;
    function hexToRgba(hex, a){
      const m = hex.slice(1).match(/.{2}/g);
      if (!m) return `rgba(122,162,255,${a})`;
      const [r,g,b] = m.map(x => parseInt(x, 16));
      return `rgba(${r},${g},${b},${a})`;
    }

    function getNodeByCode(code){
      if (!code) return null;
      const c = String(code).trim().toLowerCase();
      const cSafe = c.replace(/[^a-z0-9_-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
      for (const node of state.flat){
        const nodeCode = (node.code || node.id || "").toString().toLowerCase();
        const nodeSafe = nodeCode.replace(/[^a-z0-9_-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
        if (nodeCode === c || nodeSafe === c || nodeSafe === cSafe || (node.id && node.id.toLowerCase() === c)) return node;
      }
      return null;
    }

    function renderMetricGraph(node){
      const parentId = state.parentById.get(node.id) ?? null;
      const parent = parentId ? state.nodeById.get(parentId) : null;
      const children = state.childrenById.get(node.id) || [];
      const childNodes = children.map(id => state.nodeById.get(id)).filter(Boolean);
      const relatedCodes = node.related || [];
      const relatedNodes = relatedCodes.map(getNodeByCode).filter(Boolean);
      const seen = new Set([node.id]);
      const others = [];
      if (parent && !seen.has(parent.id)){ seen.add(parent.id); others.push({ n: parent, role: "parent" }); }
      childNodes.forEach(n => { if (!seen.has(n.id)){ seen.add(n.id); others.push({ n: n, role: "child" }); } });
      relatedNodes.forEach(n => { if (!seen.has(n.id)){ seen.add(n.id); others.push({ n: n, role: "related" }); } });
      if (others.length === 0 && !parent && childNodes.length === 0) return "";

      if (node.id === "root" && childNodes.length > 0) {
        const tiles = childNodes.map(n => {
          const hex = getBranchColor(n);
          const iconSrc = getBranchIconSrc(state.part, n.code || n.id);
          return `<a href="#" class="rootTile" data-id="${n.id}" style="--tile-border:${hexToRgba(hex, 0.3)};--tile-inset:${hexToRgba(hex, 0.4)};--tile-inset-hover:${hexToRgba(hex, 0.5)};--tile-color:${hex};color:${hex};background:${hexToRgba(hex, 0.10)};--tile-bg-hover:${hexToRgba(hex, 0.28)}"><img class="rootTileIcon" src="${iconSrc}" alt="" width="24" height="24" /><span class="rootTileSpacer"></span><span class="rootTileName">${escapeHtml(n.name || n.id)}</span><span class="rootTileCode">${escapeHtml(n.code || n.id)}</span></a>`;
        });
        return `
        <div class="rootTilesGrid">${tiles.join("")}</div>
        `;
      }

      const isNarrowGraph = window.matchMedia("(max-width: 600px)").matches;
      const nodeW = isNarrowGraph ? 70 : 115;
      const padX = 12;
      const padY = 6;
      // Это меджстрочное в нодах:
      const lineHeight = 9;
      const charsPerLine = isNarrowGraph ? 18 : 26;

      function wrapLabel(text){
        const words = text.trim().split(/\s+/);
        const lines = [];
        let line = "";
        for (const word of words){
          const next = line ? line + " " + word : word;
          if (next.length <= charsPerLine){
            line = next;
          } else {
            if (line) lines.push(line);
            line = word.length <= charsPerLine ? word : word.slice(0, charsPerLine - 1) + "‑";
          }
        }
        if (line) lines.push(line);
        return lines.length ? lines : [""];
      }

      function nodeSize(n){
        const raw = (n.name || n.code || n.id).trim();
        const lines = wrapLabel(raw);
        const h = padY * 2 + lines.length * lineHeight;
        return { lines, w: nodeW, h };
      }

      let leftNodes, rightNodes;
      if (node.id === "root") {
        // Верхний уровень: только ноды второго уровня (как в treeScroll), пополам слева и справа
        const all = others.filter(x => x.role === "child").map(x => x.n);
        const half = Math.ceil(all.length / 2);
        leftNodes = all.slice(0, half);
        rightNodes = all.slice(half);
      } else {
        leftNodes = others.filter(x => x.role === "parent").map(x => x.n);
        rightNodes = [...others.filter(x => x.role === "child").map(x => x.n), ...others.filter(x => x.role === "related").map(x => x.n)];
      }

      const colLeft = isNarrowGraph ? 45 : 90;
      const colCenter = isNarrowGraph ? 135 : 270;
      const colRight = isNarrowGraph ? 225 : 450;
      const totalW = isNarrowGraph ? 270 : 540;
      // Между нод: вертикальный шаг между нодами (меньше — плотнее)
      const rowStep = isNarrowGraph ? 38 : 30;
      const totalH = Math.max(100, 40 + Math.max(leftNodes.length, rightNodes.length + 1) * rowStep);

      const positions = new Map();
      const nodeInfo = new Map();

      function placeNode(n, x, y){
        const { lines, w, h } = nodeSize(n);
        nodeInfo.set(n.id, { x, y, w, h, lines });
        positions.set(n.id, { x, y, w, h });
      }

      const cy = totalH / 2;
      placeNode(node, colCenter, cy);

      leftNodes.forEach((n, i) => {
        const y = leftNodes.length === 1 ? cy : 28 + (i / Math.max(1, leftNodes.length - 1)) * (totalH - 56);
        placeNode(n, colLeft, y);
      });

      rightNodes.forEach((n, i) => {
        const y = rightNodes.length === 1 ? cy : 28 + (i / Math.max(1, rightNodes.length - 1)) * (totalH - 56);
        placeNode(n, colRight, y);
      });

      const edges = [];
      if (parent) edges.push({ from: parent.id, to: node.id });
      leftNodes.forEach(n => edges.push({ from: node.id, to: n.id }));
      rightNodes.forEach(n => edges.push({ from: node.id, to: n.id }));

      const allNodes = [node, ...leftNodes, ...rightNodes];
      const lines = edges.map(e => {
        const a = nodeInfo.get(e.from);
        const b = nodeInfo.get(e.to);
        if (!a || !b) return "";
        const x1 = a.x + a.w / 2;
        const y1 = a.y;
        const x2 = b.x - b.w / 2;
        const y2 = b.y;
        return `<line class="graphLink" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
      }).join("");

      const parentIdForClass = parent ? parent.id : null;
      const activeBranchColor = getBranchColor(node);
      const nodeEls = allNodes.map(n => {
        const info = nodeInfo.get(n.id);
        if (!info) return "";
        const isActive = n.id === node.id;
        const isParent = n.id === parentIdForClass;
        const branchColor = getBranchColor(n);
        const rectStroke = isActive ? activeBranchColor : isParent ? hexToRgba(branchColor, 0.4) : branchColor;
        const fill = isActive ? rectStroke : isParent ? "rgba(13,13,13,.95)" : hexToRgba(branchColor, 0.12);
        const strokeWidth = isActive ? 2 : 1.5;
        const textFill = isActive ? "#000000" : hexToRgba(branchColor, 0.9);
        const classes = ["graphNode", isActive ? "active" : "", isParent ? "parent" : ""].filter(Boolean).join(" ");
        const { x, y, w, h, lines } = info;
        const rx = 8;
        const startY = -((lines.length - 1) * lineHeight) / 2;
        const tspans = lines.map((line, i) =>
          `<tspan x="0" dy="${i === 0 ? startY : lineHeight}" text-anchor="middle">${escapeHtml(line)}</tspan>`
        ).join("");
        const rectStyle = `stroke:${rectStroke};stroke-width:${strokeWidth};fill:${fill}` + (isActive ? `;filter:drop-shadow(0 0 16px ${hexToRgba(activeBranchColor, 0.9)})` : "");
        const textStyle = `fill:${textFill}` + (isActive ? ";font-weight:700" : "");
        return `<g class="${classes}" data-id="${n.id}" transform="translate(${x},${y})">
          <rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="${rx}" ry="${rx}" fill="#000000"/>
          <rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="${rx}" ry="${rx}" style="${rectStyle}"/>
          <text y="0" dy="0" style="${textStyle}">${tspans}</text>
        </g>`;
      }).join("");

      return `
        <div class="metricGraph">
          <h3>Связи метрик</h3>
          <svg class="metricGraphSvg" viewBox="0 0 ${totalW} ${totalH}" xmlns="http://www.w3.org/2000/svg">
            ${lines}
            ${nodeEls}
          </svg>
        </div>
      `;
    }

    function setActive(id){
      state.activeId = id;
      const node = state.nodeById.get(id);
      if (!node) return;

      // Ensure parents expanded so selection stays visible
      const path = getPath(id);
      for (const p of path){
        if ((p.children || []).length) state.expanded.add(p.id);
      }

      setActiveCode(node.code || node.id);

      // Обновить URL: /part/ или /part/slug/
      const part = state.part || "b2c";
      const slug = (node.id === "root" || node.id === METRIC_TREE.id) ? null : metricSlugOf(node);
      const nextUrl = partPath(part, slug) + (location.search || "");
      history.replaceState({ part, metric: node.id }, "", nextUrl);

      $detail.innerHTML = renderDetail(node);
      if (node.id === "root" || node.id === METRIC_TREE.id) $detail.classList.add("detailIsRoot");
      else $detail.classList.remove("detailIsRoot");

      // При каждом переходе к новой метрике скроллим карточку наверх
      if ($detail) {
        $detail.scrollTop = 0;
      }

      // Плавное появление графа метрик
      requestAnimationFrame(() => {
        const svg = $detail.querySelector(".metricGraphSvg");
        if (svg) {
          // сброс на 0 и следующая рамка для гарантированного старта анимации
          svg.style.opacity = "0";
          requestAnimationFrame(() => {
            svg.style.opacity = "1";
          });
        }
      });

      renderTree();

      if (window.matchMedia("(max-width: 980px)").matches) {
        // На мобильных дополнительно скроллим окно наверх
        try {
          window.scrollTo({ top: 0, left: 0, behavior: "auto" });
        } catch (_) {
          window.scrollTo(0, 0);
        }
        closeTreePopup();
      }
    }

    function resetSandboxEnterAnimation(){
      const panel = document.querySelector(".sandboxPanel");
      if (panel) panel.classList.remove("is-enter");
    }

    function playSandboxEnterAnimation(){
      const panel = document.querySelector(".sandboxPanel");
      if (!panel) return;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      panel.classList.remove("is-enter");
      if (reduceMotion) {
        panel.classList.add("is-enter");
        return;
      }
      void panel.offsetWidth;
      panel.classList.add("is-enter");
    }

    function syncFromHash(){
      const parsed = parsePath();
      let part = BOOT_PART || parsed.part;
      let metricId = BOOT_METRIC || parsed.metricId;
      const homeView = document.getElementById("homeView");

      if (PAGE_KIND === "home" || part === "home") {
        document.body.classList.add("is-home");
        document.body.classList.remove("is-sandbox", "is-lab");
        resetSandboxEnterAnimation();
        if (homeView) homeView.classList.add("is-visible");
        updateTabbarActive("home");
        return;
      }

      if (PAGE_KIND === "sandbox" || (part === "sandbox" && PAGE_KIND !== "lab" && parsed.kind === "sandbox")) {
        document.body.classList.remove("is-home");
        document.body.classList.add("is-sandbox");
        document.body.classList.remove("is-lab");
        if (homeView) homeView.classList.remove("is-visible");
        updateTabbarActive("sandbox");
        playSandboxEnterAnimation();
        return;
      }

      if (PAGE_KIND === "lab" || parsed.kind === "lab") {
        document.body.classList.remove("is-home");
        document.body.classList.add("is-sandbox", "is-lab");
        if (homeView) homeView.classList.remove("is-visible");
        updateTabbarActive("sandbox");
        return;
      }

      document.body.classList.remove("is-home");
      document.body.classList.remove("is-sandbox", "is-lab");
      resetSandboxEnterAnimation();
      if (homeView) homeView.classList.remove("is-visible");
      const validPart = PART_TREES[part] ? part : "b2c";
      applyPart(validPart);
      renderTree();
      const node = metricId ? (state.nodeById.get(metricId) || getNodeByCode(metricId)) : null;
      if (node) setActive(node.id);
      else setActive(METRIC_TREE.id);
    }

    // Home tiles: клик по всей плитке переходит в раздел (кроме клика по кнопке)
    document.addEventListener("click", (e) => {
      const tile = e.target.closest(".homeTile[data-href]");
      if (!tile) return;
      if (e.target.closest(".homeTileBtn")) return;
      const href = tile.getAttribute("data-href") || "";
      if (!href) return;
      // Пятая плитка (Google Form) открывает предупреждающий диалог reportDialog2
      if (href === REPORT_FORM_URL) {
        e.preventDefault();
        openReportDialog2();
        return;
      }
      if (/^https?:\/\//i.test(href)) {
        window.open(href, "_blank", "noopener,noreferrer");
        return;
      }
      if (href.startsWith("/") || href.startsWith(BASE) || href.startsWith(location.origin)) {
        location.href = href;
        return;
      }
      const hash = href.replace(/^#/, "");
      if (hash === "sandbox") { location.href = absPath("sandbox"); return; }
      if (hash === "home") { location.href = absPath(""); return; }
      if (hash) { location.href = absPath(hash); }
    });

    // Home tiles: 3D наклон в зависимости от позиции курсора (только >980px)
    (function initHomeTileTilt(){
      const mediaQuery = window.matchMedia("(min-width: 981px)");
      const tiles = Array.from(document.querySelectorAll(".homeTile"));
      if (!tiles.length) return;

      const MAX_ROTATE_X = 8; // вверх/вниз
      const MAX_ROTATE_Y = 10; // влево/вправо
      const PERSPECTIVE = 1100;
      const rectCache = new WeakMap();
      const rafPending = new WeakMap();

      function cacheTileRect(tile){
        // Снимаем transform, чтобы Safari не отдавал «плавающий» bounds повёрнутого элемента
        const prev = tile.style.transform;
        tile.style.transform = "none";
        const rect = tile.getBoundingClientRect();
        tile.style.transform = prev;
        rectCache.set(tile, {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height
        });
      }

      function applyTilt(tile, clientX, clientY){
        const rect = rectCache.get(tile);
        if (!rect || !rect.width || !rect.height) return;

        const x = (clientX - rect.left) / rect.width;
        const y = (clientY - rect.top) / rect.height;
        const rotateY = (0.5 - x) * 2 * MAX_ROTATE_Y;
        const rotateX = (y - 0.5) * 2 * MAX_ROTATE_X;

        tile.style.transform =
          "perspective(" + PERSPECTIVE + "px) " +
          "translate3d(0, -6px, 0) scale(1.04) rotateX(" +
          rotateX.toFixed(2) +
          "deg) rotateY(" +
          rotateY.toFixed(2) +
          "deg)";

        tile.style.setProperty("--spot-x", (clientX - rect.left) + "px");
        tile.style.setProperty("--spot-y", (clientY - rect.top) + "px");
        tile.classList.add("has-spotlight");
      }

      function handleEnter(event){
        if (!mediaQuery.matches) return;
        const tile = event.currentTarget;
        cacheTileRect(tile);
        tile.classList.add("is-tilting");
      }

      function handleMove(event){
        if (!mediaQuery.matches) return;
        const tile = event.currentTarget;
        if (!rectCache.has(tile)) cacheTileRect(tile);
        const clientX = event.clientX;
        const clientY = event.clientY;
        if (rafPending.get(tile)) return;
        rafPending.set(tile, true);
        requestAnimationFrame(() => {
          rafPending.set(tile, false);
          applyTilt(tile, clientX, clientY);
        });
      }

      function resetTile(tile){
        rafPending.set(tile, false);
        tile.classList.remove("is-tilting", "has-spotlight");
        tile.style.transform = "";
        tile.style.removeProperty("--spot-x");
        tile.style.removeProperty("--spot-y");
        rectCache.delete(tile);
      }

      tiles.forEach((tile) => {
        tile.addEventListener("mouseenter", handleEnter);
        tile.addEventListener("mousemove", handleMove);
        tile.addEventListener("mouseleave", () => resetTile(tile));
      });

      window.addEventListener("scroll", () => {
        tiles.forEach((tile) => {
          if (tile.classList.contains("is-tilting")) cacheTileRect(tile);
        });
      }, { passive: true });

      if (typeof mediaQuery.addEventListener === "function") {
        mediaQuery.addEventListener("change", (e) => {
          if (!e.matches) {
            tiles.forEach(resetTile);
          }
        });
      }
    })();

    function renderDetail(node){
      const path = getPath(node.id);
      const graphHtml = renderMetricGraph(node);

      const crumbHome = `<a href="${absPath("")}" class="crumbsHome" title="Home" aria-label="На главную"><img src="ico_home.svg" alt="" height="12" /></a>`;
      const crumbPath = path.map(p => {
        const hex = getBranchColor(p);
        return `<a href="#" data-jump="${p.id}" style="color:${hex};border-color:${hex}">${escapeHtml(p.code || p.id)}</a>`;
      }).join('<span class="crumbsSep" aria-hidden="true">→</span>');
      const crumbLinks = crumbPath ? crumbHome + '<span class="crumbsSep" aria-hidden="true">→</span>' + crumbPath : crumbHome;
      const crumbs = `
        <div class="crumbs">
          <div class="crumbsLinks">${crumbLinks}</div>
          <div class="crumbsRight">
            <a
              href="https://www.linkedin.com/in/vladimir-sidorkin/"
              class="crumbsAuthor"
              target="_blank"
              rel="noopener noreferrer"
            >
            <img src="ico_li.png" alt="" />
              Vladimir Sidorkin ©
              
            </a>
            <a href="https://t.me/boxypix" target="_blank" class="crumbsReportBtn" aria-label="Нашел ошибку"><img src="ico_alert.svg" alt="" width="12" height="12" /></a>
          </div>
        </div>
      `;

      const tagHex = getBranchColor(node);
      const tags = (node.tags || []).length
        ? `<div class="footerNote">Теги: <span style="color:${tagHex}">${(node.tags || []).map(escapeHtml).join(", ")}</span></div>`
        : "";

      const formula = node.formula
        ? `<div class="box"><h3>Формула</h3><div class="p" style="margin:0;font-family:var(--mono)">${escapeHtml(node.formula)}</div></div>`
        : "";

      const improve = (node.howImprove || []).length
        ? `<ul>${node.howImprove.map(x => `<li>${escapeHtml(x)}</li>`).join("")}</ul>`
        : `<div class="muted">—</div>`;

      const pitfalls = (node.pitfalls || []).length
        ? `<ul>${node.pitfalls.map(x => `<li>${escapeHtml(x)}</li>`).join("")}</ul>`
        : `<div class="muted">—</div>`;

      const related = (node.related || []).length
        ? `<div class="relatedLinks">${(node.related || []).map(code => {
            const safe = escapeHtml(code);
            return `<a href="#" data-related="${safe}">${safe}</a>`;
          }).join(", ")}</div>`
        : `<div class="muted">—</div>`;

      const body = `
        ${crumbs}
        ${graphHtml}

        <h2 class="h2">${escapeHtml(node.name)}</h2>
        <p class="p muted">${escapeHtml(node.short || "")}</p>
        <button type="button" class="copyMetricUrlBtn"><img src="ico_link.svg" alt="" onerror="this.style.display='none'"/>Скопировать ссылку на метрику</button>

        <div class="grid">
          <div class="box">
            <h3>Важность</h3>
            <p class="p" style="margin:0">${escapeHtml(node.why || "—")}</p>
          </div>
          ${formula || `<div class="box"><h3>Формула</h3><div class="muted">—</div></div>`}
        </div>

        <div class="grid" style="margin-top:10px">
          <div class="box">
            <h3>Как улучшать</h3>
            ${improve}
          </div>
          <div class="box">
            <h3>Ловушки</h3>
            ${pitfalls}
          </div>
        </div>

        <div class="box" style="margin-top:10px">
          <h3>Связанные метрики</h3>
          ${related}
        </div>

        ${tags}

        <div class="authorBlock">
          <div class="authorBlockLeft">
            <div class="authorBlockAvatarWrap">
              <img class="authorBlockAvatar" src="megif2.gif" alt="" width="70" height="70" />
              <img class="authorBlockOnline" src="ico_online.svg" alt="" width="8" height="8" />
            </div>
            <div class="authorBlockContent">
              <h3 class="authorBlockTitle">Привет! В поиске новой продуктовой роли</h3>
              <p class="authorBlockText">Я Вова, автор базы и продуктовый дизайнер. Проектирую интерфейсы, пользовательские сценарии и системные решения для digital-продуктов. Открыт к новым возможностям и сотрудничеству.</p>
            </div>
          </div>
          <a href="https://sidorkin.space/" target="_blank" rel="noopener noreferrer" class="authorBlockBtn">Проекты + Связаться</a>
        </div>
      `;

      // wire breadcrumbs, graph nodes и связанные метрики
      setTimeout(() => {
        $detail.querySelectorAll("[data-jump]").forEach(a => {
          a.addEventListener("click", (e) => {
            e.preventDefault();
            setActive(a.getAttribute("data-jump"));
          });
        });
        const copyUrlBtn = $detail.querySelector(".copyMetricUrlBtn");
        if (copyUrlBtn) {
          copyUrlBtn.addEventListener("click", () => {
            const url = window.location.href;
            navigator.clipboard.writeText(url).then(() => {
              const toast = document.getElementById("copyToast");
              if (toast) {
                toast.classList.add("is-visible");
                setTimeout(() => toast.classList.remove("is-visible"), 2000);
              }
            }).catch(() => {});
          });
        }
        $detail.querySelectorAll(".graphNode[data-id]").forEach(el => {
          el.addEventListener("click", () => setActive(el.getAttribute("data-id")));
        });
        $detail.querySelectorAll(".rootTile[data-id]").forEach(el => {
          el.addEventListener("click", (e) => {
            e.preventDefault();
            setActive(el.getAttribute("data-id"));
          });
        });
        $detail.querySelectorAll("[data-related]").forEach(a => {
          a.addEventListener("click", (e) => {
            e.preventDefault();
            const code = a.getAttribute("data-related");
            const target = getNodeByCode(code);
            if (target) setActive(target.id);
          });
        });
      }, 0);

      return body;
    }

    function escapeHtml(str){
      return encodeHtml(str);
    }

    // Search
    let t = null;
    if ($q) $q.addEventListener("input", () => {
      clearTimeout(t);
      t = setTimeout(() => {
        state.lastQuery = $q.value;
        renderTree();
      }, 80);
    });

    const expandAllBtn = document.getElementById("expandAll");
    const collapseAllBtn = document.getElementById("collapseAll");
    if (expandAllBtn) expandAllBtn.addEventListener("click", expandAll);
    if (collapseAllBtn) collapseAllBtn.addEventListener("click", collapseAll);

    const welcomeOverlay = document.getElementById("welcomeOverlay");
    const WELCOME_SEEN_KEY = "treemWelcomeSeen_v3";
    if (localStorage.getItem(WELCOME_SEEN_KEY) && welcomeOverlay) {
      welcomeOverlay.classList.add("is-hidden");
    }
    const welcomeBtnEl = document.getElementById("welcomeBtn");
    if (welcomeBtnEl) welcomeBtnEl.addEventListener("click", () => {
      try { localStorage.setItem(WELCOME_SEEN_KEY, "1"); } catch (_) {}
      if (welcomeOverlay) welcomeOverlay.classList.add("is-hidden");
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "i" || e.key === "I") {
        const active = document.activeElement;
        if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA")) return;
        if (welcomeOverlay) welcomeOverlay.classList.remove("is-hidden");
      }
    });

    window.addEventListener("popstate", syncFromHash);

    // Body padding-top: 110px for screens <= 980px
    (function initBodyPaddingResponsive(){
      const mq = window.matchMedia("(max-width: 980px)");
      function applyPadding(){
        const bodyEl = document.querySelector("body");
        if (!bodyEl) return;
        if (mq.matches) {
          bodyEl.style.paddingTop = "110px";
        } else {
          bodyEl.style.paddingTop = "";
        }
      }
      applyPadding();
      if (typeof mq.addEventListener === "function") {
        mq.addEventListener("change", applyPadding);
      } else {
        window.addEventListener("resize", applyPadding);
      }
    })();

    // Home tiles: switch images to *_m.png on very small screens (<= 440px)
    (function initHomeTileImagesResponsive(){
      const mq = window.matchMedia("(max-width: 440px)");
      const imgs = Array.from(document.querySelectorAll(".homeTileImg"));
      if (!imgs.length) return;

      imgs.forEach((img) => {
        if (!img.dataset.srcOriginal) {
          const orig = img.getAttribute("src") || "";
          img.dataset.srcOriginal = orig;
          img.dataset.srcMobile = orig.replace(/(\.[a-zA-Z0-9]+)$/, "_m$1");
        }
      });

      function applySwap(){
        imgs.forEach((img) => {
          const orig = img.dataset.srcOriginal;
          const mob = img.dataset.srcMobile;
          if (!orig || !mob) return;
          img.src = mq.matches ? mob : orig;
        });
      }

      applySwap();

      if (typeof mq.addEventListener === "function") {
        mq.addEventListener("change", applySwap);
      } else {
        window.addEventListener("resize", applySwap);
      }
    })();

    try {
      if (!PART_TREES.b2c) {
        throw new Error("Данные разделов не загружены. Проверьте подключение t_b2c.js и др.");
      }

      METRIC_TREE = getTreeForPart(BOOT_PART && PART_TREES[BOOT_PART] ? BOOT_PART : "b2c");
      const problems = validateTree(METRIC_TREE);
      if (problems.length) {
        throw new Error(`Некорректная структура: ${problems[0]}`);
      }

      // Init: path / boot → нужный раздел и метрика
      syncFromHash();
    } catch (err) {
      if (PAGE_KIND === "tree") {
        renderFatal(err && err.message ? err.message : String(err));
      }
      console.error(err);
    }

    // При переходе через 600px перерисовываем граф (narrow/wide layout)
    window.matchMedia("(max-width: 600px)").addEventListener("change", () => {
      if (state.activeId) setActive(state.activeId);
    });
    window.matchMedia("(max-width: 980px)").addEventListener("change", hideGraphTooltip);

    // При каждой загрузке на экранах ≤600: через 1с горизонтально «дёргаем» tabbarTabs
    (function nudgeTabbarTabsOnce(){
      if (!window.matchMedia("(max-width: 600px)").matches) return;
      const tabs = document.querySelector(".tabbarTabs");
      if (!tabs || tabs.scrollWidth <= tabs.clientWidth + 4) return;

      setTimeout(() => {
        if (!window.matchMedia("(max-width: 600px)").matches) return;
        const dist = Math.min(48, Math.max(28, tabs.scrollWidth - tabs.clientWidth));
        tabs.scrollTo({ left: dist, behavior: "smooth" });
        setTimeout(() => {
          tabs.scrollTo({ left: 0, behavior: "smooth" });
        }, 320);
      }, 1000);
    })();


})();
