/* Animations du portfolio. Tout est désactivé si l'utilisateur demande moins d'animations. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/<>[]_*+=';

  /* Vidéos en boucle : en pause avec les contrôles si on réduit les animations */
  if (reduce) document.querySelectorAll('video[data-motion]').forEach((v) => { v.removeAttribute('autoplay'); v.pause(); v.controls = true; });

  /* Horloge de Toulouse dans la barre du haut */
  const clock = document.querySelector('[data-clock]');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const tick = () => { clock.textContent = fmt.format(new Date()); };
    tick(); setInterval(tick, 1000);
  }

  /* Décodage des titres : le texte visible passe par des caractères aléatoires.
     Le vrai texte est toujours dans un <span class="sr"> pour les lecteurs d'écran. */
  const scramble = (el, duration = 700) => {
    if (reduce) return;
    const final = el.dataset.text || (el.dataset.text = el.textContent);
    if (el._raf) cancelAnimationFrame(el._raf);
    /* largeur bloquée pendant le décodage : les glyphes aléatoires ne font plus sauter la mise en page */
    const lock = !!el.closest('.next, .row');
    const unlock = () => { if (lock) { el.style.width = ''; el.style.whiteSpace = ''; el.style.display = ''; } };
    if (lock && !el.style.width) {
      el.textContent = final;
      el.style.display = 'inline-block';
      el.style.width = el.getBoundingClientRect().width + 'px';
      el.style.whiteSpace = 'nowrap';
    }
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const reveal = Math.floor(p * final.length);
      let out = '';
      for (let i = 0; i < final.length; i++) {
        const c = final[i];
        out += (i < reveal || c === ' ') ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (p < 1) el._raf = requestAnimationFrame(step); else { el.textContent = final; unlock(); }
    };
    el._raf = requestAnimationFrame(step);
    /* filet de sécurité : si l'onglet est en arrière-plan, le texte final s'affiche quand même */
    clearTimeout(el._safe);
    el._safe = setTimeout(() => { cancelAnimationFrame(el._raf); el.textContent = final; unlock(); }, duration + 250);
  };

  /* Apparition au défilement */
  const reveals = document.querySelectorAll('.reveal, [data-scramble]');
  if (reduce || !('IntersectionObserver' in window)) {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        if (el.classList.contains('reveal')) el.classList.add('in');
        el.querySelectorAll('[data-scramble]').forEach((s) => scramble(s));
        if (el.hasAttribute('data-scramble')) scramble(el, 900);
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach((el) => io.observe(el));
  }

  /* Survol des projets : le titre se re-décode */
  document.querySelectorAll('.row a, .next').forEach((a) => {
    const s = a.querySelector('[data-scramble]');
    if (!s) return;
    a.addEventListener('mouseenter', () => scramble(s, 450));
    a.addEventListener('focus', () => scramble(s, 450));
  });

  /* Intro : une seule fois par visite, passable au clic ou au clavier */
  const boot = document.getElementById('boot');
  if (boot) {
    let seen = false;
    try { seen = sessionStorage.getItem('ac-boot') === '1'; } catch (_) {}
    if (reduce || seen) {
      boot.classList.add('off');
    } else {
      const end = () => {
        if (boot.classList.contains('done')) return;
        boot.classList.add('done');
        try { sessionStorage.setItem('ac-boot', '1'); } catch (_) {}
        document.querySelectorAll('.name [data-scramble]').forEach((s, i) => setTimeout(() => scramble(s, 900), 150 + i * 160));
        setTimeout(() => boot.classList.add('off'), 800);
      };
      const timer = setTimeout(end, 1500);
      const skip = () => { clearTimeout(timer); end(); };
      boot.addEventListener('click', skip);
      addEventListener('keydown', skip, { once: true });
    }
  }

  /* Captures : bandeau pleine largeur, glisser à la souris, clic pour zoomer */
  const strips = document.querySelectorAll('[data-shots]');
  if (strips.length) {
    const lb = document.createElement('div');
    lb.className = 'lb'; lb.hidden = true; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
    lb.innerHTML = '<button class="x" type="button" aria-label="Fermer">✕</button><button class="pv" type="button" aria-label="Précédent">←</button>' +
      '<button class="nx" type="button" aria-label="Suivant">→</button><figure><img alt=""><figcaption></figcaption></figure>';
    document.body.appendChild(lb);
    const lbImg = lb.querySelector('img'), lbCap = lb.querySelector('figcaption');
    let list = [], idx = 0, opener = null;
    const show = (i) => {
      idx = (i + list.length) % list.length;
      const f = list[idx];
      lbImg.src = f.querySelector('img').currentSrc || f.querySelector('img').src;
      lbImg.alt = f.querySelector('img').alt;
      lbCap.textContent = f.querySelector('figcaption').textContent;
    };
    const open = (figs, i, from) => { list = figs; opener = from; show(i); lb.hidden = false; document.body.style.overflow = 'hidden'; lb.querySelector('.x').focus(); };
    const close = () => { lb.hidden = true; document.body.style.overflow = ''; if (opener) opener.focus(); };
    lb.addEventListener('click', (ev) => {
      if (ev.target.closest('.x') || ev.target === lb || ev.target.tagName === 'FIGURE') close();
      else if (ev.target.closest('.pv')) show(idx - 1);
      else if (ev.target.closest('.nx')) show(idx + 1);
    });
    addEventListener('keydown', (ev) => {
      if (lb.hidden) return;
      if (ev.key === 'Escape') close();
      if (ev.key === 'ArrowLeft') show(idx - 1);
      if (ev.key === 'ArrowRight') show(idx + 1);
    });

    strips.forEach((strip) => {
      /* la scène sort du texte pour occuper toute la largeur de la fenêtre */
      const fit = () => {
        strip.style.width = document.documentElement.clientWidth + 'px';
        strip.style.setProperty('--bleed', (-strip.parentElement.getBoundingClientRect().left) + 'px');
        layout();
      };
      const figs = [...strip.querySelectorAll('figure')];
      const cap = strip.querySelector('.cap');
      let cur = Math.floor((figs.length - 1) / 2);
      function layout() {
        const w = figs[0].querySelector('img').offsetWidth || 280;
        figs.forEach((f, i) => {
          const d = i - cur, a = Math.abs(d), sg = Math.sign(d);
          const sc = Math.max(0.5, 1 - 0.13 * a);
          /* chaque voisin dépasse de 45 % de sa largeur derrière le précédent */
          let edge = w / 2;
          for (let k = 1; k <= a; k++) edge += 0.45 * Math.max(0.5, 1 - 0.13 * k) * w;
          const x = d === 0 ? 0 : sg * (edge - sc * w / 2);
          f.style.transform = `translateX(calc(-50% + ${x}px)) scale(${sc})`;
          f.style.zIndex = String(20 - a);
          f.style.opacity = a > 4 ? '0' : '1';
          f.style.pointerEvents = a > 4 ? 'none' : '';
          f.setAttribute('aria-hidden', a > 4 ? 'true' : 'false');
        });
        const n = String(cur + 1).padStart(2, '0');
        cap.innerHTML = '<b>Fig.' + n + '</b>';
        cap.append(figs[cur].querySelector('figcaption').textContent);
      }
      const go = (i) => { cur = Math.max(0, Math.min(figs.length - 1, i)); layout(); };
      fit(); addEventListener('resize', fit); addEventListener('load', fit);
      strip.querySelector('.pv').addEventListener('click', () => go(cur - 1));
      strip.querySelector('.nx').addEventListener('click', () => go(cur + 1));
      strip.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowLeft') { go(cur - 1); ev.preventDefault(); }
        if (ev.key === 'ArrowRight') { go(cur + 1); ev.preventDefault(); }
      });
      /* glisser (souris ou doigt) pour changer d'écran */
      let down = false, sx = 0, moved = 0;
      strip.addEventListener('pointerdown', (ev) => {
        if (ev.target.closest('.shots-ctl') || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
        down = true; sx = ev.clientX; moved = 0;
      });
      addEventListener('pointermove', (ev) => {
        if (!down) return;
        moved = ev.clientX - sx;
        if (Math.abs(moved) > 8) strip.classList.add('drag');
      });
      addEventListener('pointerup', () => {
        if (!down) return;
        down = false;
        if (Math.abs(moved) > 40) go(cur + (moved < 0 ? 1 : -1));
        setTimeout(() => strip.classList.remove('drag'), 0);
      });
      /* clic : l'écran central s'agrandit, un voisin vient au centre */
      strip.addEventListener('click', (ev) => {
        const b = ev.target.closest('.shot');
        if (!b || Math.abs(moved) > 8) { moved = 0; return; }
        const i = figs.indexOf(b.closest('figure'));
        if (i === cur) open(figs, i, b); else go(i);
      });
    });
  }
})();
