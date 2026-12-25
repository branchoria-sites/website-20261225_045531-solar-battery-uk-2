/*
 * Sources and further reading panel behaviour (Stage 3 research resources).
 *
 * Progressive enhancement for markup emitted by
 * stage3_research_sources_panel.py: client-side search, cited/additional/
 * direct/indirect/video filters, a resource-type filter and load-more paging so
 * 200+ resources stay usable. No external dependencies, no fetch/XHR and no
 * network calls -- everything reads the already-rendered DOM and the card's
 * data-* attributes. Video embeds are left to the existing consent-embed.js
 * loader (this script never builds an <iframe>).
 */
(function () {
  "use strict";

  var PhoenixUI = window.PhoenixUI = window.PhoenixUI || { initializers: {} };
  PhoenixUI.initializers = PhoenixUI.initializers || {};
  var escapeHtml = PhoenixUI.escapeHtml || function (value) {
    return String(value === null || value === undefined ? "" : value).replace(
      /[&<>"']/g,
      function (ch) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
      }
    );
  };

  function toPositiveInt(value, fallback) {
    var parsed = parseInt(value, 10);
    return isFinite(parsed) && parsed > 0 ? parsed : fallback;
  }

  function matchesFilter(card, filterValue) {
    if (!filterValue || filterValue === "all") {
      return true;
    }
    if (filterValue === "cited" || filterValue === "additional") {
      return card.getAttribute("data-rs-bucket") === filterValue;
    }
    if (filterValue === "direct" || filterValue === "indirect") {
      return card.getAttribute("data-rs-relevance") === filterValue;
    }
    if (filterValue === "video") {
      return card.getAttribute("data-rs-video") === "1";
    }
    return true;
  }

  function initResearchSourcesPanel(panel) {
    if (!panel || panel.__researchSourcesInitialized) {
      return;
    }
    panel.__researchSourcesInitialized = true;

    var cards = Array.prototype.slice.call(panel.querySelectorAll("[data-rs-card]"));
    var searchInput = panel.querySelector("[data-rs-search-input]");
    var filterButtons = Array.prototype.slice.call(panel.querySelectorAll("[data-rs-filter]"));
    var typeFilter = panel.querySelector("[data-rs-type-filter]");
    var loadMoreButton = panel.querySelector("[data-rs-load-more]");
    var loadMoreWrap = loadMoreButton ? loadMoreButton.parentNode : null;
    var results = panel.querySelector("[data-rs-results]");
    var empty = panel.querySelector("[data-rs-empty]");

    var pageSize = toPositiveInt(panel.getAttribute("data-rs-page-size"), 12);
    var state = { query: "", filter: "all", type: "all", shown: pageSize };

    // Adding the class is the only signal CSS uses to hide overflow, so a visitor
    // without scripting keeps every card visible.
    panel.classList.add("rs-js");

    function apply() {
      var query = state.query.toLowerCase();
      var matched = [];
      var index;
      for (index = 0; index < cards.length; index += 1) {
        var card = cards[index];
        var visible = true;
        if (query && (card.getAttribute("data-rs-text") || "").indexOf(query) === -1) {
          visible = false;
        }
        if (visible && !matchesFilter(card, state.filter)) {
          visible = false;
        }
        if (visible && state.type && state.type !== "all" && card.getAttribute("data-rs-type") !== state.type) {
          visible = false;
        }
        if (visible) {
          matched.push(card);
        }
        card.classList.toggle("rs-filtered-out", !visible);
        card.classList.remove("rs-paged-out");
      }
      for (index = state.shown; index < matched.length; index += 1) {
        matched[index].classList.add("rs-paged-out");
      }
      var remaining = matched.length - state.shown;
      if (loadMoreButton) {
        if (remaining > 0) {
          if (loadMoreWrap) {
            loadMoreWrap.hidden = false;
          }
          loadMoreButton.hidden = false;
          loadMoreButton.textContent = "Show more sources (" + remaining + " more)";
        } else {
          if (loadMoreWrap) {
            loadMoreWrap.hidden = true;
          }
          loadMoreButton.hidden = true;
        }
      }
      if (results) {
        results.textContent = matched.length + " of " + cards.length + " shown";
      }
      if (empty) {
        empty.hidden = matched.length !== 0;
      }
    }

    function resetAndApply() {
      state.shown = pageSize;
      apply();
    }

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        state.query = (searchInput.value || "").trim();
        resetAndApply();
      });
    }

    filterButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        var value = button.getAttribute("data-rs-filter") || "all";
        state.filter = value;
        filterButtons.forEach(function (other) {
          other.setAttribute("aria-pressed", other === button ? "true" : "false");
        });
        resetAndApply();
      });
    });

    if (typeFilter) {
      typeFilter.addEventListener("change", function () {
        state.type = typeFilter.value || "all";
        resetAndApply();
      });
    }

    if (loadMoreButton) {
      loadMoreButton.addEventListener("click", function () {
        state.shown += pageSize;
        apply();
      });
    }

    apply();
  }

  function initResearchSourcesPanels() {
    var panels = document.querySelectorAll("[data-research-sources-panel]");
    Array.prototype.forEach.call(panels, initResearchSourcesPanel);
  }

  PhoenixUI.initializers.researchSourcesPanel = initResearchSourcesPanels;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initResearchSourcesPanels);
  } else {
    initResearchSourcesPanels();
  }
})();
