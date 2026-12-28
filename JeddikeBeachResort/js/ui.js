/* Navigation menu, information panel and keyboard shortcuts. */
(() => {
  const scene = document.querySelector('a-scene'), menu = document.querySelector('#menu'), info = document.querySelector('#info');
  const spots = () => [...document.querySelectorAll('[facility]')].map(el => el.getAttribute('facility'));
  function goTo(name) {
    const f = spots().find(s => s.name === name);
    const walker = document.querySelector('#rig').components.walker;
    if (name === 'Entrance') return walker.teleport(0, 56, 0);
    if (f) walker.teleport(f.spot.x, f.spot.y, THREE.MathUtils.degToRad(f.spot.z)); // spot = x, z, heading
  }
  const button = (text, fn) => {
    const b = document.createElement('button');
    b.textContent = text; b.addEventListener('click', () => { b.blur(); fn(); });
    menu.appendChild(b);
  };
  const show = (title, text) => {
    info.querySelector('h2').textContent = title;
    info.querySelector('p').textContent = text;
    info.hidden = false;
  };
  scene.addEventListener('show-info', e => show(e.detail.title, e.detail.text));
  scene.addEventListener('hide-info', e => { if (info.querySelector('h2').textContent === e.detail.title) info.hidden = true; });
  scene.addEventListener('goto', e => goTo(e.detail.name));
  info.addEventListener('click', () => { info.hidden = true; });
  let next = 0;
  const listed = () => spots().filter(s => !s.hidden);
  const tour = () => { const list = listed(); goTo(list[next++ % list.length].name); };
  const build = () => {
    ['Entrance', ...listed().map(s => s.name)].forEach(n => button(n, () => goTo(n)));
    button('Day / Night', () => scene.emit('toggle-night'));
  };
  if (scene.hasLoaded) build(); else scene.addEventListener('loaded', build);
  scene.addEventListener('resort-ready', () => goTo('Entrance'));
  window.addEventListener('keydown', e => {
    if (e.repeat) return;
    if (e.key.toLowerCase() === 'n') scene.emit('toggle-night');
    if (e.key.toLowerCase() === 'm') window.ambience.toggle();
  });
  scene.addEventListener('bbuttondown', tour);
  scene.addEventListener('ybuttondown', tour);
  scene.addEventListener('abuttondown', () => scene.emit('toggle-night'));
  document.querySelector('#bell').addEventListener('click', () =>
    show('Reservations', 'Welcome! Chalets sleep two. This is a demonstration tour, so no booking is taken here.'));
})();
