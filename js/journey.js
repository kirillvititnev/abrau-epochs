(function () {
  var chapters = [
    {
      years: "1870–1890",
      title: "Императорское начало",
      text: "В 1870 году у озера Абрау по указу Александра II появляется удельное имение царской семьи. Агроном Фёдор Гейдук закладывает лозы, в 1877-м снимают первый урожай. На стол этой главы ещё не игристое — тихие вина молодого хозяйства.",
      dish: "Тартар из фермерской форели с огурцом, укропом и кремом из хрена",
      wine: "Абрау-Дюрсо Brut d'Or NV",
      img: "img/fountain.jpg",
      alt: "Стеклянный фонтан в форме бутылки перед каменным домом с арочными окнами"
    },
    {
      years: "1890–1917",
      title: "Развитие виноделия",
      text: "С 1891 года князь Лев Голицын ведёт удельное виноделие и ставит на этот берег: здесь может родиться русское игристое. В горе строят тоннели, в 1896 году французские специалисты закладывают первый тираж.",
      dish: "Гребешок на гриле с пюре из цветной капусты, трюфельным маслом и хрустящим луком",
      wine: "Абрау-Дюрсо Blanc de Blancs Brut",
      img: "img/cellar.jpg",
      alt: "Пыльные бутылки в ряд и стена бутылок в винном подвале"
    },
    {
      years: "1917–1991",
      title: "Советский период",
      text: "После 1917 года имение становится государственным. Игристое Абрау остаётся на праздничных столах уже всей страны. Эта глава сервирована по-советски: пышно, знакомо, с домашним майонезом.",
      dish: "Оливье с раковыми шейками и домашним майонезом",
      wine: "Абрау-Дюрсо Victor Dravigny Brut",
      img: "img/vaults.jpg",
      alt: "Длинный зал со сводами из кирпича, деревянными столами и люстрами"
    },
    {
      years: "1991–2010",
      title: "Новое время",
      text: "В 1990-е у дома пауза. В 2000-е производство собирают заново: виноградники, цеха и гости, которые приезжают уже на озеро, а не только за ящиком бутылок. Еда плотнее, бокал суше.",
      dish: "Утиная грудка с вишней, полентой и соусом из красного вина",
      wine: "Абрау-Дюрсо Pinot Noir Brut Nature",
      img: "img/couple.jpg",
      alt: "Двое с бокалами игристого за столом на террасе над озером"
    },
    {
      years: "2010 — наши дни",
      title: "Абрау сегодня",
      text: "На берег снова едут провести время. Ресторан 1870 собирает этот вечер целиком: от императорского имения до сегодняшнего десерта. После сладкой главы стол встаёт.",
      dish: "Мусс из белого шоколада с виноградом и шалфеем, медовое пралине",
      wine: "Абрау-Дюрсо Demi-Sec",
      img: "img/terrace.jpg",
      alt: "Стол с бокалами, фруктами и закусками на деревянной террасе"
    }
  ];

  var i = 0;

  function fromHash() {
    var n = parseInt(String(location.hash || "").replace("#", ""), 10);
    if (n >= 1 && n <= chapters.length) i = n - 1;
  }

  function render() {
    var c = chapters[i];
    document.getElementById("years").textContent = c.years;
    document.getElementById("title").textContent = c.title;
    document.getElementById("text").textContent = c.text;
    document.getElementById("dish").textContent = c.dish;
    document.getElementById("wine").textContent = c.wine;
    var photo = document.getElementById("photo");
    photo.src = c.img;
    photo.alt = c.alt;
    document.getElementById("count").textContent = "Глава 0" + (i + 1) + " из 05";
    document.getElementById("toast").hidden = i !== chapters.length - 1;
    document.getElementById("next").textContent = i === chapters.length - 1 ? "Занять место на вечер" : "Следующая эпоха";
    document.getElementById("prev").textContent = i === 0 ? "На афишу" : "Предыдущая глава";
    document.querySelectorAll(".ruler button").forEach(function (b, idx) {
      if (idx === i) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    });
    document.title = "Глава " + (i + 1) + " · " + c.title + " — Дегустаторы эпох Абрау";
    history.replaceState(null, "", "#" + (i + 1));
  }

  fromHash();

  document.getElementById("next").addEventListener("click", function () {
    if (i === chapters.length - 1) {
      location.href = "book.html";
      return;
    }
    i += 1;
    render();
    window.scrollTo(0, 0);
  });

  document.getElementById("prev").addEventListener("click", function () {
    if (i === 0) {
      location.href = "index.html";
      return;
    }
    i -= 1;
    render();
    window.scrollTo(0, 0);
  });

  document.querySelectorAll(".ruler button").forEach(function (b) {
    b.addEventListener("click", function () {
      i = parseInt(b.getAttribute("data-i"), 10);
      render();
      window.scrollTo(0, 0);
    });
  });

  render();
  window.addEventListener("hashchange", function () {
    fromHash();
    render();
  });
})();
