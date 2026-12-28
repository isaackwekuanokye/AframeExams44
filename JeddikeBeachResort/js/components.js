/* A-Frame components and systems for Jeddike Beach Resort. */
const TEX = {}, MATS = {};
function material(name) {
  if (MATS[name]) return MATS[name];
  const special = {
    '#d4af37': { color: name, metalness: 1, roughness: 0.22 },
    '#1c1d20': { color: name, metalness: 0.8, roughness: 0.32 },                       // powder-coated steel
    '#f4f3ef': { color: name, roughness: 0.62 },                                       // smooth render
    '#f8f7f4': { color: name, roughness: 0.9, emissive: '#bdb6aa', emissiveIntensity: 0.3 }, // ceilings: bounce light
    '#fff1d6': { color: name, emissive: '#ffbf73', emissiveIntensity: 0.9 },           // LED strips
    '#ffffff': { color: name, roughness: 0.35, emissive: '#8a8f94', emissiveIntensity: 0.25 },
    '#8fe9ff': { color: name, emissive: '#17bfe8', emissiveIntensity: 0.6 }            // pool edge light
  };
  if (name.startsWith('#')) return (MATS[name] = new THREE.MeshStandardMaterial(special[name] || { color: name, roughness: 0.8 }));
  if (name === 'ghost') return (MATS[name] = new THREE.MeshBasicMaterial({ visible: false }));
  if (name === 'glass') return (MATS[name] = new THREE.MeshStandardMaterial({ color: '#a9d4dc', transparent: true, opacity: 0.16, roughness: 0.02, metalness: 0.85, depthWrite: false }));
  const t = new THREE.TextureLoader().load(`assets/textures/${name}.jpg`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  TEX[name] = t;
  const n = new THREE.TextureLoader().load(`assets/textures/${name}_n.jpg`);
  n.wrapS = n.wrapT = THREE.RepeatWrapping;
  t.anisotropy = n.anisotropy = 8;
  return (MATS[name] = new THREE.MeshStandardMaterial({ map: t, normalMap: n, roughness: { marble: 0.09, washtile: 0.12, tile: 0.3, wood: 0.5, walnut: 0.45, concrete: 0.75, stone: 0.6 }[name] || 0.9 }));
}
// Box whose texture repeats by real size (one tile every 2 m).
function boxMesh(w, h, d, mat) {
  const g = new THREE.BoxGeometry(w, h, d);
  const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = faces[Math.floor(i / 4)];
    uv.setXY(i, uv.getX(i) * u / 2, uv.getY(i) * v / 2);
  }
  return new THREE.Mesh(g, material(mat));
}
function make(parent, attrs, tag = 'a-entity') {
  const el = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  parent.appendChild(el);
  return el;
}

/* ---------- Building blocks ---------- */
AFRAME.registerComponent('block', {
  schema: { size: { type: 'vec3' }, tex: { default: 'plaster' }, solid: { default: false } },
  init() {
    const { size: s, tex, solid } = this.data;
    const mesh = boxMesh(s.x, s.y, s.z, tex);
    mesh.userData.solid = solid;
    this.el.setObject3D('mesh', mesh);
  }
});
const block = (p, pos, size, tex, solid = false) => make(p, { position: pos, block: `size: ${size}; tex: ${tex}; solid: ${solid}` });

/* A modern pavilion: flat cantilever roof, floor-to-ceiling glass, slim steel frames and warm LED lines. */
const STEEL = '#1c1d20', RENDER = '#f4f3ef', LED = '#fff1d6';
// A glazed bay running along x (turn = 0) or along z (turn = 1), with slim mullions.
function glazing(el, cx, cz, len, h, turn) {
  const size = (l, ht, t) => turn ? `${t} ${ht} ${l}` : `${l} ${ht} ${t}`;
  const at = (o, y) => turn ? `${cx} ${y} ${cz + o}` : `${cx + o} ${y} ${cz}`;
  block(el, at(0, h / 2), size(len, h, 0.04), 'glass', true);
  [0.14, h - 0.06].forEach(y => block(el, at(0, y), size(len, 0.09, 0.12), STEEL));
  const n = Math.max(1, Math.round(len / 1.5));
  for (let i = 0; i <= n; i++) block(el, at(-len / 2 + i * len / n, h / 2), size(0.06, h, 0.13), STEEL);
}
/* A rendered wall with framed windows. The panes are one-way glass: from outside they mirror the sky,
   from inside you look straight out. turn: 0 runs along x (at depth 'at'), 1 along z (at side 'at'). */
const SILL = 0.9, HEAD = 2.5;
function windowedWall(el, turn, at, from, to, h, openings, outward) {
  const size = (len, ht, t) => turn ? `${t} ${ht} ${len}` : `${len} ${ht} ${t}`;
  const pos = (along, y, off = 0) => turn ? `${at + off} ${y} ${along}` : `${along} ${y} ${at + off}`;
  const wall = (a, b, y0, y1) => { if (b - a > 0.01) block(el, pos((a + b) / 2, (y0 + y1) / 2), size(b - a, y1 - y0, 0.25), RENDER, true); };
  let edge = from;
  openings.forEach(([c, width]) => {
    const a = c - width / 2, b = c + width / 2, mid = (SILL + HEAD) / 2;
    wall(edge, a, 0, h); wall(a, b, 0, SILL); wall(a, b, HEAD, h);
    block(el, pos(c, mid), size(width, HEAD - SILL, 0.02), 'glass', true);
    make(el, { 'mirror-pane': `w: ${width}; h: ${HEAD - SILL}`, position: pos(c, mid, outward * 0.03), rotation: `0 ${turn ? outward * 90 : 0} 0` });
    // black frame, centre mullion and a stone sill, proud of the wall
    [SILL, HEAD].forEach(y => block(el, pos(c, y), size(width + 0.1, 0.09, 0.3), STEEL));
    [a, c, b].forEach(p => block(el, pos(p, mid), size(p === c ? 0.05 : 0.09, HEAD - SILL, 0.3), STEEL));
    block(el, pos(c, SILL - 0.08, outward * 0.14), size(width + 0.2, 0.07, 0.16), 'marble');
    edge = b;
  });
  wall(edge, to, 0, h);
}
let paneMat;
AFRAME.registerComponent('mirror-pane', {
  schema: { w: { default: 1 }, h: { default: 1 } },
  init() {
    paneMat = paneMat || new THREE.MeshStandardMaterial({ color: '#4d7488', metalness: 0.9, roughness: 0.05 });   // front side only
    this.el.setObject3D('mesh', new THREE.Mesh(new THREE.PlaneGeometry(this.data.w, this.data.h), paneMat));
  }
});

AFRAME.registerComponent('room', {
  schema: { w: { default: 10 }, d: { default: 8 }, h: { default: 3.6 }, floor: { default: 'wood' }, front: { default: 'open' }, back: { default: 'wall' }, sides: { default: 'glass' }, windows: { default: false } },
  init() {
    const { w, d, h, floor, front, back, sides, windows } = this.data, el = this.el;
    block(el, `0 0.05 0`, `${w} 0.1 ${d}`, floor);
    if (back === 'view') {
      glazing(el, 0, -d / 2, w, h, 0);
    } else {
      block(el, `0 ${h / 2} ${-d / 2}`, `${w} ${h} 0.25`, RENDER, true);
      block(el, `0 ${h / 2} ${-d / 2 - 0.16}`, `${w * 0.45} ${h} 0.08`, 'walnut');
    }
    [-1, 1].forEach(s => {
      const x = s * w / 2;
      // 'glass' opens both sides, 'right' only the +x side (the chalets' washroom is on the other).
      if (windows && s > 0) {
        windowedWall(el, 1, x, -d / 2, d / 2, h, [[-0.4, 2], [2.5, 2]], 1);
      } else if (sides === 'glass' || (sides === 'right' && s > 0)) {
        const solid = d * 0.3;
        block(el, `${x} ${h / 2} ${-d / 2 + solid / 2}`, `0.25 ${h} ${solid}`, RENDER, true);
        glazing(el, x, solid / 2, d - solid, h, 1);
      } else {
        block(el, `${x} ${h / 2} 0`, `0.25 ${h} ${d}`, RENDER, true);
        block(el, `${x + s * 0.15} ${h / 2} ${d * 0.18}`, `0.08 ${h} ${d * 0.3}`, 'walnut');
      }
    });
    if (front === 'open') {
      [-1, 1].forEach(s => block(el, `${s * (w / 2 - 0.1)} ${h / 2} ${d / 2}`, `0.18 ${h} 0.18`, STEEL, true));
    } else {
      const gap = front === 'slide' ? 3 : 1.6, side = (w - gap) / 2;
      if (windows) {
        windowedWall(el, 0, d / 2, -w / 2, -gap / 2, h, [[-2.65, 2.2]], 1);
        windowedWall(el, 0, d / 2, gap / 2, w / 2, h, [[3.6, 1.2]], 1);
      } else [-1, 1].forEach(s => glazing(el, s * (gap + side) / 2, d / 2, side, h, 0));
      block(el, `0 ${(h + 2.6) / 2} ${d / 2}`, `${gap} ${h - 2.6} 0.04`, windows ? RENDER : 'glass');
      block(el, `0 2.66 ${d / 2}`, `${gap} 0.09 0.12`, STEEL);
      block(el, `0 ${h - 0.06} ${d / 2}`, `${gap} 0.09 0.12`, STEEL);
      make(el.sceneEl.querySelector('#dynamic'), { 'auto-door': `type: ${front}; width: ${gap}; range: ${front === 'swing' ? 1.7 : 4.5}`, position: '0 0 0' });
      const door = el.sceneEl.querySelector('#dynamic').lastElementChild;
      door.owner = el; door.offset = new THREE.Vector3(0, 0, d / 2);
    }
    // Ceiling, roof slab with a deep front overhang, dark fascia and LED cove lines.
    block(el, `0 ${h + 0.03} 0`, `${w} 0.06 ${d}`, '#f8f7f4');
    block(el, `0 ${h + 0.2} 0.45`, `${w + 0.9} 0.28 ${d + 1.7}`, RENDER);
    block(el, `0 ${h + 0.4} 0.45`, `${w + 1} 0.12 ${d + 1.8}`, STEEL);
    block(el, `0 ${h + 0.05} ${d / 2 + 1.05}`, `${w + 0.4} 0.03 0.07`, LED);
    block(el, `0 ${h - 0.02} ${-d / 2 + 0.35}`, `${w - 0.8} 0.03 0.07`, LED);
    [-1, 1].forEach(s => block(el, `${s * (w / 2 - 0.35)} ${h - 0.02} 0`, `0.07 0.03 ${d - 0.8}`, LED));
    // Timber terrace in front.
    block(el, `0 0.045 ${d / 2 + 0.75}`, `${w + 0.6} 0.09 1.5`, 'wood');
  }
});

/* Slim air conditioners: a wall split unit, or a four-way ceiling cassette. */
AFRAME.registerComponent('aircon', {
  schema: { default: 'wall' },
  init() {
    const group = new THREE.Group();
    const part = (w, h, d, mat, x, y, z, rx = 0) => {
      const m = boxMesh(w, h, d, mat); m.position.set(x, y, z); m.rotation.x = rx; group.add(m);
    };
    if (this.data === 'wall') {
      part(1.3, 0.34, 0.22, '#ffffff', 0, 0, 0.11);
      part(1.3, 0.035, 0.06, '#c9ced3', 0, -0.15, 0.235);
      part(1.16, 0.04, 0.12, '#1c1d20', 0, -0.185, 0.15);        // air outlet
      part(1.12, 0.015, 0.11, '#ffffff', 0, -0.225, 0.19, 0.5);  // open louvre
      part(0.12, 0.035, 0.01, '#8fe9ff', 0.45, -0.04, 0.226);    // temperature display
    } else {
      part(1.0, 0.07, 1.0, '#ffffff', 0, -0.035, 0);
      part(0.5, 0.02, 0.5, '#c9ced3', 0, -0.08, 0);
      [[0, 0.37, 0.7, 0.09], [0, -0.37, 0.7, 0.09], [0.37, 0, 0.09, 0.7], [-0.37, 0, 0.09, 0.7]]
        .forEach(([x, z, w, d]) => part(w, 0.015, d, '#1c1d20', x, -0.075, z));
      part(0.08, 0.012, 0.03, '#8fe9ff', 0.2, -0.092, 0.2);
    }
    this.el.setObject3D('mesh', group);
  }
});

/* Recessed downlights and two black magnetic tracks with adjustable spot heads. */
AFRAME.registerComponent('ceiling-lights', {
  schema: { w: { default: 10 }, d: { default: 8 }, h: { default: 3.6 }, nx: { default: 4 }, nz: { default: 3 }, x: { default: 0 } },
  init() {
    const { w, d, h, nx, nz, x } = this.data, group = new THREE.Group();
    const trim = new THREE.CylinderGeometry(0.11, 0.11, 0.02, 20), lens = new THREE.CylinderGeometry(0.075, 0.075, 0.012, 20);
    const head = new THREE.CylinderGeometry(0.06, 0.06, 0.16, 14), glow = new THREE.CylinderGeometry(0.048, 0.048, 0.008, 14);
    const add = (geo, mat, px, py, pz) => { const m = new THREE.Mesh(geo, material(mat)); m.position.set(px, py, pz); group.add(m); };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const px = x + (i + 0.5) / nx * w - w / 2, pz = (j + 0.5) / nz * d - d / 2;
      add(trim, '#1c1d20', px, h - 0.012, pz);
      add(lens, '#fff1d6', px, h - 0.024, pz);
    }
    [-1, 1].forEach(s => {
      const pz = s * d * 0.3, len = w * 0.7;
      const track = boxMesh(len, 0.035, 0.05, '#1c1d20'); track.position.set(x, h - 0.02, pz); group.add(track);
      for (let i = 0; i < 4; i++) {
        const px = x + (i + 0.5) / 4 * len - len / 2;
        add(head, '#1c1d20', px, h - 0.12, pz);
        add(glow, '#fff1d6', px, h - 0.203, pz);
      }
    });
    this.el.setObject3D('mesh', group);
  }
});

/* The conference room video wall. */
AFRAME.registerComponent('board', {
  init() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 1024, 512); bg.addColorStop(0, '#0b2b3a'); bg.addColorStop(1, '#145c6b');
    g.fillStyle = bg; g.fillRect(0, 0, 1024, 512);
    g.fillStyle = '#fff'; g.font = '600 58px system-ui, sans-serif'; g.fillText('Welcome to Jeddike', 56, 100);
    g.fillStyle = '#9fd8df'; g.font = '32px system-ui, sans-serif'; g.fillText('Executive boardroom', 56, 148);
    [120, 190, 160, 250, 220, 300].forEach((h, i) => { g.fillStyle = i === 5 ? '#e2bd63' : '#4fc3d9'; g.fillRect(70 + i * 92, 460 - h, 58, h); });
    g.strokeStyle = '#e2bd63'; g.lineWidth = 34; g.beginPath(); g.arc(820, 320, 110, -1.57, 2.9); g.stroke();
    g.strokeStyle = '#2c6e7a'; g.beginPath(); g.arc(820, 320, 110, 2.9, 4.71); g.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.el.setObject3D('mesh', new THREE.Mesh(new THREE.PlaneGeometry(4.5, 2.25), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })));
  }
});

/* A pleated, floor-length curtain that nothing shows through. */
let curtainMat;
AFRAME.registerComponent('curtain', {
  schema: { w: { default: 2 }, h: { default: 3.4 } },
  init() {
    const { w, h } = this.data;
    curtainMat = curtainMat || new THREE.MeshStandardMaterial({ color: '#d9ccb4', roughness: 0.95, side: THREE.DoubleSide, emissive: '#3a3022', emissiveIntensity: 0.25 });
    const folds = Math.round(w / 0.24);
    const g = new THREE.PlaneGeometry(w, h, folds * 8, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.045 * Math.sin((p.getX(i) / w + 0.5) * folds * Math.PI * 2));
    g.computeVertexNormals();
    this.el.setObject3D('mesh', new THREE.Mesh(g, curtainMat));
  }
});

/* Soft contact shadow that grounds furniture standing under a roof. */
let contactMat;
AFRAME.registerComponent('contact', {
  schema: { type: 'vec2' },
  init() {
    if (!contactMat) {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d');
      g.filter = 'blur(12px)'; g.fillStyle = '#000'; g.fillRect(24, 24, 80, 80);
      contactMat = new THREE.MeshBasicMaterial({ color: '#000', map: new THREE.CanvasTexture(c), alphaMap: null, transparent: true, opacity: 0.38, depthWrite: false });
    }
    this.el.setObject3D('mesh', new THREE.Mesh(new THREE.PlaneGeometry(this.data.x, this.data.y).rotateX(-Math.PI / 2), contactMat));
  }
});

/* Doors that slide or swing open when a visitor comes near. */
AFRAME.registerComponent('auto-door', {
  schema: { type: { default: 'swing' }, width: { default: 1.6 }, height: { default: 2.6 }, range: { default: 4.5 }, turn: { default: 1 } },
  init() {
    const { type, width, height } = this.data;
    this.open = 0; this.placed = false; this.pos = new THREE.Vector3(); this.cam = new THREE.Vector3();
    this.leaves = (type === 'slide' ? [-1, 1] : [1]).map(s => {
      const pivot = new THREE.Group();
      const w = type === 'slide' ? width / 2 : width;
      const mesh = boxMesh(w, height, 0.08, type === 'slide' ? 'glass' : 'walnut');
      mesh.position.set(type === 'slide' ? s * w / 2 : w / 2, height / 2, 0);
      if (type === 'swing') [-0.08, 0.08].forEach(z => {
        const handle = boxMesh(0.045, 1.0, 0.045, '#d4af37');
        handle.position.set(w / 2 - 0.16, 1.15 - height / 2, z);
        mesh.add(handle);
      });
      else [[0, height / 2, w, 0.07], [0, -height / 2, w, 0.07], [-w / 2, 0, 0.06, height], [w / 2, 0, 0.06, height]].forEach(([x, y, bw, bh]) => {
        const bar = boxMesh(bw, bh, 0.11, '#1c1d20');
        bar.position.set(x, y, 0);
        mesh.add(bar);
      });
      pivot.position.x = type === 'slide' ? 0 : -width / 2;
      pivot.add(mesh); this.el.object3D.add(pivot);
      return { pivot, s, w };
    });
  },
  tick(t, dt) {
    const o = this.el.owner;
    if (!this.placed && o && o.hasLoaded) {
      o.object3D.updateMatrixWorld(true);
      this.el.object3D.position.copy(o.object3D.localToWorld(this.el.offset.clone()));
      this.el.object3D.quaternion.copy(o.object3D.quaternion);
      this.placed = true;
    }
    this.el.sceneEl.camera.getWorldPosition(this.cam);
    this.el.object3D.getWorldPosition(this.pos);
    const want = Math.hypot(this.cam.x - this.pos.x, this.cam.z - this.pos.z) < this.data.range ? 1 : 0;
    this.open += (want - this.open) * Math.min(dt / 250, 1);
    this.leaves.forEach(({ pivot, s, w }) => {
      if (this.data.type === 'slide') pivot.position.x = s * this.open * w * 0.95;
      else pivot.rotation.y = this.open * 1.7 * this.data.turn;
    });
  }
});

/* Merges all non-moving meshes that share a material, which cuts draw calls sharply. */
AFRAME.registerSystem('static-batch', {
  init() {
    this.sceneEl.addEventListener('loaded', () => {
      const root = document.querySelector('#static');
      const waits = [...root.querySelectorAll('[gltf-model]')].map(el => new Promise(done => {
        if (el.getObject3D('mesh')) return done();
        el.addEventListener('model-loaded', done);
        el.addEventListener('model-error', done);
      }));
      Promise.all(waits).then(() => setTimeout(() => this.merge(root), 100));
    });
  },
  merge(root) {
    const groups = new Map(), colliders = this.sceneEl.systems.collision.boxes;
    root.object3D.updateMatrixWorld(true);
    root.object3D.traverse(m => {
      if (!m.isMesh) return;
      if (m.userData.solid) colliders.push(new THREE.Box3().setFromObject(m));
      if (!m.material.visible) return;
      const mat = m.material, key = `${mat.color.getHexString()}|${mat.map ? mat.map.uuid : ''}|${mat.opacity}`;
      if (!groups.has(key)) groups.set(key, { mat, pos: [], nor: [], uv: [] });
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      g.applyMatrix4(m.matrixWorld);
      const out = groups.get(key), n = g.attributes.position.count;
      for (let i = 0; i < n * 3; i++) { out.pos.push(g.attributes.position.array[i]); out.nor.push(g.attributes.normal.array[i]); }
      for (let i = 0; i < n * 2; i++) out.uv.push(g.attributes.uv ? g.attributes.uv.array[i] : 0);
      g.dispose();
      m.visible = false;
    });
    const collision = this.sceneEl.systems.collision;
    collision.stamp(root.object3D);
    this.sceneEl.querySelectorAll('[court],[golf],[playground],[palm],[pool-rails],#bell').forEach(el => collision.stamp(el.object3D));
    collision.movers = [...this.sceneEl.querySelectorAll('[horse]')].map(el => el.object3D);
    groups.forEach(({ mat, pos, nor, uv }) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      const mesh = new THREE.Mesh(g, mat);
      mesh.castShadow = !mat.transparent; mesh.receiveShadow = true;
      this.sceneEl.object3D.add(mesh);
    });
    // Shadows are baked once instead of being redrawn every frame.
    this.sceneEl.renderer.shadowMap.autoUpdate = false;
    this.sceneEl.renderer.shadowMap.needsUpdate = true;
    document.querySelector('#loading').hidden = true;
    this.sceneEl.emit('resort-ready');
  }
});

AFRAME.registerComponent('disc', {
  schema: { r: { default: 1 }, h: { default: 0.2 }, tex: { default: 'stone' } },
  init() {
    const { r, h, tex } = this.data;
    this.el.setObject3D('mesh', new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64), material(tex)));
  }
});
AFRAME.registerComponent('rim', {
  schema: { r: { default: 1 }, t: { default: 0.1 }, tex: { default: 'stone' } },
  init() {
    const { r, t, tex } = this.data;
    this.el.setObject3D('mesh', new THREE.Mesh(new THREE.TorusGeometry(r, t, 12, 72).rotateX(Math.PI / 2), material(tex)));
  }
});

/* ---------- Movement ---------- */
/* Collision follows the real shapes: every solid triangle between knee and head height is stamped
   into a 10 cm floor grid, so walls, glass, furniture, cars and trees cannot be walked through. */
const CELL = 0.1, RADIUS = 0.3, LOW = 0.28, HIGH = 1.6;
AFRAME.registerSystem('collision', {
  init() { this.boxes = []; this.grid = new Set(); this.movers = []; },
  key(i, j) { return (i + 2000) * 4000 + (j + 2000); },
  stamp(root) {
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    root.updateMatrixWorld(true);
    root.traverse(m => {
      if (!m.isMesh || !m.material.visible) return;
      const pos = m.geometry.attributes.position, index = m.geometry.index;
      const count = index ? index.count : pos.count;
      for (let t = 0; t < count; t += 3) {
        [a, b, c].forEach((v, k) => v.fromBufferAttribute(pos, index ? index.getX(t + k) : t + k).applyMatrix4(m.matrixWorld));
        if (Math.max(a.y, b.y, c.y) < LOW || Math.min(a.y, b.y, c.y) > HIGH) continue;
        const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / (CELL * 0.8)));
        for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
          const u = i / n, v = j / n, w = 1 - u - v, y = a.y * w + b.y * u + c.y * v;
          if (y < LOW || y > HIGH) continue;
          this.grid.add(this.key(Math.floor((a.x * w + b.x * u + c.x * v) / CELL), Math.floor((a.z * w + b.z * u + c.z * v) / CELL)));
        }
      }
    });
  },
  // Is (x, z) inside a door or gate that has not finished opening?
  shut(x, z) {
    this.doors = this.doors && this.doors.length ? this.doors : [...this.sceneEl.querySelectorAll('[auto-door],[entrance-gate]')];
    return this.doors.some(el => {
      const gate = el.components['entrance-gate'], door = gate || el.components['auto-door'];
      if (!door || door.open > 0.6) return false;
      const o = el.object3D, dx = x - o.position.x, dz = z - o.position.z, a = o.rotation.y;
      const across = dx * Math.cos(a) - dz * Math.sin(a), through = dx * Math.sin(a) + dz * Math.cos(a);
      return Math.abs(through) < RADIUS && Math.abs(across) < (gate ? 4.1 : door.data.width / 2);
    });
  },
  blocked(x, z, fromX = x, fromZ = z) {
    if (this.shut(x, z)) return true;
    const pier = x >= 39 && x < 61.5 && z > 6.9 && z < 9.1;
    if (x > 5.8 && z > 30.8) return true; // the cove
    if (!pier && (x < -88 || x > 39.5 || z > 59 || z < -43)) return true;
    const r = Math.ceil(RADIUS / CELL), ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++)
      if (i * i + j * j <= r * r && this.grid.has(this.key(ci + i, cj + j))) return true;
    return this.movers.some(o => { const d = Math.hypot(x - o.position.x, z - o.position.z); return d < 1.0 && d <= Math.hypot(fromX - o.position.x, fromZ - o.position.z); }) ||
      this.boxes.some(b => x > b.min.x - RADIUS && x < b.max.x + RADIUS && z > b.min.z - RADIUS && z < b.max.z + RADIUS);
  }
});
AFRAME.registerComponent('walker', {
  init() {
    this.cam = this.el.querySelector('[camera]');
    this.last = null; this.keys = { f: 0, b: 0, l: 0, r: 0 }; this.stick = [0, 0];
    this.dir = new THREE.Vector3();
    document.querySelectorAll('#pad button').forEach(btn => {
      const set = v => e => { e.preventDefault(); this.keys[btn.dataset.dir] = v; };
      btn.addEventListener('pointerdown', set(1));
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => btn.addEventListener(n, set(0)));
    });
    const map = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
    const key = v => e => { if (map[e.code]) { this.keys[map[e.code]] = v; e.preventDefault(); } };
    window.addEventListener('keydown', key(1));
    window.addEventListener('keyup', key(0));
    window.addEventListener('blur', () => { this.keys = { f: 0, b: 0, l: 0, r: 0 }; });
    this.el.addEventListener('thumbstickmoved', e => { this.stick = [e.detail.x, e.detail.y]; });
  },
  teleport(x, z, yaw) {
    const c = this.cam.object3D.position, rig = this.el.object3D.position;
    rig.set(x - c.x, 0, z - c.z);
    const look = this.cam.components['look-controls'];
    if (look && !this.el.sceneEl.is('vr-mode')) { look.yawObject.rotation.y = yaw; look.pitchObject.rotation.x = 0; }
    this.last = { x, z };
  },
  tick(t, dt) {
    const c = this.cam.object3D.position, rig = this.el.object3D.position, k = this.keys;
    const fwd = k.f - k.b - this.stick[1], side = k.r - k.l + this.stick[0];
    if (fwd || side) {
      this.el.sceneEl.camera.getWorldDirection(this.dir);
      this.dir.y = 0; this.dir.normalize();
      const s = 5 * Math.min(dt, 50) / 1000;
      c.x += (this.dir.x * fwd - this.dir.z * side) * s;
      c.z += (this.dir.z * fwd + this.dir.x * side) * s;
    }
    let x = rig.x + c.x, z = rig.z + c.z;
    if (this.last) {
      const col = this.el.sceneEl.systems.collision;
      const steps = Math.max(1, Math.ceil(Math.hypot(x - this.last.x, z - this.last.z) / 0.1));
      const dx = (x - this.last.x) / steps, dz = (z - this.last.z) / steps;
      let px = this.last.x, pz = this.last.z;
      for (let i = 0; i < steps; i++) {
        if (!col.blocked(px + dx, pz, px, pz)) px += dx;
        if (!col.blocked(px, pz + dz, px, pz)) pz += dz;
      }
      c.x += px - x; c.z += pz - z;
      x = px; z = pz;
    }
    this.last = { x, z };
  }
});

/* ---------- Signs, information and interaction ---------- */
/* Signboards: charcoal panel, thin gold frame and spaced lettering. 'hero' is the entrance sign. */
AFRAME.registerComponent('label', {
  schema: { text: { default: '' }, sub: { default: '' }, width: { default: 3 }, hero: { default: false } },
  init() {
    const { text, sub, width, hero } = this.data;
    const c = document.createElement('canvas');
    c.width = 2048; c.height = hero ? 640 : 512;
    const g = c.getContext('2d'), W = c.width, H = c.height;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1d2a30'); bg.addColorStop(1, '#090f12');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const gold = g.createLinearGradient(0, H * 0.2, 0, H * 0.8);
    gold.addColorStop(0, '#fff0c2'); gold.addColorStop(0.5, '#e2bd63'); gold.addColorStop(1, '#b8892f');
    g.strokeStyle = gold; g.lineWidth = 8; g.strokeRect(34, 34, W - 68, H - 68);
    g.fillStyle = gold; g.textAlign = 'center'; g.textBaseline = 'middle';
    const line = (str, y, size, weight, space) => {
      g.font = `${weight} ${size}px "Century Gothic", Futura, "Avenir Next", Montserrat, system-ui, sans-serif`;
      g.letterSpacing = `${space}px`;
      g.fillText(str, W / 2 + space / 2, y, W - 180);
    };
    if (hero) {
      // sun rising over two waves
      g.lineWidth = 9; g.beginPath(); g.arc(W / 2, 170, 70, Math.PI, 0); g.stroke();
      [192, 222].forEach(y => { g.beginPath(); for (let x = -150; x <= 150; x += 5) g.lineTo(W / 2 + x, y + Math.sin(x / 24) * 9); g.stroke(); });
      line(text, 370, 210, 600, 56);
      line(sub, 520, 76, 400, 34);
      [-1, 1].forEach(s => g.fillRect(W / 2 + s * 720 - 130, 516, 260, 5));
    } else if (sub) {
      line(text, H * 0.43, 190, 600, 24);
      line(sub, H * 0.73, 72, 400, 26);
    } else line(text, H / 2, 185, 600, 30);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const h = width * H / W;
    this.el.setObject3D('mesh', new THREE.Mesh(new THREE.PlaneGeometry(width, h),
      new THREE.MeshBasicMaterial({ map: t, toneMapped: false })));
  }
});
AFRAME.registerComponent('hover-glow', {
  init() {
    this.base = this.el.object3D.scale.clone();
    this.el.addEventListener('mouseenter', () => this.el.object3D.scale.copy(this.base).multiplyScalar(1.15));
    this.el.addEventListener('mouseleave', () => this.el.object3D.scale.copy(this.base));
  }
});
/* A facility: an unmarked zone that shows its information when approached, and a menu destination. */
AFRAME.registerComponent('facility', {
  schema: { name: { default: '' }, info: { default: '' }, spot: { type: 'vec3' }, radius: { default: 8 }, hidden: { default: false } },
  init() {
    this.cam = new THREE.Vector3(); this.near = false;
  },
  show() { this.el.sceneEl.emit('show-info', { title: this.data.name, text: this.data.info }); },
  tick() {
    this.el.sceneEl.camera.getWorldPosition(this.cam);
    const p = this.el.object3D.position;
    const near = Math.hypot(this.cam.x - p.x, this.cam.z - p.z) < this.data.radius;
    if (near && !this.near) this.show();
    if (!near && this.near) this.el.sceneEl.emit('hide-info', { title: this.data.name });
    this.near = near;
  }
});
AFRAME.registerComponent('bounce-on-click', {
  init() {
    this.t = 1; this.y = this.el.object3D.position.y;
    this.el.addEventListener('click', () => { this.t = 0; });
  },
  tick(time, dt) {
    if (this.t >= 1) return;
    this.t = Math.min(this.t + dt / 1200, 1);
    this.el.object3D.position.y = this.y + Math.abs(Math.sin(this.t * Math.PI * 3)) * (1 - this.t) * 1.5;
    this.el.object3D.rotation.y += dt / 150;
  }
});

/* ---------- Animation and environment ---------- */
AFRAME.registerComponent('ceiling-fan', {
  init() {
    const hub = make(this.el, { block: 'size: 0.25 0.2 0.25; tex: #333333' });
    this.blades = make(this.el, {});
    [0, 90].forEach(a => make(this.blades, { rotation: `0 ${a} 0`, block: 'size: 1.8 0.04 0.2; tex: wood' }));
  },
  tick(t, dt) { this.blades.object3D.rotation.y += dt / 180; }
});
AFRAME.registerComponent('sway', {
  init() { this.p = Math.random() * 6; },
  tick(t) {
    this.el.object3D.rotation.z = Math.sin(t / 900 + this.p) * 0.07;
    this.el.object3D.rotation.x = Math.sin(t / 1300 + this.p) * 0.04;
  }
});
AFRAME.registerComponent('water', {
  schema: { w: { default: 10 }, d: { default: 7 } },
  init() {
    this.geo = new THREE.PlaneGeometry(this.data.w, this.data.d, 30, 20);
    this.geo.rotateX(-Math.PI / 2);
    material('water');
    this.tex = TEX.water.clone();
    this.tex.needsUpdate = true;
    this.mat = new THREE.MeshStandardMaterial({ map: this.tex, normalMap: MATS.water.normalMap, transparent: true, opacity: 0.88, roughness: 0.04, metalness: 0.3, emissive: '#0a8fb0', emissiveIntensity: 0 });
    this.el.setObject3D('mesh', new THREE.Mesh(this.geo, this.mat));
    this.tex.repeat.set(3, 2);
  },
  tick(time) {
    const t = time / 1000, p = this.geo.attributes.position;
    this.tex.offset.set(t * 0.03, Math.sin(t * 0.5) * 0.05);
    for (let i = 0; i < p.count; i++) p.setY(i, 0.035 * Math.sin(p.getX(i) * 2 + t * 2) * Math.cos(p.getZ(i) * 2.4 + t * 1.5));
    p.needsUpdate = true;
  }
});
AFRAME.registerComponent('fountain', {
  init() {
    material('water');
    this.power = 1; this.shown = 1;
    const flow = (rx, ry) => {
      const map = TEX.water.clone(); map.needsUpdate = true; map.repeat.set(rx, ry);
      const nor = MATS.water.normalMap.clone(); nor.needsUpdate = true; nor.repeat.set(rx, ry);
      return { map, nor };
    };
    const liquid = (f, opacity) => new THREE.MeshStandardMaterial({ color: '#d5f6ff', map: f.map, normalMap: f.nor, transparent: true, opacity, roughness: 0.05, metalness: 0.35, depthWrite: false, side: THREE.DoubleSide, emissive: '#2bb8d6', emissiveIntensity: 0.05 });
    const root = this.el.object3D;
    // Pool surfaces with rings spreading out from where the water lands.
    this.pools = [[2.75, 0.5, 0], [0.82, 1.3, 1]].map(([r, y]) => {
      const geo = new THREE.RingGeometry(0.02, r, 64, 24).rotateX(-Math.PI / 2);
      const f = flow(r, r), mesh = new THREE.Mesh(geo, liquid(f, 0.9));
      mesh.position.y = y; root.add(mesh);
      return { geo, f, mesh };
    });
    this.jets = new THREE.Group(); this.jets.position.y = 1.3; root.add(this.jets);
    this.streamFlow = flow(8, 1); this.sheetFlow = flow(8, 2); this.coreFlow = flow(2, 3);
    const stream = liquid(this.streamFlow, 0.72);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, at = (r, y) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      const curve = new THREE.QuadraticBezierCurve3(at(0.12, 0.35), at(1.15, 2.1), at(2.1, -0.8));
      this.jets.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.035, 8), stream));
    }
    // Central column and the curtain that spills over the upper bowl.
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.13, 1.7, 16, 1, true).translate(0, 0.85, 0), liquid(this.coreFlow, 0.8));
    this.jets.add(core);
    const sheet = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.93, 0.8, 48, 1, true), liquid(this.sheetFlow, 0.55));
    sheet.position.y = 0.9; root.add(sheet);
    // Fine spray.
    const dot = document.createElement('canvas'); dot.width = dot.height = 32;
    const g = dot.getContext('2d'), grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,255,255,0.9)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 32, 32);
    this.n = 420; this.pos = new Float32Array(this.n * 3);
    this.spray = new THREE.BufferGeometry();
    this.spray.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    const pts = new THREE.Points(this.spray, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), size: 0.09, transparent: true, depthWrite: false, opacity: 0.8 }));
    pts.frustumCulled = false; root.add(pts);
    // Invisible hit area: click to raise the jets.
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 2.6, 12), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 1.6; this.el.setObject3D('mesh', hit);
    this.el.addEventListener('click', () => { this.power = this.power === 1 ? 1.5 : 1; });
  },
  tick(time) {
    const t = time / 1000;
    this.shown += (this.power - this.shown) * 0.05;
    this.jets.scale.set(1, this.shown, 1);
    this.streamFlow.map.offset.x = this.streamFlow.nor.offset.x = -t * 1.6;
    this.sheetFlow.map.offset.y = this.sheetFlow.nor.offset.y = t * 0.9;
    this.coreFlow.map.offset.y = this.coreFlow.nor.offset.y = -t * 1.8;
    this.pools.forEach(({ geo, f }, k) => {
      f.map.offset.set(t * 0.03, t * 0.02); f.nor.offset.set(-t * 0.05, t * 0.04);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, 0.022 * Math.sin(Math.hypot(p.getX(i), p.getZ(i)) * (k ? 14 : 9) - t * 6));
      p.needsUpdate = true; geo.computeVertexNormals();
    });
    for (let i = 0; i < this.n; i++) {
      const life = (t * 0.9 + i / this.n) % 1, a = i * 2.39996;
      const splash = i % 3 > 0, r = splash ? 1.95 + life * 0.35 * ((i % 7) / 7 - 0.3) * 2 : life * (0.15 + (i % 5) * 0.07);
      const b = splash ? Math.floor(i % 12) * Math.PI / 6 + Math.sin(i) * 0.08 : a;
      this.pos[i * 3] = Math.cos(b) * r;
      this.pos[i * 3 + 1] = splash ? 0.52 + 4 * life * (1 - life) * 0.25 : 1.3 + (1.7 + 0.9 * life - 2.2 * life * life) * this.shown;
      this.pos[i * 3 + 2] = Math.sin(b) * r;
    }
    this.spray.attributes.position.needsUpdate = true;
  }
});
