(function () {
  "use strict";
  var P = window.Prep, el = P.el, site = window.SITE, p = P.load(), $ = function (id) { return document.getElementById(id); };
  var IST = 5.5 * 3600000, today = new Date(Date.now() + IST).toISOString().slice(0, 10);
  var topics = site.days.filter(function (d) { return d.type === "topic"; });
  function done(d) { return P.finishedAt(p, d) !== null; }
  function nice(date) { return new Date(date + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }); }

  /* Today: the newest set that has opened and is published. */
  var open = site.days.filter(function (d) { return d.published && P.opens(d) <= Date.now(); }), now = open[open.length - 1];
  if (now) {
    var link = now.type === "topic" ? site.modules[now.module - 1].folder + "/" + now.folder + "/Flashcards.html" : now.file;
    $("Today").append(el("h2", { text: now.type === "topic" ? "Day " + now.day + ": " + now.topic : now.topic }), el("p", { text: now.objective }),
      el("p", { class: "Small", text: done(now) ? "Done. The next set opens at 7:30am IST." : "Counts towards your streak until 7:30am IST on " + nice(new Date(Date.parse(now.date) + 86400000).toISOString().slice(0, 10)) + "." }), el("a", { class: "Button Main", href: link, text: done(now) ? "Open again" : "Start" }));
  }

  var s = P.streak(p, site.days);
  var stats = [[s.current, "day streak"], [s.best, "best streak"]];
  site.exams.forEach(function (e) { stats.push([Math.max(0, Math.round((Date.parse(e.targetDate) - Date.parse(today)) / 86400000)), "days to " + e.shortName + " (" + nice(e.targetDate) + ")"]); });
  $("Stats").append.apply($("Stats"), stats.map(function (x) { return el("div", { class: "Stat" }, el("strong", { text: String(x[0]) }), el("span", { class: "Small", text: x[1] })); }));

  function bar(name, list) {
    var n = list.filter(done).length, pct = Math.round(100 * n / list.length);
    return el("div", {}, el("strong", { text: name }), el("div", { class: "Bar", role: "progressbar", "aria-label": name, "aria-valuenow": String(pct), "aria-valuemin": "0", "aria-valuemax": "100" }, el("i", { style: "width:" + pct + "%" })),
      el("p", { class: "Small", text: n + " of " + list.length + " topics covered" }));
  }
  site.exams.forEach(function (e) { $("Progress").append(bar(e.shortName, topics.filter(function (d) { return d.exam === e.id; }))); });
  $("Progress").append(bar("Overall", topics));

  site.modules.forEach(function (m) {
    var list = topics.filter(function (d) { return d.module === m.id; }), pub = list.filter(function (d) { return d.published; }).length;
    $("Modules" + m.exam).append(el("a", { class: "Card Theme" + m.theme + (pub ? "" : " Closed"), href: m.folder + "/ModuleHome.html" }, el("h3", { text: String(m.id).padStart(2, "0") + " " + m.title }),
      el("p", { class: "Small", text: m.weight }), el("p", { class: "Small", text: pub ? list.filter(done).length + " of " + list.length + " days done" : "Opens " + nice(list[0].date) })));
  });

  /* Badges: every 7 days, plus the 30-day month. */
  var names = { 7: "First lamp", 14: "Steady wheel", 21: "Banyan root", 28: "River crossing", 30: "Non-stop learning month", 35: "Temple gate" }, marks = [7, 14, 21, 28, 30, 35];
  for (var k = 42; k <= s.best + 7; k += 7) { marks.push(k); names[k] = k + "-day path"; }
  marks.forEach(function (n, i) {
    var hue = ["#b5562b", "#2f4f8f", "#3f6b35", "#1f6670", "#94701f", "#6d1f2c"][i % 6], petals = n === 30 ? 16 : 5 + i, shape = "";
    for (var j = 0; j < petals; j++) shape += "<ellipse cx='50' cy='17' rx='" + (n === 30 ? 6 : 9) + "' ry='15' fill='" + hue + "' opacity='.8' transform='rotate(" + 360 * j / petals + " 50 50)'/>";
    var got = s.best >= n, b = el("div", { class: "Badge" + (got ? "" : " Locked") });
    b.innerHTML = "<svg viewBox='0 0 100 100' aria-hidden='true'>" + shape + "<circle cx='50' cy='50' r='23' fill='#fbf4ea' stroke='" + hue + "' stroke-width='4'/><text x='50' y='58' text-anchor='middle' font-size='22' font-weight='700' fill='" + hue + "'>" + n + "</text></svg>";
    b.append(el("strong", { text: names[n] }), el("br"), got ? "Earned" : n + " days in a row"); $("Badges").append(b);
  });

  var kinds = { questions: ["Questions", "#c8500f"], revision: ["Revision", "#2f6fb3"], lab: ["Coding lab", "#3f8a4c"], weekend: ["Weekend test", "#8d4fa8"], mock: ["Mock exam", "#c03a5b"], exam: ["Exam Mode", "#a07a10"] };
  if (!p.scores.length) $("Chart").replaceChildren(el("p", { class: "Small", text: "No scores yet. Finish a question set and it appears here." }));
  else {
    var scores = p.scores.slice().sort(function (a, b) { return a.at < b.at ? -1 : 1; });
    var label = function (x) { return new Date(x.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); };
    if (typeof window.Chart === "function") {
      var css = getComputedStyle(document.body), ink = css.getPropertyValue("--ink").trim(), line = css.getPropertyValue("--line").trim();
      var axis = function (extra) { return Object.assign({ ticks: { color: ink }, grid: { color: line } }, extra); };
      new window.Chart($("ScoreChart"), { type: "line", data: { labels: scores.map(label), datasets: Object.keys(kinds).filter(function (k) { return scores.some(function (x) { return x.kind === k; }); }).map(function (k) {
        return { label: kinds[k][0], data: scores.map(function (x) { return x.kind === k ? Math.round(100 * x.score / x.total) : null; }), borderColor: kinds[k][1], backgroundColor: kinds[k][1], spanGaps: true, pointRadius: 5, borderWidth: 2 };
      }) }, options: { maintainAspectRatio: false, animation: { duration: 500 }, clip: false, scales: { y: axis({ min: 0, max: 100, title: { display: true, text: "Score (%)", color: ink } }), x: axis({}) }, plugins: { legend: { labels: { color: ink } } } } });
    } else $("ScoreChart").parentNode.replaceChildren(el("p", { class: "Small", text: "The chart library did not load. Your scores are in the table below." }));
    $("ScoreRows").append.apply($("ScoreRows"), scores.slice(-12).reverse().map(function (x) { return el("tr", {}, [label(x), (kinds[x.kind] || [x.kind])[0], x.title, x.score + " of " + x.total].map(function (t) { return el("td", { text: t }); })); }));
    $("ScoreTable").hidden = false;
  }

  $("Export").addEventListener("click", P.exportProgress);
  $("Import").addEventListener("click", function () { $("ImportFile").click(); });
  $("ImportFile").addEventListener("change", function () { if (this.files[0]) P.importProgress(this.files[0], function () { location.reload(); }); });
})();
