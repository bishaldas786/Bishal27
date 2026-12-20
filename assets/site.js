/* Shared by every page: theme switch, page links, reveal + scramble, reveal-played
   counters, bubbles, hover physics and the package builder.
   Exposes window.B for the home page's dive script. */
(function(){
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }
  function ease(p){ return 1 - Math.pow(1 - p, 3); }

  /* ── theme: Light / System / Dark (the saved choice was applied in <head>) ── */
  var seg = document.querySelector(".seg"), mq = window.matchMedia("(prefers-color-scheme: light)");
  function resolve(p){ return p === "system" ? (mq.matches ? "light" : "dark") : p; }
  function placeSeg(){
    if(!seg) return;
    var on = seg.querySelector('[aria-pressed="true"]'), t = seg.querySelector(".seg-t");
    if(!on || !on.offsetWidth) return;
    t.style.width = on.offsetWidth + "px";
    t.style.transform = "translateX(" + on.offsetLeft + "px)";
    if(!seg.classList.contains("ready")){ void t.offsetWidth; seg.classList.add("ready"); }
  }
  function setTheme(p, animate){
    root.dataset.pref = p;
    if(seg) seg.querySelectorAll("button").forEach(function(b){ b.setAttribute("aria-pressed", b.dataset.t === p ? "true" : "false"); });
    placeSeg();
    var n = resolve(p);
    if(n === root.dataset.theme) return;
    var go = function(){ root.dataset.theme = n; document.dispatchEvent(new Event("b:theme")); };
    if(animate && document.startViewTransition && !reduce){ document.startViewTransition(go); } else { go(); }
  }
  if(seg){
    setTheme(root.dataset.pref || "dark", false);
    seg.querySelectorAll("button").forEach(function(b){
      b.addEventListener("click", function(){
        setTheme(b.dataset.t, true);
        try{ localStorage.setItem("b-theme", b.dataset.t); }catch(e){}
      });
    });
  }
  var onSys = function(){ if(root.dataset.pref === "system") setTheme("system", true); };
  if(mq.addEventListener) mq.addEventListener("change", onSys); else if(mq.addListener) mq.addListener(onSys);

  /* ── page links: a gliding pill on desktop, a swipeable chip row on phones ── */
  var nav = document.querySelector(".nav"), links = document.getElementById("navlinks");
  var small = window.matchMedia("(max-width: 1000px)");
  if(nav && links){
    var ink = links.querySelector(".ink"), cur = links.querySelector('[aria-current="page"]');
    var inkTo = function(a){
      if(!ink) return;
      if(!a){ ink.classList.remove("on"); return; }
      ink.style.width = a.offsetWidth + "px";
      ink.style.transform = "translateX(" + a.offsetLeft + "px)";
      ink.classList.add("on");
    };
    links.querySelectorAll(".nav-l").forEach(function(a){
      a.addEventListener("mouseenter", function(){ inkTo(a); });
      a.addEventListener("focus", function(){ inkTo(a); });
    });
    links.addEventListener("mouseleave", function(){ inkTo(cur); });
    links.addEventListener("focusout", function(e){ if(!links.contains(e.relatedTarget)) inkTo(cur); });

    /* edge fades only where there is more to swipe to */
    var fades = function(){
      var max = links.scrollWidth - links.clientWidth;
      links.style.setProperty("--fl", links.scrollLeft > 4 ? "28px" : "0px");
      links.style.setProperty("--fr", links.scrollLeft < max - 4 ? "28px" : "0px");
    };
    links.addEventListener("scroll", fades, {passive:true});

    var layout = function(){
      if(small.matches){
        ink && ink.classList.remove("on");
        if(cur) links.scrollLeft = Math.max(0, cur.offsetLeft - (links.clientWidth - cur.offsetWidth) / 2);
        fades();
      } else {
        nav.classList.remove("tuck");
        if(ink){ ink.classList.add("notrans"); inkTo(cur); void ink.offsetWidth; requestAnimationFrame(function(){ ink.classList.remove("notrans"); }); }
      }
      placeSeg();
    };
    layout();
    if(small.addEventListener) small.addEventListener("change", layout); else small.addListener(layout);
    window.addEventListener("resize", function(){ placeSeg(); if(!small.matches) inkTo(cur); });
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(layout);

    /* phones: tuck the chip row while reading down, bring it back on any scroll up */
    var lastY = window.scrollY, acc = 0;
    window.addEventListener("scroll", function(){
      if(!small.matches) return;
      var y = window.scrollY, d = y - lastY; lastY = y;
      acc = (d > 0) === (acc > 0) ? acc + d : d;
      if(y < 80) nav.classList.remove("tuck");
      else if(acc > 40) nav.classList.add("tuck");
      else if(acc < -24) nav.classList.remove("tuck");
    }, {passive:true});
  }

  requestAnimationFrame(function(){ document.body.classList.add("go"); });

  /* ── text scramble (once per heading; screen readers get the real text) ── */
  var CH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&@$/\\<>*+";
  document.querySelectorAll("[data-scramble]").forEach(function(h){
    h.setAttribute("aria-label", h.textContent.replace(/\s+/g, " ").trim());
    h.querySelectorAll("span").forEach(function(sp){ sp.setAttribute("aria-hidden", "true"); });
  });
  function scramble(el){
    if(!el || reduce || el._done) return;
    el._done = true;
    [].slice.call(el.querySelectorAll("span")).forEach(function(sp, si){
      var real = sp.textContent, n = real.length, start = null, dur = 520 + si*150;
      (function step(t){
        if(!start) start = t;
        var p = Math.min((t - start)/dur, 1);
        var done = Math.floor(p * n);
        var outp = real.slice(0, done);
        for(var i = done; i < n; i++){
          outp += real[i] === " " ? " " : CH[(Math.random()*CH.length)|0];
        }
        sp.textContent = outp;
        if(p < 1) requestAnimationFrame(step); else sp.textContent = real;
      })(performance.now());
    });
  }

  /* ── scroll-animation items: data-a="start,end" → --k, data-count → text ── */
  function parseItems(scope){
    return [].slice.call(scope.querySelectorAll("[data-a]")).map(function(el){
      var ab = el.dataset.a.split(","), d = el.dataset;
      return { el: el, a: +ab[0], b: +ab[1], last: -1,
        c: d.count == null ? null : { v: +d.count, v2: d.count2 ? +d.count2 : null,
             d: +(d.dec || 0), pre: d.pre || "", suf: d.suf || "" } };
    });
  }
  function fmt(c, k){
    var s = c.pre + (c.v * k).toFixed(c.d);
    if(c.v2 != null) s += "–" + (c.v2 * k).toFixed(c.d);
    return s + c.suf;
  }
  function applyItems(items, t){
    items.forEach(function(it){
      var k = it.b > it.a ? ease(clamp((t - it.a)/(it.b - it.a), 0, 1)) : 1;
      k = Math.round(k * 1000) / 1000;
      if(k === it.last) return;
      it.last = k;
      it.el.style.setProperty("--k", k);
      if(it.c) it.el.textContent = fmt(it.c, k);
    });
  }

  /* inner pages: a ".play" block runs its animation once, when it is revealed */
  var plays = [].slice.call(document.querySelectorAll(".play"));
  plays.forEach(function(p){ p._items = parseItems(p); if(!reduce) applyItems(p._items, 0); });
  function play(p){
    if(!p._items || p._played) return;
    p._played = true;
    if(reduce){ applyItems(p._items, 1); return; }
    var t0 = null, dur = +(p.dataset.dur || 2000);
    (function step(now){
      if(!t0) t0 = now;
      var t = Math.min((now - t0)/dur, 1);
      applyItems(p._items, t);
      if(t < 1) requestAnimationFrame(step);
    })(performance.now());
  }

  /* ── reveal ── */
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting) return;
      e.target.classList.add("in");
      e.target.querySelectorAll("[data-scramble]").forEach(scramble);
      if(e.target.classList.contains("play")) play(e.target);
      io.unobserve(e.target);
    });
  },{threshold:.16});
  document.querySelectorAll(".rv,.stag,.play").forEach(function(el){ io.observe(el); });
  /* a page title is above the fold: scramble it straight away */
  document.querySelectorAll(".ptitle[data-scramble]").forEach(function(h){ setTimeout(function(){ scramble(h); }, 150); });

  /* ── bubbles ── */
  var cv = document.getElementById("bub");
  if(cv && !reduce){
    var cx = cv.getContext("2d"), bs = [];
    var size = function(){
      var d = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = innerWidth * d; cv.height = innerHeight * d;
      cv.style.width = innerWidth + "px"; cv.style.height = innerHeight + "px";
      cx.setTransform(d,0,0,d,0,0);
    };
    size(); window.addEventListener("resize", size);
    var NB = innerWidth < 700 ? 22 : 46;
    for(var i=0;i<NB;i++){
      bs.push({x:Math.random()*innerWidth, y:Math.random()*innerHeight,
               r:Math.random()*2.4+.5, v:Math.random()*.4+.12, a:Math.random()*.35+.08,
               w:Math.random()*1.6+.4, ph:Math.random()*6.28});
    }
    (function loop(){
      if(!document.hidden){
        cx.clearRect(0,0,innerWidth,innerHeight);
        var light = root.dataset.theme === "light";
        cx.strokeStyle = light ? "rgba(30,90,120,.5)" : "rgba(190,235,255,.75)";
        cx.lineWidth = 1;
        for(var i=0;i<bs.length;i++){
          var b = bs[i];
          b.y -= b.v; b.ph += .012;
          if(b.y < -8){ b.y = innerHeight + 8; b.x = Math.random()*innerWidth; }
          cx.globalAlpha = b.a;
          cx.beginPath();
          cx.arc(b.x + Math.sin(b.ph)*b.w*4, b.y, b.r, 0, 6.2832);
          cx.stroke();
        }
        cx.globalAlpha = 1;
      }
      requestAnimationFrame(loop);
    })();
  }

  /* ── magnetic buttons + card tilt ── */
  if(fine && !reduce){
    document.querySelectorAll(".mag").forEach(function(el){
      el.addEventListener("pointermove", function(ev){
        var r = el.getBoundingClientRect();
        el.style.transform = "translate(" + ((ev.clientX - r.left - r.width/2)*.18).toFixed(1) + "px," +
                                            ((ev.clientY - r.top - r.height/2)*.3).toFixed(1) + "px)";
      });
      el.addEventListener("pointerleave", function(){ el.style.transform = ""; });
    });
    document.querySelectorAll(".pt,.tilt").forEach(function(el){
      el.addEventListener("pointermove", function(ev){
        var r = el.getBoundingClientRect();
        var x = (ev.clientX - r.left)/r.width - .5, y = (ev.clientY - r.top)/r.height - .5;
        el.style.transform = "perspective(900px) rotateY(" + (x*6).toFixed(2) +
                             "deg) rotateX(" + (-y*6).toFixed(2) + "deg) translateZ(6px)";
      });
      el.addEventListener("pointerleave", function(){ el.style.transform = ""; });
    });
  }

  /* ── package builder: pick rows, the brief writes itself ── */
  var rateRows = [].slice.call(document.querySelectorAll("button.r[data-price]"));
  var pkTotal = document.getElementById("pkTotal"), pkList = document.getElementById("pkList");
  var pkMail = document.getElementById("pkMail"), pkX = document.getElementById("pkX");
  var bigcta = document.getElementById("bigcta");
  var MAIL = "bishal271327@gmail.com", briefText = "";
  function money(lo, hi){ return "$" + lo + (hi !== lo ? "–" + hi : ""); }
  function renderPack(){
    var picked = rateRows.filter(function(r){ return r.getAttribute("aria-pressed") === "true"; });
    var one = 0, mlo = 0, mhi = 0, names = [], lines = [];
    picked.forEach(function(r){
      var a = +r.dataset.price, b = r.dataset.price2 ? +r.dataset.price2 : a, unit = r.dataset.unit || "";
      var nm = r.querySelector(".nm").textContent;
      if(unit){ mlo += a; mhi += b; } else { one += a; }
      names.push(nm);
      lines.push("• " + nm + " — " + money(a, b) + unit);
    });
    var subject, body;
    if(picked.length){
      /* one-off work and the monthly retainer are priced apart, never summed */
      var tot = [];
      if(one) tot.push(money(one, one));
      if(mhi) tot.push(money(mlo, mhi) + "/mo");
      if(pkTotal) pkTotal.textContent = tot.join(" + ");
      if(pkList) pkList.textContent = names.join(" + ");
      subject = "Launch brief — " + names.join(", ");
      body = "Hi Bishal,\n\nWe'd like to book:\n" + lines.join("\n") +
             "\nEstimated: " + (one ? money(one, one) + " one-off" : "") + (one && mhi ? " + " : "") +
             (mhi ? money(mlo, mhi) + " per month" : "") + " (USD)\n\nProduct: \nWhat it does: \nLaunch date: \nLinks: \n";
    } else {
      if(pkTotal) pkTotal.textContent = "$0";
      if(pkList) pkList.textContent = "Tap a row to add it";
      subject = "Collab enquiry — Bishal";
      body = "Hi Bishal,\n\nProduct: \nWhat we need: \nTimeline: \nBudget: \n\nLinks: \n";
    }
    briefText = body;
    var href = "mailto:" + MAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    if(pkMail) pkMail.href = href;
    if(bigcta) bigcta.href = href;
  }
  rateRows.forEach(function(r){
    r.addEventListener("click", function(){
      r.setAttribute("aria-pressed", r.getAttribute("aria-pressed") === "true" ? "false" : "true");
      renderPack();
    });
  });
  if(pkX){
    pkX.addEventListener("click", function(){
      var label = pkX.textContent;
      if(navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(briefText).then(function(){
          pkX.textContent = "Brief copied — paste it in the DM";
          setTimeout(function(){ pkX.textContent = label; }, 2600);
        }, function(){});
      }
    });
  }
  renderPack();

  window.B = { reduce: reduce, fine: fine, clamp: clamp, ease: ease, scramble: scramble,
               observe: function(el){ io.observe(el); }, parseItems: parseItems, applyItems: applyItems };
})();
