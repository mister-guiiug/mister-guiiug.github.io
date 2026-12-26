(function () {
  // LES LIBELLÉS DE LA PAGE, DANS SA LANGUE. La page arrive traduite (voir
  // scripts/traduire.mjs) : le script ne garde que ce qui change après coup —
  // le compte filtré, la mention « nouvel onglet », le titre de la
  // fenêtre installée.
  var T = __HUB_I18N__;
  var HASARD = __HUB_HASARD__;
  var root = document.documentElement;
  var themeMeta = document.getElementById('theme-color');
  var filtre = document.getElementById('filtre');
  var vide = document.getElementById('filtre-vide');
  var compte = document.getElementById('compte');
  var collant = document.getElementById('collant');
  var entete = document.querySelector('.entete');
  var sommaire = document.querySelector('.sommaire');
  var sommaireWrap = document.getElementById('sommaire-wrap');
  var haut = document.getElementById('haut');
  var maturityFilter = '';
  var platformFilter = '';
  var usageFilter = '';
  // Rien d'exact : les cartes montrées sont des résultats proches.
  var approche = false;
  var sortMode = 'stable';
  var activeCat = '';
  var deferredPrompt = null;
  // VRAI JUSQU'À LA LECTURE DE L'URL. Une mise à jour du compte passée avant
  // `readUrl` réécrivait l'URL depuis des filtres encore vides : un lien
  // `/?q=contraction` perdait sa recherche avant d'avoir été lu.
  var syncingUrl = true;
  var compteTimer = null;
  var ROBOT = __HUB_ROBOT__;

  function theme() {
    return root.dataset.theme || 'system';
  }

  function isPwa() {
    return root.dataset.pwa === '1';
  }

  function mouvementReduit() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /** Un défilement vers une section : lissé, sauf sous mouvement réduit. */
  function defileVers(cible) {
    if (cible) cible.scrollIntoView({ behavior: mouvementReduit() ? 'auto' : 'smooth', block: 'start' });
  }

  function resolveThemeColor() {
    var th = theme();
    if (th === 'dark') return '#0f1220';
    if (th === 'light') return '#f7f8fc';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? '#0f1220' : '#f7f8fc';
  }

  function applyTheme(th, anime) {
    if (th !== 'light' && th !== 'dark' && th !== 'system') th = 'system';
    var run = function () {
      root.dataset.theme = th;
      try { localStorage.setItem('hub-theme', th); } catch (e) {}
      if (themeMeta) themeMeta.setAttribute('content', resolveThemeColor());
      document.querySelectorAll('[data-set-theme]').forEach(function (btn) {
        btn.setAttribute('aria-pressed', btn.getAttribute('data-set-theme') === th ? 'true' : 'false');
      });
    };
    if (anime && document.startViewTransition && !mouvementReduit()) {
      var transition = document.startViewTransition(run);
      var ignore = function () {};
      if (transition.ready) transition.ready.catch(ignore);
      if (transition.finished) transition.finished.catch(ignore);
      if (transition.updateCallbackDone) transition.updateCallbackDone.catch(ignore);
    } else {
      run();
    }
  }

  // LE TITRE LONG RESTE CELUI DE LA PAGE. Jusqu'au 29/09/2026, il cédait
  // la place à « GuiiuG » au bout de 4 s, dans tout navigateur : Bing,
  // qui indexe la page RENDUE, la classait en erreur « Title too short ».
  // Le titre court ne sert qu'à la fenêtre de l'app installée (barre de
  // titre, sélecteur de tâches), et jamais devant un robot, même rendu
  // dans un mode inhabituel.
  function estInstallee() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  }

  function appliqueTitre() {
    var robot = ROBOT.test(navigator.userAgent || '');
    document.title = T.titleCourt && estInstallee() && !robot ? T.titleCourt : T.title;
  }

  // HORS DU SHELL, SEULEMENT UNE FOIS INSTALLÉ. Dans un onglet, un lien de la
  // famille s'ouvre sur place. Dans le hub installé, il ouvre le navigateur,
  // où chaque app reste installable à part ; le lien le dit pour l'oreille,
  // dans la langue de la page.
  function ouvreHorsShell() {
    if (!estInstallee()) return;
    document.querySelectorAll('a[data-hors-shell]').forEach(function (a) {
      if (a.target === '_blank') return;
      a.target = '_blank';
      if (a.getAttribute('aria-hidden') === 'true' || a.hasAttribute('aria-label')) return;
      var mention = document.createElement('span');
      mention.className = 'sr-only';
      mention.textContent = ' ' + T.nouvelOnglet;
      a.appendChild(mention);
    });
  }

  function writeUrl() {
    if (syncingUrl) return;
    var p = new URLSearchParams(location.search);
    var pose = function (cle, valeur) {
      if (valeur) p.set(cle, valeur);
      else p.delete(cle);
    };
    pose('q', filtre ? filtre.value.trim() : '');
    pose('m', maturityFilter);
    pose('p', platformFilter);
    pose('u', usageFilter);
    pose('sort', sortMode !== 'stable' ? sortMode : '');
    pose('cat', activeCat);
    var qs = p.toString();
    var next = qs ? location.pathname + '?' + qs + location.hash : location.pathname + location.hash;
    var cur = location.pathname + location.search + location.hash;
    if (next !== cur) history.replaceState(null, '', next);
    suitLaRecherche(qs);
  }

  /**
   * L'autre langue garde la recherche : « /?q=dés » mène à « /en/?q=dés ». Le
   * lien reste celui d'une page, le script n'y ajoute que la requête.
   */
  function suitLaRecherche(qs) {
    document.querySelectorAll('a[data-lien-langue]:not([aria-current])').forEach(function (a) {
      var base = a.getAttribute('href').split(/[?#]/)[0];
      a.setAttribute('href', qs ? base + '?' + qs : base);
    });
  }

  function updateCompte(immediate) {
    var run = function () {
      var t = T;
      var visible = 0;
      document.querySelectorAll('main .carte[data-search]').forEach(function (carte) {
        if (!carte.hidden) visible += 1;
      });
      var q = filtre ? filtre.value.trim() : '';
      var filtered = q !== '' || maturityFilter !== '' || platformFilter !== '' || usageFilter !== '';
      if (compte) {
        compte.textContent = filtered
          ? (approche && visible ? t.compteProche : t.compteFiltre).replace('{n}', String(visible))
          : t.compte;
      }
      if (vide) vide.setAttribute('data-visible', filtered && visible === 0 ? '1' : '0');
      writeUrl();
    };
    if (immediate) {
      if (compteTimer) clearTimeout(compteTimer);
      run();
      return;
    }
    if (compteTimer) clearTimeout(compteTimer);
    compteTimer = setTimeout(run, 180);
  }

  function applySort() {
    document.querySelectorAll('[data-grille]').forEach(function (ul) {
      var cards = Array.prototype.slice.call(ul.querySelectorAll('.carte'));
      cards.sort(function (a, b) {
        if (sortMode === 'az') {
          return (a.getAttribute('data-name') || '').localeCompare(b.getAttribute('data-name') || '', 'fr');
        }
        var ra = Number(a.getAttribute('data-rang') || 9);
        var rb = Number(b.getAttribute('data-rang') || 9);
        if (ra !== rb) return ra - rb;
        return (a.getAttribute('data-name') || '').localeCompare(b.getAttribute('data-name') || '', 'fr');
      });
      cards.forEach(function (c) {
        ul.appendChild(c);
      });
    });
    syncFiltresBadge();
  }

  /** Minuscules, sans accents : « molkky » trouve Mölkky, « sante » Santé. */
  function plie(texte) {
    return String(texte || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  /**
   * Un mot est-il dans le texte ? Trois lettres au plus : il doit COMMENCER un
   * mot (« ia » trouvait « spéciales »). Au-delà, n'importe où ; un pluriel
   * trouve le singulier.
   */
  function contient(texte, mot) {
    if (mot.length <= 3) {
      return (' ' + texte.replace(/[^a-z0-9]+/g, ' ')).indexOf(' ' + mot) !== -1;
    }
    if (texte.indexOf(mot) !== -1) return true;
    return mot.length > 4 && /[sx]$/.test(mot) && texte.indexOf(mot.slice(0, -1)) !== -1;
  }

  /** Le nombre de lettres à changer, ajouter ou ôter pour passer de a à b. */
  function distance(a, b) {
    var avant = [];
    for (var j = 0; j <= b.length; j += 1) avant[j] = j;
    for (var i = 1; i <= a.length; i += 1) {
      var ligne = [i];
      for (var k = 1; k <= b.length; k += 1) {
        ligne[k] = Math.min(
          avant[k] + 1,
          ligne[k - 1] + 1,
          avant[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1)
        );
      }
      avant = ligne;
    }
    return avant[b.length];
  }

  /** Une faute de frappe tolérée, deux à partir de huit lettres ; aucune sous cinq. */
  function proche(texte, mot) {
    if (mot.length < 5) return false;
    var tolerance = mot.length >= 8 ? 2 : 1;
    return texte.split(/[^a-z0-9]+/).some(function (candidat) {
      return (
        candidat.length >= 4 &&
        Math.abs(candidat.length - mot.length) <= tolerance &&
        distance(candidat, mot) <= tolerance
      );
    });
  }

  /** Chaque mot cherché, dans n'importe quel ordre : « timer contraction » trouve Miss Contraction. */
  function correspond(el, attribut, mots, tolerant) {
    var texte = plie(el.getAttribute(attribut));
    return mots.every(function (mot) {
      return contient(texte, mot) || (tolerant === true && proche(texte, mot));
    });
  }

  function applyFilters() {
    var mots = plie(filtre ? filtre.value : '').split(/\s+/).filter(Boolean);
    var cartes = Array.prototype.slice.call(document.querySelectorAll('main .carte[data-search]'));
    // Les guides et les coulisses ne sont pas des applications : ni maturité
    // ni plateforme, mais le texte cherché les concerne autant. Ils restaient
    // tous affichés sous une recherche qui ne trouvait qu'une application.
    var autres = Array.prototype.slice.call(document.querySelectorAll('main [data-recherche]'));
    var trouve = function (tolerant) {
      return (
        cartes.some(function (el) { return correspond(el, 'data-search', mots, tolerant); }) ||
        autres.some(function (el) { return correspond(el, 'data-recherche', mots, tolerant); })
      );
    };
    // Une faute n'est cherchée que si rien ne correspond exactement.
    approche = mots.length > 0 && !trouve(false) && trouve(true);
    cartes.forEach(function (carte) {
      var textOk = correspond(carte, 'data-search', mots, approche);
      var mat = carte.getAttribute('data-maturity') || '';
      var matOk = maturityFilter === '' || mat === maturityFilter;
      var plat = carte.getAttribute('data-platform') || '';
      var platOk = platformFilter === '' || plat === platformFilter;
      var usages = (carte.getAttribute('data-atouts') || '').split(' ');
      var usageOk = usageFilter === '' || usages.indexOf(usageFilter) !== -1;
      carte.hidden = !(textOk && matOk && platOk && usageOk);
    });
    autres.forEach(function (el) {
      el.hidden = !correspond(el, 'data-recherche', mots, approche);
    });
    // Sous une recherche ou un filtre, les résultats d'abord : ni vedette, ni activité.
    var filtree = mots.length > 0 || maturityFilter !== '' || platformFilter !== '' || usageFilter !== '';
    document.querySelectorAll('.decouvrir, .activite').forEach(function (el) {
      el.hidden = filtree;
    });
    // Un groupe de guides, puis une section, sans rien de visible disparaît.
    document.querySelectorAll('main > section, main .guides-groupe').forEach(function (sec) {
      var trouves = sec.querySelectorAll('.carte[data-search], [data-recherche]');
      if (!trouves.length) return;
      sec.hidden = !Array.prototype.some.call(trouves, function (el) {
        return !el.hidden;
      });
    });
    updateCompte();
    syncFiltresBadge();
  }

  function clearFilters() {
    if (filtre) filtre.value = '';
    maturityFilter = '';
    platformFilter = '';
    usageFilter = '';
    document.querySelectorAll('[data-usage-filter]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-usage-filter') === '' ? 'true' : 'false');
    });
    document.querySelectorAll('[data-maturity-filter]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-maturity-filter') === '' ? 'true' : 'false');
    });
    document.querySelectorAll('[data-platform-filter]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-platform-filter') === '' ? 'true' : 'false');
    });
    applyFilters();
    if (filtre) filtre.focus();
  }

  /** Le titre où mène un raccourci : une catégorie, ou une section qui n'en est pas une. */
  function cibleDe(cle) {
    var titre = document.getElementById('cat-' + cle);
    if (titre) return titre;
    var sections = Array.prototype.slice.call(document.querySelectorAll('[data-repere]'));
    return (
      sections.filter(function (sec) {
        return sec.getAttribute('data-repere') === cle;
      })[0] || null
    );
  }

  function readUrl() {
    syncingUrl = true;
    var p = new URLSearchParams(location.search);
    if (filtre && p.has('q')) filtre.value = p.get('q') || '';
    if (p.has('m')) {
      maturityFilter = p.get('m') || '';
      document.querySelectorAll('[data-maturity-filter]').forEach(function (btn) {
        btn.setAttribute(
          'aria-pressed',
          (btn.getAttribute('data-maturity-filter') || '') === maturityFilter ? 'true' : 'false'
        );
      });
    }
    if (p.has('p')) {
      platformFilter = p.get('p') || '';
      document.querySelectorAll('[data-platform-filter]').forEach(function (btn) {
        btn.setAttribute(
          'aria-pressed',
          (btn.getAttribute('data-platform-filter') || '') === platformFilter ? 'true' : 'false'
        );
      });
    }
    if (p.has('u')) {
      usageFilter = p.get('u') || '';
      document.querySelectorAll('[data-usage-filter]').forEach(function (btn) {
        btn.setAttribute(
          'aria-pressed',
          (btn.getAttribute('data-usage-filter') || '') === usageFilter ? 'true' : 'false'
        );
      });
    }
    if (p.has('sort') && (p.get('sort') === 'az' || p.get('sort') === 'stable')) {
      sortMode = p.get('sort');
      document.querySelectorAll('[data-sort]').forEach(function (btn) {
        btn.setAttribute('aria-pressed', btn.getAttribute('data-sort') === sortMode ? 'true' : 'false');
      });
      applySort();
    }
    applyFilters();
    if (maturityFilter || platformFilter || usageFilter || sortMode !== 'stable') setFiltresOpen(true);
    if (p.has('cat')) {
      activeCat = p.get('cat') || '';
      var target = cibleDe(activeCat);
      if (target) {
        setTimeout(function () {
          defileVers(target);
        }, 50);
      }
    }
    syncingUrl = false;
  }

  function markImages() {
    document.querySelectorAll('.visuel-img').forEach(function (img) {
      var done = function () {
        img.classList.add('is-loaded');
      };
      if (img.complete && img.naturalWidth) done();
      else img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    });
  }

  function updateSommaireFade() {
    if (!sommaire || !sommaireWrap) return;
    var overflow = sommaire.scrollWidth > sommaire.clientWidth + 4;
    var atEnd = sommaire.scrollLeft + sommaire.clientWidth >= sommaire.scrollWidth - 4;
    var atStart = sommaire.scrollLeft <= 4;
    sommaireWrap.setAttribute('data-overflow', overflow && !atEnd ? '1' : '0');
    sommaireWrap.setAttribute('data-overflow-start', overflow && !atStart ? '1' : '0');
  }

  /** La hauteur de la barre collante, réservée en haut de chaque défilement. */
  function syncChromeHeight() {
    if (!collant) return;
    root.style.setProperty('--collant-h', collant.offsetHeight + 'px');
  }

  function saveUi(key, val) {
    try {
      sessionStorage.setItem(key, val);
    } catch (e) {}
  }

  function loadUi(key) {
    try {
      return sessionStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  document.querySelectorAll('[data-set-theme]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyTheme(btn.getAttribute('data-set-theme'), true);
    });
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
    if (theme() === 'system') applyTheme('system');
  });
  // Installée depuis l'onglet, la page passe dans la fenêtre de l'app.
  var modeInstalle = window.matchMedia('(display-mode: standalone)');
  if (modeInstalle.addEventListener) {
    modeInstalle.addEventListener('change', function () {
      appliqueTitre();
      ouvreHorsShell();
    });
  }

  if (filtre) filtre.addEventListener('input', applyFilters);
  document.querySelectorAll('[data-maturity-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      maturityFilter = btn.getAttribute('data-maturity-filter') || '';
      document.querySelectorAll('[data-maturity-filter]').forEach(function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      applyFilters();
    });
  });
  document.querySelectorAll('[data-platform-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      platformFilter = btn.getAttribute('data-platform-filter') || '';
      document.querySelectorAll('[data-platform-filter]').forEach(function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      applyFilters();
    });
  });
  document.querySelectorAll('[data-usage-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      usageFilter = btn.getAttribute('data-usage-filter') || '';
      document.querySelectorAll('[data-usage-filter]').forEach(function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      applyFilters();
    });
  });
  document.querySelectorAll('[data-sort]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      sortMode = btn.getAttribute('data-sort') || 'stable';
      document.querySelectorAll('[data-sort]').forEach(function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      applySort();
      writeUrl();
    });
  });
  var effacer = document.getElementById('filtre-effacer');
  if (effacer) effacer.addEventListener('click', clearFilters);

  document.querySelectorAll('[data-suggest-cat]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      clearFilters();
      activeCat = btn.getAttribute('data-suggest-cat') || '';
      var target = document.getElementById('cat-' + activeCat);
      defileVers(target);
      writeUrl();
    });
  });

  document.querySelectorAll('.sommaire a[data-cat]').forEach(function (a) {
    a.addEventListener('click', function () {
      activeCat = a.getAttribute('data-cat') || '';
      writeUrl();
    });
  });

  var filtresToggle = document.getElementById('filtres-toggle');
  var filtresPanel = document.getElementById('filtres-panel');
  var filtresBadge = document.getElementById('filtres-badge');

  function syncFiltresBadge() {
    if (!filtresToggle) return;
    var n = (maturityFilter ? 1 : 0) + (platformFilter ? 1 : 0) + (usageFilter ? 1 : 0) + (sortMode !== 'stable' ? 1 : 0);
    if (n) filtresToggle.setAttribute('data-count', String(n));
    else filtresToggle.removeAttribute('data-count');
    if (filtresBadge) filtresBadge.textContent = n ? String(n) : '';
  }

  function setFiltresOpen(open) {
    if (!filtresToggle || !filtresPanel) return;
    filtresPanel.classList.toggle('is-open', open);
    // Sur mobile, le même bouton déplie aussi les catégories.
    if (collant) collant.classList.toggle('filtres-ouverts', open);
    filtresToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) filtresPanel.removeAttribute('inert');
    else filtresPanel.setAttribute('inert', '');
    saveUi('hub-filtres', open ? '1' : '0');
    syncChromeHeight();
  }

  if (filtresToggle && filtresPanel) {
    if (loadUi('hub-filtres') === '1') setFiltresOpen(true);
    filtresToggle.addEventListener('click', function () {
      setFiltresOpen(!filtresPanel.classList.contains('is-open'));
    });
    filtresPanel.addEventListener('transitionend', function (e) {
      if (e.propertyName === 'grid-template-rows') syncChromeHeight();
    });
  }

  var chapeau = document.getElementById('chapeau');
  var hasardBtn = document.getElementById('hasard');
  if (hasardBtn && HASARD && HASARD.length) {
    hasardBtn.addEventListener('click', function () {
      var url = HASARD[Math.floor(Math.random() * HASARD.length)];
      // Pas de « noreferrer » : la page n'envoie que son origine (meta referrer).
      if (estInstallee()) window.open(url, '_blank', 'noopener');
      else location.assign(url);
    });
  }

  document.addEventListener('keydown', function (e) {
    // Ctrl/Meta+K et « / » : voir hub-command.js (bindSearchHotkeys).
    if (e.key === 'Escape' && filtre && document.activeElement === filtre) {
      clearFilters();
    }
  });

  /**
   * La section à allumer dans la barre : la première, dans l'ordre de la page,
   * qui touche la bande observée. Aucune : tout s'éteint (« Dev » restait
   * allumé jusqu'au bas de la page).
   */
  function courante(ordre, vues) {
    for (var i = 0; i < ordre.length; i += 1) {
      if (vues[ordre[i]]) return ordre[i];
    }
    return null;
  }

  if ('IntersectionObserver' in window) {
    var links = Array.prototype.slice.call(document.querySelectorAll('.sommaire a[data-cat]'));
    var map = {};
    links.forEach(function (a) {
      map[a.getAttribute('data-cat')] = a;
    });
    var sections = Array.prototype.slice.call(document.querySelectorAll('[data-cat-section], [data-repere]'));
    var cle = function (sec) {
      return sec.getAttribute('data-cat-section') || sec.getAttribute('data-repere');
    };
    var ordre = sections.map(cle);
    var vues = {};
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          vues[cle(entry.target)] = entry.isIntersecting;
        });
        var active = courante(ordre, vues);
        links.forEach(function (a) {
          if (active && a === map[active]) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      },
      { rootMargin: '-20% 0px -65% 0px', threshold: 0 }
    );
    sections.forEach(function (sec) {
      observer.observe(sec);
    });
  }

  if (sommaire) {
    sommaire.addEventListener('scroll', updateSommaireFade, { passive: true });
    window.addEventListener('resize', updateSommaireFade);
    updateSommaireFade();
  }

  syncChromeHeight();
  if (collant && 'ResizeObserver' in window) {
    new ResizeObserver(syncChromeHeight).observe(collant);
  }
  window.addEventListener('resize', syncChromeHeight);

  // LA BARRE SE MASQUE EN DESCENDANT, REVIENT EN REMONTANT, sous mouvement
  // réduit comme ailleurs : la feuille de style y retire seulement la
  // transition. Elle reste là tant qu'on s'en sert (focus, filtres ouverts) et
  // tant qu'elle n'a pas encore atteint le haut de l'écran.
  if (collant) {
    var lastY = window.scrollY;
    var garder = function () {
      return (
        collant.contains(document.activeElement) ||
        collant.classList.contains('filtres-ouverts') ||
        (entete && window.scrollY < entete.offsetTop + entete.offsetHeight + collant.offsetHeight)
      );
    };
    window.addEventListener(
      'scroll',
      function () {
        var y = window.scrollY;
        if (y > lastY + 8 && !garder()) collant.classList.add('is-hidden');
        else if (y < lastY - 8 || garder()) collant.classList.remove('is-hidden');
        lastY = y;
        if (haut) haut.setAttribute('data-visible', y > window.innerHeight * 1.5 ? '1' : '0');
      },
      { passive: true }
    );
    collant.addEventListener('focusin', function () {
      collant.classList.remove('is-hidden');
    });
  }

  var installer = document.getElementById('installer');
  window.addEventListener('beforeinstallprompt', function (e) {
    if (isPwa()) return;
    e.preventDefault();
    deferredPrompt = e;
    if (installer) {
      installer.hidden = false;
      installer.setAttribute('data-visible', '1');
    }
  });
  if (installer) {
    installer.addEventListener('click', function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.finally(function () {
        deferredPrompt = null;
        installer.hidden = true;
        installer.removeAttribute('data-visible');
      });
    });
  }
  window.addEventListener('appinstalled', function () {
    if (installer) {
      installer.hidden = true;
      installer.removeAttribute('data-visible');
    }
  });

  markImages();
  ouvreHorsShell();
  appliqueTitre();
  // Installé, le chapeau dit que chaque app s'ouvre hors du catalogue.
  if (isPwa() && chapeau && T.chapeauPwa) chapeau.textContent = T.chapeauPwa;
  // Filet : la media query CSS suffit en principe ; data-motion coupe aussi
  // si le navigateur n’honore pas prefers-reduced-motion sur les animations.
  var constellation = document.querySelector('.constellation');
  if (constellation && mouvementReduit()) {
    constellation.setAttribute('data-motion', 'off');
  }
  applyTheme(theme());
  readUrl();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('__HUB_ORIGINE__/sw.js').catch(function () {});
  }
})();
