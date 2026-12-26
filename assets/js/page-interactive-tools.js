/* Phoenix interactive tools runtime v1: static, dependency-free subject explorers.
   Mounts [data-itool] sections produced by scripts/interactive_tools.py:
     - "periodic-table": searchable, filterable 118-element grid with a detail panel.
     - "case-timeline": case cards plus a dated timeline strip with the same filters.
   No network requests are made while mounting, and no user-supplied HTML is
   ever injected: every label is written with textContent. */
(function () {
  "use strict";

  var BASE = (document.body && document.body.getAttribute && document.body.getAttribute("data-site-baseurl")) ||
    (document.documentElement && document.documentElement.getAttribute &&
      document.documentElement.getAttribute("data-site-baseurl")) || "";
  if (BASE === "/") BASE = "";

  var CSS = [
    ".itool{margin:2rem 0;padding:1.1rem 1.2rem 1.2rem;border:1px solid var(--border,var(--card-border,#d5dbe1));border-radius:12px;background:var(--surface,var(--card-bg,#fff));color:var(--text,inherit)}",
    ".itool__head{margin-bottom:.75rem}",
    ".itool__kicker{margin:0 0 .25rem;font-size:.75rem;letter-spacing:.08em;text-transform:uppercase;color:var(--muted,#6b7280)}",
    ".itool__head h2{margin:0 0 .35rem;font-size:1.3rem;line-height:1.25}",
    ".itool__lede{margin:0;max-width:68ch;color:var(--muted,#6b7280);font-size:.95rem}",
    ".itool-widget{margin-top:.6rem}",
    ".itool-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem .9rem;margin:.4rem 0 .6rem}",
    ".itool-label{font-size:.78rem;color:var(--muted,#6b7280)}",
    ".itool-search{font:inherit;font-size:.9rem;padding:.35rem .6rem;min-width:14rem;min-height:32px;border-radius:8px;border:1px solid var(--border,#c9d1d9);background:var(--surface,transparent);color:inherit}",
    ".itool-select{font:inherit;font-size:.85rem;padding:.3rem .45rem;min-height:32px;border-radius:8px;border:1px solid var(--border,#c9d1d9);background:var(--surface,transparent);color:inherit}",
    ".itool-chips{display:flex;flex-wrap:wrap;gap:.35rem;margin:.2rem 0 .5rem}",
    ".itool-chip{font:inherit;font-size:.78rem;padding:.25rem .6rem;min-height:28px;border-radius:999px;border:1px solid var(--border,#c9d1d9);background:transparent;color:inherit;cursor:pointer}",
    ".itool-chip[aria-pressed=\"true\"]{font-weight:700;border-color:currentColor;background:var(--border,#e8edf2)}",
    ".itool-count{margin:.2rem 0 .5rem;font-size:.82rem;color:var(--muted,#6b7280)}",
    ".itool-table-wrap{overflow-x:auto;padding-bottom:.3rem}",
    ".itool-grid{display:grid;grid-template-columns:repeat(18,minmax(42px,1fr));gap:4px;min-width:800px}",
    ".itool-fgrid{display:grid;grid-template-columns:repeat(18,minmax(42px,1fr));gap:4px;margin-top:6px;min-width:800px}",
    ".itool-el{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:50px;padding:3px 1px;border:1px solid rgba(0,0,0,.22);border-radius:6px;font:inherit;color:#111;background:#eef2f6;cursor:pointer;line-height:1.05;overflow:hidden}",
    ".itool-el__z{font-size:.6rem;opacity:.8;align-self:flex-start;padding-left:4px}",
    ".itool-el__sym{font-size:1.05rem;font-weight:700}",
    ".itool-el__name{font-size:.56rem;max-width:100%;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".itool-el:hover{border-color:#111;z-index:1}",
    ".itool-el[data-selected=\"true\"]{outline:2px solid #1f6feb;outline-offset:1px;z-index:2}",
    ".itool-el.is-dim{opacity:.22}",
    ".itool-el:focus-visible{outline:2px solid #1f6feb;outline-offset:2px}",
    ".itool-cat-alkali-metal{background:#f4b6a8}",
    ".itool-cat-alkaline-earth-metal{background:#f6d18a}",
    ".itool-cat-transition-metal{background:#f3e39a}",
    ".itool-cat-post-transition-metal{background:#bfe0c2}",
    ".itool-cat-metalloid{background:#a9d6cf}",
    ".itool-cat-reactive-nonmetal{background:#a8d4ee}",
    ".itool-cat-noble-gas{background:#c9bff0}",
    ".itool-cat-lanthanide{background:#f2c2dd}",
    ".itool-cat-actinide{background:#e8b3c8}",
    ".itool-cat-unknown{background:#d9dde2}",
    ".itool-block-s{background:#f4b6a8}",
    ".itool-block-p{background:#a8d4ee}",
    ".itool-block-d{background:#f3e39a}",
    ".itool-block-f{background:#f2c2dd}",
    ".itool-detail{margin-top:.9rem;border-top:1px solid var(--border,#d5dbe1);padding-top:.8rem}",
    ".itool-detail-card{display:flex;flex-wrap:wrap;gap:1rem;align-items:flex-start}",
    ".itool-detail-tile{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:96px;min-height:96px;border-radius:10px;border:1px solid rgba(0,0,0,.22);color:#111;background:#eef2f6}",
    ".itool-detail-tile b{font-size:2rem;line-height:1}",
    ".itool-detail-tile span{font-size:.78rem}",
    ".itool-facts{display:grid;grid-template-columns:auto 1fr;gap:.25rem .9rem;margin:0;font-size:.9rem}",
    ".itool-facts dt{color:var(--muted,#6b7280)}",
    ".itool-facts dd{margin:0;font-weight:600}",
    ".itool-note{margin:.6rem 0 0;font-size:.9rem;max-width:70ch}",
    ".itool-muted{color:var(--muted,#6b7280);font-size:.88rem;margin:.4rem 0}",
    ".itool-strip-wrap{overflow-x:auto;padding-bottom:.4rem}",
    ".itool-strip{display:flex;gap:2px;min-width:860px}",
    ".itool-year{display:flex;flex-direction:column;align-items:center;gap:3px;flex:1 0 34px;padding:2px 1px}",
    ".itool-year__label{font-size:.66rem;color:var(--muted,#6b7280);font-variant-numeric:tabular-nums}",
    ".itool-year__dots{display:flex;flex-direction:column;gap:3px;min-height:14px}",
    ".itool-dot{width:14px;height:14px;padding:0;border-radius:50%;border:1px solid #1f6feb;background:#dbeafe;cursor:pointer}",
    ".itool-dot:hover,.itool-dot:focus-visible{background:#1f6feb}",
    ".itool-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:.6rem;margin:.6rem 0}",
    ".itool-card{display:flex;flex-direction:column;gap:.25rem;text-align:left;padding:.65rem .75rem;border:1px solid var(--border,#c9d1d9);border-radius:10px;background:transparent;color:inherit;font:inherit;cursor:pointer}",
    ".itool-card:hover,.itool-card:focus-visible{border-color:#1f6feb}",
    ".itool-card h3{margin:0;font-size:.95rem;line-height:1.25}",
    ".itool-card__meta{font-size:.76rem;color:var(--muted,#6b7280)}",
    ".itool-card__summary{font-size:.82rem;line-height:1.4}",
    ".itool-badge{display:inline-block;align-self:flex-start;font-size:.68rem;font-weight:700;letter-spacing:.02em;padding:.1rem .45rem;border-radius:999px;border:1px solid currentColor}",
    ".itool-status-unidentified{color:#8a5a00}",
    ".itool-status-identified{color:#1a5c2a}",
    ".itool-status-insufficient{color:#4b5563}",
    ".itool-status-pre-blue-book{color:#5b4b8a}",
    ".itool-empty{padding:.8rem;border:1px dashed var(--border,#c9d1d9);border-radius:8px;color:var(--muted,#6b7280);font-size:.9rem}",
    ".itool-detail h3{margin:.2rem 0 .2rem;font-size:1.1rem}",
    ".itool-detail dl{margin:.5rem 0}",
    ".itool-detail a{font-weight:600}",
    ".itool-el.itool-heat-0{background:#e8f1fb;color:#111}",
    ".itool-el.itool-heat-1{background:#c6ddf3;color:#111}",
    ".itool-el.itool-heat-2{background:#9dc3e6;color:#111}",
    ".itool-el.itool-heat-3{background:#5b9bd5;color:#fff}",
    ".itool-el.itool-heat-4{background:#2f6db3;color:#fff}",
    ".itool-el.itool-heat-none{background:#e9ecef;color:#555}",
    ".itool-legend{display:flex;flex-wrap:wrap;align-items:center;gap:.45rem;margin:.1rem 0 .4rem;font-size:.78rem;color:var(--muted,#6b7280)}",
    ".itool-legend__bar{display:flex;height:10px;width:150px;border-radius:5px;overflow:hidden;border:1px solid rgba(0,0,0,.15)}",
    ".itool-legend__bar i{display:block;flex:1}",
    ".itool-subhead{margin:.9rem 0 .25rem;font-size:.98rem;line-height:1.3}",
    "@media (prefers-reduced-motion: reduce){.itool *{transition:none !important;animation:none !important;scroll-behavior:auto !important}}",
    "@media (max-width:640px){.itool{padding:.8rem}.itool__head h2{font-size:1.1rem}.itool-search{min-width:0;width:100%}}"
  ].join("\n");
  var HEAT = ["#e8f1fb", "#c6ddf3", "#9dc3e6", "#5b9bd5", "#2f6db3"];

  function injectCSS() {
    if (document.getElementById("itool-style")) return;
    var style = document.createElement("style");
    style.id = "itool-style";
    style.textContent = CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = String(text);
    return node;
  }

  function on(node, type, fn) {
    if (node && node.addEventListener) node.addEventListener(type, fn);
  }

  function clearNode(node) {
    node.textContent = "";
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function norm(value) {
    return String(value == null ? "" : value).toLowerCase().replace(/\s+/g, " ").trim();
  }

  /* ----------------------------- periodic table ----------------------------- */

  function elementMatches(item, query) {
    var q = norm(query);
    if (!q) return true;
    var hay = norm(item.z + " " + item.sym + " " + item.name + " " + (item.category_label || "") + " " + (item.note || ""));
    return hay.indexOf(q) !== -1;
  }

  function filterElements(elements, state) {
    var category = state && state.category && state.category !== "all" ? state.category : null;
    return (elements || []).filter(function (item) {
      if (category && item.category !== category) return false;
      return elementMatches(item, state ? state.query : "");
    });
  }

  function trendBucket(item, mode, ranges) {
    var value = item[mode];
    var range = ranges && ranges[mode];
    if (value === null || value === undefined || !range || range.max === range.min) return " itool-heat-none";
    var bucket = Math.floor(((value - range.min) / (range.max - range.min)) * 5);
    if (bucket < 0) bucket = 0;
    if (bucket > 4) bucket = 4;
    return " itool-heat-" + bucket;
  }

  function colourClass(item, mode, ranges) {
    if (mode === "block") return " itool-block-" + item.block;
    if (mode === "category") return " itool-cat-" + item.category;
    return trendBucket(item, mode, ranges);
  }

  function mountPeriodic(root, data) {
    var elements = (data && data.elements) || [];
    if (!elements.length) return;
    var categories = (data && data.categories) || [];
    var state = { query: "", category: "all", colour: "category", selected: 0 };
    var byZ = {};
    elements.forEach(function (item) { byZ[item.z] = item; });
    var ranges = {};
    (data.trends || []).forEach(function (trend) { ranges[trend.key] = trend; });

    var widget = el("div", "itool-widget");
    root.appendChild(widget);

    var bar = el("div", "itool-toolbar");
    var searchLabel = el("label", "itool-label", "Find an element");
    searchLabel.setAttribute("for", "itool-pt-search");
    var search = el("input", "itool-search");
    search.type = "search";
    search.id = "itool-pt-search";
    search.setAttribute("placeholder", "Name, symbol or number");
    search.setAttribute("autocomplete", "off");
    search.setAttribute("data-role", "element-search");
    search.setAttribute("aria-label", "Find an element by name, symbol or atomic number");
    bar.appendChild(searchLabel);
    bar.appendChild(search);

    var colourLabel = el("label", "itool-label", "Colour by");
    colourLabel.setAttribute("for", "itool-pt-colour");
    var colour = el("select", "itool-select");
    colour.id = "itool-pt-colour";
    colour.setAttribute("data-role", "element-colour");
    var colourOptions = [["category", "Element category"], ["block", "Orbital block (s, p, d, f)"]];
    (data.trends || []).forEach(function (trend) {
      colourOptions.push([trend.key, "Trend: " + trend.label + (trend.unit ? " (" + trend.unit + ")" : "")]);
    });
    colourOptions.forEach(function (pair) {
      var opt = el("option", null, pair[1]);
      opt.value = pair[0];
      colour.appendChild(opt);
    });
    bar.appendChild(colourLabel);
    bar.appendChild(colour);
    widget.appendChild(bar);

    var legend = el("div", "itool-legend");
    legend.setAttribute("data-role", "element-legend");
    legend.setAttribute("aria-live", "polite");
    widget.appendChild(legend);

    var chips = el("div", "itool-chips");
    chips.setAttribute("role", "group");
    chips.setAttribute("aria-label", "Filter the table by element category");
    var chipNodes = [];
    function addChip(value, label) {
      var chip = el("button", "itool-chip", label);
      chip.type = "button";
      chip.setAttribute("aria-pressed", value === "all" ? "true" : "false");
      on(chip, "click", function () { setCategory(value); });
      chips.appendChild(chip);
      chipNodes.push({ value: value, node: chip });
    }
    addChip("all", "All " + elements.length);
    categories.forEach(function (cat) { addChip(cat.slug, cat.label + " (" + cat.count + ")"); });
    widget.appendChild(chips);

    var count = el("p", "itool-count");
    count.setAttribute("aria-live", "polite");
    count.setAttribute("data-role", "element-count");
    widget.appendChild(count);

    var wrap = el("div", "itool-table-wrap");
    var grid = el("div", "itool-grid");
    grid.setAttribute("role", "group");
    grid.setAttribute("aria-label", "Periodic table: 18 groups by 7 periods");
    grid.setAttribute("data-role", "element-grid");
    var fgrid = el("div", "itool-fgrid");
    fgrid.setAttribute("role", "group");
    fgrid.setAttribute("aria-label", "Lanthanides and actinides");
    fgrid.setAttribute("data-role", "element-fgrid");
    var cellsByZ = {};
    var coords = {};
    var coordMap = {};
    elements.forEach(function (item) {
      var cell = el("button", "itool-el" + colourClass(item, state.colour, ranges));
      cell.type = "button";
      cell.setAttribute("data-z", String(item.z));
      cell.setAttribute("data-sym", item.sym);
      cell.setAttribute("tabindex", "-1");
      cell.setAttribute("aria-label", item.name + ", symbol " + item.sym + ", atomic number " + item.z + ", " + item.category_label);
      cell.appendChild(el("span", "itool-el__z", String(item.z)));
      cell.appendChild(el("span", "itool-el__sym", item.sym));
      cell.appendChild(el("span", "itool-el__name", item.name));
      var coord;
      if (item.block === "f") {
        var start = item.category === "actinide" ? 89 : 57;
        coord = { col: 3 + (item.z - start), row: item.category === "actinide" ? 9 : 8 };
        cell.style.gridColumn = String(coord.col);
        cell.style.gridRow = item.category === "actinide" ? "2" : "1";
        fgrid.appendChild(cell);
      } else {
        coord = { col: item.group, row: item.period };
        cell.style.gridColumn = String(coord.col);
        cell.style.gridRow = String(coord.row);
        grid.appendChild(cell);
      }
      coords[item.z] = coord;
      coordMap[coord.col + "," + coord.row] = item.z;
      cellsByZ[item.z] = cell;
      on(cell, "click", function () { select(item.z, true); });
    });
    wrap.appendChild(grid);
    wrap.appendChild(fgrid);
    widget.appendChild(wrap);

    var detail = el("div", "itool-detail");
    detail.setAttribute("data-role", "element-detail");
    detail.setAttribute("aria-live", "polite");
    widget.appendChild(detail);

    function renderDetail() {
      clearNode(detail);
      var item = byZ[state.selected];
      if (!item) {
        detail.appendChild(el("p", "itool-muted", "Select an element to see its details."));
        return;
      }
      detail.appendChild(el("h3", null, item.name + " (" + item.sym + ")"));
      var card = el("div", "itool-detail-card");
      var tile = el("div", "itool-detail-tile itool-cat-" + item.category);
      tile.appendChild(el("span", null, String(item.z)));
      tile.appendChild(el("b", null, item.sym));
      tile.appendChild(el("span", null, item.name));
      card.appendChild(tile);
      var dl = el("dl", "itool-facts");
      function fact(term, value) {
        dl.appendChild(el("dt", null, term));
        dl.appendChild(el("dd", null, value));
      }
      fact("Category", item.category_label);
      fact("Group", item.group ? String(item.group) : "f-block (no group number)");
      fact("Period", String(item.period));
      fact("Block", item.block + "-block");
      fact("Standard atomic weight", item.mass);
      fact("Electron configuration", item.configuration);
      fact("Electronegativity (Pauling)", formatProperty(item.electronegativity, "", ""));
      fact("First ionisation energy", formatProperty(item.ionization_energy_kj_mol, "kJ/mol"));
      fact("Atomic radius (empirical)", formatProperty(item.atomic_radius_pm, "pm"));
      card.appendChild(dl);
      detail.appendChild(card);
      if (item.note) detail.appendChild(el("p", "itool-note", item.note));
      detail.appendChild(el("p", "itool-muted",
        "Standard atomic weights are IUPAC CIAAW values; values in square brackets are mass numbers of the most stable isotope. " +
        "Electronegativity: Pauling scale. First ionisation energy: NIST, converted to kJ/mol. " +
        "Atomic radius: empirical values in picometres."));
      var provenance = (data && data.provenance) || {};
      var links = el("p", "itool-muted");
      links.appendChild(document.createTextNode("Sources: "));
      var first = true;
      Object.keys(provenance).forEach(function (key) {
        var source = provenance[key];
        if (!source || !source.url) return;
        if (!first) links.appendChild(document.createTextNode(" · "));
        first = false;
        var anchor = el("a", null, source.label || key);
        anchor.href = source.url;
        anchor.rel = "noopener noreferrer";
        anchor.target = "_blank";
        anchor.title = source.source || "";
        links.appendChild(anchor);
      });
      if (!first) detail.appendChild(links);
    }

    function formatProperty(value, unit) {
      if (value === null || value === undefined) return "not recorded in the cited sources";
      return String(value) + (unit ? " " + unit : "");
    }

    function renderLegend() {
      clearNode(legend);
      var range = ranges[state.colour];
      if (!range) return;
      legend.appendChild(el("span", null, range.label + (range.unit ? " (" + range.unit + ")" : "") + ":"));
      legend.appendChild(el("span", null, String(range.min)));
      var bar = el("span", "itool-legend__bar");
      bar.setAttribute("aria-hidden", "true");
      HEAT.forEach(function (hex, index) {
        var swatch = el("i");
        swatch.style.backgroundColor = hex;
        swatch.setAttribute("data-heat", String(index));
        bar.appendChild(swatch);
      });
      legend.appendChild(bar);
      legend.appendChild(el("span", null, String(range.max)));
      legend.appendChild(el("span", null, "grey = not recorded"));
    }

    function select(z, focusCell) {
      if (cellsByZ[z] === undefined) return;
      if (state.selected && cellsByZ[state.selected]) {
        cellsByZ[state.selected].setAttribute("data-selected", "false");
        cellsByZ[state.selected].setAttribute("tabindex", "-1");
      }
      state.selected = z;
      var cell = cellsByZ[z];
      cell.setAttribute("data-selected", "true");
      cell.setAttribute("tabindex", "0");
      if (focusCell) { try { cell.focus(); } catch (err) { /* focus is optional */ } }
      renderDetail();
    }

    function applyColour() {
      root.setAttribute("data-colour", state.colour);
      elements.forEach(function (item) {
        var cell = cellsByZ[item.z];
        cell.className = "itool-el" + colourClass(item, state.colour, ranges) + (cell.getAttribute("data-dim") === "1" ? " is-dim" : "");
      });
      renderLegend();
    }

    function applyFilter() {
      var matched = filterElements(elements, state);
      var shown = {};
      matched.forEach(function (item) { shown[item.z] = true; });
      elements.forEach(function (item) {
        var cell = cellsByZ[item.z];
        var dim = !shown[item.z];
        cell.setAttribute("data-dim", dim ? "1" : "0");
        cell.className = "itool-el" + colourClass(item, state.colour, ranges) + (dim ? " is-dim" : "");
      });
      count.textContent = matched.length + " of " + elements.length + " elements shown";
      if (matched.length && !shown[state.selected]) select(matched[0].z, false);
    }

    function setCategory(value) {
      state.category = value;
      chipNodes.forEach(function (chip) {
        chip.node.setAttribute("aria-pressed", chip.value === value ? "true" : "false");
      });
      applyFilter();
    }

    function step(z, dc, dr) {
      var c = coords[z];
      var col = c.col + dc;
      var row = c.row + dr;
      while (col >= 1 && col <= 18 && row >= 1 && row <= 9) {
        var hit = coordMap[col + "," + row];
        if (hit !== undefined) return hit;
        col += dc;
        row += dr;
      }
      return null;
    }

    function handleKey(evt) {
      var key = evt && evt.key;
      var delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
      if (!delta) return;
      var next = step(state.selected, delta[0], delta[1]);
      if (next !== null) {
        if (evt.preventDefault) evt.preventDefault();
        select(next, true);
      }
    }

    on(search, "input", function () { state.query = search.value; applyFilter(); });
    on(search, "keydown", function (evt) {
      if (evt && evt.key === "Enter") {
        var first = filterElements(elements, state)[0];
        if (first) select(first.z, false);
      }
    });
    on(colour, "change", function () { state.colour = colour.value; applyColour(); });
    on(grid, "keydown", handleKey);
    on(fgrid, "keydown", handleKey);

    root.setAttribute("data-colour", state.colour);
    renderLegend();
    applyFilter();
    select(byZ[state.selected] ? state.selected : elements[0].z, false);
  }

  /* ----------------------------- case timeline ----------------------------- */

  function caseMatches(item, query) {
    var q = norm(query);
    if (!q) return true;
    var hay = norm([item.name, item.date, item.place, item.summary, item.evidence, item.outcome, item.gap, item.status_label].join(" "));
    return hay.indexOf(q) !== -1;
  }

  function eventMatches(item, query) {
    var q = norm(query);
    if (!q) return true;
    var hay = norm([item.date, item.title, item.detail].join(" "));
    return hay.indexOf(q) !== -1;
  }

  function filterCases(cases, state) {
    var status = state && state.status && state.status !== "all" ? state.status : null;
    var year = state && state.year && state.year !== "all" ? String(state.year) : null;
    return (cases || []).filter(function (item) {
      if (status && item.status !== status) return false;
      if (year && String(item.year) !== year) return false;
      return caseMatches(item, state ? state.query : "");
    });
  }

  function filterEvents(events, state) {
    var year = state && state.year && state.year !== "all" ? String(state.year) : null;
    return (events || []).filter(function (item) {
      if (year && String(item.year) !== year) return false;
      return eventMatches(item, state ? state.query : "");
    });
  }

  function mountCaseTimeline(root, data) {
    var cases = (data && data.cases) || [];
    var events = (data && data.timeline) || [];
    var statuses = (data && data.statuses) || [];
    if (!cases.length && !events.length) return;
    var state = { query: "", status: "all", year: "all" };

    var widget = el("div", "itool-widget");
    root.appendChild(widget);

    var bar = el("div", "itool-toolbar");
    var searchLabel = el("label", "itool-label", "Search cases and events");
    searchLabel.setAttribute("for", "itool-ct-search");
    var search = el("input", "itool-search");
    search.type = "search";
    search.id = "itool-ct-search";
    search.setAttribute("placeholder", "Case, place, year or outcome");
    search.setAttribute("autocomplete", "off");
    search.setAttribute("data-role", "case-search");
    search.setAttribute("aria-label", "Search cases and timeline events");
    bar.appendChild(searchLabel);
    bar.appendChild(search);

    var yearLabel = el("label", "itool-label", "Year");
    yearLabel.setAttribute("for", "itool-ct-year");
    var yearSelect = el("select", "itool-select");
    yearSelect.id = "itool-ct-year";
    yearSelect.setAttribute("data-role", "case-year");
    var years = {};
    events.forEach(function (item) { if (item.year) years[item.year] = true; });
    cases.forEach(function (item) { if (item.year) years[item.year] = true; });
    var yearList = Object.keys(years).map(Number).sort(function (a, b) { return a - b; });
    var allOpt = el("option", null, "All years");
    allOpt.value = "all";
    yearSelect.appendChild(allOpt);
    yearList.forEach(function (y) {
      var opt = el("option", null, String(y));
      opt.value = String(y);
      yearSelect.appendChild(opt);
    });
    bar.appendChild(yearLabel);
    bar.appendChild(yearSelect);
    widget.appendChild(bar);

    var chips = el("div", "itool-chips");
    chips.setAttribute("role", "group");
    chips.setAttribute("aria-label", "Filter cases by official outcome");
    var chipNodes = [];
    function addChip(value, label) {
      var chip = el("button", "itool-chip", label);
      chip.type = "button";
      chip.setAttribute("aria-pressed", value === "all" ? "true" : "false");
      on(chip, "click", function () {
        state.status = value;
        chipNodes.forEach(function (c) { c.node.setAttribute("aria-pressed", c.value === value ? "true" : "false"); });
        applyFilter();
      });
      chips.appendChild(chip);
      chipNodes.push({ value: value, node: chip });
    }
    if (statuses.length) {
      addChip("all", "All cases (" + cases.length + ")");
      statuses.forEach(function (status) { addChip(status.slug, status.label + " (" + status.count + ")"); });
      widget.appendChild(chips);
    }

    var count = el("p", "itool-count");
    count.setAttribute("aria-live", "polite");
    count.setAttribute("data-role", "case-count");
    widget.appendChild(count);

    if (cases.length) widget.appendChild(el("h3", "itool-subhead", "Key cases"));
    var cards = el("div", "itool-cards");
    cards.setAttribute("data-role", "case-cards");
    var cardNodes = [];
    cases.forEach(function (item) {
      var card = el("button", "itool-card");
      card.type = "button";
      card.setAttribute("data-case", item.id);
      card.setAttribute("data-status", item.status);
      if (item.status_label) card.appendChild(el("span", "itool-badge itool-status-" + item.status, item.status_label));
      card.appendChild(el("h3", null, item.name));
      card.appendChild(el("span", "itool-card__meta", [item.date, item.place].filter(Boolean).join(" · ")));
      if (item.summary) card.appendChild(el("span", "itool-card__summary", item.summary));
      on(card, "click", function () { showCase(item); });
      cards.appendChild(card);
      cardNodes.push({ item: item, node: card });
    });
    widget.appendChild(cards);

    if (events.length) widget.appendChild(el("h3", "itool-subhead", "Timeline (open a dot for details)"));
    var stripWrap = el("div", "itool-strip-wrap");
    var strip = el("div", "itool-strip");
    strip.setAttribute("data-role", "timeline");
    strip.setAttribute("aria-label", "Timeline of dated events");
    var dotNodes = [];
    if (events.length) {
      var minYear = Math.min.apply(null, events.map(function (e) { return Number(e.year) || 0; }));
      var maxYear = Math.max.apply(null, events.map(function (e) { return Number(e.year) || 0; }));
      for (var y = minYear; y <= maxYear; y += 1) {
        var col = el("div", "itool-year");
        col.appendChild(el("span", "itool-year__label", String(y)));
        var dots = el("div", "itool-year__dots");
        events.forEach(function (item, index) {
          if (Number(item.year) !== y) return;
          var dot = el("button", "itool-dot");
          dot.type = "button";
          dot.setAttribute("data-event", String(index));
          dot.setAttribute("aria-label", item.date + ": " + item.title);
          dot.title = item.date + " — " + item.title;
          on(dot, "click", function () { showEvent(item); });
          dots.appendChild(dot);
          dotNodes.push({ item: item, node: dot });
        });
        col.appendChild(dots);
        strip.appendChild(col);
      }
    }
    stripWrap.appendChild(strip);
    widget.appendChild(stripWrap);

    var detail = el("div", "itool-detail");
    detail.setAttribute("data-role", "case-detail");
    detail.setAttribute("aria-live", "polite");
    widget.appendChild(detail);

    function linkFor(page, pageTitle, label) {
      if (!page) return null;
      var a = el("a", null, label || ("Read " + (pageTitle || "the full page")));
      a.href = BASE + page;
      return a;
    }

    function showCase(item) {
      clearNode(detail);
      detail.appendChild(el("h3", null, item.name));
      if (item.status_label) detail.appendChild(el("span", "itool-badge itool-status-" + item.status, item.status_label));
      var dl = el("dl", "itool-facts");
      function fact(term, value) {
        if (!value) return;
        dl.appendChild(el("dt", null, term));
        dl.appendChild(el("dd", null, value));
      }
      fact("Date", item.date);
      fact("Place", item.place);
      fact("Witnesses", item.witnesses);
      fact("Core evidence", item.evidence);
      fact("Official outcome", item.outcome);
      fact("Main evidential gap", item.gap);
      detail.appendChild(dl);
      if (item.summary) detail.appendChild(el("p", "itool-note", item.summary));
      var link = linkFor(item.page, item.page_title, "Read the full case");
      if (link) { detail.appendChild(el("p", "itool-muted")).appendChild(link); }
    }

    function showEvent(item) {
      clearNode(detail);
      detail.appendChild(el("p", "itool-muted", item.date));
      detail.appendChild(el("h3", null, item.title));
      if (item.detail) detail.appendChild(el("p", "itool-note", item.detail));
      var link = linkFor(item.page, item.page_title, "See this date in the full chronology");
      if (link) { detail.appendChild(el("p", "itool-muted")).appendChild(link); }
    }

    function applyFilter() {
      var shownCases = filterCases(cases, state);
      var shownEvents = filterEvents(events, state);
      var caseSet = {};
      shownCases.forEach(function (item) { caseSet[item.id] = true; });
      var eventSet = {};
      shownEvents.forEach(function (item) { eventSet[item.date + "|" + item.title] = true; });
      cardNodes.forEach(function (entry) {
        entry.node.setAttribute("data-dim", caseSet[entry.item.id] ? "0" : "1");
        entry.node.className = "itool-card" + (caseSet[entry.item.id] ? "" : " is-dim");
        entry.node.hidden = !caseSet[entry.item.id];
      });
      dotNodes.forEach(function (entry) {
        var visible = !!(eventSet[entry.item.date + "|" + entry.item.title]);
        entry.node.hidden = !visible;
        entry.node.className = "itool-dot" + (visible ? "" : " is-dim");
      });
      count.textContent = shownCases.length + " of " + cases.length + " cases shown · " +
        shownEvents.length + " of " + events.length + " timeline events shown";
      if (!shownCases.length && shownEvents.length) showEvent(shownEvents[0]);
      else if (!shownCases.length) {
        clearNode(detail);
        detail.appendChild(el("p", "itool-muted", "No case or event matches these filters."));
      }
    }

    on(search, "input", function () { state.query = search.value; applyFilter(); });
    on(yearSelect, "change", function () { state.year = yearSelect.value; applyFilter(); });

    applyFilter();
    if (cases.length) showCase(cases[0]);
    else if (events.length) showEvent(events[0]);
  }

  /* ------------------------------- auto mount ------------------------------- */

  function readData(node) {
    var holder = node.querySelector ? node.querySelector("[data-itool-data]") : null;
    if (!holder) return null;
    try { return JSON.parse(holder.textContent); } catch (err) { return null; }
  }

  function mountAll(scope) {
    var host = scope && scope.querySelectorAll ? scope : document;
    var nodes = host.querySelectorAll("[data-itool]");
    for (var i = 0; i < nodes.length; i += 1) {
      var node = nodes[i];
      if (node.getAttribute("data-itool-ready") === "1") continue;
      var data = readData(node);
      if (!data) continue;
      node.setAttribute("data-itool-ready", "1");
      var kind = node.getAttribute("data-itool");
      if (kind === "periodic-table") mountPeriodic(node, data);
      else if (kind === "case-timeline") mountCaseTimeline(node, data);
    }
  }

  function siteRelativePath(pathname, base) {
    var path = pathname || "/";
    var prefix = base || "";
    if (prefix === "/") prefix = "";
    if (prefix && path.indexOf(prefix) === 0) {
      var rest = path.slice(prefix.length);
      path = rest || "/";
    }
    if (path.charAt(0) !== "/") path = "/" + path;
    return path;
  }

  function mapEntryForPath(pages, pathname, base) {
    if (!pages) return null;
    var path = siteRelativePath(pathname, base);
    var candidates = [path];
    if (path.length > 1 && path.charAt(path.length - 1) === "/") candidates.push(path.slice(0, -1));
    else if (path.charAt(path.length - 1) !== "/") candidates.push(path + "/");
    for (var i = 0; i < candidates.length; i += 1) {
      if (Object.prototype.hasOwnProperty.call(pages, candidates[i]) && pages[candidates[i]]) {
        return pages[candidates[i]];
      }
    }
    return null;
  }

  function injectForPage() {
    if (typeof fetch !== "function") return;
    if (location && location.protocol === "file:") return;
    fetch(BASE + "/assets/data/interactive-tools.json", { credentials: "same-origin" })
      .then(function (response) { return response && response.ok ? response.json() : null; })
      .then(function (payload) {
        if (!payload || !payload.pages) return;
        if (document.querySelector("[data-itool]")) return;
        var entry = mapEntryForPath(payload.pages, location.pathname, BASE);
        if (!entry || !entry.html) return;
        var host = document.querySelector("article.article-body") || document.querySelector("article") ||
          document.querySelector("main");
        if (!host) return;
        var holder = document.createElement("div");
        holder.innerHTML = entry.html;
        var section = holder.querySelector("[data-itool]");
        if (!section) return;
        var target = null;
        var headings = host.querySelectorAll("h2");
        for (var i = 0; i < headings.length; i += 1) {
          if (norm(headings[i].textContent) === "endnotes") { target = headings[i]; break; }
        }
        if (target && target.parentNode) target.parentNode.insertBefore(section, target);
        else host.appendChild(section);
        mountAll(document);
      })
      .catch(function () { /* the tool is additive; a missing payload is not an error */ });
  }

  function start() {
    injectCSS();
    mountAll(document);
    injectForPage();
  }

  window.__interactiveToolsStart = start;

  window.__interactiveTools = {
    version: 2,
    siteRelativePath: siteRelativePath,
    mapEntryForPath: mapEntryForPath,
    elementMatches: elementMatches,
    filterElements: filterElements,
    caseMatches: caseMatches,
    eventMatches: eventMatches,
    filterCases: filterCases,
    filterEvents: filterEvents,
    mountPeriodic: mountPeriodic,
    mountCaseTimeline: mountCaseTimeline,
    mountAll: mountAll,
    start: start
  };

  if (typeof document !== "undefined" && document.addEventListener) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})();
