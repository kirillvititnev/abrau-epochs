(function () {
  var A = window.ABRAU;
  var params = new URLSearchParams(location.search);
  var preset = params.get("zone");
  var draft = A.loadDraft();
  var state = draft || {
    step: "party",
    mode: "table",
    guests: 2,
    zone: null,
    taste: null,
    name: "",
    phone: "",
    note: ""
  };

  if (!draft && (preset === "terrace" || preset === "vaults")) state.zone = preset;

  var names = { party: "Гости", zone: "Зал", taste: "Вкус", contact: "Имя" };

  function steps() {
    return state.mode === "large" ? ["party", "taste", "contact"] : ["party", "zone", "taste", "contact"];
  }

  function zoneOk(id) {
    if (state.mode === "large") return false;
    return (state.guests || 1) <= A.ZONES[id].seats;
  }

  function say(text) {
    document.getElementById("form-msg").textContent = text || "";
  }

  function render(moved) {
    var list = steps();
    if (list.indexOf(state.step) === -1) state.step = list[0];
    if (state.zone && !zoneOk(state.zone)) state.zone = null;

    document.querySelectorAll("[data-step]").forEach(function (section) {
      section.hidden = section.getAttribute("data-step") !== state.step;
    });

    var index = list.indexOf(state.step);
    document.getElementById("step-label").textContent = "Шаг " + (index + 1) + " из " + list.length + " · " + names[state.step];
    document.getElementById("bar").style.width = ((index + 1) / list.length * 100) + "%";
    document.getElementById("guest-num").textContent = String(state.guests);
    document.getElementById("guest-word").textContent = A.guestsWord(state.guests);

    var full = document.querySelector("#opt-full strong");
    var swap = document.querySelector("#opt-swap strong");
    if (state.mode === "large") {
      full.textContent = "Всем можно полное меню";
      swap.textContent = "Нужны замены без морепродуктов";
    } else if (state.guests === 1) {
      full.textContent = "Полное меню";
      swap.textContent = "Мне без морепродуктов";
    } else {
      full.textContent = "Полное меню на всех";
      swap.textContent = "Одному гостю без морепродуктов";
    }

    var swapSmall = document.querySelector("#opt-swap small");
    if (state.mode === "large") {
      swapSmall.textContent = "Для тех, кому нельзя морепродукты, две подачи меняются.";
    } else if (state.guests === 1) {
      swapSmall.textContent = "Гребешок и раковые шейки заменим. Вино останется.";
    } else {
      swapSmall.textContent = "Две подачи меняются у одного гостя. Остальным — полное меню.";
    }
    document.getElementById("opt-full").setAttribute("aria-pressed", state.taste === "full" ? "true" : "false");
    document.getElementById("opt-swap").setAttribute("aria-pressed", state.taste === "swap" ? "true" : "false");
    document.getElementById("swap-panel").hidden = state.taste !== "swap";

    ["terrace", "vaults"].forEach(function (id) {
      var btn = document.querySelector('[data-zone="' + id + '"]');
      var ok = zoneOk(id);
      btn.classList.toggle("is-off", !ok);
      btn.setAttribute("aria-disabled", ok ? "false" : "true");
      btn.setAttribute("aria-pressed", state.zone === id ? "true" : "false");
      btn.querySelector(".seats").textContent = ok
        ? "Одним столом до " + A.ZONES[id].seats + " гостей"
        : "Этот стол собирает до " + A.ZONES[id].seats + " гостей";
    });

    if (state.step === "contact") {
      var name = document.getElementById("name");
      var phone = document.getElementById("phone");
      var note = document.getElementById("note");
      if (document.activeElement !== name) name.value = state.name || "";
      if (document.activeElement !== phone) phone.value = state.phone || "";
      if (document.activeElement !== note) note.value = state.note || "";
      document.getElementById("sum-guests").textContent = state.mode === "large"
        ? "Больше шести"
        : state.guests + " " + A.guestsWord(state.guests);
      document.getElementById("sum-where").textContent = state.mode === "large"
        ? "Отдельный стол"
        : (A.ZONES[state.zone] ? A.ZONES[state.zone].title : "");
      document.getElementById("sum-menu").textContent = A.menuLine(state);
    }

    var go = document.getElementById("go");
    if (state.step === "contact") go.textContent = "Получить билет";
    else if (state.step === "taste" && state.taste === "swap") go.textContent = "Записать замену";
    else go.textContent = "Дальше";
    document.getElementById("back").textContent = index === 0 ? "На афишу" : "Назад";
    A.saveDraft(state);

    if (moved) window.scrollTo(0, 0);
  }

  function digits(value) {
    return String(value || "").replace(/\D/g, "");
  }

  function finish() {
    state.name = document.getElementById("name").value.trim();
    state.phone = document.getElementById("phone").value.trim();
    state.note = document.getElementById("note").value.trim();
    var nameEl = document.getElementById("name");
    var phoneEl = document.getElementById("phone");
    nameEl.removeAttribute("aria-invalid");
    phoneEl.removeAttribute("aria-invalid");
    if (state.name.length < 2) {
      say("Напишите имя, как его произнести у стола.");
      nameEl.setAttribute("aria-invalid", "true");
      nameEl.focus();
      return;
    }
    if (digits(state.phone).length < 10) {
      say("Нужен телефон: 10 цифр или больше, чтобы подтвердить стол.");
      phoneEl.setAttribute("aria-invalid", "true");
      phoneEl.focus();
      return;
    }
    A.saveTicket({
      id: "АБ-" + Math.floor(1000 + Math.random() * 9000),
      mode: state.mode,
      guests: state.guests,
      zone: state.zone,
      taste: state.taste,
      name: state.name,
      phone: state.phone,
      note: state.note,
      price: A.PRICE,
      when: "18 июля 2026, суббота, 19:00"
    });
    A.clearDraft();
    location.href = "ticket.html";
  }

  function goNext() {
    say("");
    if (state.step === "party") {
      state.mode = "table";
      state.step = "zone";
      render(true);
      return;
    }
    if (state.step === "zone") {
      if (!state.zone || !zoneOk(state.zone)) {
        say("Выберите зал, который собирает вашу компанию одним столом.");
        return;
      }
      state.step = "taste";
      render(true);
      return;
    }
    if (state.step === "taste") {
      if (!state.taste) {
        say("Выберите полное меню или замену без морепродуктов.");
        return;
      }
      state.step = "contact";
      render(true);
      return;
    }
    finish();
  }

  document.getElementById("minus").addEventListener("click", function () {
    state.mode = "table";
    if (state.guests > 1) state.guests -= 1;
    say("");
    render(false);
  });

  document.getElementById("plus").addEventListener("click", function () {
    state.mode = "table";
    if (state.guests < 6) {
      state.guests += 1;
      say("");
    } else {
      say("Шесть — предел одного стола на сайте. Если вас больше, нажмите «Нас больше шести».");
    }
    render(false);
  });

  document.getElementById("large").addEventListener("click", function () {
    state.mode = "large";
    state.zone = null;
    state.step = "taste";
    say("");
    render(true);
  });

  document.querySelectorAll("[data-zone]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.getAttribute("data-zone");
      if (!zoneOk(id)) {
        say("Этот зал собирает до " + A.ZONES[id].seats + " гостей. Выберите другой зал или вернитесь и уменьшите компанию.");
        return;
      }
      state.zone = id;
      say("");
      render(false);
    });
  });

  document.getElementById("opt-full").addEventListener("click", function () {
    state.taste = "full";
    say("");
    render(false);
  });

  document.getElementById("opt-swap").addEventListener("click", function () {
    state.taste = "swap";
    say("");
    render(false);
  });

  document.getElementById("go").addEventListener("click", goNext);
  document.getElementById("back").addEventListener("click", function () {
    var list = steps();
    var index = list.indexOf(state.step);
    say("");
    if (index <= 0) {
      location.href = "index.html";
      return;
    }
    state.step = list[index - 1];
    render(true);
  });

  document.getElementById("reset").addEventListener("click", function () {
    A.clearDraft();
    state = {
      step: "party",
      mode: "table",
      guests: 2,
      zone: null,
      taste: null,
      name: "",
      phone: "",
      note: ""
    };
    say("");
    render(true);
  });

  document.getElementById("wizard").addEventListener("submit", function (e) {
    e.preventDefault();
    goNext();
  });

  ["name", "phone", "note"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", function (e) {
      state[id] = e.target.value;
      A.saveDraft(state);
    });
  });

  render(false);
})();
