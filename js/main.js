/* «Территория игры» — скрипты страницы. Без зависимостей. */
(function () {
  "use strict";
  window.tiReady = true;
  document.documentElement.classList.add("js");

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Шапка: граница при прокрутке ---------- */
  var header = document.querySelector(".header");
  function onScroll() { header.classList.toggle("is-scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Мобильное меню ---------- */
  var burger = document.querySelector(".burger");
  var mnav = document.getElementById("mnav");
  function setMenu(open) {
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    mnav.classList.toggle("is-open", open);
  }
  burger.addEventListener("click", function () { setMenu(burger.getAttribute("aria-expanded") !== "true"); });
  mnav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && burger.getAttribute("aria-expanded") === "true") { setMenu(false); burger.focus(); }
  });

  /* ---------- Появление блоков ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }
  // страховка: если блок уже на экране при загрузке или наблюдатель не сработал — показать
  window.addEventListener("load", function () {
    setTimeout(function () { reveals.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-in"); }); }, 50);
  });

  /* ---------- Подбор цвета ---------- */
  var COLORS = [
    ["morskaya-volna", "Морская волна", "#1F7468"], ["siniy", "Синий", "#2B5F8E"], ["denim", "Деним", "#4E6A7A"],
    ["fioletovyy", "Фиолетовый", "#5A4B8C"], ["sirenevyy", "Сиреневый", "#B98AA6"], ["kirpichnyy", "Кирпичный", "#A23E2C"],
    ["oranzhevyy", "Оранжевый", "#D2601F"], ["zheltyy", "Жёлтый", "#E4C531"], ["pesochno-zheltyy", "Песочно-жёлтый", "#D9AE4E"],
    ["bezhevyy", "Бежевый", "#CDB48A"], ["shokoladnyy", "Шоколадный", "#5A3E2A"], ["yarko-zelenyy", "Ярко-зелёный", "#5FA02F"],
    ["zelenyy", "Зелёный", "#3F7A33"], ["olivkovyy", "Оливковый", "#7A7F3A"], ["seryy", "Серый", "#7B7F7A"],
    ["temno-seryy", "Тёмно-серый", "#3A3C37"]
  ];
  var swatchBox = document.getElementById("swatches");
  var canvas = document.getElementById("mix-canvas");
  var resultEl = document.getElementById("mix-result");
  var picked = ["morskaya-volna"];

  function byId(id) { for (var i = 0; i < COLORS.length; i++) if (COLORS[i][0] === id) return COLORS[i]; return null; }

  if (swatchBox && canvas) {
    COLORS.forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "swatch"; b.dataset.id = c[0];
      b.setAttribute("aria-pressed", "false");
      b.innerHTML = '<span class="kr" aria-hidden="true" style="background-image:url(img/kroshka/' + c[0] + '.webp)"></span>' + c[1];
      b.addEventListener("click", function () { toggle(c[0]); });
      swatchBox.appendChild(b);
    });

    function toggle(id) {
      var i = picked.indexOf(id);
      if (i >= 0) { if (picked.length > 1) picked.splice(i, 1); }
      else { picked.push(id); if (picked.length > 3) picked.shift(); }
      render();
    }

    // детерминированный генератор, чтобы крошка не «дрожала» при каждом клике
    function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
    function shade(hex, amt) {
      var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
      function f(v) { return Math.max(0, Math.min(255, Math.round(v + amt * 255))); }
      return "rgb(" + f(r) + "," + f(g) + "," + f(b) + ")";
    }

    function draw() {
      var ctx = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
      var cols = picked.map(function (id) { return byId(id)[2]; });
      var rand = rng(12345);
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.beginPath(); ctx.arc(W / 2, H / 2, W / 2, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = shade(cols[0], -0.28); ctx.fillRect(0, 0, W, H);
      for (var k = 0; k < 5200; k++) {
        var base = cols[Math.floor(rand() * cols.length)];
        var x = rand() * W, y = rand() * H, r = 3.5 + rand() * 6, n = 4 + Math.floor(rand() * 3), a0 = rand() * 6.28;
        ctx.beginPath();
        for (var j = 0; j < n; j++) {
          var a = a0 + j * 2 * Math.PI / n + (rand() - 0.5) * 0.6, rr = r * (0.55 + rand() * 0.55);
          var px = x + rr * Math.cos(a), py = y + rr * Math.sin(a);
          if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = shade(base, (rand() - 0.5) * 0.16);
        ctx.fill();
      }
      ctx.restore();
    }

    function render() {
      swatchBox.querySelectorAll(".swatch").forEach(function (b) { b.setAttribute("aria-pressed", String(picked.indexOf(b.dataset.id) >= 0)); });
      var names = picked.map(function (id) { return byId(id)[1]; });
      var tail = picked.length === 2 ? ", по\u00a050\u00a0%" : ", по\u00a0трети";
      resultEl.textContent = picked.length === 1 ? names[0] : names.join(" + ") + tail;
      draw();
    }

    document.getElementById("mix-reset").addEventListener("click", function () { picked = ["morskaya-volna"]; render(); });
    document.getElementById("mix-use").addEventListener("click", function () {
      // в заявку уходит та же формулировка, что под кругом
      document.getElementById("f-color").value = resultEl.textContent;
      var what = document.querySelector('input[name="what"]:checked');
      if (what && what.dataset.key === "katalog") { document.querySelector('input[name="what"][value="Резиновое покрытие"]').checked = true; syncSubmitLabel(); }
    });
    render();
  }

  /* ---------- Предзаполнение формы из кнопок ---------- */
  var form = document.getElementById("form");
  var lastPreset = "";
  var submitBtn = document.getElementById("f-submit");
  // подпись кнопки отправки называет результат: каталог или расчёт
  function submitLabel() {
    var w = form && form.querySelector('input[name="what"]:checked');
    return w && w.dataset.key === "katalog" ? "Получить каталог" : "Рассчитать стоимость";
  }
  function syncSubmitLabel() { if (submitBtn && submitBtn.getAttribute("aria-busy") !== "true") submitBtn.textContent = submitLabel(); }
  if (form) form.addEventListener("change", function (e) { if (e.target.name === "what") syncSubmitLabel(); });
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-preset-what],[data-preset-who],[data-preset-note]");
    if (!a || !form) return;
    if (a.dataset.presetWhat) {
      var r = form.querySelector('input[name="what"][data-key="' + a.dataset.presetWhat + '"]');
      if (r) r.checked = true;
      if (a.dataset.presetWhat === "dom") { var d = form.querySelector('input[name="who"][data-key="dom"]'); if (d) d.checked = true; }
    }
    if (a.dataset.presetWho) {
      var w = form.querySelector('input[name="who"][data-key="' + a.dataset.presetWho + '"]');
      if (w) w.checked = true;
    }
    // заметку подставляем, только если поле пустое или в нём наша прошлая подстановка
    if (a.dataset.presetNote && (!form.note.value || form.note.value === lastPreset)) {
      form.note.value = a.dataset.presetNote; lastPreset = a.dataset.presetNote;
    }
    syncSubmitLabel();
  });

  /* ---------- Форма расчёта ---------- */
  if (form) {
    var statusEl = document.getElementById("form-status");
    var MAX_FILES = 5, MAX_SIZE = 10 * 1024 * 1024;
    var sending = false;

    function digits(v) { return (v || "").replace(/\D/g, ""); }
    function phoneOk(v) { var d = digits(v); return d.length === 10 || (d.length === 11 && (d[0] === "7" || d[0] === "8")); }
    function emailOk(v) { return !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }
    function filesOk() {
      var f = form.photo.files; if (!f || !f.length) return true;
      if (f.length > MAX_FILES) return false;
      for (var i = 0; i < f.length; i++) if (f[i].size > MAX_SIZE) return false;
      return true;
    }
    function mark(fieldId, inputEl, bad) {
      var fld = document.getElementById(fieldId) || inputEl.closest(".field");
      fld.classList.toggle("has-error", bad);
      inputEl.setAttribute("aria-invalid", String(bad));
    }
    function validate() {
      var bad = [];
      var p = !phoneOk(form.phone.value); mark("fld-phone", form.phone, p); if (p) bad.push(form.phone);
      var m = !emailOk(form.email.value); mark("fld-email", form.email, m); if (m) bad.push(form.email);
      var c = !form.consent.checked; mark("fld-consent", form.consent, c); if (c) bad.push(form.consent);
      var fo = !filesOk(); mark(null, form.photo, fo); if (fo) bad.push(form.photo);
      return bad;
    }
    // ошибка снимается сразу, как только поле исправлено
    ["phone", "email"].forEach(function (n) {
      form[n].addEventListener("input", function () {
        var fld = form[n].closest(".field");
        if (fld.classList.contains("has-error")) validate();
      });
    });
    form.consent.addEventListener("change", function () { if (form.consent.checked) mark("fld-consent", form.consent, false); });
    form.photo.addEventListener("change", function () { mark(null, form.photo, !filesOk()); });

    function show(kind, title, text) {
      statusEl.className = "form-status full is-shown form-status--" + kind;
      statusEl.innerHTML = "<b></b><span></span>";
      statusEl.querySelector("b").textContent = title;
      statusEl.querySelector("span").textContent = text;
      statusEl.focus({ preventScroll: true });
      statusEl.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sending) return;
      var bad = validate();
      if (bad.length) { bad[0].focus(); return; }
      // спам-бот заполнил скрытое поле — делаем вид, что всё хорошо, и ничего не отправляем
      if (form.company && form.company.value) { show("ok", "Заявка отправлена", ""); return; }

      var endpoint = form.dataset.endpoint;
      if (!endpoint) {
        // Демо-версия: адрес приёма заявок не подключён. См. README → «Куда уходят заявки».
        show("err", "Это демо-версия сайта — заявка никуда не ушла",
          "Позвоните +7 (3012) 41-56-01 или напишите в Telegram. Всё, что вы ввели, осталось в форме.");
        return;
      }

      sending = true;
      submitBtn.setAttribute("aria-busy", "true");
      submitBtn.textContent = "Отправляем…";
      var ctrl = "AbortController" in window ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);

      fetch(endpoint, { method: "POST", body: new FormData(form), signal: ctrl ? ctrl.signal : undefined })
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          form.reset(); lastPreset = "";
          show("ok", "Заявка отправлена", "Перезвоним в рабочее время: пн–пт, 9:00–18:00 по Улан-Удэ. Если срочно — +7 (3012) 41-56-01.");
        })
        .catch(function () {
          show("err", "Не получилось отправить заявку",
            "Проверьте интернет и нажмите ещё раз — данные в форме сохранены. Или позвоните +7 (3012) 41-56-01.");
        })
        .finally(function () {
          clearTimeout(timer);
          sending = false;
          submitBtn.removeAttribute("aria-busy");
          submitBtn.textContent = submitLabel();
        });
    });
  }

  /* ---------- Просмотр фото и документов ---------- */
  var viewer = document.getElementById("viewer");
  if (viewer && typeof viewer.showModal === "function") {
    var vImg = document.getElementById("viewer-img"), vCap = document.getElementById("viewer-cap"), opener = null;
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-view]");
      if (!b) return;
      opener = b;
      vImg.src = b.dataset.view;
      vImg.alt = "";
      vCap.textContent = b.dataset.cap || "";
      viewer.showModal();
    });
    document.getElementById("viewer-close").addEventListener("click", function () { viewer.close(); });
    viewer.addEventListener("click", function (e) { if (e.target === viewer) viewer.close(); });
    viewer.addEventListener("close", function () { vImg.src = "data:,"; if (opener) opener.focus(); });
  } else {
    // старый браузер без <dialog>: открываем картинку обычной ссылкой
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-view]"); if (b) window.open(b.dataset.view, "_blank", "noopener");
    });
  }
})();
