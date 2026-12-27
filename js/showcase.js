/* Поворот иллюстраций «Студии». 3D-кадры загружаются только после наведения.
   В покое используется обычная обложка, без WebGL и фонового цикла. */
(() => {
  'use strict';
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const device = matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');
  const enabled = () => device.matches && root.dataset.style === 'studio';
  const hub = root.dataset.app === 'hub';
  const surfaces = new WeakMap();
  let current;
  function reset() {
    current?.leave();
    current = null;
  }

  function illustration(card) {
    const place = card.querySelector('.scene, .st-illustration');
    if (!place) return;
    if (surfaces.has(place)) return surfaces.get(place);
    const id = hub ? card.dataset.app : root.dataset.app;
    const gears = id === 'op-coursework';
    const [cols, rows, middle] = gears ? [7, 6, 0] : [5, 5, 12];
    const url = (hub ? id + '/' : '') + 'img/studio' + (gears ? '-gears' : '') + '-motion.webp';
    let canvas = place.querySelector('.st-gears'), sprite, timer, raf, last;
    let pos = middle, drawn = middle, target = middle, inside = false;
    let x = 0, y = 0, dirty = false;
    function paint(frame) {
      if (frame === drawn) return;
      drawn = frame;
      if (frame === middle) {
        place.classList.remove('st-moving');
        canvas?.classList.remove('st-spinning');
        return;
      }
      const w = sprite.naturalWidth / cols, h = sprite.naturalHeight / rows;
      if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.className = 'st-turn';
        canvas.width = w;
        canvas.height = h;
        place.append(canvas);
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(sprite, frame % cols * w, Math.floor(frame / cols) * h, w, h, 0, 0, canvas.width, canvas.height);
      place.classList.add('st-moving');
      canvas.classList.add('st-spinning');
    }
    function play() {
      if (!raf) raf = requestAnimationFrame(tick);
    }
    function tick(time) {
      raf = 0;
      if (!place.isConnected) return;
      if (!enabled()) {
        pos = middle;
        paint(middle);
        return;
      }
      if (dirty) {
        dirty = false;
        const rect = card.getBoundingClientRect();
        const u = Math.max(0, Math.min(1, (x - rect.left) / rect.width));
        const v = Math.max(0, Math.min(1, (y - rect.top) / rect.height));
        target = gears ? 41 * u : 24 * u;
        place.style.setProperty('--shift-x', (u - .5) * 40 + 'px');
        place.style.setProperty('--shift-y', (v - .5) * 22 + 'px');
      }
      if (!sprite?.complete || !sprite.naturalWidth) return;
      const dt = Math.min(40, time - last || 16);
      last = time;
      pos += (target - pos) * (1 - Math.exp(-dt / 96));
      paint(Math.round(pos));
      if (Math.abs(target - pos) > .05) play();
    }
    function load() {
      if (!enabled() || !inside || !place.isConnected) return;
      sprite = new Image();
      sprite.decoding = 'async';
      sprite.onload = play;
      sprite.src = url;
    }
    function move(e) {
      x = e.clientX;
      y = e.clientY;
      dirty = true;
      if (!inside) {
        inside = true;
        if (!sprite) timer = setTimeout(load, 150);
      }
      play();
    }
    function leave() {
      clearTimeout(timer);
      inside = dirty = false;
      target = middle;
      place.style.removeProperty('--shift-x');
      place.style.removeProperty('--shift-y');
      play();
    }
    const controller = {move, leave};
    surfaces.set(place, controller);
    card.addEventListener('pointerleave', leave);
    return controller;
  }
  document.addEventListener('pointermove', e => {
    if (!enabled() || e.pointerType === 'touch') return;
    const card = e.target.closest(hub ? '.card[data-app]' : '.st-cover');
    const next = card ? illustration(card) : null;
    if (next !== current) reset();
    current = next;
    current?.move(e);
  }, {passive: true});
  device.addEventListener('change', reset);
  window.addEventListener('suite:style', reset);
  window.addEventListener('blur', reset);
  window.addEventListener('pagehide', reset);
})();
