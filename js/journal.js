(function () {
  var KEY = "abrau-human-tests-v1";
  var saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch (e) {
    saved = {};
  }

  document.querySelectorAll("[data-note]").forEach(function (el) {
    var key = el.getAttribute("data-note");
    if (saved[key]) el.value = saved[key];
    el.addEventListener("input", function () {
      saved[key] = el.value;
      try {
        localStorage.setItem(KEY, JSON.stringify(saved));
      } catch (err) {}
    });
  });

  document.getElementById("export-tests").addEventListener("click", function () {
    var lines = ["Журнал живых тестов. Дегустаторы эпох Абрау.", ""];
    document.querySelectorAll("[data-note]").forEach(function (el) {
      var label = document.querySelector('label[for="' + el.id + '"]');
      lines.push((label ? label.textContent : el.id) + ": " + (el.value.trim() || "—"));
    });
    var blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "zhurnal-testov.txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
  });

  document.getElementById("clear-tests").addEventListener("click", function () {
    saved = {};
    try {
      localStorage.removeItem(KEY);
    } catch (e) {}
    document.querySelectorAll("[data-note]").forEach(function (el) {
      el.value = "";
    });
  });
})();
