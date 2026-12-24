/* Coding lab. SQL runs in sql.js (SQLite); PySpark tasks compare the cell with accepted answers.
   PAGE = { ref, title, tasks: [{ kind: "sql"|"pyspark", title, brief, starter, hint, solution, setup, tables, expected, ordered, accept, output }] } */
(function () {
  "use strict";
  var P = window.Prep, el = P.el, page = window.PAGE, root = document.getElementById("App"), state = page.tasks.map(function () { return ""; }), saved = false, editors = [];
  var CDN = "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.13.0/", engine = null;

  function sql() {
    if (!engine) engine = window.initSqlJs ? window.initSqlJs({ locateFile: function (f) { return CDN + f; } }) : Promise.reject(new Error("sql.js did not load"));
    return engine;
  }
  function table(cols, rows) {
    return el("div", { class: "Scroll" }, el("table", {}, el("thead", {}, el("tr", {}, cols.map(function (c) { return el("th", { text: c }); }))),
      el("tbody", {}, rows.map(function (r) { return el("tr", {}, r.map(function (v) { return el("td", { text: v === null ? "NULL" : String(v) }); })); }))));
  }
  function same(a, b) { return typeof a === "number" && typeof b === "number" ? Math.abs(a - b) < 0.005 : a === b; }
  function rowsMatch(got, want, ordered) {
    if (got.length !== want.length) return false;
    var sort = function (r) { return r.slice().sort(function (x, y) { return JSON.stringify(x) < JSON.stringify(y) ? -1 : 1; }); };
    var a = ordered ? got : sort(got), b = ordered ? want : sort(want);
    return a.every(function (r, i) { return r.length === b[i].length && r.every(function (v, j) { return same(v, b[i][j]); }); });
  }
  /* Quote style, spacing and comments do not change the answer. */
  function tidy(code) { return code.replace(/#.*$/gm, "").replace(/'/g, "\"").replace(/\\\n/g, "").replace(/\s+/g, ""); }

  var tally = el("strong", { "aria-live": "polite" }), finish = el("button", { type: "button", class: "Main", text: "Save lab score", onclick: record });
  function count() {
    var ok = state.filter(function (s) { return s === "solved"; }).length;
    tally.textContent = ok + " of " + page.tasks.length + " tasks solved"; return ok;
  }
  function record() {
    var ok = count();
    P.change(function (p) {
      p.scores.push({ at: new Date().toISOString(), kind: "lab", ref: page.ref, title: page.title, score: ok, total: page.tasks.length, topics: [] });
      P.complete(p, page.ref, "lab");
    });
    saved = true; finish.disabled = true; finish.textContent = "Saved: " + ok + " of " + page.tasks.length;
  }
  function mark(i, s) { if (state[i] !== "shown" && state[i] !== "solved") { state[i] = s; if (saved) { saved = false; finish.disabled = false; finish.textContent = "Save lab score"; } } count(); }

  page.tasks.forEach(function (t, i) {
    var area = el("textarea", { spellcheck: "false", "aria-label": "Code for task " + (i + 1) }); area.value = t.starter;
    var out = el("div", { role: "status" }), hint = el("p", { hidden: true, class: "Verdict", text: t.hint });
    var sol = el("div", { hidden: true }, el("p", { class: "Small", text: "Solution" }), el("pre", { class: "Example", text: t.solution }));
    var box = el("section", { class: "Panel" }, el("h2", { text: "Task " + (i + 1) + ": " + t.title }), el("p", { text: t.brief }));
    (t.tables || []).forEach(function (x) { box.append(el("details", {}, el("summary", { text: "Sample table: " + x.name }), table(x.columns, x.rows))); });
    var code = function () { return editors[i] ? editors[i].getValue() : area.value; };

    function verdict(ok, text, extra) {
      out.replaceChildren(el("div", { class: "Verdict " + (ok ? "Right" : "Wrong") }, el("strong", { text: text })));
      if (extra) out.append(extra);
      if (ok) mark(i, "solved");
    }
    function run() {
      if (t.kind === "pyspark") {
        var ok = t.accept.some(function (a) { return tidy(a) === tidy(code()); });
        verdict(ok, ok ? "Right. This is the output you would see in the notebook." : "Not yet. Compare each name and argument with the task, or open the hint.", ok ? table(t.output.columns, t.output.rows) : null);
        return;
      }
      out.textContent = "Running...";
      sql().then(function (S) {
        var db = new S.Database();
        try {
          db.run(t.setup);
          var res = db.exec(code()), last = res[res.length - 1];
          if (!last) return verdict(false, "The query ran but returned no rows.");
          var good = rowsMatch(last.values, t.expected.rows, t.ordered);
          verdict(good, good ? "Right. Your rows match the expected result." : "The query ran, but the rows do not match yet.", el("div", {}, el("p", { class: "Small", text: "Your result" }), table(last.columns, last.values),
            good ? null : el("p", { class: "Small", text: "Expected result" }), good ? null : table(t.expected.columns, t.expected.rows)));
        } catch (e) { verdict(false, "SQL error: " + e.message); }
        finally { db.close(); }
      }).catch(function () { engine = null; verdict(false, "The SQL engine could not load. It comes from cdnjs.cloudflare.com, so check your connection and reload the page."); });
    }

    box.append(el("div", { class: "Cell" }, el("div", { class: "CellHead" }, el("span", { text: "Cmd " + (i + 1) }), el("span", { text: t.kind === "sql" ? "SQL" : "Python" })), area),
      el("div", { class: "Row" }, el("button", { type: "button", class: "Main", text: t.kind === "sql" ? "Run and check" : "Check", onclick: run }),
        el("button", { type: "button", text: "Hint", onclick: function () { hint.hidden = !hint.hidden; } }),
        el("button", { type: "button", text: "Show solution", onclick: function () { sol.hidden = false; mark(i, "shown"); } })), hint, sol, out);
    root.append(box);
    if (window.CodeMirror) editors[i] = window.CodeMirror.fromTextArea(area, { mode: t.kind === "sql" ? "text/x-sql" : "text/x-python", lineNumbers: true, viewportMargin: Infinity, indentUnit: 4, extraKeys: { Tab: false, "Shift-Tab": false }, screenReaderLabel: "Code for task " + (i + 1) });
  });
  root.append(el("div", { class: "Panel" }, el("p", {}, tally), el("p", { class: "Small", text: "A task counts only if you solve it before opening its solution." }), finish));
  count();
})();
