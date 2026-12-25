/* Phoenix consent-gated embed loader.
 *
 * The generator emits YouTube embeddings as click-to-load facades whenever the
 * consent gate is active (see build_youtube_embed_markdown): no third-party
 * frame, and no third-party request, exists in the initial HTML.  This loader
 * performs the only injection point, and only after the visitor has consented.
 *
 * The curated video-media section reaches the same door through its poster
 * anchors, so a poster click is gated exactly like a facade click and the
 * section ships no activation script of its own.
 *
 * The storage key and the event names are injected by the Stage 3 generator
 * from measurement_config, so this asset carries no key literal of its own and
 * cannot drift to a rival spelling.  The consent flags and the origin
 * parameter name are injected from stage3_video_media for the same reason:
 * this asset spells no consent flag of its own, and the frame it builds starts
 * muted.  The host boundary below reads that module's provider table -- the
 * same prefixes the emitter validated -- so every allowlisted provider loads
 * and nothing off-list does.
 */
(function () {
  "use strict";
  var STORAGE_KEY = "phoenix-consent-v1";
  var GRANTED_EVENT = "phoenix-consent-granted";
  var REQUEST_EVENT = "phoenix-consent-request";
  var EMBED_QUERY = "?autoplay=1&mute=1&playsinline=1&rel=0&enablejsapi=1";
  // Per-provider consent flags for facades that carry a bare prefix URL (the
  // article embeds).  A facade that already carries the builder's query (the
  // curated video-media include) is left untouched apart from the click-time
  // origin append below, so no activated src ever gains a second "?".
  var EMBED_QUERIES = {
    youtube: "?autoplay=1&mute=1&playsinline=1&rel=0&enablejsapi=1",
    vimeo: "?autoplay=1&muted=1&playsinline=1&dnt=1"
  };
  var ORIGIN_PARAM = "origin";
  var FACADE_SELECTOR = "[data-phoenix-embed]";
  var PLAY_ATTR = "data-phoenix-embed-play";
  var LOADED_ATTR = "data-phoenix-embed-loaded";
  var POSTER_CLASS = "video-media-poster";
  var EMBED_CLASS = "video-media-embed";
  var SRC_ATTR = "data-embed-src";
  var TITLE_ATTR = "data-video-title";
  var pending = [];

  function consentGranted() {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === "granted";
    } catch (err) {
      return false;
    }
  }

  function hasClass(node, name) {
    var spelled = " " + (node.getAttribute("class") || "") + " ";
    return spelled.indexOf(" " + name + " ") !== -1;
  }

  function facadeFrom(node) {
    while (node && node !== document) {
      if (node.getAttribute && node.getAttribute("data-phoenix-embed")) {
        return node;
      }
      node = node.parentNode;
    }
    return null;
  }

  function posterFrom(node) {
    while (node && node !== document) {
      if (node.getAttribute && hasClass(node, POSTER_CLASS)) {
        return node;
      }
      node = node.parentNode;
    }
    return null;
  }

  function providerOf(src) {
    // Only an allowlisted provider prefix is ever injected, whatever a page
    // (or a later mutation pass) puts in the attribute.  These literals are
    // stage3_video_media.PROVIDER_EMBED_PREFIX verbatim -- the prefixes the
    // emitter validated -- and the check stays anchored at the start of the
    // string, never a substring search, so an off-list host cannot be smuggled
    // in behind an allowlisted one.
    if (src.indexOf("https://www.youtube-nocookie.com/embed/") === 0) {
      return "youtube";
    }
    if (src.indexOf("https://player.vimeo.com/video/") === 0) {
      return "vimeo";
    }
    return "";
  }

  function activationSrc(provider, src) {
    // The consent flags arrive from the same builder that produced ``src``, so
    // the activated player starts muted; unmuting is a second gesture, on the
    // player's own control.  A facade that already carries the builder's query
    // (the curated include) keeps it and gains only the click-time origin; a
    // bare prefix URL (the article embeds) gains its provider's flags here.
    // Either way the activated src carries exactly one "?" and no duplicated
    // key, and the page origin is appended under the parameter name the
    // builder publishes, because only the running page knows it.
    var activatedSrc = src;
    if (activatedSrc.indexOf("?") === -1) {
      var query = EMBED_QUERIES[provider] || EMBED_QUERY;
      activatedSrc = src + query;
    }
    activatedSrc +=
      (activatedSrc.indexOf("?") === -1 ? "?" : "&") +
      ORIGIN_PARAM + "=" + encodeURIComponent(window.location.origin);
    return activatedSrc;
  }

  function loadFacade(facade) {
    if (!facade || facade.getAttribute(LOADED_ATTR) === "1") {
      return;
    }
    var src = facade.getAttribute(SRC_ATTR) || "";
    var provider = providerOf(src);
    if (!provider) {
      return;
    }
    facade.setAttribute(LOADED_ATTR, "1");
    var play = facade.querySelector("[" + PLAY_ATTR + "]");
    if (play && play.parentNode) {
      play.parentNode.removeChild(play);
    }
    // The attribute template is a static literal, so no page data is ever
    // parsed as HTML; only the dynamic values go through setAttribute.
    facade.insertAdjacentHTML(
      "beforeend",
      '<iframe loading="lazy" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>'
    );
    var iframe = facade.querySelector("iframe");
    if (!iframe) {
      return;
    }
    iframe.setAttribute("src", activationSrc(provider, src));
    // The curated include carries the entry title in data-video-title and
    // the generator's consent-gated facade in data-embed-title; either one
    // is the frame's accessible name.  A facade with neither (or only a
    // blank value) falls back to a provider name so the title is never the
    // empty string.  data-phoenix-embed carries the provider on the
    // generator facades; the include marks it with data-video-provider.
    var videoTitle =
      facade.getAttribute("data-video-title") ||
      facade.getAttribute("data-embed-title") ||
      "";
    if (!videoTitle.trim()) {
      var providerName =
        facade.getAttribute("data-phoenix-embed") ||
        facade.getAttribute("data-video-provider") ||
        "";
      videoTitle =
        providerName.toLowerCase() === "vimeo" ? "Vimeo video" : "YouTube video";
    }
    iframe.setAttribute("title", videoTitle);
  }

  function loadPoster(poster) {
    if (!poster || poster.getAttribute(LOADED_ATTR) === "1") {
      return;
    }
    var src = poster.getAttribute(SRC_ATTR) || "";
    var provider = providerOf(src);
    if (!provider) {
      return;
    }
    poster.setAttribute(LOADED_ATTR, "1");
    // The frame the section's stylesheet already styles: a poster anchor is
    // replaced rather than joined, so the thumbnail and its play affordance do
    // not survive beside a live player.
    var frame = document.createElement("iframe");
    frame.setAttribute("class", EMBED_CLASS);
    frame.setAttribute("loading", "lazy");
    frame.setAttribute(
      "allow",
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
    );
    frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    frame.setAttribute("allowfullscreen", "");
    frame.setAttribute("title", poster.getAttribute(TITLE_ATTR) || "Video");
    frame.setAttribute("src", activationSrc(provider, src));
    if (poster.parentNode) {
      poster.parentNode.replaceChild(frame, poster);
    }
  }

  function flushPending() {
    var queued = pending.slice();
    pending.length = 0;
    for (var index = 0; index < queued.length; index += 1) {
      if (hasClass(queued[index], POSTER_CLASS)) {
        loadPoster(queued[index]);
      } else {
        loadFacade(queued[index]);
      }
    }
  }

  function handleClick(event) {
    var poster = posterFrom(event.target);
    var target = poster || facadeFrom(event.target);
    if (!target) {
      return;
    }
    if (poster) {
      // A poster is a link to the watch page, so the navigation has to be
      // stopped or the browser leaves for it instead of loading the player.  A
      // modifier click keeps that outbound gesture: it is how a visitor opens
      // the video in a tab of its own.
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      event.preventDefault();
    }
    // Consent is re-read at click time: a choice stored after page load (or
    // made in another tab) is honoured without a reload.
    if (consentGranted()) {
      if (poster) {
        loadPoster(poster);
      } else {
        loadFacade(target);
      }
      return;
    }
    // Without consent the third-party frame is never loaded; the click is
    // remembered and the consent choice is surfaced instead.
    if (pending.indexOf(target) === -1) {
      pending.push(target);
    }
    document.dispatchEvent(new CustomEvent(REQUEST_EVENT));
  }

  document.addEventListener("click", handleClick);
  document.addEventListener(GRANTED_EVENT, flushPending);
})();
