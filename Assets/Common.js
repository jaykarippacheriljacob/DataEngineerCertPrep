/* Shared by every page: saved progress, streak, badges, theme toggle, export and import. */
(function () {
  "use strict";
  var KEY = "CertPrepProgress";
  var DAY = 86400000;

  function blank() { return { version: 1, questions: {}, scores: [], completed: {}, cards: {}, dark: false }; }

  function load() {
    var p = blank();
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (saved && typeof saved === "object") Object.keys(p).forEach(function (k) { if (saved[k] !== undefined) p[k] = saved[k]; });
    } catch (e) { console.warn("Saved progress could not be read.", e); }
    return p;
  }

  function save(p) {
    try { localStorage.setItem(KEY, JSON.stringify(p)); return true; }
    catch (e) { notice("Your browser blocked saving, so progress will be lost when you close this page."); return false; }
  }

  function change(fn) { var p = load(); fn(p); save(p); return p; }

  function notice(text) {
    var n = document.getElementById("Notice");
    if (!n) { n = el("p", { id: "Notice", class: "Panel", role: "status" }); document.querySelector("main").prepend(n); }
    n.textContent = text;
  }

  function el(tag, attrs) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] === true) n.setAttribute(k, "");
      else if (attrs[k] !== false && attrs[k] != null) n.setAttribute(k, attrs[k]);
    });
    for (var i = 2; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (c) { if (c != null) n.append(c); });
    return n;
  }

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  function answered(p, id, right) {
    var q = p.questions[id] || { right: 0, wrong: 0 };
    q[right ? "right" : "wrong"]++; q.lastRight = right; q.at = new Date().toISOString();
    p.questions[id] = q;
  }

  function complete(p, ref, part) {
    var c = p.completed[ref] || (p.completed[ref] = {});
    if (!c[part]) c[part] = new Date().toISOString();
  }

  /* A set drops at 7:30am IST on its date and closes 24 hours later. */
  function opens(entry) { return Date.parse(entry.date + "T07:30:00+05:30"); }

  function finishedAt(p, entry) {
    var c = p.completed[entry.ref]; if (!c) return null;
    var parts = entry.type === "topic" ? ["flashcards", "questions"] : ["test"];
    var times = parts.map(function (k) { return c[k] ? Date.parse(c[k]) : NaN; });
    return times.some(isNaN) ? null : Math.max.apply(null, times);
  }

  function streak(p, days, now) {
    now = now || Date.now();
    var byDate = {};
    days.forEach(function (d) { if (d.type !== "exam") (byDate[d.date] = byDate[d.date] || []).push(d); });
    var run = 0, best = 0;
    Object.keys(byDate).sort().forEach(function (date) {
      var start = opens({ date: date }), end = start + DAY;
      if (start > now) return;
      var ok = byDate[date].every(function (d) { var t = finishedAt(p, d); return t !== null && t < end; });
      if (ok) { run++; best = Math.max(best, run); }
      else if (now >= end) run = 0;
    });
    return { current: run, best: best };
  }

  function weakTopics(p, bank) {
    var topics = {}, twice = [];
    bank.forEach(function (q) {
      var s = p.questions[q.id]; if (!s) return;
      var key = q.module + "|" + q.topic, t = topics[key] || (topics[key] = { module: q.module, topic: q.topic, right: 0, total: 0 });
      t.right += s.right; t.total += s.right + s.wrong;
      if (s.wrong >= 2) twice.push(q.id);
    });
    return {
      topicsBelow70: Object.keys(topics).map(function (k) { var t = topics[k]; t.percent = Math.round(100 * t.right / t.total); return t; }).filter(function (t) { return t.percent < 70; }),
      questionsMissedTwice: twice
    };
  }

  function exportProgress() {
    var p = load(), site = window.SITE || { days: [] };
    p.exportedAt = new Date().toISOString();
    p.streak = streak(p, site.days);
    p.weak = weakTopics(p, window.BANK || []);
    download("Progress.json", p);
  }

  function download(name, data) {
    var a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })), download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function importProgress(file, done) {
    file.text().then(function (text) {
      var d = JSON.parse(text);
      if (!d || !d.questions || !Array.isArray(d.scores) || !d.completed) throw new Error("wrong shape");
      var p = blank(); Object.keys(p).forEach(function (k) { if (d[k] !== undefined) p[k] = d[k]; });
      if (save(p)) done();
    }).catch(function () { notice("That file is not a Progress.json export, so nothing was changed."); });
  }

  function setDark(on) {
    document.body.classList.toggle("Dark", on);
    var b = document.getElementById("DarkToggle");
    if (b) { b.textContent = on ? "Light mode" : "Dark mode"; b.setAttribute("aria-pressed", String(on)); }
  }

  setDark(load().dark);
  var toggle = document.getElementById("DarkToggle");
  if (toggle) toggle.addEventListener("click", function () { var p = change(function (x) { x.dark = !x.dark; }); setDark(p.dark); });

  window.Prep = { load: load, save: save, change: change, notice: notice, el: el, shuffle: shuffle, answered: answered, complete: complete,
    opens: opens, finishedAt: finishedAt, streak: streak, weakTopics: weakTopics, exportProgress: exportProgress, importProgress: importProgress, download: download };
})();
