(function (w) {
  var DRAFT = "abrau-draft-v1";
  var TICKET = "abrau-ticket-v1";

  function read(key) {
    try {
      return JSON.parse(sessionStorage.getItem(key) || "null");
    } catch (e) {
      return null;
    }
  }

  function write(key, value) {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch (e) {}
  }

  function remove(key) {
    try {
      sessionStorage.removeItem(key);
    } catch (e) {}
  }

  var SWAPS = [
    {
      chapter: "Глава 02 · 1890–1917",
      from: "Гребешок на гриле с пюре из цветной капусты, трюфельным маслом и хрустящим луком",
      to: "Цветная капуста на гриле с трюфельным маслом и хрустящим луком",
      wine: "Blanc de Blancs Brut"
    },
    {
      chapter: "Глава 03 · 1917–1991",
      from: "Оливье с раковыми шейками и домашним майонезом",
      to: "Оливье с перепелкой и домашним майонезом",
      wine: "Victor Dravigny Brut"
    }
  ];

  function menuLine(d) {
    if (!d || d.taste !== "swap") return "Полное меню на всех гостей.";
    if (d.mode === "large") {
      return "Полное меню. Тому, кому нельзя морепродукты: цветная капуста вместо гребешка и оливье с перепелкой. Вина те же.";
    }
    if (d.guests === 1) {
      return "Меню без морепродуктов: цветная капуста вместо гребешка, оливье с перепелкой. Вина те же.";
    }
    return "Полное меню. Одному гостю без морепродуктов: цветная капуста вместо гребешка, оливье с перепелкой. Вина те же.";
  }

  function rub(n) {
    return new Intl.NumberFormat("ru-RU").format(n) + "\u00a0₽";
  }

  function guestsWord(n) {
    var n10 = n % 10;
    var n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return "гость";
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return "гостя";
    return "гостей";
  }

  w.ABRAU = {
    PRICE: 12000,
    ZONES: {
      terrace: { title: "Терраса над озером", seats: 4, where: "Ресторан 1870, терраса над озером" },
      vaults: { title: "Зал под сводами", seats: 6, where: "Ресторан 1870, зал под сводами" }
    },
    SWAPS: SWAPS,
    menuLine: menuLine,
    rub: rub,
    guestsWord: guestsWord,
    loadDraft: function () { return read(DRAFT); },
    saveDraft: function (v) { write(DRAFT, v); },
    clearDraft: function () { remove(DRAFT); },
    loadTicket: function () { return read(TICKET); },
    saveTicket: function (v) { write(TICKET, v); },
    clearTicket: function () { remove(TICKET); }
  };
})(window);
