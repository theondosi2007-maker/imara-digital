/* Imara Digital — site script. No dependencies. */
(function () {
  "use strict";
  var d = document, w = window, C = w.IMARA || {};
  d.documentElement.classList.remove("no-js");
  var reduced = w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- analytics helper ---- */
  function track(name, params) { try { if (typeof w.gtag === "function") w.gtag("event", name, params || {}); } catch (e) {} }
  d.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var h = a.getAttribute("href");
    if (h.indexOf("wa.me/") > -1) track("whatsapp_click", { link_location: a.getAttribute("data-loc") || (a.closest("[id]") || {}).id || "page" });
    else if (h.indexOf("mailto:") === 0) track("email_click", {});
  });

  /* ---- cookie notice (visitors in Europe only) ---- */
  var ck = d.getElementById("cookie");
  function store(v) { try { localStorage.setItem("imara-consent", v); } catch (e) {} }
  function stored() { try { return localStorage.getItem("imara-consent"); } catch (e) { return null; } }
  if (w.IMARA_EU && ck) {
    var setLink = d.querySelector("[data-cookie-settings]");
    if (setLink) { setLink.hidden = false; setLink.addEventListener("click", function () { ck.hidden = false; }); }
    if (!stored()) ck.hidden = false;
    ck.addEventListener("click", function (e) {
      var b = e.target.closest("[data-consent]"); if (!b) return;
      var v = b.getAttribute("data-consent"); store(v); ck.hidden = true;
      if (v === "yes" && w.imaraLoadGA) w.imaraLoadGA();
      if (v === "no" && w.imaraGA) { try { location.reload(); } catch (x) {} }
    });
  }

  /* ---- nav ---- */
  var nav = d.querySelector(".nav"), hero = d.querySelector(".hero, .page-hero");
  function onScroll() {
    var y = w.scrollY || 0;
    if (nav && !nav.classList.contains("light")) { var hb = hero ? hero.offsetHeight - 72 : 0; nav.classList.toggle("solid", y > hb); nav.classList.toggle("glass", y > 24 && y <= hb); }
    var bar = d.querySelector(".mbar");
    if (bar) bar.classList.toggle("show", y > (hero ? hero.offsetHeight * 0.6 : 400));
  }
  w.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  var sheet = d.getElementById("sheet"), openBtn = d.querySelector(".menu-btn");
  function setSheet(open) {
    if (!sheet) return;
    sheet.classList.toggle("open", open);
    sheet.setAttribute("aria-hidden", open ? "false" : "true");
    if (openBtn) openBtn.setAttribute("aria-expanded", open ? "true" : "false");
    d.body.style.overflow = open ? "hidden" : "";
    if (open) { var f = sheet.querySelector("a,button"); if (f) f.focus(); } else if (openBtn) openBtn.focus();
  }
  if (openBtn) openBtn.addEventListener("click", function () { setSheet(true); });
  if (sheet) {
    sheet.addEventListener("click", function (e) { if (e.target.closest(".sheet-close") || e.target.closest("nav a")) setSheet(false); });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape" && sheet.classList.contains("open")) setSheet(false); });
  }

  /* ---- reveal on scroll ---- */
  var rv = d.querySelectorAll(".rv");
  if ("IntersectionObserver" in w && !reduced) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add("in"); });

  /* ---- range fill ---- */
  function fill(r) { var p = (r.value - r.min) / (r.max - r.min) * 100; r.style.setProperty("--p", p + "%"); }
  d.querySelectorAll('input[type=range]').forEach(function (r) { fill(r); r.addEventListener("input", function () { fill(r); }); });

  /* ---- calculator ---- */
  var CUR = {
    USD: { sym: "$", per: 1, step: 5 },
    KES: { sym: "KSh ", per: 130, step: 500 },
    TZS: { sym: "TSh ", per: 2600, step: 5000 },
    EUR: { sym: "€", per: 0.92, step: 5 },
    GBP: { sym: "£", per: 0.79, step: 5 }
  };
  var PK = C.pkgs || { starter: { name: "Starter", usd: 250 }, lodge: { name: "Lodge", usd: 450 }, premium: { name: "Premium", usd: 900, from: true } };

  function calc(root) {
    var q = function (k) { return root.querySelector('[data-k="' + k + '"]'); };
    var outs = function (k) { return root.querySelectorAll('[data-o="' + k + '"]'); };
    var state = { cur: "USD", pkg: root.getAttribute("data-pkg") || "premium" };
    var tw = {}, used = false;

    function sym() { return CUR[state.cur].sym; }
    function fmt(n) { return (n < 0 ? "−" : "") + sym() + Math.round(Math.abs(n)).toLocaleString("en-US"); }
    function num(n) { return Math.round(n).toLocaleString("en-US"); }
    function set(k, v) { outs(k).forEach(function (el) { el.textContent = v; }); }
    function anim(k, target, f) {
      outs(k).forEach(function (el, i) {
        var a = tw[k + i] || (tw[k + i] = { now: target, id: 0 }), from = a.now, id = ++a.id, dur = 420, t0;
        if (reduced || from === target) { a.now = target; el.textContent = f(target); return; }
        el.textContent = f(from);
        requestAnimationFrame(function step(t) {
          if (a.id !== id) return; // a newer change took over
          if (t0 === undefined) t0 = t - 16; // count from the first frame: the clock at the tap can be ahead of it
          var p = Math.min((t - t0) / dur, 1);
          a.now = p < 1 ? from + (target - from) * (1 - Math.pow(1 - p, 3)) : target;
          el.textContent = f(a.now);
          if (p < 1) requestAnimationFrame(step);
        });
      });
    }
    function val(k, dflt) { var el = q(k); if (!el) return dflt; var v = parseFloat(el.value); return isNaN(v) ? dflt : v; }

    function render() {
      var rooms = Math.max(1, Math.min(2000, val("rooms", 10)));
      var rate = Math.max(0, val("rate", 130));
      var occ = val("occ", 50) / 100, share = val("share", 60) / 100;
      var comm = val("comm", 15) / 100, stay = Math.max(1, val("stay", 3));
      var per = CUR[state.cur].per;

      var nights = rooms * 365 * occ;
      var listNights = nights * share;
      var revenue = nights * rate;
      var commission = listNights * rate * comm;
      var listBookings = listNights / stay;
      var perBooking = rate * stay * comm;
      var pk = PK[state.pkg] || PK.premium;
      var price = pk.usd * per;
      var need = perBooking > 0 ? Math.ceil(price / perBooking) : 0;
      var pct = listBookings > 0 ? need / listBookings * 100 : 0;

      ["occ", "share", "comm", "stay"].forEach(function (k) { var el = q(k); if (el) set(k + "-v", el.value + (k === "stay" ? (el.value == 1 ? " night" : " nights") : "%")); });
      set("sym", sym());
      anim("yearly", commission, fmt);
      anim("monthly", commission / 12, fmt);
      set("revenue", fmt(revenue));
      set("listbookings", num(listBookings));
      set("perbooking", fmt(perBooking));
      set("listshare", Math.round(share * 100) + "%");
      set("commrate", Math.round(comm * 100) + "%");
      anim("need", need, function (n) { return num(n); });
      set("need-word", need === 1 ? "booking" : "bookings");
      set("pkgname", pk.name);
      set("pkgprice", (state.cur === "USD" ? "" : "about ") + fmt(price) + (pk.from ? " and up" : ""));
      set("pct", pct < 1 && pct > 0 ? "less than 1%" : Math.round(pct) + "%");
      set("weeks", need > 0 && listBookings > 0 ? (need / listBookings * 52 < 1 ? "less than a week" : "about " + Math.round(need / listBookings * 52) + (Math.round(need / listBookings * 52) === 1 ? " week" : " weeks")) : "");
      // bar: direct revenue / listing revenue kept / commission
      var dirW = (1 - share) * 100, comW = share * comm * 100, listW = share * 100 - comW;
      var b = root.querySelector(".bar");
      if (b) { b.querySelector(".b-dir").style.width = dirW + "%"; b.querySelector(".b-list").style.width = listW + "%"; b.querySelector(".b-com").style.width = comW + "%"; }
      // dots: one per booking needed (cap 60)
      var dots = root.querySelector(".dots");
      if (dots) {
        var shown = Math.min(need, 60), html = "";
        for (var i = 0; i < shown; i++) html += '<i class="on"></i>';
        dots.innerHTML = html;
        set("dots-note", need > 60 ? "Showing 60 of " + num(need) + "." : "");
      }
      // whatsapp link with figures
      var msg = "Hi Imara, I used your commission calculator. " + rooms + " rooms, about " + fmt(rate) + " a night, " + Math.round(occ * 100) + "% occupancy, " + Math.round(share * 100) + "% booked through listing sites. It says I pay about " + fmt(commission) + " a year in commission. Could you make a free demo of my site? My property is called: ";
      root.querySelectorAll("[data-wa]").forEach(function (a) { a.href = "https://wa.me/" + (C.wa || "255628802802") + "?text=" + encodeURIComponent(msg); });
      if (root.hasAttribute("data-url")) writeURL({ c: state.cur, r: rooms, a: rate, o: Math.round(occ * 100), s: Math.round(share * 100), m: Math.round(comm * 100), n: stay, p: state.pkg });
    }

    function writeURL(o) {
      try { var u = new URLSearchParams(o).toString(); history.replaceState(null, "", location.pathname + "?" + u); } catch (e) {}
    }
    function readURL() {
      var p = new URLSearchParams(location.search), map = { r: "rooms", a: "rate", o: "occ", s: "share", m: "comm", n: "stay" };
      if (p.get("c") && CUR[p.get("c")]) state.cur = p.get("c");
      if (p.get("p") && PK[p.get("p")]) state.pkg = p.get("p");
      Object.keys(map).forEach(function (k) { var el = q(map[k]); if (el && p.has(k) && !isNaN(parseFloat(p.get(k)))) { el.value = p.get(k); if (el.type === "range") fill(el); } });
      var cs = q("cur"); if (cs) cs.value = state.cur;
    }

    root.addEventListener("input", function (e) {
      if (!used) { used = true; track("calculator_used", { page: location.pathname }); }
      if (e.target.matches('[data-k="cur"]')) {
        var old = CUR[state.cur].per, nu = CUR[e.target.value].per, r = q("rate");
        state.cur = e.target.value;
        if (r) { r.value = Math.round(parseFloat(r.value || 0) / old * nu / CUR[state.cur].step) * CUR[state.cur].step; r.step = CUR[state.cur].step; }
      }
      render();
    });
    root.addEventListener("click", function (e) {
      var s = e.target.closest("[data-step]");
      if (s) { var el = q(s.getAttribute("data-step")); el.value = Math.max(1, Math.min(2000, (parseFloat(el.value) || 0) + parseFloat(s.getAttribute("data-by")))); render(); return; }
      var p = e.target.closest("[data-pkg-btn]");
      if (p) {
        state.pkg = p.getAttribute("data-pkg-btn");
        root.querySelectorAll("[data-pkg-btn]").forEach(function (b) { b.setAttribute("aria-pressed", b === p ? "true" : "false"); });
        render(); return;
      }
      if (e.target.closest("[data-copy]")) {
        var btn = e.target.closest("[data-copy]");
        var done = function () { btn.textContent = "Link copied"; setTimeout(function () { btn.textContent = "Copy link to these figures"; }, 1800); };
        if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(done, function () {}); else done();
        return;
      }
      if (e.target.closest("[data-print]")) w.print();
    });
    if (root.hasAttribute("data-url")) readURL();
    root.querySelectorAll("[data-pkg-btn]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-pkg-btn") === state.pkg ? "true" : "false"); });
    render();
  }
  d.querySelectorAll("[data-calc]").forEach(calc);
})();
