/* Project interview. PAGE = { ref, title, seconds, questions: [{ id, type, question }] }
   Answers stay in this browser until they are exported as Answers.json. */
(function () {
  "use strict";
  var P = window.Prep, el = P.el, page = window.PAGE, root = document.getElementById("App"), KEY = "CertPrepInterview" + page.ref;
  var state = {}, running = null, tick = null, cards = {};
  try { state = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { state = {}; }
  function of(q) { return state[q.id] || (state[q.id] = { answer: "", secondsUsed: 0 }); }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(state)); note.textContent = "Saved in this browser."; } catch (e) { note.textContent = "This browser can't save your answers. Export them before you close the page."; } }
  function words(text) { return (text.match(/\S+/g) || []).length; }
  function clock(q) {
    var left = page.seconds - of(q).secondsUsed, a = Math.abs(left);
    return (left < 0 ? "Over by " : "") + Math.floor(a / 60) + ":" + String(a % 60).padStart(2, "0") + (left < 0 ? "" : " left");
  }
  function show(q) {
    var c = cards[q.id], s = of(q), on = running === q;
    c.time.textContent = clock(q);
    c.count.textContent = words(s.answer) + " words";
    c.button.textContent = on ? "Pause timer" : s.secondsUsed ? "Resume timer" : "Start timer";
  }
  function total() { tally.textContent = page.questions.filter(function (q) { return of(q).answer.trim(); }).length + " of " + page.questions.length + " answered"; }
  function stop() { var q = running; running = null; clearInterval(tick); if (q) { show(q); keep(); } }
  function start(q) {
    stop(); running = q; show(q);
    var from = Date.now() - of(q).secondsUsed * 1000;
    tick = setInterval(function () { of(q).secondsUsed = Math.floor((Date.now() - from) / 1000); show(q); if (of(q).secondsUsed % 5 === 0) keep(); }, 1000);
  }

  var tally = el("strong", { "aria-live": "polite" }), note = el("p", { class: "Small", role: "status" });
  page.questions.forEach(function (q, i) {
    var area = el("textarea", { rows: "8", "aria-label": "Answer to question " + (i + 1), style: "width:100%" }), c = cards[q.id] = {};
    area.value = of(q).answer;
    c.time = el("span", { class: "Timer" }); c.count = el("span", { class: "Small" });
    c.button = el("button", { type: "button", onclick: function () { if (running === q) stop(); else { start(q); area.focus(); } } });
    area.addEventListener("input", function () { of(q).answer = area.value; if (running !== q && !of(q).secondsUsed) start(q); show(q); total(); keep(); });
    root.append(el("section", { class: "Panel" }, el("p", { class: "Small", text: q.type }), el("h2", { text: (i + 1) + ". " + q.question }), el("div", { class: "Row" }, c.button, c.time, c.count), area));
    show(q);
  });
  root.append(el("section", { class: "Panel" }, el("h2", { text: "Export your answers" }), el("p", {}, tally),
    el("p", { text: "Save the file as Answers.json in this folder of the repository, WeekendProjects/" + page.ref + ", and push it. The next daily run scores it." }),
    el("div", { class: "Row" }, el("button", { type: "button", class: "Main", text: "Export answers", onclick: function () {
      stop();
      P.download("Answers.json", { ref: page.ref, title: page.title, exportedAt: new Date().toISOString(), secondsPerAnswer: page.seconds,
        answers: page.questions.map(function (q) { var s = of(q); return { id: q.id, type: q.type, question: q.question, answer: s.answer.trim(), words: words(s.answer), secondsUsed: s.secondsUsed }; }) });
    } })), note));
  total();
  window.addEventListener("pagehide", stop);
})();
