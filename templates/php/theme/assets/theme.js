(function () {
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
  }
  function getStored() {
    try { return localStorage.getItem("theme"); } catch (_) { return null; }
  }
  function setStored(t) {
    try { localStorage.setItem("theme", t); } catch (_) {}
  }

  var stored = getStored();
  if (stored === "light" || stored === "dark") applyTheme(stored);

  document.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest("[data-theme-toggle]") : null;
    if (!btn) return;

    var cur = document.documentElement.getAttribute("data-theme") || "dark";
    var next = cur === "dark" ? "light" : "dark";
    applyTheme(next);
    setStored(next);
  });
})();
