/* Renders the real GitHub contribution calendar from assets/contributions.json. */
(function () {
  var grid = document.getElementById("ship-grid");
  if (!grid) return;

  var countEl = document.querySelector(".ship__n");
  var dateFmt = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  });

  function formatDate(iso) {
    var parts = iso.split("-");
    var d = new Date(Date.UTC(+parts[0], +parts[1] - 1, +parts[2]));
    return dateFmt.format(d);
  }

  fetch("assets/contributions.json")
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (data) {
      if (countEl && typeof data.total === "number") {
        countEl.textContent = data.total.toLocaleString("en-US");
      }
      grid.setAttribute(
        "aria-label",
        (data.total || 1810).toLocaleString("en-US") + " GitHub contributions in the last year"
      );

      var frag = document.createDocumentFragment();
      var weeks = data.weeks || [];
      for (var w = 0; w < weeks.length; w++) {
        var col = document.createElement("span");
        col.className = "ship__week";
        var days = weeks[w];
        for (var d = 0; d < days.length; d++) {
          var day = days[d];
          var cell = document.createElement("i");
          var cnt = typeof day.count === "number" ? day.count : (day.c || 0);
          var rawLvl = typeof day.level === "number" ? day.level : (day.l || 0);
          var iso = day.date || day.d || "";
          var lvl = Math.max(0, Math.min(4, rawLvl));
          cell.className = "s" + lvl;
          var label = cnt === 1 ? "1 contribution" : cnt + " contributions";
          cell.title = iso ? (label + " on " + formatDate(iso)) : label;
          col.appendChild(cell);
        }
        frag.appendChild(col);
      }
      grid.textContent = "";
      grid.appendChild(frag);
    })
    .catch(function () {
      var note = document.createElement("p");
      note.className = "dim";
      note.innerHTML = 'Contribution data unavailable. View live on <a href="https://github.com/Atarvano">github.com/Atarvano</a>.';
      grid.replaceWith(note);
    });
})();
