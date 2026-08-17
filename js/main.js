/* =========================================================
   SANA CROCHET — Shared behaviours
   Header, nav, cart, reveal, lazy-load, lightbox, toasts
   ========================================================= */

(function () {
  "use strict";

  var S = window.SC = window.SC || {};

  /* ---------- Helpers ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  function fmtPrice(n) { return "$" + Number(n).toFixed(2).replace(/.00$/, ""); }

  function starsHTML(rating) {
    var full = Math.round(rating);
    var out = "";
    for (var i = 1; i <= 5; i++) out += i <= full ? "★" : "☆";
    return '<span class="stars" aria-label="' + rating + ' out of 5 stars">' + out + "</span>";
  }

  function categoryName(id) {
    var c = S.CATEGORIES.find(function (c) { return c.id === id; });
    return c ? c.name : "Handmade";
  }

  function productURL(id) { return "product.html?id=" + id; }

  /* ---------- Product card ---------- */
  function productCardHTML(p, opts) {
    opts = opts || {};
    var img = p.images[0];
    var tag = p.tag ? '<span class="pc-tag pc-tag--' + p.tag + '">' + p.tag + "</span>" : "";
    var old = p.oldPrice ? '<small> <s>' + fmtPrice(p.oldPrice) + "</s></small>" : "";
    var quick = opts.quick === false ? "" :
      '<button class="pc-quick btn btn--primary btn--sm" data-add="' + p.id + '" aria-label="Add to cart">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>' +
        "Add to Cart" +
      "</button>";
    return (
      '<article class="product-card" data-reveal>' +
        '<a class="pc-media" href="' + productURL(p.id) + '">' +
          '<img src="' + img.src + '" alt="' + img.alt + '" loading="lazy">' +
          tag +
        "</a>" +
        quick +
        '<div class="pc-body">' +
          '<span class="pc-cat">' + categoryName(p.category) + "</span>" +
          '<a class="pc-name" href="' + productURL(p.id) + '">' + p.name + "</a>" +
          '<p class="pc-desc">' + (p.features[0] || "") + "</p>" +
          '<div class="pc-foot">' +
            '<span class="pc-price">' + fmtPrice(p.price) + old + "</span>" +
            '<button class="pc-add" data-add="' + p.id + '" aria-label="Add ' + p.name + ' to cart">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>' +
            "</button>" +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  /* ---------- Header scroll ---------- */
  function initHeader() {
    var header = $(".header");
    if (!header) return;
    function onScroll() { header.classList.toggle("is-scrolled", window.scrollY > 8); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Mobile nav ---------- */
  function initMobileNav() {
    var toggle = $(".nav-toggle");
    var nav = $(".mobile-nav");
    var overlay = $(".overlay");
    var close = $(".mobile-nav-close");
    if (!nav) return;

    function open() { nav.classList.add("is-open"); document.body.style.overflow = "hidden"; if (overlay) overlay.classList.add("is-open"); }
    function closeFn() { nav.classList.remove("is-open"); document.body.style.overflow = ""; if (overlay) overlay.classList.remove("is-open"); }

    if (toggle) toggle.addEventListener("click", open);
    if (close) close.addEventListener("click", closeFn);
    if (overlay) overlay.addEventListener("click", function (e) { if (nav.classList.contains("is-open")) closeFn(); });
    $$(".mobile-nav-links a", nav).forEach(function (a) { a.addEventListener("click", closeFn); });
  }

  /* ---------- Cart ---------- */
  var CART_KEY = "sana_cart";
  function readCart() { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; } }
  function writeCart(cart) { localStorage.setItem(CART_KEY, JSON.stringify(cart)); }

  function productById(id) { return S.PRODUCTS.find(function (p) { return p.id === id; }); }

  function cartTotal(cart) {
    return cart.reduce(function (sum, it) {
      var p = productById(it.id);
      return sum + (p ? p.price : 0) * it.qty;
    }, 0);
  }
  function cartCount(cart) {
    return cart.reduce(function (sum, it) { return sum + it.qty; }, 0);
  }

  function refreshCartUI() {
    var badge = $(".cart-badge");
    var cart = readCart();
    var n = cartCount(cart);
    if (badge) {
      badge.textContent = n;
      badge.classList.toggle("hidden", n === 0);
    }
    renderCartDrawer();
  }

  function toast(msg, href, linkText) {
    var wrap = $(".toast-wrap");
    if (!wrap) return;
    var el = document.createElement("div");
    el.className = "toast";
    el.innerHTML =
      '<span class="t-ic">✓</span><span>' + msg + "</span>" +
      (href ? ' <a href="' + href + '">' + (linkText || "View cart") + "</a>" : "");
    wrap.appendChild(el);
    setTimeout(function () {
      el.classList.add("out");
      setTimeout(function () { el.remove(); }, 400);
    }, 3200);
  }

  function addToCart(id, qty, variant) {
    var cart = readCart();
    var found = cart.find(function (it) { return it.id === id && it.variant === (variant || ""); });
    if (found) found.qty += qty || 1;
    else cart.push({ id: id, qty: qty || 1, variant: variant || "" });
    writeCart(cart);
    refreshCartUI();
    var p = productById(id);
    toast((p ? p.name : "Item") + " added to your cart");
  }

  function renderCartDrawer() {
    var body = $(".cd-body");
    var foot = $(".cd-foot");
    if (!body) return;
    var cart = readCart();

    if (cart.length === 0) {
      body.innerHTML = '<div class="cd-empty"><div class="cd-empty-ic">🧶</div><p>Your basket is empty.<br>Fill it with handmade goodness!</p></div>';
      if (foot) foot.innerHTML =
        '<a class="btn btn--primary btn--block" href="shop.html">Browse the shop</a>' +
        '<p class="cd-note">Every purchase supports a small, hand-powered studio.</p>';
      return;
    }

    body.innerHTML = cart.map(function (it) {
      var p = productById(it.id);
      if (!p) return "";
      return (
        '<div class="cd-item" data-id="' + it.id + '">' +
          '<a href="' + productURL(it.id) + '"><img src="' + p.images[0].src + '" alt="' + p.name + '" loading="lazy"></a>' +
          '<div><b>' + p.name + "</b>" +
            (it.variant ? '<div class="cd-variant">' + it.variant + "</div>" : "") +
            '<div class="cd-qty">' +
              '<button data-dec="' + it.id + '" aria-label="Decrease quantity">−</button>' +
              "<span>" + it.qty + "</span>" +
              '<button data-inc="' + it.id + '" aria-label="Increase quantity">+</button>' +
            "</div>" +
          "</div>" +
          '<div style="text-align:right">' +
            '<button class="cd-remove" data-remove="' + it.id + '" aria-label="Remove item">✕</button>' +
            '<div class="cd-price">' + fmtPrice((p.price || 0) * it.qty) + "</div>" +
          "</div>" +
        "</div>"
      );
    }).join("");

    var total = cartTotal(cart);
    foot.innerHTML =
      '<div class="cd-total"><span>Subtotal</span><b>' + fmtPrice(total) + "</b></div>" +
      '<button class="btn btn--wa btn--block" id="waCheckout">' +
        '<svg viewBox="0 0 24 24" fill="currentColor" style="width:18px;height:18px"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2Zm5 14.2c-.2.6-1.2 1.2-1.7 1.2-.4.1-1 .1-1.6-.1a13 13 0 0 1-5.9-5.2c-.3-.6-.6-1.3-.5-2 .1-.6.5-1.1 1-1.4.2-.2.5-.2.7-.2h.5c.2 0 .4-.1.6.4l.7 1.6c.1.2 0 .4-.1.6l-.4.5c-.1.2-.2.3-.1.5a7 7 0 0 0 3.2 2.9c.2.1.3.1.5-.1l.7-.8c.2-.2.4-.2.6-.1l1.6.8c.2.1.4.2.4.4Z"/></svg>' +
        "Checkout on WhatsApp" +
      "</button>" +
      '<p class="cd-note">You\'ll confirm details &amp; payment on WhatsApp.</p>';
  }

  function wireCartDrawer() {
    var drawer = $(".cart-drawer");
    var openBtn = $(".cart-toggle");
    var overlay = $(".overlay");
    if (!drawer) return;

    function open() { drawer.classList.add("is-open"); document.body.style.overflow = "hidden"; if (overlay) overlay.classList.add("is-open"); renderCartDrawer(); }
    function close() { drawer.classList.remove("is-open"); document.body.style.overflow = ""; if (overlay) overlay.classList.remove("is-open"); }

    if (openBtn) openBtn.addEventListener("click", open);
    $$(".cd-close").forEach(function (b) { b.addEventListener("click", close); });
    if (overlay) overlay.addEventListener("click", function () { close(); });

    document.addEventListener("click", function (e) {
      var add = e.target.closest("[data-add]");
      if (add) { e.preventDefault(); addToCart(add.getAttribute("data-add")); return; }
      var inc = e.target.closest("[data-inc]");
      if (inc) { changeQty(inc.getAttribute("data-inc"), 1); return; }
      var dec = e.target.closest("[data-dec]");
      if (dec) { changeQty(dec.getAttribute("data-dec"), -1); return; }
      var rem = e.target.closest("[data-remove]");
      if (rem) { removeItem(rem.getAttribute("data-remove")); return; }
      var wa = e.target.closest("#waCheckout");
      if (wa) { checkoutWA(); }
    });
  }

  function checkoutWA() {
    var cart = readCart();
    var lines = cart.map(function (it) {
      var p = productById(it.id);
      return "- " + (p ? p.name : it.id) + " × " + it.qty + " — " + fmtPrice((p ? p.price : 0) * it.qty);
    });
    var msg = "Hello Sana Crochet! 🧶%0A%0AI'd like to order:%0A" + lines.join("%0A") + "%0A%0ATotal: " + fmtPrice(cartTotal(cart));
    window.open("https://wa.me/" + S.BRAND.whatsapp + "?text=" + msg, "_blank");
  }

  function changeQty(id, delta) {
    var cart = readCart();
    var it = cart.find(function (i) { return i.id === id; });
    if (!it) return;
    it.qty += delta;
    if (it.qty <= 0) cart = cart.filter(function (i) { return i.id !== id; });
    writeCart(cart);
    refreshCartUI();
  }
  function removeItem(id) {
    var cart = readCart().filter(function (i) { return i.id !== id; });
    writeCart(cart);
    refreshCartUI();
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    var els = $$("[data-reveal]");
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Lazy images ---------- */
  function initLazy() {
    var imgs = $$("img.lazy");
    if (!imgs.length) return;
    if (!("IntersectionObserver" in window)) {
      imgs.forEach(function (img) {
        if (img.dataset.src) img.src = img.dataset.src;
        img.classList.add("loaded");
      });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var img = en.target;
        if (img.dataset.src) { img.src = img.dataset.src; img.removeAttribute("data-src"); }
        img.classList.add("loaded");
        io.unobserve(img);
      });
    }, { rootMargin: "200px" });
    imgs.forEach(function (img) { io.observe(img); });
  }

  /* ---------- Accordion ---------- */
  function initAccordion() {
    $$(".acc-item").forEach(function (item) {
      var head = $(".acc-head", item);
      if (!head) return;
      head.addEventListener("click", function () {
        var open = item.classList.contains("open");
        $$(".acc-item.open").forEach(function (o) {
          o.classList.remove("open");
          var b = $(".acc-body", o); if (b) b.style.maxHeight = null;
        });
        if (!open) {
          item.classList.add("open");
          var body = $(".acc-body", item);
          if (body) body.style.maxHeight = body.scrollHeight + "px";
        }
      });
    });
  }

  /* ---------- Testimonial slider (home) ---------- */
  function initTestimonialSlider() {
    var slider = $("[data-testi-slider]");
    if (!slider) return;
    var slides = $$(".testi-card", slider);
    var dots = $$(".t-dot", slider);
    var idx = 0;

    function show(i) {
      idx = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) { s.classList.toggle("active", n === idx); s.style.display = n === idx ? "" : "none"; });
      dots.forEach(function (d, n) { d.classList.toggle("active", n === idx); });
    }
    dots.forEach(function (d, n) { d.addEventListener("click", function () { show(n); }); });
    setInterval(function () { show(idx + 1); }, 7000);
    show(0);
  }

  /* ---------- Newsletter ---------- */
  function initNewsletter() {
    $$("[data-newsletter]").forEach(function (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var input = $("input", form);
        if (!input || !input.value) return;
        toast("Welcome to the Sana Crochet circle!", "shop.html", "Shop now");
        input.value = "";
      });
    });
  }

  /* ---------- File upload preview ---------- */
  function initFileUpload() {
    $$("[data-upload]").forEach(function (drop) {
      var input = $("input[type=file]", drop);
      var preview = $("[data-upload-preview]", drop);
      var nameEl = $(".file-name", drop);
      if (!input) return;

      function onFiles(files) {
        if (!files || !files.length) return;
        if (nameEl) nameEl.textContent = files.length + " image(s) selected — " + files[0].name;
        preview.innerHTML = "";
        Array.prototype.slice.call(files, 0, 4).forEach(function (f) {
          var url = URL.createObjectURL(f);
          var img = document.createElement("img");
          img.src = url;
          img.alt = "Upload preview";
          preview.appendChild(img);
        });
      }
      input.addEventListener("change", function () { onFiles(input.files); });
      drop.addEventListener("click", function (e) { if (e.target.tagName !== "INPUT") input.click(); });
      ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("drag"); }); });
      ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("drag"); }); });
      drop.addEventListener("drop", function (e) { if (e.dataTransfer) onFiles(e.dataTransfer.files); });
    });
  }

  /* ---------- Back to top ---------- */
  function initToTop() {
    var btn = $(".to-top");
    if (!btn) return;
    window.addEventListener("scroll", function () { btn.classList.toggle("show", window.scrollY > 500); }, { passive: true });
    btn.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  }

  /* ---------- Footer year ---------- */
  function initYear() {
    $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  }

  /* ---------- Auto-render product grids ---------- */
  function initProductGrids() {
    $$("[data-featured]").forEach(function (grid) {
      var ids = grid.getAttribute("data-featured").split(",").map(function (s) { return s.trim(); });
      var quick = grid.getAttribute("data-quick") !== "false";
      var html = ids.map(function (id) {
        var p = productById(id);
        return p ? productCardHTML(p, { quick: quick }) : "";
      }).join("");
      grid.innerHTML = html;
      initReveal();
      initLazy();
    });
  }

  /* ---------- Boot ---------- */
  function boot() {
    initHeader();
    initMobileNav();
    wireCartDrawer();
    refreshCartUI();
    initReveal();
    initLazy();
    initAccordion();
    initTestimonialSlider();
    initNewsletter();
    initFileUpload();
    initToTop();
    initYear();
    initProductGrids();

    S.fmtPrice = fmtPrice;
    S.starsHTML = starsHTML;
    S.categoryName = categoryName;
    S.productCardHTML = productCardHTML;
    S.productURL = productURL;
    S.addToCart = addToCart;
    S.toast = toast;
    S.initReveal = initReveal;
    S.initLazy = initLazy;
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();