/* Phoenix interactive reader layer v1 - deterministic, no inference, no external deps.
   Reads /assets/data/{knowledge,timeline,graph}.json and enhances the page. */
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
  function fetchJSON(name) {
    return fetch(DATA + name).then(function (r) {
      if (!r.ok) throw new Error(name + " " + r.status);
      return r.json();
    });
  }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

  var CSS = [
    ".pxi-panel{border:1px solid var(--border,var(--card-border,#d0d7de));border-radius:10px;padding:1rem 1.1rem;margin:1.6rem 0;background:var(--surface,var(--card-bg,#fff));color:var(--text,inherit)}",
    ".pxi-panel h2,.pxi-panel h3{margin:0 0 .5rem;font-size:1.05rem;line-height:1.3;color:var(--text,inherit)}",
    ".pxi-kicker{font-size:.75rem;letter-spacing:.08em;text-transform:uppercase;color:var(--muted,#6b7280);margin-bottom:.35rem}",
    ".pxi-muted{color:var(--muted,#6b7280);font-size:.9rem}",
    ".pxi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.75rem;margin:.8rem 0}",
    ".pxi-stat{border:1px solid var(--border,var(--card-border,#d0d7de));border-radius:8px;padding:.6rem .7rem;background:var(--surface-alt,transparent)}",
    ".pxi-stat b{display:block;font-size:1.5rem;line-height:1.1;color:var(--text,inherit)}",
    ".pxi-stat span{font-size:.8rem;color:var(--muted,#6b7280)}",
    ".pxi-bar{display:flex;height:14px;border-radius:7px;overflow:hidden;margin:.4rem 0 .2rem;background:var(--border,#e8e8e8)}",
    ".pxi-bar i{display:block;height:100%}",
    ".pxi-legend{display:flex;flex-wrap:wrap;gap:.6rem;font-size:.8rem;color:var(--muted,#6b7280);margin:.2rem 0 .8rem}",
    ".pxi-legend span{display:inline-flex;align-items:center;gap:.3rem}",
    ".pxi-dot{width:10px;height:10px;border-radius:50%;display:inline-block}",
    ".pxi-tl{list-style:none;margin:.6rem 0 0;padding:0;position:relative}",
    ".pxi-tl:before{content:'';position:absolute;left:7px;top:4px;bottom:4px;width:2px;background:var(--border,#d0d7de)}",
    ".pxi-tl li{position:relative;padding:0 0 .85rem 26px}",
    ".pxi-tl li:before{content:'';position:absolute;left:2px;top:.35rem;width:12px;height:12px;border-radius:50%;background:var(--accent,#2f6feb);border:2px solid var(--surface,#fff)}",
    ".pxi-tl .pxi-year{font-weight:700;font-size:.85rem;margin-right:.4rem;color:var(--text,inherit)}",
    ".pxi-tl p{margin:.15rem 0 0;font-size:.9rem;line-height:1.45;color:var(--text,inherit)}",
    ".pxi-tl a{font-size:.78rem;color:var(--accent,#2f6feb)}",
    ".pxi-filter{display:flex;flex-wrap:wrap;gap:.4rem;margin:.5rem 0 .7rem}",
    ".pxi-filter button{font:inherit;font-size:.8rem;padding:.25rem .6rem;border-radius:999px;border:1px solid var(--border,#d0d7de);background:transparent;color:var(--text,inherit);cursor:pointer}",
    ".pxi-filter button[aria-pressed=true]{background:var(--accent,#2f6feb);border-color:var(--accent,#2f6feb);color:var(--on-accent,#fff)}",
    ".pxi-claims{list-style:none;margin:.4rem 0 0;padding:0}",
    ".pxi-claims li{border-left:3px solid var(--border,#d0d7de);padding:.35rem .6rem;margin-bottom:.5rem;font-size:.9rem;line-height:1.45;color:var(--text,inherit)}",
    ".pxi-claims li[data-m=reported_fact]{border-left-color:#1a7f37}",
    ".pxi-claims li[data-m=inference]{border-left-color:#9a6700}",
    ".pxi-claims li[data-m=disputed]{border-left-color:#cf222e}",
    ".pxi-claims li[data-m=speculation]{border-left-color:#8250df}",
    ".pxi-badge{display:inline-block;font-size:.75rem;letter-spacing:.04em;text-transform:uppercase;padding:.05rem .4rem;border-radius:4px;margin-right:.4rem;border:1px solid currentColor}",
    // Badge ink comes from these rules, not an inline style: each colour holds
    // >=4.5:1 on the light surface, and the dark-theme pair holds the same on
    // the dark panel surface (the inline mid-tones failed color-contrast).
    ".pxi-badge[data-m=reported_fact]{color:#116329}",
    ".pxi-badge[data-m=inference]{color:#7a4d00}",
    ".pxi-badge[data-m=disputed]{color:#a40e26}",
    ".pxi-badge[data-m=speculation]{color:#6639ba}",
    ".pxi-badge[data-m=statement]{color:#57606a}",
    ":root[data-theme=dark] .pxi-badge[data-m=reported_fact]{color:#56d364}",
    ":root[data-theme=dark] .pxi-badge[data-m=inference]{color:#e3b341}",
    ":root[data-theme=dark] .pxi-badge[data-m=disputed]{color:#ff7b72}",
    ":root[data-theme=dark] .pxi-badge[data-m=speculation]{color:#d2a8ff}",
    ":root[data-theme=dark] .pxi-badge[data-m=statement]{color:#b1bac4}",
    ".pxi-src{font-size:.78rem;margin-top:.2rem}",
    // 24px minimum target (WCAG 2.5.8): the source links sat ~18px tall.
    ".pxi-src a{display:inline-block;word-break:break-all;color:var(--accent,#2f6feb);min-height:24px;line-height:1.5;padding:.15rem .3rem}",
    ".pxi-graph{width:100%;height:auto;max-height:420px;display:block}",
    ".pxi-graph text{font-size:12px;fill:var(--text,currentColor)}",
    ".pxi-graph a{cursor:pointer}",
    "@media (max-width:640px){.pxi-panel{padding:.8rem}.pxi-stat b{font-size:1.25rem}}"
  ].join("\n");
  function injectCSS() {
    if (document.getElementById("pxi-style")) return;
    var s = el("style"); s.id = "pxi-style"; s.textContent = CSS;
    document.head.appendChild(s);
  }

  // Swatch fills for the distribution bar segments only; badge ink is set by
  // the data-m CSS rules above so it meets contrast in both themes.
  var MODALITY_COLORS = {
    reported_fact: "#1a7f37", inference: "#9a6700", disputed: "#cf222e",
    speculation: "#8250df", statement: "#8c959f"
  };
  var MODALITY_LABELS = {
    reported_fact: "Reported fact", inference: "Inference", disputed: "Disputed",
    speculation: "Speculation", statement: "Statement"
  };

  function evidencePanel(page, knowledge) {
    var counts = page.modality_counts || {};
    var total = 0; Object.keys(counts).forEach(function (k) { total += counts[k]; });
    if (!total) return null;
    var panel = el("section", "pxi-panel"); panel.id = "evidence-profile";
    panel.appendChild(el("div", "pxi-kicker", "Evidence profile"));
    panel.appendChild(el("h2", null, "How this page frames its claims"));
    panel.appendChild(el("p", "pxi-muted",
      "Every sentence in the article body is classified by its wording. Counts are deterministic and computed from the text itself."));
    var grid = el("div", "pxi-grid");
    [["Words", fmt(page.word_count)], ["Cited claims", fmt(page.citation_count)],
     ["Unique sources", fmt(page.unique_sources)], ["Sections", fmt(page.section_count)]]
      .forEach(function (kv) {
        var s = el("div", "pxi-stat"); s.appendChild(el("b", null, kv[1]));
        s.appendChild(el("span", null, kv[0])); grid.appendChild(s);
      });
    panel.appendChild(grid);
    var bar = el("div", "pxi-bar"); bar.setAttribute("role", "img");
    bar.setAttribute("aria-label", "Claim modality distribution");
    var legend = el("div", "pxi-legend");
    ["reported_fact", "inference", "disputed", "speculation", "statement"].forEach(function (m) {
      var n = counts[m] || 0; if (!n) return;
      var seg = el("i"); seg.style.width = (100 * n / total) + "%";
      seg.style.background = MODALITY_COLORS[m]; seg.title = MODALITY_LABELS[m] + ": " + n;
      bar.appendChild(seg);
      var lg = el("span"); var dot = el("i", "pxi-dot"); dot.style.background = MODALITY_COLORS[m];
      lg.appendChild(dot); lg.appendChild(document.createTextNode(MODALITY_LABELS[m] + " " + n));
      legend.appendChild(lg);
    });
    panel.appendChild(bar); panel.appendChild(legend);
    return panel;
  }

  function claimsPanel(page, knowledge) {
    var claims = (knowledge.claims || []).filter(function (c) { return c.page === page.url; });
    if (!claims.length) return null;
    var panel = el("section", "pxi-panel"); panel.id = "cited-claims";
    panel.appendChild(el("div", "pxi-kicker", "Claim explorer"));
    panel.appendChild(el("h2", null, "Cited claims on this page (" + claims.length + ")"));
    panel.appendChild(el("p", "pxi-muted", "Filter by how the sentence is framed. Each claim links to its source."));
    var filter = el("div", "pxi-filter"); filter.setAttribute("role", "group");
    filter.setAttribute("aria-label", "Filter claims by modality");
    var list = el("ul", "pxi-claims");
    var more = el("p", "pxi-muted pxi-claims-more");
    var active = "all";
    function render() {
      list.innerHTML = "";
      var matching = claims.filter(function (c) { return active === "all" || c.modality === active; });
      matching.slice(0, 40).forEach(function (c) {
          var li = el("li"); li.setAttribute("data-m", c.modality);
          var badge = el("span", "pxi-badge", MODALITY_LABELS[c.modality] || c.modality);
          badge.setAttribute("data-m", c.modality);
          li.appendChild(badge);
          li.appendChild(document.createTextNode(c.text));
          var src = el("div", "pxi-src");
          (c.refs || []).slice(0, 4).forEach(function (r) {
            var a = el("a", null, "[" + r.marker + "] " + (r.domain || "source"));
            a.href = r.href; a.target = "_blank"; a.rel = "noopener noreferrer nofollow";
            a.style.marginRight = ".5rem"; src.appendChild(a);
          });
          if (src.childNodes.length) li.appendChild(src);
          list.appendChild(li);
        });
      more.textContent = matching.length > 40
        ? "Showing 40 of " + matching.length + " claims. Use the filters above to narrow the list."
        : "";
    }
    ["all", "reported_fact", "inference", "disputed", "speculation", "statement"].forEach(function (m) {
      var n = m === "all" ? claims.length : claims.filter(function (c) { return c.modality === m; }).length;
      if (m !== "all" && !n) return;
      var b = el("button", null, (m === "all" ? "All" : MODALITY_LABELS[m]) + " (" + n + ")");
      b.setAttribute("aria-pressed", m === active ? "true" : "false");
      b.addEventListener("click", function () {
        active = m;
        Array.prototype.forEach.call(filter.children, function (x) { x.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true"); render();
      });
      filter.appendChild(b);
    });
    panel.appendChild(filter); panel.appendChild(list); panel.appendChild(more); render();
    return panel;
  }

  function timelinePanel(timeline) {
    if (!timeline || !timeline.length) return null;
    var panel = el("section", "pxi-panel"); panel.id = "chronology";
    panel.appendChild(el("div", "pxi-kicker", "Chronology"));
    panel.appendChild(el("h2", null, "Dated events in this site's articles (" + timeline.length + ")"));
    panel.appendChild(el("p", "pxi-muted", "Years and dates extracted from article sentences. Each entry links back to its page."));
    var ol = el("ol", "pxi-tl");
    timeline.slice(0, 40).forEach(function (e) {
      var li = el("li");
      li.appendChild(el("span", "pxi-year", e.date));
      var p = el("p", null, e.text);
      li.appendChild(p);
      var a = el("a", null, e.page_title || e.page);
      a.href = e.page; li.appendChild(a);
      ol.appendChild(li);
    });
    panel.appendChild(ol);
    return panel;
  }

  function graphPanel(graph) {
    if (!graph || !graph.nodes || !graph.nodes.length) return null;
    var pages = graph.nodes.filter(function (n) { return n.kind === "page"; });
    if (pages.length < 2) return null;
    var panel = el("section", "pxi-panel"); panel.id = "site-graph";
    panel.appendChild(el("div", "pxi-kicker", "Site graph"));
    panel.appendChild(el("h2", null, "How the articles connect"));
    panel.appendChild(el("p", "pxi-muted",
      "Articles linked to each other, and the source domains they cite most. Click a node to open the page or source."));

    // Top source domains, derived deterministically from the cites edges.
    var domainCount = {}, domainHref = {};
    (graph.edges || []).forEach(function (e) {
      if (e.kind !== "cites") return;
      var m = /^https?:\/\/([^\/]+)/i.exec(e.target || "");
      if (!m) return;
      var d = m[1].toLowerCase().replace(/^www\./, "");
      domainCount[d] = (domainCount[d] || 0) + 1;
      if (!domainHref[d]) domainHref[d] = e.target;
    });
    var topDomains = Object.keys(domainCount).sort(function (a, b) { return domainCount[b] - domainCount[a]; }).slice(0, 8);

    var W = 720, H = 420, cx = W / 2, cy = H / 2;
    var svgNS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("class", "pxi-graph");
    // role="group", not "img": the graph's node labels are real links, and an
    // img role makes its children presentational while still exposing them
    // (axe nested-interactive). A labelled group keeps both the summary and
    // the keyboard-reachable nodes.
    svg.setAttribute("role", "group");
    svg.setAttribute("aria-label", "Site relationship graph: " + pages.length + " articles and " + topDomains.length + " source domains");
    var pos = {};
    // Separate rings: article nodes inside, source domains on a wider ellipse.
    var pageR = Math.max(64, Math.min(112, 34 + pages.length * 19));
    pages.forEach(function (n, i) {
      var ang = (2 * Math.PI * i) / pages.length - Math.PI / 2;
      pos[n.id] = { x: cx + pageR * Math.cos(ang), y: cy + pageR * Math.sin(ang), r: 9, kind: "page" };
    });
    var domRx = 282, domRy = 160;
    var domOff = topDomains.length % 4 === 0 ? Math.PI / topDomains.length : Math.PI / 4;
    topDomains.forEach(function (d, i) {
      var ang = (2 * Math.PI * i) / topDomains.length + domOff;
      pos["dom:" + d] = { x: cx + domRx * Math.cos(ang), y: cy + domRy * Math.sin(ang), r: 5, kind: "domain" };
    });
    var pageIds = {}; pages.forEach(function (n) { pageIds[n.id] = true; });
    (graph.edges || []).forEach(function (e) {
      if (e.kind === "links_to" && pageIds[e.source] && pageIds[e.target]) {
        var a = pos[e.source], b = pos[e.target]; if (!a || !b) return;
        var line = document.createElementNS(svgNS, "line");
        line.setAttribute("x1", a.x); line.setAttribute("y1", a.y);
        line.setAttribute("x2", b.x); line.setAttribute("y2", b.y);
        line.setAttribute("stroke", "#8c959f"); line.setAttribute("stroke-width", "1.4");
        line.setAttribute("opacity", "0.6"); svg.appendChild(line);
      } else if (e.kind === "cites") {
        var m = /^https?:\/\/([^\/]+)/i.exec(e.target || ""); if (!m) return;
        var d = m[1].toLowerCase().replace(/^www\./, "");
        if (topDomains.indexOf(d) === -1) return;
        var a2 = pos[e.source], b2 = pos["dom:" + d]; if (!a2 || !b2) return;
        var ln = document.createElementNS(svgNS, "line");
        ln.setAttribute("x1", a2.x); ln.setAttribute("y1", a2.y);
        ln.setAttribute("x2", b2.x); ln.setAttribute("y2", b2.y);
        ln.setAttribute("stroke", "#8250df"); ln.setAttribute("stroke-width", "0.8");
        ln.setAttribute("opacity", "0.22"); svg.appendChild(ln);
      }
    });
    var boxes = [];
    function boxFor(x, y, anchor, w, size) {
      var l = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
      return { l: l - 3, r: l + w + 3, t: y - size * 0.85 - 2, b: y + size * 0.3 + 2 };
    }
    function collides(box) {
      if (box.l < 2 || box.r > W - 2 || box.t < 2 || box.b > H - 2) return true;
      for (var i = 0; i < boxes.length; i++) {
        var o = boxes[i];
        if (box.l < o.r && box.r > o.l && box.t < o.b && box.b > o.t) return true;
      }
      return false;
    }
    function placeLabel(p, text, size, preferTop) {
      var w = text.length * Math.max(size, 12) * 0.68;
      var order = preferTop
        ? [[0, -(p.r + 10), "middle"], [0, p.r + 15, "middle"], [p.r + 6, 4, "start"], [-(p.r + 6), 4, "end"]]
        : [[0, p.r + 15, "middle"], [0, -(p.r + 10), "middle"], [p.r + 6, 4, "start"], [-(p.r + 6), 4, "end"]];
      var chosen = null;
      for (var i = 0; i < order.length; i++) {
        var o = order[i];
        var bx = p.x + o[0], by = p.y + o[1], anchor = o[2];
        var box = boxFor(bx, by, anchor, w, size);
        if (!chosen && !collides(box)) chosen = { x: bx, y: by, anchor: anchor, box: box };
      }
      if (!chosen) {
        var o0 = order[0];
        var fallback = boxFor(p.x + o0[0], p.y + o0[1], o0[2], w, size);
        chosen = { x: p.x + o0[0], y: p.y + o0[1], anchor: o0[2], box: fallback };
      }
      boxes.push(chosen.box);
      return chosen;
    }
    function addText(parent, placed, text, size, color) {
      var t = document.createElementNS(svgNS, "text");
      t.setAttribute("x", placed.x); t.setAttribute("y", placed.y);
      t.setAttribute("text-anchor", placed.anchor);
      t.setAttribute("font-size", String(size));
      if (color) t.setAttribute("fill", color);
      t.textContent = text;
      parent.appendChild(t);
    }
    pages.forEach(function (n) {
      var p = pos[n.id];
      var g = document.createElementNS(svgNS, "a"); g.setAttribute("href", n.id);
      var c = document.createElementNS(svgNS, "circle");
      c.setAttribute("cx", p.x); c.setAttribute("cy", p.y); c.setAttribute("r", p.r);
      c.setAttribute("fill", "#2f6feb"); g.appendChild(c);
      var lbl = (n.label || n.id); lbl = lbl.length > 26 ? lbl.slice(0, 25) + "\u2026" : lbl;
      addText(g, placeLabel(p, lbl, 12, false), lbl, 12);
      svg.appendChild(g);
    });
    topDomains.forEach(function (d) {
      var p = pos["dom:" + d];
      var g = document.createElementNS(svgNS, "a"); g.setAttribute("href", domainHref[d]);
      g.setAttribute("target", "_blank"); g.setAttribute("rel", "noopener noreferrer nofollow");
      var c = document.createElementNS(svgNS, "circle");
      c.setAttribute("cx", p.x); c.setAttribute("cy", p.y); c.setAttribute("r", p.r);
      c.setAttribute("fill", "#8250df"); g.appendChild(c);
      var lbl = d + " (" + domainCount[d] + ")";
      addText(g, placeLabel(p, lbl, 12, p.y < cy), lbl, 12);
      svg.appendChild(g);
    });
    panel.appendChild(svg);
    var legend = el("p", "pxi-muted");
    legend.textContent = "Blue: article pages. Purple: source domains, with citation counts.";
    panel.appendChild(legend);
    return panel;
  }

  function mount() {
    injectCSS();
    var article = document.querySelector("article.article-body");
    if (!article) return;
    var path = location.pathname.replace(/\/index\.html$/, "/");
    if (path.charAt(path.length - 1) !== "/") path += "/";
    if (base && path.indexOf(base) === 0) path = path.slice(base.length) || "/";

    fetchJSON("knowledge.json").catch(function () { return null; }).then(function (knowledge) {
      if (!knowledge) return;
      var page = (knowledge.pages || []).filter(function (p) { return p.url === path; })[0];
      // Anchor must be a direct child of <article>; on the home layout the
      // first h2 lives inside a nested section, so append at the end instead.
      var anchor = article.querySelector(":scope > h2#endnotes");
      if (!anchor) {
        var cand = article.querySelector("h2");
        if (cand && cand.parentNode === article) anchor = cand;
      }
      function place(node) {
        if (!node) return;
        if (anchor) article.insertBefore(node, anchor); else article.appendChild(node);
      }
      if (page) {
        place(evidencePanel(page, knowledge));
        place(claimsPanel(page, knowledge));
      }
      // The chronology and site graph describe the whole site and render on the
      // home page, whether or not knowledge.json carries a "/" page entry.
      if (path !== "/") return;
      Promise.all([
        fetchJSON("timeline.json").catch(function () { return null; }),
        fetchJSON("graph.json").catch(function () { return null; })
      ]).then(function (res) {
        place(timelinePanel(res[0]));
        place(graphPanel(res[1]));
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();






