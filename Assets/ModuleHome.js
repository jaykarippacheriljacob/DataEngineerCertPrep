/* Lists one module's days. The body has data-module="1" and so on. */
(function () {
  "use strict";
  var P = window.Prep, el = P.el, id = +document.body.dataset.module, p = P.load(), root = document.getElementById("App");
  window.SITE.days.filter(function (d) { return d.module === id; }).forEach(function (d) {
    var date = new Date(d.date + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
    var c = p.completed[d.ref] || {}, box = el("section", { class: "Panel" }, el("h2", { text: "Day " + d.day + ": " + d.topic }), el("p", { class: "Small", text: date }), el("p", { text: d.objective }));
    if (d.published) {
      box.append(el("div", { class: "Row" }, [["Flashcards", "flashcards"], ["Questions", "questions"], ["Revision", "revision"], ["CodingLab", "lab"]].map(function (x) {
        return el("a", { class: "Button" + (x[0] === "Flashcards" ? " Main" : ""), href: d.folder + "/" + x[0] + ".html", text: (x[0] === "CodingLab" ? "Coding lab" : x[0]) + (c[x[1]] ? " (done)" : "") });
      })));
    } else box.append(el("p", { class: "Small", text: "Planned. The pages appear here on this date." }));
    root.append(box);
  });
})();
