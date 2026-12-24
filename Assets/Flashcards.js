/* Runs a deck. The page supplies window.PAGE = { ref, cards: [{ front, back, example }] }. */
(function () {
  "use strict";
  var P = window.Prep, el = P.el, page = window.PAGE, cards = page.cards, at = 0, turned = false;
  var seen = {}, root = document.getElementById("App");

  var front = el("span", { class: "Face Front" }), back = el("span", { class: "Face Back" });
  var flip = el("button", { class: "Flip", type: "button", onclick: turn }, el("span", { class: "FlipInner" }, front, back));
  var count = el("strong", { "aria-live": "polite" }), known = el("span", { class: "Small" });
  var prev = el("button", { type: "button", text: "Prev", onclick: function () { go(at - 1); } });
  var next = el("button", { type: "button", text: "Next", onclick: function () { go(at + 1); } });
  var know = el("button", { type: "button", onclick: mark });
  var end = el("a", { class: "Button Main", href: "Questions.html", text: "Questions" });
  var hint = el("p", { class: "Small", text: "Click the card or press the spacebar to flip it. Left and right arrows move between cards. Flip all 20 to finish the deck." });
  root.append(el("div", { class: "Row" }, count, known), flip, el("div", { class: "Row" }, prev, next, know, end), hint);

  function show() {
    var c = cards[at], state = P.load().cards[page.ref + "-" + at];
    front.textContent = c.front;
    back.replaceChildren(el("span", { text: c.back }), el("span", { class: "Example", text: c.example }));
    flip.classList.toggle("Turned", turned);
    front.setAttribute("aria-hidden", String(turned)); back.setAttribute("aria-hidden", String(!turned));
    count.textContent = "Card " + (at + 1) + " of " + cards.length;
    know.textContent = state === "known" ? "Review again" : "Know it";
    prev.disabled = at === 0; next.disabled = at === cards.length - 1;
    end.hidden = at !== cards.length - 1;
    var all = P.load().cards, n = cards.filter(function (_, i) { return all[page.ref + "-" + i] === "known"; }).length;
    known.textContent = n + " marked as known";
  }
  function go(i) { if (i < 0 || i >= cards.length) return; at = i; turned = false; show(); }
  function turn() {
    turned = !turned; seen[at] = true; show();
    if (Object.keys(seen).length === cards.length) P.change(function (p) { P.complete(p, page.ref, "flashcards"); });
  }
  function mark() {
    P.change(function (p) { var k = page.ref + "-" + at; p.cards[k] = p.cards[k] === "known" ? "again" : "known"; });
    show();
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") go(at + 1);
    else if (e.key === "ArrowLeft") go(at - 1);
    else if (e.key === " " && (document.activeElement === document.body || document.activeElement === flip)) { e.preventDefault(); turn(); }
  });
  flip.addEventListener("keyup", function (e) { if (e.key === " ") e.preventDefault(); });
  show();
})();
