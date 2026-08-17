/* =========================================================
   SANA CROCHET — Shop page
   Grid render + search + category filter + sort
   ========================================================= */

(function () {
  "use strict";

  var S = window.SC;
  var grid, searchBox, sortSel, countEl, pills;

  function state() {
    var s = new URLSearchParams(location.search).get("category") || "all";
    return {
      category: s,
      query: (searchBox ? searchBox.value : "").toLowerCase().trim(),
      sort: sortSel ? sortSel.value : "featured",
    };
  }

  function applyFilters() {
    var st = state();
    var list = S.PRODUCTS.filter(function (p) {
      var inCat = st.category === "all" || p.category === st.category;
      var hay = (p.name + " " + p.description.join(" ") + " " + p.features.join(" ") + " " + S.categoryName(p.category)).toLowerCase();
      var inQ = !st.query || hay.indexOf(st.query) !== -1;
      return inCat && inQ;
    });

    var price = function (p) { return p.price; };
    switch (st.sort) {
      case "price-asc": list.sort(function (a, b) { return price(a) - price(b); }); break;
      case "price-desc": list.sort(function (a, b) { return price(b) - price(a); }); break;
      case "rating": list.sort(function (a, b) { return b.rating - a.rating; }); break;
      default: list.sort(function (a, b) { return (b.reviews || 0) - (a.reviews || 0); });
    }

    if (!list.length) {
      grid.innerHTML =
        '<div class="no-results"><div class="nr-ic">🧶</div><h3>Nothing found</h3>' +
        "<p>Try a different keyword or category.</p></div>";
      countEl.textContent = "0 items";
      return;
    }

    grid.innerHTML = list.map(function (p) { return S.productCardHTML(p); }).join("");
    countEl.textContent = list.length + (list.length === 1 ? " item" : " items");
    observeGrid();
    if (S.initReveal) S.initReveal();
  }

  function observeGrid() {
    var imgs = grid.querySelectorAll("img[loading='lazy']");
    Array.prototype.forEach.call(imgs, function (img) { img.setAttribute("loading", "lazy"); });
  }

  function setActivePill(id) {
    pills.forEach(function (p) {
      p.classList.toggle("active", p.getAttribute("data-cat") === id);
    });
  }

  function boot() {
    grid = document.getElementById("shopGrid");
    if (!grid) return;
    searchBox = document.getElementById("shopSearch");
    sortSel = document.getElementById("shopSort");
    countEl = document.getElementById("shopCount");

    var pillWrap = document.getElementById("filterPills");
    if (pillWrap) {
      pillWrap.innerHTML = '<button class="filter-pill active" data-cat="all">All</button>' +
        S.CATEGORIES.map(function (c) {
          return '<button class="filter-pill" data-cat="' + c.id + '">' + c.name + '</button>';
        }).join("");
    }
    pills = Array.prototype.slice.call(pillWrap ? pillWrap.querySelectorAll(".filter-pill[data-cat]") : []);

    var st = state();
    setActivePill(st.category);

    pills.forEach(function (p) {
      p.addEventListener("click", function () {
        var id = p.getAttribute("data-cat");
        history.replaceState(null, "", "?category=" + id);
        setActivePill(id);
        applyFilters();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    if (searchBox) searchBox.addEventListener("input", function () { applyFilters(); });
    if (sortSel) sortSel.addEventListener("change", function () { applyFilters(); });

    applyFilters();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();