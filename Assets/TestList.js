/* Lists weekend tests or mock exams. The body has data-type="weekendTest" or "mock". */
(function () {
  "use strict";
  var P = window.Prep, el = P.el, p = P.load(), root = document.getElementById("App");
  window.SITE.days.filter(function (d) { return d.type === document.body.dataset.type; }).forEach(function (d) {
    var date = new Date(d.date + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
    root.append(el("section", { class: "Panel" }, el("h2", { text: d.topic }), el("p", { class: "Small", text: date + (p.completed[d.ref] ? ", done" : "") }),
      d.published ? el("a", { class: "Button Main", href: d.file.split("/").pop(), text: "Open" }) : el("p", { class: "Small", text: "Planned. The page appears here on this date." })));
  });
})();
