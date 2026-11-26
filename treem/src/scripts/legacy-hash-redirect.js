
(function () {
  var raw = (location.hash || "").replace(/^#/, "").trim();
  if (!raw) return;
  var base = (document.documentElement.getAttribute("data-base") || "/treem/").replace(/\/?$/, "/");
  function go(path) {
    var url = base + String(path).replace(/^\//, "");
    if (!url.endsWith("/")) url += "/";
    location.replace(url + location.search);
  }
  if (raw === "home") return go("");
  if (raw === "sandbox") return go("sandbox");
  if (raw === "sandbox_t") return go("sandbox/formulas");
  var idx = raw.indexOf("_");
  if (idx < 0) {
    // #b2c / #qa / ...
    return go(raw);
  }
  var part = raw.slice(0, idx);
  var metric = raw.slice(idx + 1)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  if (part === "sandbox") {
    // sandbox_* legacy → lab tools
    if (metric === "t") return go("sandbox/formulas");
    return go("sandbox");
  }
  go(part + "/" + metric);
})();
