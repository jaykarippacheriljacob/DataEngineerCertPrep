/* Builds a practice exam from every published question. */
(function () {
  "use strict";
  var P = window.Prep, el = P.el, bank = window.BANK, site = window.SITE, root = document.getElementById("App");
  var used = site.modules.filter(function (m) { return bank.some(function (q) { return q.module === m.id; }); });

  function setup() {
    var scope = el("select", { id: "Scope" }, el("option", { value: "all", text: "Everything" }));
    site.exams.forEach(function (e) { if (used.some(function (m) { return m.exam === e.id; })) scope.append(el("option", { value: e.id, text: e.name })); });
    scope.append(el("option", { value: "modules", text: "Chosen modules" }));
    var boxes = used.map(function (m) { return el("label", { class: "Option" }, el("input", { type: "checkbox", value: String(m.id) }), el("span", { text: String(m.id).padStart(2, "0") + " " + m.title })); });
    var mods = el("div", { hidden: true }, boxes);
    var number = el("input", { type: "number", id: "Count", min: "1" }), mins = el("input", { type: "number", id: "Minutes", min: "0", max: "600", value: "90" }), info = el("p", { class: "Small", role: "status" });
    var start = el("button", { type: "button", class: "Main", text: "Start exam", onclick: go });

    function pool() {
      var v = scope.value;
      if (v === "all") return bank;
      if (v === "modules") { var ids = boxes.map(function (b) { return b.firstChild; }).filter(function (i) { return i.checked; }).map(function (i) { return +i.value; }); return bank.filter(function (q) { return ids.indexOf(q.module) >= 0; }); }
      return bank.filter(function (q) { return q.exam === v; });
    }
    function refresh() {
      var n = pool().length; mods.hidden = scope.value !== "modules"; number.max = String(n); start.disabled = !n;
      number.value = String(Math.min(n, 45)); info.textContent = n + " questions available in this scope.";
    }
    function go() {
      var all = pool(), n = Math.max(1, Math.min(all.length, Math.floor(+number.value) || 1)), m = Math.max(0, Math.min(600, +mins.value || 0));
      window.startQuiz({ ref: "", kind: "exam", title: "Exam Mode", exam: true, minutes: m, questions: P.shuffle(all).slice(0, n), root: "", again: setup }, root);
    }
    scope.addEventListener("change", refresh); mods.addEventListener("change", refresh);
    root.replaceChildren(el("div", { class: "Panel" }, el("p", {}, el("label", { for: "Scope", text: "Scope " }), scope), mods,
      el("p", {}, el("label", { for: "Count", text: "Number of questions " }), number), el("p", {}, el("label", { for: "Minutes", text: "Minutes (0 for no timer) " }), mins), info, start));
    refresh();
  }
  setup();
})();
