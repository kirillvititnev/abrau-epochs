(function () {
  var A = window.ABRAU;
  var data = A.loadTicket();
  var empty = document.getElementById("empty");
  var view = document.getElementById("view");

  if (!data) {
    empty.hidden = false;
    view.hidden = true;
    return;
  }

  empty.hidden = true;
  view.hidden = false;
  document.getElementById("t-name").textContent = data.name;
  document.getElementById("t-id").textContent = data.id;
  document.getElementById("t-when").textContent = data.when;
  document.getElementById("t-where").textContent = data.mode === "large"
    ? "Ресторан 1870, отдельный стол, набережная озера Абрау"
    : A.ZONES[data.zone].where + ", набережная озера Абрау";
  document.getElementById("t-guests").textContent = data.mode === "large"
    ? "Больше шести"
    : data.guests + " " + A.guestsWord(data.guests);
  document.getElementById("t-menu").textContent = A.menuLine(data);
  document.getElementById("t-sum").textContent = data.mode === "large"
    ? "от " + A.rub(A.PRICE) + " с гостя"
    : A.rub(data.guests * data.price);
  document.getElementById("t-phone").textContent = data.phone;

  var noteRow = document.getElementById("note-row");
  if (data.note) document.getElementById("t-note").textContent = data.note;
  else noteRow.hidden = true;

  var swapRow = document.getElementById("swap-row");
  if (data.taste === "swap") {
    var list = document.getElementById("t-swaps");
    A.SWAPS.forEach(function (item) {
      var li = document.createElement("li");
      li.textContent = item.chapter + " — " + item.to + ". Бокал тот же: " + item.wine + ".";
      list.appendChild(li);
    });
  } else {
    swapRow.hidden = true;
  }

  document.getElementById("cal").addEventListener("click", function () {
    function esc(value) {
      return String(value).replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
    }
    var ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Abrau Epochs//RU",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      "UID:" + data.id + "@abrau-epochs",
      "DTSTAMP:20261208T160000Z",
      "DTSTART:20260718T160000Z",
      "DTEND:20260718T190000Z",
      "SUMMARY:" + esc("Дегустаторы эпох Абрау"),
      "LOCATION:" + esc("Ресторан 1870, набережная озера Абрау"),
      "DESCRIPTION:" + esc(data.id + ". " + A.menuLine(data)),
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
    var blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "degustatory-epoh.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
  });

  var share = document.getElementById("share");
  if (!navigator.share) share.hidden = true;
  else {
    share.addEventListener("click", function () {
      navigator.share({
        title: "Дегустаторы эпох Абрау",
        text: data.name + ", " + data.id + ". 18 июля 2026, 19:00, ресторан 1870, озеро Абрау."
      }).catch(function () {});
    });
  }

  document.getElementById("again").addEventListener("click", function () {
    A.clearTicket();
    A.clearDraft();
    location.href = "book.html";
  });
})();
