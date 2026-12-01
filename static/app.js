(function () {
  "use strict";

  var norm = function (s) {
    return (s || "").toLowerCase().replace(/[\s\-_.·/]/g, "");
  };

  /* ------------------------------------------------ 모델명 복사 (상세 페이지) */
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy");
      var done = function () {
        var old = btn.textContent;
        btn.textContent = "복사됨 ✓";
        setTimeout(function () { btn.textContent = old; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, done);
      } else {
        var ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(ta);
        done();
      }
    });
  });

  /* ------------------------------------------------ 메인 검색/필터 */
  var list = document.getElementById("q");
  if (!list) return;

  var cards = Array.prototype.slice.call(document.querySelectorAll(".card"));
  var blocks = Array.prototype.slice.call(document.querySelectorAll("[data-brand-block]"));
  var results = document.getElementById("results");
  var empty = document.getElementById("no-result");
  var clearBtn = document.getElementById("q-clear");
  var resetBtn = document.getElementById("reset");
  var emptyReset = document.getElementById("no-result-reset");
  var chips = Array.prototype.slice.call(document.querySelectorAll(".chip-filter"));
  var total = cards.length;

  var state = { q: "", brand: [], type: [], form: [], os: [] };
  var moreFilters = document.querySelector(".more-filters");
  if (moreFilters && window.matchMedia("(max-width: 760px)").matches) {
    moreFilters.open = false;
  }

  function readUrl() {
    var p = new URLSearchParams(location.search);
    state.q = p.get("q") || "";
    ["brand", "type", "form", "os"].forEach(function (k) {
      var v = p.get(k);
      state[k] = v ? v.split(",").filter(Boolean) : [];
    });
    list.value = state.q;
    chips.forEach(function (c) {
      var k = c.getAttribute("data-filter");
      c.setAttribute("aria-pressed", state[k].indexOf(c.getAttribute("data-value")) >= 0 ? "true" : "false");
    });
  }

  function writeUrl() {
    var p = new URLSearchParams();
    if (state.q) p.set("q", state.q);
    ["brand", "type", "form", "os"].forEach(function (k) {
      if (state[k].length) p.set(k, state[k].join(","));
    });
    var qs = p.toString();
    try {
      history.replaceState(null, "", qs ? "?" + qs : location.pathname + location.hash);
    } catch (e) {}
  }

  function matches(card) {
    if (state.q) {
      var q = norm(state.q);
      var hay = norm(card.getAttribute("data-q"));
      if (hay.indexOf(q) < 0) return false;
    }
    if (state.brand.length && state.brand.indexOf(card.getAttribute("data-brand")) < 0) return false;
    if (state.type.length && state.type.indexOf(card.getAttribute("data-type")) < 0) return false;
    if (state.form.length && state.form.indexOf(card.getAttribute("data-form")) < 0) return false;
    if (state.os.length) {
      var os = (card.getAttribute("data-os") || "").split(" ");
      var ok = state.os.every(function (need) { return os.indexOf(need) >= 0; });
      if (!ok) return false;
    }
    return true;
  }

  function apply() {
    var shown = 0;
    var perBrand = {};
    cards.forEach(function (card) {
      var ok = matches(card);
      card.hidden = !ok;
      if (ok) {
        shown += 1;
        var b = card.getAttribute("data-brand");
        perBrand[b] = (perBrand[b] || 0) + 1;
      }
    });

    blocks.forEach(function (block) {
      block.hidden = !perBrand[block.getAttribute("data-brand-block")];
    });

    if (results) {
      results.textContent = shown === total
        ? total + "개 모델"
        : shown + "개 모델 / 전체 " + total + "개";
    }
    if (empty) empty.hidden = shown !== 0;
    if (clearBtn) clearBtn.hidden = !state.q;

    var filtered = state.q || state.brand.length || state.type.length || state.form.length || state.os.length;
    if (!filtered) {
      if (results) results.textContent = total + "개 모델";
    }
  }

  list.addEventListener("input", function () {
    state.q = list.value.trim();
    apply();
    writeUrl();
  });
  list.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      list.value = "";
      state.q = "";
      apply();
      writeUrl();
    }
  });
  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      list.value = "";
      state.q = "";
      apply();
      writeUrl();
      list.focus();
    });
  }

  chips.forEach(function (c) {
    c.addEventListener("click", function () {
      var k = c.getAttribute("data-filter");
      var v = c.getAttribute("data-value");
      var i = state[k].indexOf(v);
      if (i >= 0) state[k].splice(i, 1);
      else state[k].push(v);
      c.setAttribute("aria-pressed", i >= 0 ? "false" : "true");
      apply();
      writeUrl();
    });
  });

  function reset() {
    state = { q: "", brand: [], type: [], form: [], os: [] };
    list.value = "";
    chips.forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
    apply();
    writeUrl();
  }
  if (resetBtn) resetBtn.addEventListener("click", reset);
  if (emptyReset) emptyReset.addEventListener("click", reset);

  document.addEventListener("keydown", function (e) {
    if (e.key === "/" && document.activeElement !== list) {
      e.preventDefault();
      list.focus();
      list.select();
    }
  });

  readUrl();
  apply();
})();
