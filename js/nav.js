(function () {
  var btn = document.querySelector(".nav-toggle");
  var menu = document.getElementById("site-menu");
  if (!btn || !menu) return;

  function setOpen(open) {
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    menu.classList.toggle("open", open);
    document.body.classList.toggle("lock", open);
    btn.textContent = open ? "Закрыть" : "Меню";
  }

  btn.addEventListener("click", function () {
    setOpen(btn.getAttribute("aria-expanded") !== "true");
  });

  menu.addEventListener("click", function (e) {
    if (e.target.closest("a")) setOpen(false);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setOpen(false);
  });
})();
