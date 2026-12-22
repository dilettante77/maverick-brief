// Hover layer: crosshair + every-series readout on line charts, a per-mark
// tooltip on bars and status segments. Values are also in each chart's Data
// table, so nothing here is the only way to read a number.
(function () {
  var tip = document.querySelector(".tooltip");
  if (!tip) return;

  function show(x, y) {
    tip.hidden = false;
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var left = Math.min(x + 14, window.innerWidth - w - 8);
    var top = y - h - 12 < 4 ? y + 16 : y - h - 12;
    tip.style.left = Math.max(4, left) + "px";
    tip.style.top = top + "px";
  }
  function hide() { tip.hidden = true; }
  function clear() { while (tip.firstChild) tip.removeChild(tip.firstChild); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // Line charts
  document.querySelectorAll(".line-chart .hit").forEach(function (hit) {
    var data;
    try { data = JSON.parse(hit.getAttribute("data-chart")); } catch (e) { return; }
    var svg = hit.ownerSVGElement, xhair = svg.querySelector(".xhair");
    function move(ev) {
      var pt = svg.createSVGPoint();
      pt.x = ev.clientX; pt.y = ev.clientY;
      var p = pt.matrixTransform(svg.getScreenCTM().inverse());
      var best = 0, bd = Infinity;
      for (var i = 0; i < data.x.length; i++) {
        var d = Math.abs(data.x[i] - p.x);
        if (d < bd) { bd = d; best = i; }
      }
      var day = data.d[best];
      xhair.setAttribute("x1", data.x[best]);
      xhair.setAttribute("x2", data.x[best]);
      xhair.setAttribute("visibility", "visible");
      clear();
      tip.appendChild(el("div", "tt-date", day));
      data.s.forEach(function (s) {
        // nearest earlier value, so monthly and daily series line up
        var v = s.v[day];
        if (v == null) {
          for (var j = best; j >= 0; j--) { if (s.v[data.d[j]] != null) { v = s.v[data.d[j]]; break; } }
        }
        if (v == null) return;
        var row = el("div", "tt-row");
        var key = el("i", "key s" + s.k);
        row.appendChild(key);
        row.appendChild(el("strong", null, v.toFixed(data.dec) + data.unit));
        row.appendChild(el("span", null, s.n));
        tip.appendChild(row);
      });
      show(ev.clientX, ev.clientY);
    }
    hit.addEventListener("pointermove", move);
    hit.addEventListener("pointerleave", function () {
      xhair.setAttribute("visibility", "hidden");
      hide();
    });
  });

  // Bars and segments
  document.querySelectorAll("[data-tip]").forEach(function (m) {
    function on(ev) {
      clear();
      tip.appendChild(el("div", null, m.getAttribute("data-tip")));
      var r = m.getBoundingClientRect();
      show(ev.clientX != null ? ev.clientX : r.left + r.width / 2, ev.clientY != null ? ev.clientY : r.top);
    }
    m.addEventListener("pointermove", on);
    m.addEventListener("focus", function () {
      var r = m.getBoundingClientRect();
      on({ clientX: r.left + r.width / 2, clientY: r.top });
    });
    m.addEventListener("pointerleave", hide);
    m.addEventListener("blur", hide);
  });

  // Theme toggle (remembered per browser; the page works without storage)
  var btn = document.querySelector(".theme-toggle");
  if (btn) btn.addEventListener("click", function () {
    var root = document.documentElement;
    var dark = root.dataset.theme
      ? root.dataset.theme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
  });

  // On narrow screens start with the archive closed
  var arch = document.querySelector(".archive");
  if (arch && window.matchMedia("(max-width: 900px)").matches) arch.open = false;
})();

/**
 * Tells the counter Worker that a brief page was opened, so the root homepage
 * can show visits and when this site was last read.
 *
 * The Worker is shared with the two notes sites, which is why its hostname
 * says book-notes: it was written for those and grew a /hit endpoint for all
 * three. It stores no address, only a salted digest, so a reader counts once
 * a day.
 *
 * Fire-and-forget. The answer is ignored and every failure swallowed, because
 * a counter must never be why a page misbehaves.
 */
(function () {
  var API = "https://book-notes-reactions.dilettante77.workers.dev";
  try {
    fetch(API + "/hit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ site: "maverick-brief" }),
      keepalive: true,
    }).catch(function () {});
  } catch (e) {}
})();
