/* Majorauto Premium v0.6 : statut du moment (E05), viseur du devis par photos (E02), mouvement GSAP (E25, E29), compteur de la note.
   La page est complète sans ce fichier : il ne fait qu'ajouter. */
(() => {
  'use strict';

  /* 1. Ouvert ou fermé, d'après les horaires habituels, à l'heure de Paris. */
  const PLAGES = { // minutes depuis minuit ; 1 = lundi … 5 = vendredi
    1: [[540, 750], [840, 1080]],
    2: [[540, 750], [840, 1080]],
    3: [[540, 750], [840, 1080]],
    4: [[540, 750], [840, 1080]],
    5: [[540, 750], [840, 1080]],
  };
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const NB = ' ';
  const heure = (m) => Math.floor(m / 60) + NB + 'h' + (m % 60 ? NB + String(m % 60).padStart(2, '0') : ''); // taste-skill-ignore : minutes d'une heure (9 h 05), pas une numérotation

  function maintenantParis(d) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Europe/Paris', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
    }).formatToParts(d);
    const v = (t) => parts.find((p) => p.type === t).value;
    return { jour: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(v('weekday')), min: Number(v('hour')) * 60 + Number(v('minute')) };
  }

  function statut({ jour, min }) {
    for (const [debut, fin] of PLAGES[jour] || []) {
      if (min >= debut && min < fin) return { ouvert: true, texte: 'Ouvert · jusqu’à ' + heure(fin) };
      if (min < debut) return { ouvert: false, texte: 'Fermé · ouvre à ' + heure(debut) };
    }
    for (let k = 1; k <= 7; k += 1) {
      const j = (jour + k) % 7;
      if (PLAGES[j]) return { ouvert: false, texte: 'Fermé · ouvre ' + JOURS[j] + ' à ' + heure(PLAGES[j][0][0]) };
    }
    return { ouvert: false, texte: 'Fermé' };
  }

  function afficherStatut() {
    const ici = maintenantParis(new Date());
    const s = statut(ici);
    // Sur la semaine dessinée de venir.html : le jour en cours, et l'heure s'il est entre 8 h et 19 h.
    document.querySelectorAll('[data-jour]').forEach((el) => {
      const auj = Number(el.dataset.jour) === ici.jour;
      el.classList.toggle('is-aujourdhui', auj);
      const piste = el.querySelector('.jour-piste');
      let m = piste.querySelector('.maintenant');
      if (auj && ici.min >= 480 && ici.min <= 1140) {
        if (!m) { m = document.createElement('span'); m.className = 'maintenant'; piste.appendChild(m); }
        m.style.left = ((ici.min - 480) / 660) * 100 + '%';
      } else if (m) m.remove();
    });
    document.querySelectorAll('[data-etat]').forEach((el) => {
      el.querySelector('[data-etat-texte]').textContent = s.texte;
      el.dataset.ouvert = s.ouvert ? 'oui' : 'non';
      el.hidden = false;
    });
  }
  afficherStatut();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) afficherStatut(); });
  setInterval(afficherStatut, 60000);

  /* 2. Le viseur : chaque consigne montre sur la photo le cadrage attendu.
     Sans script, les consignes restent une liste lisible et le viseur est absent. */
  const viseur = document.querySelector('[data-viseur]');
  const liste = document.querySelector('[data-consignes]');
  if (viseur && liste) {
    const cibles = [...viseur.querySelectorAll('[data-cible]')];
    const boutons = [...liste.querySelectorAll('li')].map((li) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'consigne';
      b.dataset.cible = li.dataset.cible;
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-controls', 'viseur');
      while (li.firstChild) b.appendChild(li.firstChild);
      li.appendChild(b);
      return b;
    });
    const choisir = (nom) => {
      boutons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cible === nom)));
      cibles.forEach((c) => c.classList.toggle('is-active', c.dataset.cible === nom));
      document.querySelector('[data-viseur-texte]').textContent = boutons.find((b) => b.dataset.cible === nom).textContent.trim();
    };
    boutons.forEach((b) => b.addEventListener('click', () => choisir(b.dataset.cible)));
    document.querySelectorAll('[data-viseur]').forEach((el) => { el.hidden = false; });
    choisir(boutons[0].dataset.cible);
  }

  /* 3. Mouvement (GSAP). Rien n'est caché avant que GSAP ne soit là ; sans lui, la page est déjà complète. */
  const gsap = window.gsap;
  if (!gsap) return;
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // Geste signature : la photo se découvre le long de la ligne de caisse (clip-path, 600 ms, une fois).
    // Filet : si l'onglet est gelé ou mis en arrière-plan pendant l'entrée, on pose l'état final au retour.
    const intro = [];
    const finir = () => intro.forEach((t) => t.progress(1));
    const auRetour = () => { if (!document.hidden) finir(); };
    document.addEventListener('visibilitychange', auRetour);
    document.addEventListener('resume', finir);
    const filet = setTimeout(finir, 1200);
    intro.push(gsap.fromTo('[data-reveal]', { '--r': '100%' }, { '--r': '0%', duration: 0.6, ease: 'expo.out', clearProps: '--r' }));
    intro.push(gsap.from('[data-reveal] img', { scale: 1.05, duration: 0.6, ease: 'power2.out', clearProps: 'transform' }));
    // Le titre monte ligne à ligne derrière sa propre ligne de base (28 px au plus), puis la suite.
    intro.push(gsap.from('[data-titre] .ligne-h1 > span', { y: 28, opacity: 0, duration: 0.5, ease: 'power3.out', stagger: 0.09, clearProps: 'transform,opacity' }));
    intro.push(gsap.from('[data-suite]', { y: 16, opacity: 0, duration: 0.4, ease: 'power3.out', stagger: 0.07, delay: 0.16, clearProps: 'transform,opacity' }));
    // La note monte de 0 à 4,9 (chiffre décoratif, masqué aux lecteurs d'écran ; la phrase à côté ne bouge pas).
    const compter = (el, duration, delay) => {
      const v = { n: 0 };
      const ecrire = () => { el.textContent = v.n.toFixed(1).replace('.', ','); };
      ecrire();
      intro.push(gsap.to(v, { n: 4.9, duration, delay, ease: 'power3.out', onUpdate: ecrire }));
    };
    // Le compteur se lit comme au contact : l'aiguille part de 0 et s'arrête sur 4,9 (560 ms), l'arc jaune la suit.
    const cadran = document.querySelector('[data-cadran]');
    if (cadran) {
      intro.push(gsap.fromTo(cadran.querySelector('.aiguille'), { rotation: -90, svgOrigin: '60 62' }, { rotation: 86.4, svgOrigin: '60 62', duration: 0.56, delay: 0.3, ease: 'power3.out' }));
      const petite = document.querySelector('.compteur-chiffre [data-note]');
      if (petite) compter(petite, 0.56, 0.3);
      intro.push(gsap.fromTo(cadran.querySelector('.valeur'), { attr: { 'stroke-dasharray': '0 100' } }, { attr: { 'stroke-dasharray': '98 100' }, duration: 0.56, delay: 0.3, ease: 'power3.out' }));
    }

    const nettoyer = () => { clearTimeout(filet); document.removeEventListener('visibilitychange', auRetour); document.removeEventListener('resume', finir); };
    if (!('IntersectionObserver' in window)) return nettoyer;
    // Chaque section : titre, texte, image, décalés de 70 ms, une seule fois, quand elle entre à l'écran.
    const groupes = [...document.querySelectorAll('[data-entree]')].filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.92);
    // une figure et un bloc cliquable (.porte) bougent d'un bloc : un transform sur la plaque enfermerait le lien étiré
    // dans la plaque pendant l'entrée (photo non cliquable) ; un groupe de texte bouge partie par partie
    const parts = (el) => (el.children.length > 1 && !el.matches('figure, .porte') ? [...el.children] : el);
    groupes.forEach((el) => gsap.set(parts(el), { opacity: 0, y: 16 }));
    const io = new IntersectionObserver((entrees) => {
      entrees.forEach((x) => {
        if (!x.isIntersecting) return;
        io.unobserve(x.target);
        intro.push(gsap.to(parts(x.target), { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out', stagger: { amount: 0.21 }, overwrite: true, clearProps: 'opacity,transform' }));
        const note = x.target.querySelector('.avis-chiffre [data-note]');
        if (!note) return;
        // Grande note : elle arrive de loin, nette à la fin, pendant que les barres se remplissent.
        compter(note, 1.3, 0.1);
        intro.push(gsap.from(note, { scale: 0.7, filter: 'blur(14px)', duration: 0.9, delay: 0.1, ease: 'back.out(1.6)', clearProps: 'transform,filter' }));
        intro.push(gsap.from(x.target.querySelectorAll('.barre i'), { scaleX: 0, duration: 0.7, delay: 0.35, stagger: 0.06, ease: 'power3.out', clearProps: 'transform' }));
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    groupes.forEach((el) => io.observe(el));
    return () => { io.disconnect(); nettoyer(); };
  });

  /* 4. Retours au geste : icône floutée pendant qu'elle change, bas de page qui résiste puis revient. */
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const coupe = new AbortController();
    const ecoute = { signal: coupe.signal };
    document.querySelectorAll('.faq summary').forEach((s) => s.addEventListener('click', () => {
      gsap.fromTo(s.querySelector('.ico'), { filter: 'blur(3px)', opacity: 0.5 }, { filter: 'blur(0px)', opacity: 1, duration: 0.24, ease: 'power2.out', overwrite: true, clearProps: 'filter,opacity' });
    }, ecoute));

    // Molette et pavé tactile seulement : au doigt, les téléphones ont déjà leur propre résistance.
    const page = document.querySelectorAll('main, .pied');
    let force = 0;
    let lacher = 0;
    window.addEventListener('wheel', (e) => {
      const fin = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (!fin || e.ctrlKey || e.deltaY < 4) return;
      force += e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      // Plus on tire, moins ça vient : 48 px au plus.
      gsap.to(page, { y: -48 * (1 - Math.exp(-force / 220)), duration: 0.16, ease: 'power2.out', overwrite: true });
      clearTimeout(lacher);
      lacher = setTimeout(() => { force = 0; gsap.to(page, { y: 0, duration: 0.6, ease: 'back.out(1.8)', overwrite: true, clearProps: 'transform' }); }, 150);
    }, { passive: true, signal: coupe.signal });
    return () => { coupe.abort(); clearTimeout(lacher); gsap.set(page, { clearProps: 'transform' }); };
  });
})();
