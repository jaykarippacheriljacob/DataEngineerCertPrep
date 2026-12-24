/* One engine for Questions, Revision, weekend tests, mocks and Exam Mode.
   PAGE = { ref, kind, title, questions, exam: true for no feedback before submit, minutes, part } */
(function () {
  "use strict";
  var P = window.Prep, el = P.el;

  window.startQuiz = function (page, root) {
    var qs = page.questions, at = 0, picks = {}, done = false, deadline = null, tick = null;
    var store = page.ref ? "CertPrepAttempt" + page.kind + page.ref : null;
    try {
      var old = store && JSON.parse(localStorage.getItem(store) || "null");
      if (old && old.picks) { picks = old.picks; at = old.at || 0; deadline = old.deadline || null; }
    } catch (e) { /* start fresh */ }

    var map = el("div", { class: "Map", role: "group", "aria-label": "Jump to a question" });
    var head = el("div", { class: "Row" }), body = el("div", { class: "Panel" }), foot = el("div", { class: "Row" });

    function keep() {
      if (!store) return;
      try { if (done) localStorage.removeItem(store); else localStorage.setItem(store, JSON.stringify({ picks: picks, at: at, deadline: deadline })); } catch (e) { /* not saved */ }
    }
    function right(q) { var p = picks[q.id]; return !!p && p.length === q.answer.length && q.answer.every(function (a) { return p.indexOf(a) >= 0; }); }
    function open(q) { return page.exam ? done : !!picks[q.id]; }

    function begin() { root.replaceChildren(head, map, body, foot); if (page.exam && page.minutes) startClock(); draw(); }

    function startClock() {
      if (!deadline) { deadline = Date.now() + page.minutes * 60000; keep(); }
      tick = setInterval(clock, 1000);
    }
    function clock() {
      var left = Math.max(0, Math.round((deadline - Date.now()) / 1000)), t = document.getElementById("Timer");
      if (t) t.textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0") + " left";
      if (left === 0 && !done) finish();
    }

    function draw() {
      var q = qs[at], many = q.answer.length > 1, shown = open(q), n = Object.keys(picks).length;
      head.replaceChildren(el("strong", { text: "Question " + (at + 1) + " of " + qs.length }), el("span", { class: "Small", text: n + " answered" }));
      if (!page.exam) head.append(el("span", { class: "Small", text: qs.filter(right).length + " right" }));
      if (page.exam && page.minutes && !done) head.append(el("span", { class: "Timer", id: "Timer" }));
      map.replaceChildren.apply(map, qs.map(function (x, i) {
        var c = open(x) ? (right(x) ? "Right" : "Wrong") : (picks[x.id] ? "Done" : "");
        return el("button", { type: "button", class: c + (i === at ? " Now" : ""), text: String(i + 1), "aria-label": "Question " + (i + 1) + (c ? ", " + (c === "Done" ? "answered" : c.toLowerCase()) : ""), "aria-current": i === at ? "true" : null, onclick: function () { at = i; draw(); keep(); } });
      }));

      var set = el("fieldset", {}, el("legend", { text: q.question + (many ? "\n(Choose " + q.answer.length + ")" : "") }));
      q.options.forEach(function (o, i) {
        var picked = (picks[q.id] || []).indexOf(i) >= 0;
        var cls = shown ? (q.answer.indexOf(i) >= 0 ? " Right" : picked ? " Wrong" : "") : "";
        var input = el("input", { type: many ? "checkbox" : "radio", name: "Q", value: String(i), disabled: shown });
        input.checked = picked;
        input.addEventListener("change", function () { choose(q, set); });
        set.append(el("label", { class: "Option" + cls }, input, el("span", { text: o })));
      });
      body.replaceChildren(set);

      if (!shown && !page.exam) {
        body.append(el("button", { type: "button", class: "Main", id: "Check", disabled: true, text: "Check answer", onclick: function () { lock(q, set); } }));
      }
      if (shown) {
        var ok = right(q);
        body.append(el("div", { class: "Verdict " + (ok ? "Right" : "Wrong"), role: "status" },
          el("strong", { text: ok ? "Right" : picks[q.id] ? "Not right" : "Not answered" }), el("p", { text: q.explanation }),
          el("a", { href: q.source, target: "_blank", rel: "noopener", text: "Read the official page" })));
      }
      foot.replaceChildren(
        el("button", { type: "button", text: "Prev", disabled: at === 0, onclick: function () { at--; draw(); keep(); } }),
        el("button", { type: "button", text: "Next", disabled: at === qs.length - 1, onclick: function () { at++; draw(); keep(); } }));
      if (!done && page.exam) foot.append(el("button", { type: "button", class: "Main", text: "Submit exam", onclick: ask }));
      if (!done && !page.exam && n === qs.length) foot.append(el("button", { type: "button", class: "Main", text: "See my score", onclick: finish }));
      if (tick && !done) clock();
    }

    function read(set) { return Array.prototype.filter.call(set.querySelectorAll("input"), function (i) { return i.checked; }).map(function (i) { return +i.value; }); }
    function choose(q, set) {
      var p = read(set);
      if (page.exam) { if (p.length) picks[q.id] = p; else delete picks[q.id]; keep(); head.children[1].textContent = Object.keys(picks).length + " answered"; }
      else document.getElementById("Check").disabled = p.length !== q.answer.length;
    }
    function lock(q, set) {
      picks[q.id] = read(set); keep();
      P.change(function (p) { P.answered(p, q.id, right(q)); });
      draw(); body.querySelector("a").focus({ preventScroll: true });
    }

    /* Submitting early asks once on the page, not in a browser dialog. */
    function ask() {
      var left = qs.length - Object.keys(picks).length;
      if (!left) return finish();
      foot.replaceChildren(el("span", { text: left + " not answered. Submit anyway?" }),
        el("button", { type: "button", class: "Main", text: "Submit", onclick: finish }), el("button", { type: "button", text: "Keep going", onclick: draw }));
    }

    function finish() {
      if (done) return;
      done = true; clearInterval(tick); keep();
      var score = qs.filter(right).length, by = {};
      qs.forEach(function (q) {
        var k = q.module + "|" + q.topic, b = by[k] || (by[k] = { module: q.module, topic: q.topic, right: 0, total: 0 });
        b.total++; if (right(q)) b.right++;
      });
      var rows = Object.keys(by).map(function (k) { return by[k]; });
      P.change(function (p) {
        if (page.exam) qs.forEach(function (q) { P.answered(p, q.id, right(q)); });
        p.scores.push({ at: new Date().toISOString(), kind: page.kind, ref: page.ref || "", title: page.title, score: score, total: qs.length, topics: rows });
        if (page.ref && page.part) P.complete(p, page.ref, page.part);
      });
      var pct = Math.round(100 * score / qs.length);
      var modules = {};
      rows.forEach(function (r) { var m = modules[r.module] || (modules[r.module] = [0, 0]); m[0] += r.right; m[1] += r.total; });
      var result = el("section", { class: "Panel", id: "Result", tabindex: "-1" }, el("h2", { text: score + " out of " + qs.length + " (" + pct + "%)" }),
        el("p", { text: pct >= 70 ? "Above the 70% line this site uses as its pass estimate." : "Below the 70% line this site uses as its pass estimate." }),
        table(["Topic", "Module", "Right"], rows.map(function (r) { return [r.topic, String(r.module).padStart(2, "0"), r.right + " of " + r.total]; })));
      if (Object.keys(modules).length > 1) result.append(el("h3", { text: "By module" }), table(["Module", "Right"], Object.keys(modules).sort().map(function (m) {
        var d = window.SITE && window.SITE.modules[m - 1];
        return [d && page.root != null ? el("a", { href: page.root + d.folder + "/ModuleHome.html", text: d.title }) : m, modules[m][0] + " of " + modules[m][1]];
      })));
      result.append(el("p", { class: "Small", text: "Use the numbered buttons below to review each question." }),
        el("button", { type: "button", text: "Start again", onclick: function () { picks = {}; at = 0; done = false; deadline = null; if (page.again) page.again(); else begin(); } }));
      at = 0; root.replaceChildren(result, head, map, body, foot); draw(); result.focus();
    }

    function table(heads, rows) {
      return el("div", { class: "Scroll" }, el("table", {}, el("thead", {}, el("tr", {}, heads.map(function (h) { return el("th", { text: h }); }))),
        el("tbody", {}, rows.map(function (r) { return el("tr", {}, r.map(function (c) { return el("td", {}, c); })); }))));
    }

    if (page.exam && page.gate && !deadline) {
      root.replaceChildren(el("div", { class: "Panel" }, el("p", { text: qs.length + " questions in " + page.minutes + " minutes. You see no answers until you submit." }),
        el("button", { type: "button", class: "Main", text: "Start", onclick: begin })));
    } else begin();
  };

  if (window.PAGE && window.PAGE.questions) window.startQuiz(window.PAGE, document.getElementById("App"));
})();
