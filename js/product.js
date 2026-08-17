/* =========================================================
   SANA CROCHET — Product detail page
   Gallery, lightbox, options, add-to-cart, related items
   ========================================================= */

(function () {
  "use strict";

  var S = window.SC;
  var p, images, mainImg, thumbsWrap, lightbox;

  var idx = 0;
  var color = null;
  var size = null;
  var qty = 1;

  function boot() {
    var id = new URLSearchParams(location.search).get("id");
    p = S.PRODUCTS.find(function (x) { return x.id === id; });
    if (!p) { location.href = "shop.html"; return; }

    document.title = p.name + " · Sana Crochet";
    renderInfo();
    renderGallery();
    renderRelated();
    initLightbox();
    wireActions();
  }

  function renderInfo() {
    $("#pdCat").textContent = S.categoryName(p.category);
    $("#pdTitle").textContent = p.name;
    $("#pdStars").innerHTML = S.starsHTML(p.rating) + '<span>' + p.rating.toFixed(1) + " · " + p.reviews + " reviews</span>";
    $("#pdPrice").innerHTML = S.fmtPrice(p.price) + (p.oldPrice ? " <small><s>" + S.fmtPrice(p.oldPrice) + "</s></small>" : "");
    $("#pdDesc").innerHTML = p.description.map(function (d) { return "<p>" + d + "</p>"; }).join("");

    var feat = $("#pdFeatures");
    feat.innerHTML = p.features.map(function (f) {
      return '<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>' + f + "</li>";
    }).join("");

    /* colour swatches */
    var swWrap = $("#pdSwatches");
    swWrap.innerHTML = p.colors.map(function (c, i) {
      return '<button class="swatch' + (i === 0 ? " active" : "") + '" data-color="' + c.name + '" style="background:' + c.hex + '" title="' + c.name + '" aria-label="' + c.name + '"></button>';
    }).join("");

    /* sizes */
    var sizeWrap = $("#pdSizes");
    sizeWrap.innerHTML = p.sizes.map(function (s, i) {
      return '<button class="size-pill' + (i === 0 ? " active" : "") + '" data-size="' + s.name + '" data-price="' + s.price + '">' + s.name + " · " + S.fmtPrice(s.price) + "</button>";
    }).join("");

    /* meta */
    $("#pdSku").textContent = p.sku;
    $("#pdCatMeta").textContent = S.categoryName(p.category);
    $("#pdNoteMeta").textContent = "Made to order in 2–5 days";
  }

  function renderGallery() {
    images = p.images;
    mainImg = document.getElementById("pdMainImg");
    thumbsWrap = document.getElementById("pdThumbs");

    setMain(0);
    thumbsWrap.innerHTML = images.map(function (img, i) {
      return '<button class="pd-thumb' + (i === 0 ? " active" : "") + '" data-i="' + i + '" aria-label="View image ' + (i + 1) + '">' +
        '<img src="' + img.src + '" alt="' + img.alt + '" loading="lazy"></button>';
    }).join("");

    thumbsWrap.addEventListener("click", function (e) {
      var t = e.target.closest(".pd-thumb");
      if (t) setMain(parseInt(t.getAttribute("data-i"), 10));
    });
  }

  function setMain(i) {
    idx = i;
    mainImg.src = images[i].src;
    mainImg.alt = images[i].alt;
    mainImg.closest(".pd-main").dataset.i = i;
    var thumbs = thumbsWrap ? thumbsWrap.querySelectorAll(".pd-thumb") : [];
    Array.prototype.forEach.call(thumbs, function (t, n) { t.classList.toggle("active", n === i); });
  }

  function wireActions() {
    /* swatches */
    document.getElementById("pdSwatches").addEventListener("click", function (e) {
      var s = e.target.closest(".swatch");
      if (!s) return;
      color = s.getAttribute("data-color");
      document.querySelectorAll("#pdSwatches .swatch").forEach(function (x) { x.classList.toggle("active", x === s); });
    });

    /* sizes */
    document.getElementById("pdSizes").addEventListener("click", function (e) {
      var s = e.target.closest(".size-pill");
      if (!s) return;
      size = s.getAttribute("data-size");
      document.querySelectorAll("#pdSizes .size-pill").forEach(function (x) { x.classList.toggle("active", x === s); });
      var price = parseFloat(s.getAttribute("data-price"));
      document.getElementById("pdPrice").innerHTML = S.fmtPrice(price) + (p.oldPrice ? " <small><s>" + S.fmtPrice(p.oldPrice) + "</s></small>" : "");
    });

    /* qty */
    var qtyInput = document.getElementById("pdQty");
    document.getElementById("qtyMinus").addEventListener("click", function () { qtyInput.value = Math.max(1, parseInt(qtyInput.value, 10) - 1); });
    document.getElementById("qtyPlus").addEventListener("click", function () { qtyInput.value = Math.min(99, parseInt(qtyInput.value, 10) + 1); });

    /* add to cart */
    document.getElementById("pdAdd").addEventListener("click", function () {
      var q = parseInt(qtyInput.value, 10) || 1;
      var variant = [color, size].filter(Boolean).join(" · ");
      S.addToCart(p.id, q, variant);
    });

    /* whatsapp */
    document.getElementById("pdWa").addEventListener("click", function () {
      var msg = "Hello Sana Crochet! 🧶%0A%0AI'm interested in: *" + p.name + "*%0A" +
        (color ? "Colour: " + color + "%0A" : "") +
        (size ? "Size: " + size + "%0A" : "") +
        "Qty: " + qtyInput.value + "%0A%0APrice: " + S.fmtPrice(p.price);
      window.open("https://wa.me/" + S.BRAND.whatsapp + "?text=" + msg, "_blank");
    });
  }

  function renderRelated() {
    var wrap = document.getElementById("relatedGrid");
    if (!wrap) return;
    var same = S.PRODUCTS.filter(function (x) { return x.id !== p.id && x.category === p.category; });
    var rest = S.PRODUCTS.filter(function (x) { return x.id !== p.id && x.category !== p.category; });
    var picks = same.concat(rest).slice(0, 4);
    wrap.innerHTML = picks.map(function (x) { return S.productCardHTML(x); }).join("");
    if (S.initReveal) S.initReveal();
  }

  /* ---------- Lightbox ---------- */
  function initLightbox() {
    lightbox = document.getElementById("lightbox");
    var main = document.querySelector(".pd-main");

    main.addEventListener("click", function () { openLB(idx); });

    document.getElementById("lbClose").addEventListener("click", closeLB);
    document.getElementById("lbPrev").addEventListener("click", function () { navLB(-1); });
    document.getElementById("lbNext").addEventListener("click", function () { navLB(1); });

    document.addEventListener("keydown", function (e) {
      if (!lightbox.classList.contains("is-open")) return;
      if (e.key === "Escape") closeLB();
      if (e.key === "ArrowLeft") navLB(-1);
      if (e.key === "ArrowRight") navLB(1);
    });

    var startX = null;
    lightbox.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
    lightbox.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) navLB(dx < 0 ? 1 : -1);
      startX = null;
    }, { passive: true });

    lightbox.addEventListener("click", function (e) { if (e.target === lightbox) closeLB(); });
  }

  function openLB(i) {
    idx = i;
    renderLB();
    lightbox.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }
  function closeLB() {
    lightbox.classList.remove("is-open");
    document.body.style.overflow = "";
  }
  function navLB(d) { idx = (idx + d + images.length) % images.length; renderLB(); }

  function renderLB() {
    var stage = document.getElementById("lbStage");
    stage.innerHTML = '<div class="lb-slide active"><img src="' + images[idx].src + '" alt="' + images[idx].alt + '"></div>';
    document.getElementById("lbCount").textContent = (idx + 1) + " / " + images.length;
    document.getElementById("lbCaption").textContent = images[idx].alt;
    var dots = document.getElementById("lbDots");
    dots.innerHTML = images.map(function (_, n) {
      return '<span class="lb-dot' + (n === idx ? " active" : "") + '" data-i="' + n + '"></span>';
    }).join("");
    Array.prototype.forEach.call(dots.querySelectorAll(".lb-dot"), function (d) {
      d.addEventListener("click", function () { idx = parseInt(d.getAttribute("data-i"), 10); renderLB(); });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();