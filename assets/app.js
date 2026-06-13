/* =========================================================================
   Échelle du stress — logique applicative
   - Accordéon des 5 niveaux + jauge interactive
   - Bannière de résultat (« votre repère du jour »)
   - Questionnaire guidé d'auto-positionnement
   - Mémoire locale (fil des derniers jours), 100 % sur l'appareil
   - Liens profonds (#niveau-N), navigation clavier, copier / partager
   - Effet machine à écrire du titre + révélation au défilement
   - Enregistrement du service worker (mode hors-ligne)
   Aucune donnée n'est envoyée : tout reste dans le navigateur.
   ========================================================================= */
(function () {
  "use strict";

  var prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ----------------------------- Utilitaires ----------------------------- */
  var $  = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var cssVar = function (name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); };

  function levelColor(l) { return cssVar("--n" + l); }
  function levelBadge(l) { return cssVar("--n" + l + "-badge"); }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  /* Notification éphémère (toast) */
  var toastEl = $("#toast");
  var toastTimer = null;
  function toast(message) {
    if (!toastEl) return;
    toastEl.innerHTML =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>' +
      '<span></span>';
    $("span", toastEl).textContent = message;
    toastEl.hidden = false;
    /* reflow pour relancer la transition */
    void toastEl.offsetWidth;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("show");
      setTimeout(function () { toastEl.hidden = true; }, 280);
    }, 2600);
  }

  /* Stockage local résilient (échoue en silence en navigation privée) */
  var HIST_KEY = "echelle-stress:history:v1";
  function loadHist() {
    try {
      var raw = localStorage.getItem(HIST_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter(function (e) {
        return e && typeof e.d === "string" && e.l >= 1 && e.l <= 5;
      }) : [];
    } catch (e) { return []; }
  }
  function saveHist(arr) {
    try { localStorage.setItem(HIST_KEY, JSON.stringify(arr)); } catch (e) {}
  }
  function dateKey(d) {
    /* Clé locale AAAA-MM-JJ (sans décalage UTC) */
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }
  function todayKey() { return dateKey(new Date()); }

  function recordToday(level) {
    var hist = loadHist();
    var key = todayKey();
    var found = false;
    for (var i = 0; i < hist.length; i++) {
      if (hist[i].d === key) { hist[i].l = level; found = true; break; }
    }
    if (!found) hist.push({ d: key, l: level });
    hist.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
    if (hist.length > 60) hist = hist.slice(hist.length - 60);
    saveHist(hist);
  }

  /* --------------------------- Effet machine à écrire --------------------------- */
  function typewriter() {
    var h1 = $(".hero h1");
    var tw = h1 && $(".tw", h1);
    if (!tw) return;
    /* réserve la hauteur finale pour éviter tout saut de mise en page */
    h1.style.minHeight = h1.offsetHeight + "px";
    if (prefersReduced) return; /* garde le titre affiché tel quel */
    var segs = [{ t: "Où en êtes-vous ", em: false }, { t: "aujourd’hui ?", em: true }];
    tw.textContent = "";
    var si = 0, ci = 0, cur = null;
    function step() {
      if (si >= segs.length) return;
      var seg = segs[si];
      if (ci === 0) {
        cur = document.createElement("span");
        if (seg.em) cur.className = "em";
        tw.appendChild(cur);
      }
      if (ci < seg.t.length) {
        var ch = seg.t.charAt(ci);
        cur.appendChild(document.createTextNode(ch));
        ci++;
        var d = 52;
        if (ch === " " || ch === " ") d = 26;
        if (ch === "," || ch === "?" || ch === "!" || ch === ";") d = 210;
        setTimeout(step, d);
      } else {
        si++; ci = 0;
        setTimeout(step, si < segs.length ? 150 : 0);
      }
    }
    setTimeout(step, 340);
  }
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(typewriter); }
  else { window.addEventListener("load", typewriter); }

  /* ------------------- Accordéon + jauge + bannière résultat ------------------- */
  var levels = $$(".lvl");
  var segs   = $$(".seg");
  var result = $("#result");
  var rNum = $("#rNum"), rName = $("#rName"), rColor = $("#rColor"),
      rSay = $("#rSay"), rList = $("#rList"), rRing = $("#rRing");
  var current = null;
  var RING = 2 * Math.PI * 32;

  function closeAll(except) {
    levels.forEach(function (l) {
      if (l === except) return;
      $(".lvl__btn", l).setAttribute("aria-expanded", "false");
      l.setAttribute("data-open", "false");
      $(".lvl__panel", l).classList.remove("open");
    });
  }
  function toggle(l, open) {
    var btn = $(".lvl__btn", l), panel = $(".lvl__panel", l);
    var willOpen = (typeof open === "boolean") ? open : btn.getAttribute("aria-expanded") !== "true";
    if (willOpen) { closeAll(l); l.classList.add("in"); }
    btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
    l.setAttribute("data-open", willOpen ? "true" : "false");
    panel.classList.toggle("open", willOpen);
    return willOpen;
  }
  function scrollToEl(el, off) {
    var y = el.getBoundingClientRect().top + window.pageYOffset - (off || 70);
    window.scrollTo({ top: y, behavior: prefersReduced ? "auto" : "smooth" });
  }

  levels.forEach(function (l) {
    $(".lvl__btn", l).addEventListener("click", function () { toggle(l); });
    $$("[data-pick]", l).forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        setResult(parseInt(b.getAttribute("data-pick"), 10), { record: true, scroll: true });
        toast("Repère enregistré pour aujourd’hui");
      });
    });
  });

  /* Ouvre un niveau, le fait défiler et met à jour l'ancre (#niveau-N)
     pour rendre la page partageable et compatible avec le bouton « retour ». */
  function openLevel(n) {
    var l = levels[n - 1];
    if (!l) return;
    l.classList.add("in");
    toggle(l, true);
    scrollToEl(l, 70);
    try { history.replaceState(null, "", "#niveau-" + n); } catch (e) { /* file:// */ }
  }

  /* Jauge : un clic ouvre et fait défiler vers le niveau correspondant. */
  segs.forEach(function (s) {
    s.addEventListener("click", function () {
      openLevel(parseInt(s.getAttribute("data-jump"), 10));
    });
  });

  /* Navigation clavier dans la jauge (flèches gauche/droite) */
  var gauge = $("#gauge");
  if (gauge) {
    gauge.addEventListener("keydown", function (e) {
      var idx = segs.indexOf(document.activeElement);
      if (idx < 0) return;
      var next = idx;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (idx + 1) % segs.length;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (idx - 1 + segs.length) % segs.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = segs.length - 1;
      else return;
      e.preventDefault();
      segs[next].focus();
    });
  }

  function setResult(n, opts) {
    opts = opts || {};
    current = n;
    var l = levels[n - 1];
    result.style.setProperty("--rc", levelColor(n));
    result.style.setProperty("--rc-ink", cssVar("--n" + n + "-ink"));
    result.style.setProperty("--rc-tint", cssVar("--n" + n + "-tint"));
    rNum.textContent = n;
    rName.textContent = l.getAttribute("data-name");
    rColor.textContent = "Niveau " + n + " · " + l.getAttribute("data-color");
    rSay.textContent = l.getAttribute("data-say");
    rList.innerHTML = "";
    var acts = [];
    try { acts = JSON.parse(l.getAttribute("data-acts")) || []; } catch (e) {}
    acts.forEach(function (a) {
      var li = document.createElement("li");
      li.textContent = a;
      rList.appendChild(li);
    });
    result.classList.add("show");

    /* anneau de progression */
    rRing.style.strokeDasharray = RING + " " + RING;
    var target = RING * (1 - n / 5);
    if (prefersReduced) {
      rRing.style.transition = "none";
      rRing.style.strokeDashoffset = target;
    } else {
      rRing.style.transition = "none";
      rRing.style.strokeDashoffset = RING;
      void rRing.getBoundingClientRect();
      requestAnimationFrame(function () {
        rRing.style.transition = "";
        rRing.style.strokeDashoffset = target;
      });
    }
    segs.forEach(function (s) {
      s.setAttribute("data-on", s.getAttribute("data-jump") === String(n) ? "true" : "false");
    });

    if (opts.record) recordToday(n);
    renderStreak();
    if (opts.scroll !== false) scrollToEl(result, 64);
  }

  $("#rOpen").addEventListener("click", function () {
    if (!current) return;
    openLevel(current);
  });
  $("#rReset").addEventListener("click", function () {
    result.classList.remove("show");
    current = null;
    segs.forEach(function (s) { s.setAttribute("data-on", "false"); });
    window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
  });

  /* ------------------------- Copier / partager le repère ------------------------- */
  function resultText() {
    if (!current) return "";
    var l = levels[current - 1];
    var acts = [];
    try { acts = JSON.parse(l.getAttribute("data-acts")) || []; } catch (e) {}
    var lines = [];
    lines.push("Échelle du stress — mon repère du jour");
    lines.push("Niveau " + current + " · " + l.getAttribute("data-name") + " (" + l.getAttribute("data-color") + ")");
    lines.push("");
    lines.push(l.getAttribute("data-say"));
    if (acts.length) {
      lines.push("");
      lines.push("Premiers pas :");
      acts.forEach(function (a) { lines.push("• " + a); });
    }
    lines.push("");
    lines.push("Outil indicatif de prévention — ne remplace pas un avis médical.");
    if (location.protocol.indexOf("http") === 0) lines.push(location.href.split("#")[0]);
    return lines.join("\n");
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "absolute";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        resolve();
      } catch (e) { reject(e); }
    });
  }

  $("#rCopy").addEventListener("click", function () {
    if (!current) return;
    copyText(resultText()).then(function () {
      toast("Repère copié");
    }).catch(function () {
      toast("Copie impossible");
    });
  });

  var shareBtn = $("#rShare");
  if (navigator.share) {
    shareBtn.hidden = false;
    shareBtn.addEventListener("click", function () {
      if (!current) return;
      navigator.share({
        title: "Échelle du stress",
        text: resultText()
      }).catch(function () { /* annulé par l'utilisateur : on ignore */ });
    });
  }

  /* ------------------------ Fil des derniers jours (local) ------------------------ */
  var streak = $("#streak");
  var streakRow = $("#streakRow");
  var DAYS = ["D", "L", "M", "M", "J", "V", "S"];

  function renderStreak() {
    var hist = loadHist();
    if (!hist.length) { streak.hidden = true; return; }
    var byDate = {};
    hist.forEach(function (e) { byDate[e.d] = e.l; });

    streak.hidden = false;
    streakRow.innerHTML = "";
    var today = new Date();
    for (var i = 6; i >= 0; i--) {
      var d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      var key = dateKey(d);
      var lvl = byDate[key];
      var isToday = (i === 0);

      var cell = document.createElement("div");
      cell.className = "streak__day";
      if (isToday) cell.setAttribute("data-today", "true");

      var dot = document.createElement("div");
      dot.className = "streak__dot";
      if (lvl) {
        dot.style.background = levelColor(lvl);
        dot.style.borderStyle = "solid";
        dot.style.borderColor = "transparent";
        dot.style.color = levelBadge(lvl);
        dot.textContent = lvl;
        dot.title = "Niveau " + lvl + " le " + key;
      } else {
        dot.setAttribute("data-empty", "true");
        dot.textContent = "·";
      }

      var wd = document.createElement("b");
      wd.textContent = DAYS[d.getDay()];
      var dm = document.createElement("em");
      dm.textContent = d.getDate();

      cell.appendChild(dot);
      cell.appendChild(wd);
      cell.appendChild(dm);
      streakRow.appendChild(cell);
    }
  }

  $("#streakClear").addEventListener("click", function () {
    if (!window.confirm("Effacer le fil des derniers jours enregistré sur cet appareil ?")) return;
    saveHist([]);
    renderStreak();
    toast("Historique effacé");
  });

  /* ----------------------------- Liens profonds ----------------------------- */
  function openFromHash() {
    var m = /^#niveau-([1-5])$/.exec(location.hash);
    if (!m) return;
    var n = parseInt(m[1], 10);
    var l = levels[n - 1];
    if (!l) return;
    l.classList.add("in");
    toggle(l, true);
  }
  window.addEventListener("hashchange", openFromHash);

  /* --------------------------- Révélation au défilement --------------------------- */
  if (prefersReduced || !("IntersectionObserver" in window)) {
    levels.forEach(function (l) { l.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var i = levels.indexOf(en.target);
          setTimeout(function () { en.target.classList.add("in"); }, Math.min(i, 4) * 80);
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    levels.forEach(function (l) { io.observe(l); });
  }

  /* ============================ Questionnaire guidé ============================ */
  var QUESTIONS = [
    {
      q: "Comment décririez-vous votre énergie ces derniers jours ?",
      opts: [
        { t: "Stable et pleine, je récupère bien", s: 1 },
        { t: "Un peu basse en fin de journée", s: 2 },
        { t: "Souvent fatigué·e, je récupère mal", s: 3 },
        { t: "Épuisé·e en permanence", s: 4 },
        { t: "Vidé·e, plus rien ne me recharge", s: 5 }
      ]
    },
    {
      q: "Et votre sommeil ?",
      opts: [
        { t: "Réparateur, je dors bien", s: 1 },
        { t: "Parfois léger ou agité", s: 2 },
        { t: "Des difficultés régulières (endormissement, réveils)", s: 3 },
        { t: "Insomnies fréquentes", s: 4 },
        { t: "Le sommeil ne me repose plus du tout", s: 5 }
      ]
    },
    {
      q: "Comment se portent votre concentration et votre clarté d'esprit ?",
      opts: [
        { t: "Claires, je suis efficace", s: 1 },
        { t: "Quelques oublis ou distractions", s: 2 },
        { t: "Vision « tunnel », j'hésite beaucoup", s: 3 },
        { t: "Confusion, j'ai du mal à réfléchir", s: 4 },
        { t: "Je me sens déconnecté·e de la réalité", s: 5 }
      ]
    },
    {
      q: "Comment sont vos émotions en ce moment ?",
      opts: [
        { t: "Stables et plutôt positives", s: 1 },
        { t: "Un peu d'impatience ou d'irritabilité", s: 2 },
        { t: "Anxiété ou irritabilité fréquentes", s: 3 },
        { t: "Crises (larmes, colère), sentiment de vide", s: 4 },
        { t: "Panique, ou plus aucune émotion", s: 5 }
      ]
    },
    {
      q: "Arrivez-vous à assurer votre quotidien (travail, maison) ?",
      opts: [
        { t: "Oui, pleinement", s: 1 },
        { t: "Oui, mais légèrement ralenti·e", s: 2 },
        { t: "C'est nettement plus difficile", s: 3 },
        { t: "Je n'arrive plus à faire les choses simples", s: 4 },
        { t: "Je ne me sens pas en sécurité", s: 5, danger: true }
      ]
    }
  ];

  /* Calcul du niveau : la moyenne donne la base, mais un signal sévère
     (ou plusieurs signaux forts) tire le résultat vers le haut.
     Le signal de mise en danger est prioritaire et absolu. */
  function computeLevel(answers) {
    if (answers.some(function (a) { return a.danger; })) return 5;
    var sum = 0, max = 0, high = 0;
    answers.forEach(function (a) {
      sum += a.s;
      if (a.s > max) max = a.s;
      if (a.s >= 4) high++;
    });
    var level = Math.round(sum / answers.length);
    if (max === 5) level = Math.max(level, 4);
    if (high >= 2) level = Math.max(level, 4);
    return clamp(level, 1, 5);
  }

  var quiz = $("#quiz");
  var quizTitle = $("#quizTitle"), quizOpts = $("#quizOpts"),
      quizStep = $("#quizStep"), quizBar = $("#quizBar"), quizBack = $("#quizBack");
  var answers = [];
  var cursor = 0;
  var lastFocused = null;

  function renderQuestion(i) {
    var Q = QUESTIONS[i];
    quizStep.textContent = "Question " + (i + 1) + " / " + QUESTIONS.length;
    quizBar.style.width = Math.max(6, Math.round((i / QUESTIONS.length) * 100)) + "%";
    quizTitle.textContent = Q.q;
    quizBack.disabled = (i === 0);
    quizOpts.innerHTML = "";
    Q.opts.forEach(function (opt, j) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "quiz__opt";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", answers[i] === opt ? "true" : "false");
      b.innerHTML = '<span class="quiz__opt-dot" aria-hidden="true"></span><span></span>';
      b.querySelector("span:last-child").textContent = opt.t;
      b.addEventListener("click", function () { choose(i, opt, b); });
      quizOpts.appendChild(b);
    });
    /* navigation clavier entre les options */
    var optButtons = $$(".quiz__opt", quizOpts);
    quizOpts.onkeydown = function (e) {
      var k = optButtons.indexOf(document.activeElement);
      if (k < 0) return;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); optButtons[(k + 1) % optButtons.length].focus(); }
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); optButtons[(k - 1 + optButtons.length) % optButtons.length].focus(); }
    };
    /* place le focus sur la première option (ou celle déjà choisie) */
    var focusTarget = optButtons[0];
    optButtons.forEach(function (b) { if (b.getAttribute("aria-checked") === "true") focusTarget = b; });
    if (focusTarget) focusTarget.focus();
  }

  function choose(i, opt, btn) {
    answers[i] = opt;
    $$(".quiz__opt", quizOpts).forEach(function (b) {
      b.setAttribute("aria-checked", b === btn ? "true" : "false");
    });
    var advance = function () {
      if (i + 1 < QUESTIONS.length) { cursor = i + 1; renderQuestion(cursor); }
      else finishQuiz();
    };
    if (prefersReduced) advance();
    else setTimeout(advance, 240);
  }

  function finishQuiz() {
    quizBar.style.width = "100%";
    var level = computeLevel(answers);
    closeQuiz();
    setResult(level, { record: true, scroll: true });
    toast("Voici votre repère du jour");
  }

  /* Piège à focus : garde la tabulation dans la modale */
  function focusables() {
    return $$("button, [href], [tabindex]:not([tabindex='-1'])", quiz)
      .filter(function (el) { return !el.disabled && el.offsetParent !== null; });
  }
  function trap(e) {
    if (e.key === "Escape") { e.preventDefault(); closeQuiz(); return; }
    if (e.key !== "Tab") return;
    var f = focusables();
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function openQuiz() {
    lastFocused = document.activeElement;
    answers = [];
    cursor = 0;
    quiz.hidden = false;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", trap, true);
    renderQuestion(0);
  }
  function closeQuiz() {
    quiz.hidden = true;
    document.body.style.overflow = "";
    document.removeEventListener("keydown", trap, true);
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }

  $("#quizOpen").addEventListener("click", openQuiz);
  $("#quizBack").addEventListener("click", function () {
    if (cursor > 0) { cursor--; renderQuestion(cursor); }
  });
  $$("[data-quiz-close]").forEach(function (el) {
    el.addEventListener("click", closeQuiz);
  });

  /* -------------------------- Restauration à l'ouverture -------------------------- */
  (function init() {
    /* repère déjà choisi aujourd'hui ? on le ré-affiche sans défiler */
    var hist = loadHist();
    var today = todayKey();
    for (var i = 0; i < hist.length; i++) {
      if (hist[i].d === today) {
        setResult(hist[i].l, { record: false, scroll: false });
        break;
      }
    }
    renderStreak();
    openFromHash();
  })();

  /* ------------------------------ Service worker ------------------------------ */
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () { /* sans gravité */ });
    });
  }
})();
