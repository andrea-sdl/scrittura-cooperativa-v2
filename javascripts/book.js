/* Reader comforts: text size, page color, bookmark, progress, page turns. */
(function () {
  "use strict";

  var root = document.documentElement;
  var SIZES = ["s", "m", "l", "xl"];

  function load(key) {
    try { return localStorage.getItem("scv2:" + key); } catch (e) { return null; }
  }
  function save(key, value) {
    try { localStorage.setItem("scv2:" + key, value); } catch (e) {}
  }

  function currentTheme() {
    var t = root.getAttribute("data-theme");
    if (t) return t;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "notte" : "carta";
  }

  function setupReader() {
    var toggle = document.querySelector(".reader-toggle");
    var panel = document.getElementById("reader-panel");
    if (!toggle || !panel) return;

    function syncPressed() {
      var theme = currentTheme();
      panel.querySelectorAll("[data-theme-choice]").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.getAttribute("data-theme-choice") === theme));
      });
    }

    function setOpen(open) {
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
    }

    toggle.addEventListener("click", function () {
      syncPressed();
      setOpen(panel.hidden);
    });

    document.addEventListener("click", function (e) {
      if (!panel.hidden && !e.target.closest(".reader")) setOpen(false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) {
        setOpen(false);
        toggle.focus();
      }
    });

    panel.addEventListener("click", function (e) {
      var sizeBtn = e.target.closest("[data-size-step]");
      if (sizeBtn) {
        var i = SIZES.indexOf(root.getAttribute("data-size") || "m");
        var next = SIZES[Math.max(0, Math.min(SIZES.length - 1, i + Number(sizeBtn.getAttribute("data-size-step"))))];
        root.setAttribute("data-size", next);
        save("size", next);
      }
      var themeBtn = e.target.closest("[data-theme-choice]");
      if (themeBtn) {
        var theme = themeBtn.getAttribute("data-theme-choice");
        root.setAttribute("data-theme", theme);
        save("theme", theme);
        syncPressed();
      }
    });
  }

  function isBlank(node) {
    if (node.nodeType === Node.COMMENT_NODE) return true;
    if (node.nodeType === Node.TEXT_NODE) return !node.textContent.trim();
    if (node.nodeType !== Node.ELEMENT_NODE) return false;
    if (node.tagName === "BR") return true;
    return node.tagName === "P" && !node.textContent.trim() && !node.querySelector("img");
  }

  // Old posts start with empty paragraphs and line breaks; remove them so the
  // first line of prose sits right under the illustration.
  function trimLeading(el) {
    var node = el.firstChild;
    while (node) {
      var next = node.nextSibling;
      if (isBlank(node)) {
        el.removeChild(node);
      } else if (node.nodeType === Node.ELEMENT_NODE && node.classList.contains("aligncenter")) {
        // keep the illustration, then keep trimming after it
      } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName === "SPAN" && !node.querySelector("img")) {
        trimLeading(node);
        return;
      } else {
        return;
      }
      node = next;
    }
  }

  // Trailing line breaks make the last line of a story justify edge to edge.
  function trimTrailing(el) {
    var node = el.lastChild;
    while (node) {
      var prev = node.previousSibling;
      if (isBlank(node)) {
        el.removeChild(node);
      } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName === "SPAN" && !node.querySelector("img")) {
        trimTrailing(node);
        return;
      } else {
        return;
      }
      node = prev;
    }
  }

  // Typewriter quotes from the 2008 posts become book quotes: "…" → “…”,
  // it's → it’s, <<…>> → «…». Only text nodes change; markup stays as it is.
  function smartQuotes(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    var prev = "\n";
    var opensAfter = /[\s(\[«“‘—–\-\n]/;
    var node;
    while ((node = walker.nextNode())) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.tagName === "BR") prev = "\n";
        continue;
      }
      var src = node.nodeValue.replace(/<</g, "«").replace(/>>/g, "»");
      if (!/["']/.test(src) && src === node.nodeValue) {
        if (src) prev = src.charAt(src.length - 1);
        continue;
      }
      var out = "";
      for (var i = 0; i < src.length; i++) {
        var c = src.charAt(i);
        if (c === '"') c = opensAfter.test(prev) ? "“" : "”";
        else if (c === "'") c = opensAfter.test(prev) ? "‘" : "’";
        out += c;
        prev = c;
      }
      node.nodeValue = out;
    }
  }

  function addDropCap(text) {
    var walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.textContent.trim()) return NodeFilter.FILTER_SKIP;
        if (n.parentElement.closest('.aligncenter, span[style*="font-size"]')) return NodeFilter.FILTER_SKIP;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var node = walker.nextNode();
    if (!node) return;
    var value = node.textContent.replace(/^\s+/, "");
    var match = value.match(/^([«“"'‘]*)(\S)/);
    if (!match || !/[A-Za-zÀ-ÿ0-9]/.test(match[2])) return;
    var cap = document.createElement("span");
    cap.className = "dropcap";
    cap.setAttribute("aria-hidden", "true");
    cap.textContent = match[1] + match[2];
    var rest = document.createTextNode(value.slice(match[0].length));
    var label = document.createElement("span");
    label.className = "visually-hidden";
    label.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap";
    label.textContent = match[0];
    var parent = node.parentNode;
    parent.insertBefore(label, node);
    parent.insertBefore(cap, node);
    parent.insertBefore(rest, node);
    parent.removeChild(node);
  }

  function setupProgress() {
    var bar = document.querySelector(".progress span");
    if (!bar) return;
    var ticking = false;
    function update() {
      ticking = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 1;
      bar.style.width = (ratio * 100).toFixed(2) + "%";
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  function setupPageTurns() {
    document.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.target.closest("input, textarea, select, [contenteditable], .reader-panel")) return;
      var rel = e.key === "ArrowLeft" ? "prev" : e.key === "ArrowRight" ? "next" : null;
      if (!rel) return;
      var link = document.querySelector('.page-turn a[rel="' + rel + '"]');
      if (link) window.location.href = link.href;
    });
  }

  function setupBookmark() {
    var story = document.querySelector(".story[data-url]");
    if (story) {
      save("last", JSON.stringify({ url: story.getAttribute("data-url"), title: story.getAttribute("data-title") }));
      return;
    }
    var resume = document.getElementById("resume");
    var last = null;
    try { last = JSON.parse(load("last") || "null"); } catch (e) {}
    if (!last || !last.url || last.url.charAt(0) !== "/") return;
    document.querySelectorAll(".toc-list a").forEach(function (a) {
      if (a.getAttribute("href") === last.url) {
        a.classList.add("bookmark");
        a.setAttribute("title", "Qui ti eri fermato");
      }
    });
    if (resume) {
      resume.href = last.url;
      resume.querySelector("em").textContent = last.title || "dove eri rimasto";
      resume.hidden = false;
    }
  }

  function setupComments() {
    var box = document.getElementById("commenti");
    if (!box) return;
    box.addEventListener("toggle", function () {
      if (!box.open || box.getAttribute("data-loaded")) return;
      box.setAttribute("data-loaded", "1");
      var shortname = box.getAttribute("data-disqus-shortname");
      var url = box.getAttribute("data-disqus-url");
      window.disqus_config = function () { this.page.url = url; };
      var s = document.createElement("script");
      s.src = "https://" + shortname + ".disqus.com/embed.js";
      s.async = true;
      s.setAttribute("data-timestamp", String(Date.now()));
      document.head.appendChild(s);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    setupReader();
    document.querySelectorAll(".text, .opener-title, .toc-title, .pt-title").forEach(smartQuotes);
    var text = document.querySelector(".story-page .text");
    if (text) {
      trimLeading(text);
      trimTrailing(text);
      addDropCap(text);
    }
    setupProgress();
    setupPageTurns();
    setupBookmark();
    setupComments();
  });
})();
