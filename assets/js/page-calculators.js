/* Phoenix interactive calculator layer v1 - deterministic, client-side, no deps.
   Reads /assets/data/calculators.json (emitted from the article's own stated
   formula and constants) and mounts a live calculator panel. */
(function () {
  "use strict";
  var base = (document.body && document.body.getAttribute("data-site-baseurl")) ||
    document.documentElement.getAttribute("data-site-baseurl") || "";
  if (base === "/") base = "";
  var DATA = base + "/assets/data/";

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function fmt(n, d) {
    if (!isFinite(n)) return "—";
    var s = n.toFixed(d == null ? 2 : d);
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  var CSS = [
    ".pxc-panel{border:1px solid var(--border,var(--card-border,#d0d7de));border-radius:10px;padding:1rem 1.1rem;margin:1.6rem 0;background:var(--surface,var(--card-bg,#fff));color:var(--text,inherit)}",
    ".pxc-kicker{font-size:.75rem;letter-spacing:.08em;text-transform:uppercase;color:var(--muted,#6b7280);margin-bottom:.35rem}",
    ".pxc-panel h2{margin:0 0 .4rem;font-size:1.05rem;line-height:1.3}",
    ".pxc-muted{color:var(--muted,#6b7280);font-size:.9rem}",
    ".pxc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:.75rem;margin:.8rem 0}",
    ".pxc-field{display:flex;flex-direction:column;gap:.25rem;font-size:.85rem}",
    ".pxc-field label{color:var(--muted,#6b7280)}",
    ".pxc-field input[type=range]{width:100%;min-height:24px}",
    ".pxc-field input[type=number]{font:inherit;padding:.3rem .45rem;border-radius:6px;border:1px solid var(--border,#d0d7de);background:transparent;color:inherit;width:100%;min-height:24px}",
    ".pxc-out{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.75rem;margin:.8rem 0}",
    ".pxc-stat{border:1px solid var(--border,#d0d7de);border-radius:8px;padding:.6rem .7rem;background:var(--surface-alt,transparent)}",
    ".pxc-stat b{display:block;font-size:1.4rem;line-height:1.15}",
    ".pxc-stat span{font-size:.78rem;color:var(--muted,#6b7280)}",
    ".pxc-presets{display:flex;flex-wrap:wrap;gap:.4rem;margin:.4rem 0 .2rem}",
    ".pxc-presets button{font:inherit;font-size:.78rem;padding:.25rem .6rem;min-height:24px;border-radius:999px;border:1px solid var(--border,#d0d7de);background:transparent;color:inherit;cursor:pointer}",
    ".pxc-bar{height:14px;border-radius:7px;overflow:hidden;background:var(--border,#e8e8e8);display:flex;margin:.5rem 0 .3rem}",
    ".pxc-bar i{display:block;height:100%}",
    ".pxc-note{font-size:.8rem;color:var(--muted,#6b7280);margin-top:.4rem}",
    "@media (max-width:640px){.pxc-panel{padding:.8rem}.pxc-stat b{font-size:1.2rem}}"
  ].join("\n");

  function injectCSS() {
    if (document.getElementById("pxc-style")) return;
    var s = el("style"); s.id = "pxc-style"; s.textContent = CSS;
    document.head.appendChild(s);
  }

  function panelHead(spec, fallbackId, fallbackTitle) {
    var panel = el("section", "pxc-panel"); panel.id = "calculator-" + (spec.id || fallbackId);
    panel.appendChild(el("div", "pxc-kicker", spec.kicker || "Calculator"));
    panel.appendChild(el("h2", null, spec.title || fallbackTitle));
    if (spec.description) panel.appendChild(el("p", "pxc-muted", spec.description));
    return panel;
  }

  function mkField(spec, state, grid, render, label, key, min, max, step, unit) {
    var wrap = el("div", "pxc-field");
    var lab = el("label", null, label + (unit ? " (" + unit + ")" : ""));
    lab.setAttribute("for", "pxc-" + spec.id + "-" + key);
    wrap.appendChild(lab);
    var range = el("input"); range.type = "range"; range.min = min; range.max = max; range.step = step;
    range.id = "pxc-" + spec.id + "-" + key; range.value = state[key];
    var num = el("input"); num.type = "number"; num.min = min; num.max = max; num.step = step;
    num.value = state[key]; num.setAttribute("aria-label", label + " numeric");
    function clamp(v) { return Math.max(min, Math.min(max, v)); }
    range.addEventListener("input", function () { state[key] = clamp(parseFloat(range.value)); num.value = state[key]; render(); });
    num.addEventListener("input", function () { var v = parseFloat(num.value); if (isFinite(v)) { state[key] = v; range.value = v; render(); } });
    num.addEventListener("change", function () {
      var v = parseFloat(num.value);
      if (!isFinite(v)) v = state[key];
      v = clamp(v); state[key] = v; num.value = v; range.value = v; render();
    });
    wrap.appendChild(range); wrap.appendChild(num);
    grid.appendChild(wrap);
    return { range: range, num: num };
  }

  function mkStat(label) {
    var d = el("div", "pxc-stat"), b = el("b"), s = el("span", null, label);
    d.appendChild(b); d.appendChild(s);
    return { d: d, b: b };
  }

  function mkBar() {
    var b = el("div", "pxc-bar"); b.setAttribute("role", "img");
    var a = el("i"); a.style.background = "#2f6feb";
    var c = el("i"); c.style.background = "#8c959f";
    b.appendChild(a); b.appendChild(c);
    return { b: b, a: a, c: c };
  }

  function addPresets(spec, panel, state, fields, render) {
    if (!spec.presets || !spec.presets.length) return;
    var box = el("div", "pxc-presets");
    spec.presets.forEach(function (p) {
      var btn = el("button", null, p.label);
      btn.type = "button";
      btn.addEventListener("click", function () {
        Object.keys(p).forEach(function (k) {
          if (k !== "label" && fields[k]) {
            state[k] = p[k];
            fields[k].range.value = p[k];
            fields[k].num.value = p[k];
          }
        });
        render();
      });
      box.appendChild(btn);
    });
    panel.appendChild(box);
  }

  function rocketCalculator(spec) {
    if (!spec || !spec.defaults || !isFinite(spec.defaults.dv) || !isFinite(spec.defaults.isp)) return null;
    var panel = panelHead(spec, "rocket", "Rocket equation calculator");
    var g0 = spec.g0 || 9.80665;
    var state = { dv: Number(spec.defaults.dv), isp: Number(spec.defaults.isp) };

    var grid = el("div", "pxc-grid");
    var fields = {
      dv: mkField(spec, state, grid, render, "Delta-v", "dv", 0.5, 30, 0.1, "km/s"),
      isp: mkField(spec, state, grid, render, "Specific impulse (Isp)", "isp", 100, 5000, 10, "s")
    };
    panel.appendChild(grid);

    var out = el("div", "pxc-out");
    var ex = mkStat("Exhaust velocity (km/s)"), ra = mkStat("Required mass ratio m0/mf"), pr = mkStat("Propellant fraction");
    out.appendChild(ex.d); out.appendChild(ra.d); out.appendChild(pr.d);
    panel.appendChild(out);

    var bar = mkBar();
    panel.appendChild(bar.b);
    addPresets(spec, panel, state, fields, render);
    panel.appendChild(el("p", "pxc-note", spec.note || ""));

    function render() {
      var ve = state.isp * g0 / 1000;            // km/s
      var ratio = Math.exp(state.dv / ve);        // m0/mf
      var propFrac = 1 - 1 / ratio;               // propellant share of initial mass
      ex.b.textContent = fmt(ve, 2);
      ra.b.textContent = fmt(ratio, 2);
      pr.b.textContent = fmt(propFrac * 100, 1) + "%";
      bar.a.style.width = (propFrac * 100).toFixed(1) + "%";
      bar.c.style.width = (100 - propFrac * 100).toFixed(1) + "%";
      bar.b.setAttribute("aria-label", "Propellant " + fmt(propFrac * 100, 1) + " percent, dry mass " + fmt((1 - propFrac) * 100, 1) + " percent");
    }
    render();
    return panel;
  }

  function paybackCalculator(spec) {
    if (!spec || !spec.defaults || !isFinite(spec.defaults.upfront) || !isFinite(spec.defaults.annual)) return null;
    var panel = panelHead(spec, "payback", "Payback calculator");
    var cur = spec.currency || "£";
    var state = {
      upfront: Number(spec.defaults.upfront),
      annual: Number(spec.defaults.annual),
      horizon: Number(spec.defaults.horizon) || 10
    };

    var grid = el("div", "pxc-grid");
    var fields = {
      upfront: mkField(spec, state, grid, render, "Net upfront cost", "upfront", 1000, 30000, 100, cur),
      annual: mkField(spec, state, grid, render, "Annual net benefit", "annual", 0, 3000, 10, cur + " per year"),
      horizon: mkField(spec, state, grid, render, "Horizon", "horizon", 1, 25, 1, "years")
    };
    panel.appendChild(grid);

    var out = el("div", "pxc-out");
    var pay = mkStat("Simple payback"), net = mkStat("Net position at horizon"), rec = mkStat("Capital recovered by horizon");
    out.appendChild(pay.d); out.appendChild(net.d); out.appendChild(rec.d);
    panel.appendChild(out);

    var bar = mkBar();
    panel.appendChild(bar.b);
    addPresets(spec, panel, state, fields, render);
    panel.appendChild(el("p", "pxc-note", spec.note || ""));

    function render() {
      var years = state.annual > 0 ? state.upfront / state.annual : Infinity;
      var netNow = state.annual * state.horizon - state.upfront;
      var recovered = state.upfront > 0 ? Math.min(1, (state.annual * state.horizon) / state.upfront) : 0;
      pay.b.textContent = isFinite(years) ? fmt(years, 1) + " yrs" : "—";
      net.b.textContent = (netNow < 0 ? "−" : "+") + cur + fmt(Math.abs(netNow), 0);
      rec.b.textContent = fmt(recovered * 100, 0) + "%";
      bar.a.style.width = (recovered * 100).toFixed(1) + "%";
      bar.c.style.width = (100 - recovered * 100).toFixed(1) + "%";
      bar.b.setAttribute("aria-label", "Capital recovered by year " + state.horizon + ": " + fmt(recovered * 100, 0) + " percent");
    }
    render();
    return panel;
  }

  function mount() {
    injectCSS();
    var article = document.querySelector("article.article-body");
    if (!article) return;
    var path = location.pathname.replace(/\/index\.html$/, "/");
    if (path.charAt(path.length - 1) !== "/") path += "/";
    if (base && path.indexOf(base) === 0) path = path.slice(base.length) || "/";

    fetch(DATA + "calculators.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (specs) {
      if (!specs || !specs.length) return;
      var anchor = article.querySelector(":scope > h2#endnotes");
      if (!anchor) {
        var cand = article.querySelector("h2");
        if (cand && cand.parentNode === article) anchor = cand;
      }
      specs.filter(function (s) { return s.page === path; }).forEach(function (spec) {
        var node = spec.kind === "payback" ? paybackCalculator(spec) : rocketCalculator(spec);
        if (!node) return;
        if (anchor) article.insertBefore(node, anchor); else article.appendChild(node);
      });
    }).catch(function () { /* calculator layer is optional */ });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
