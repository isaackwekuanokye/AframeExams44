/* TV screens, entrance gate, swim rings, safety signs, pool markings and lights, fence bulbs and birds. */
(() => {
  const std = (color, roughness = 0.6, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const texture = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  function add(parent, geo, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); parent.add(m);
    return m;
  }

  /* One "resort channel" shared by every television. */
  let channel;
  function makeChannel() {
    const c = canvas(640, 360), g = c.getContext('2d'), tex = texture(c);
    const slides = [['Welcome to Jeddike', 'Beach Resort'], ['Dive in', 'Our pool is waiting for you'], ['Stay active', 'Gym · Basketball · Golf'], ['Taste the coast', 'The Coral Kitchen']];
    const skies = [['#ff9a5a', '#ffd99a'], ['#2a9fd6', '#bfeaf7'], ['#5a4fb0', '#f3a6b8'], ['#0f6b73', '#9fe0cf']];
    function draw(t) {
      const i = Math.floor(t / 6) % slides.length;
      const sky = g.createLinearGradient(0, 0, 0, 250);
      sky.addColorStop(0, skies[i][0]); sky.addColorStop(1, skies[i][1]);
      g.fillStyle = sky; g.fillRect(0, 0, 640, 360);
      g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(500, 175 + Math.sin(t / 4) * 14, 46, 0, Math.PI * 2); g.fill();
      ['#1b7fa6', '#136387', '#0b4762'].forEach((colour, k) => {
        g.fillStyle = colour; g.beginPath(); g.moveTo(0, 360);
        for (let x = 0; x <= 640; x += 16) g.lineTo(x, 232 + k * 34 + Math.sin(x / 45 + t * (1.4 + k * 0.4) + k) * 8);
        g.lineTo(640, 360); g.fill();
      });
      g.fillStyle = '#fff'; g.textAlign = 'left';
      g.font = '700 52px system-ui, sans-serif'; g.fillText(slides[i][0], 36, 86);
      g.font = '400 30px system-ui, sans-serif'; g.fillText(slides[i][1], 36, 130);
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 326, 640, 34);
      g.fillStyle = '#ffd76a'; g.font = '600 20px system-ui, sans-serif';
      g.fillText('JEDDIKE TV   •   Enjoy your stay   •   Swim safely', 640 - (t * 70) % 1200, 350);
      tex.needsUpdate = true;
    }
    draw(0);
    let last = 0;
    const material = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    return { material, tick(t) { if (t - last > 0.12) { last = t; draw(t); } } };
  }
  AFRAME.registerComponent('tv', {
    schema: { w: { default: 2 }, h: { default: 1.12 }, frame: { default: false } },
    init() {
      channel = channel || makeChannel();
      const { w, h, frame } = this.data, group = new THREE.Group();
      add(group, new THREE.PlaneGeometry(w, h), channel.material, 0, 0, 0.002);
      if (frame) add(group, new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.05), std('#111316', 0.25, 0.7), 0, 0, -0.027);
      this.el.setObject3D('mesh', group);
    },
    tick(time) { channel.tick(time / 1000); }
  });

  /* Black steel entrance gate that swings open as visitors approach. */
  AFRAME.registerComponent('entrance-gate', {
    init() {
      const steel = std('#17191d', 0.3, 0.85), gold = std('#d4af37', 0.25, 1), led = std('#fff1d6', 0.6, 0, { emissive: '#ffbf73', emissiveIntensity: 1.2 });
      this.cam = new THREE.Vector3(); this.open = 0;
      this.leaves = [-1, 1].map(side => {
        const hinge = new THREE.Group(); hinge.position.set(side * 4.05, 0, 0); this.el.object3D.add(hinge);
        const bar = (w, h, d, mat, x, y) => add(hinge, new THREE.BoxGeometry(w, h, d), mat, -side * x, y, 0);
        [0.25, 1.0, 2.55].forEach(y => bar(3.98, 0.1, 0.09, steel, 2.0, y));
        [0.06, 3.96].forEach(x => bar(0.12, 2.6, 0.11, steel, x, 1.4));
        for (let i = 1; i < 16; i++) { bar(0.045, 2.35, 0.045, steel, i * 0.247, 1.4); bar(0.085, 0.12, 0.085, gold, i * 0.247, 2.65); }
        bar(3.8, 0.035, 0.11, led, 2.0, 2.55);
        add(hinge, new THREE.TorusGeometry(0.42, 0.035, 10, 40), gold, -side * 3.93, 1.75, 0);
        return { hinge, side };
      });
    },
    tick(time, dt) {
      this.el.sceneEl.camera.getWorldPosition(this.cam);
      const p = this.el.object3D.position;
      const near = Math.hypot(this.cam.x - p.x, this.cam.z - p.z) < 6.5;
      this.open = Math.max(0, Math.min(1, this.open + (near ? 1 : -1) * Math.min(dt, 50) / 700));
      this.leaves.forEach(({ hinge, side }) => { hinge.rotation.y = -side * this.open * 1.55; });
    }
  });

  /* Yellow warning board on two posts. */
  let cautionMat;
  AFRAME.registerComponent('caution', {
    init() {
      if (!cautionMat) {
        const c = canvas(1024, 720), g = c.getContext('2d');
        g.fillStyle = '#ffd21f'; g.fillRect(0, 0, 1024, 720);
        g.strokeStyle = '#111'; g.lineWidth = 26; g.strokeRect(28, 28, 968, 664);
        g.fillStyle = '#111'; g.beginPath(); g.moveTo(512, 66); g.lineTo(642, 280); g.lineTo(382, 280); g.closePath(); g.fill();
        g.fillStyle = '#ffd21f'; g.textAlign = 'center'; g.font = '900 130px system-ui, sans-serif'; g.fillText('!', 512, 252);
        g.fillStyle = '#111';
        g.font = '900 120px system-ui, sans-serif'; g.fillText('CAUTION', 512, 420);
        g.font = '700 64px system-ui, sans-serif'; g.fillText('SWIM IN THE SEA', 512, 540); g.fillText('AT YOUR OWN RISK', 512, 626);
        cautionMat = new THREE.MeshBasicMaterial({ map: texture(c) });
      }
      const group = new THREE.Group(), steel = std('#c9ced3', 0.3, 0.9);
      add(group, new THREE.BoxGeometry(1.9, 1.34, 0.06), steel, 0, 1.75, 0);
      add(group, new THREE.PlaneGeometry(1.82, 1.28), cautionMat, 0, 1.75, 0.035);
      [-0.7, 0.7].forEach(x => add(group, new THREE.CylinderGeometry(0.05, 0.05, 1.2, 10), steel, x, 0.6, 0));
      this.el.setObject3D('mesh', group);
    }
  });

  /* Depth figures set into the deck tiles, shallow (west) to deep (east). */
  AFRAME.registerComponent('depth-marks', {
    init() {
      const root = this.el.object3D;
      const mark = (text, x, z, turn, w = 1.5) => {
        const c = canvas(Math.round(w * 256), 160), g = c.getContext('2d');
        g.fillStyle = '#0d4f66'; g.fillRect(0, 0, c.width, c.height);
        g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(10, 10, c.width - 20, c.height - 20);
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 82px system-ui, sans-serif';
        g.fillText(text, c.width / 2, 84, c.width - 36);
        const m = add(root, new THREE.PlaneGeometry(w, 0.62), std('#ffffff', 0.35, 0, { map: texture(c) }), x, 0.172, z);
        m.rotation.set(-Math.PI / 2, 0, turn);
      };
      [['3 FT', 14], ['4 FT', 17.6], ['5 FT', 21], ['6 FT', 24.4], ['7 FT', 28]].forEach(([t, x]) => {
        mark(t, x, 8.9, Math.PI); mark(t, x, 21, 0);
      });
      mark('NO DIVING 3 FT', 11.2, 15, -Math.PI / 2, 3);
      mark('DEEP END 7 FT', 30.9, 15, Math.PI / 2, 3);
    }
  });

  /* Underwater lamps with a soft glow, brighter after dark. */
  AFRAME.registerComponent('pool-lights', {
    init() {
      const root = this.el.object3D;
      const c = canvas(128, 128), g = c.getContext('2d');
      const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.25, 'rgba(120,240,255,0.7)'); grad.addColorStop(1, 'rgba(0,160,255,0)');
      g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
      this.halo = new THREE.MeshBasicMaterial({ map: texture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.4 });
      const lens = new THREE.MeshBasicMaterial({ color: '#f2feff' });
      const spots = [[12.95, 15], [29.05, 15]];
      [14, 17.5, 21, 24.5, 28].forEach(x => spots.push([x, 10.45], [x, 19.55]));
      spots.forEach(([x, z]) => {
        const halo = add(root, new THREE.PlaneGeometry(2.2, 2.2), this.halo, x, 0.5, z);
        halo.rotation.x = -Math.PI / 2; halo.renderOrder = 2;
        add(root, new THREE.CircleGeometry(0.11, 20), lens, x, 0.502, z).rotation.x = -Math.PI / 2;
      });
      this.lamps = [16.5, 25.5].map(x => {
        const light = new THREE.PointLight('#35d8ff', 0, 12, 1.2);
        light.position.set(x, 1.1, 15); root.add(light);
        return light;
      });
    },
    tick() {
      const n = this.el.sceneEl.components['day-night'].n;
      this.halo.opacity = 0.4 + n * 0.55;
      this.lamps.forEach(l => { l.intensity = n * 4; });
    }
  });

  /* Modern globe bulb for the top of the fence. */
  AFRAME.registerComponent('bulb', {
    init() {
      const group = new THREE.Group();
      add(group, new THREE.CylinderGeometry(0.07, 0.13, 0.16, 16), material('#1c1d20'), 0, 0.08, 0);
      add(group, new THREE.SphereGeometry(0.15, 18, 12), std('#fff2d7', 0.4, 0, { emissive: '#ffd27a', emissiveIntensity: 0.9 }), 0, 0.3, 0);
      add(group, new THREE.TorusGeometry(0.19, 0.014, 8, 28), material('#1c1d20'), 0, 0.3, 0).rotation.x = Math.PI / 2;
      add(group, new THREE.CylinderGeometry(0.06, 0.02, 0.08, 16), material('#d4af37'), 0, 0.48, 0);
      this.el.setObject3D('mesh', group);
    }
  });

  /* A jetski parked on the water. */
  AFRAME.registerComponent('jetski', {
    schema: { paint: { default: '#e02b20' } },
    init() {
      const d = this.data, ski = this.ski = new THREE.Group();
      const paint = std(d.paint, 0.25, 0.2, { emissive: d.paint, emissiveIntensity: 0.15 });
      const white = std('#f4f6f8', 0.3, 0.1), black = std('#15171a', 0.6);
      const hull = (w, len, depth, mat, y) => {
        const s = new THREE.Shape();
        s.moveTo(-w / 2, -len / 2); s.lineTo(w / 2, -len / 2); s.quadraticCurveTo(w * 0.56, len * 0.18, 0, len / 2); s.quadraticCurveTo(-w * 0.56, len * 0.18, -w / 2, -len / 2);
        const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 16 });
        add(ski, g.rotateX(Math.PI / 2).translate(0, y + depth, 0), mat);
      };
      const part = (w, h, l, mat, x, y, z, tilt = 0) => { add(ski, new THREE.BoxGeometry(w, h, l), mat, x, y, z).rotation.x = tilt; };
      hull(1.05, 2.7, 0.24, white, -0.08);
      hull(0.95, 2.55, 0.2, paint, 0.18);
      part(0.34, 0.24, 1.15, black, 0, 0.55, -0.4);             // seat
      part(0.5, 0.34, 0.6, paint, 0, 0.55, 0.45, 0.35);         // steering cowl
      part(0.07, 0.3, 0.07, black, 0, 0.84, 0.36, -0.35);       // column
      part(0.66, 0.05, 0.05, black, 0, 0.98, 0.31);             // handlebar
      part(0.3, 0.16, 0.02, std('#9fd4e8', 0.1, 0.6), 0, 0.8, 0.66, -0.6);
      ski.scale.setScalar(1.15);
      ski.position.y = -0.45;
      this.el.object3D.add(ski);
    }
  });

  /* Ships and yachts anchored far out: kind is cargo, cruise, yacht or sail. Length is in metres. */
  AFRAME.registerComponent('ship', {
    schema: { kind: { default: 'yacht' }, len: { default: 20 } },
    init() {
      const { kind, len } = this.data, L = len, g = new THREE.Group();
      const paint = (c, extra) => std(c, 0.45, 0.15, extra);
      const white = paint('#f7f8fa', { emissive: '#555a60', emissiveIntensity: 0.35 }), glass = paint('#15293f'), lit = std('#ffe2a0', 0.5, 0, { emissive: '#ffc860', emissiveIntensity: 1 });
      const box = (w, h, l, mat, x, y, z) => add(g, new THREE.BoxGeometry(w, h, l), mat, x, y, z);
      const hull = (w, l, h, mat, y) => {                        // pointed bow towards +z
        const s = new THREE.Shape();
        s.moveTo(-w / 2, -l / 2); s.lineTo(w / 2, -l / 2); s.lineTo(w / 2, l * 0.22); s.quadraticCurveTo(w * 0.4, l * 0.4, 0, l / 2); s.quadraticCurveTo(-w * 0.4, l * 0.4, -w / 2, l * 0.22);
        add(g, new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, y + h, 0), mat);
      };
      const cabin = (w, h, l, y, z) => {                         // a white deck with a band of windows
        box(w, h, l, white, 0, y + h / 2, z);
        box(w + 0.06, h * 0.34, l * 0.9, glass, 0, y + h * 0.58, z);
        for (let k = -3; k <= 3; k++) box(w + 0.1, h * 0.16, l * 0.04, lit, 0, y + h * 0.58, z + k * l * 0.12);
      };
      if (kind === 'cargo') {
        const w = L * 0.17;
        hull(w, L, L * 0.035, paint('#8c2a22'), 0); hull(w, L, L * 0.05, paint('#1d242c'), L * 0.035);
        const colours = ['#c8402f', '#2f6fb0', '#e0a92e', '#3f8f5a', '#d9d9d4', '#7a4f9a'].map(c => paint(c));
        for (let i = 0; i < 6; i++) for (let j = -1; j <= 1; j++) for (let k = 0; k < 1 + (i * 3 + j + 4) % 3; k++)
          box(w * 0.28, L * 0.032, L * 0.095, colours[(i + j * 2 + k * 3 + 12) % 6], j * w * 0.3, L * 0.101 + k * L * 0.033, L * (-0.2 + i * 0.102));
        cabin(w * 0.8, L * 0.06, L * 0.1, L * 0.085, -L * 0.37); cabin(w * 0.9, L * 0.035, L * 0.07, L * 0.145, -L * 0.37);
        box(L * 0.035, L * 0.07, L * 0.035, paint('#c8402f'), 0, L * 0.215, -L * 0.4);
      } else if (kind === 'cruise') {
        const w = L * 0.16;
        hull(w, L, L * 0.02, paint('#14345e'), 0); hull(w, L, L * 0.065, white, L * 0.02);
        [[0.92, 0.7, -0.04], [0.88, 0.62, -0.06], [0.82, 0.54, -0.08], [0.7, 0.42, -0.09]].forEach(([a, b, z], i) => cabin(w * a, L * 0.028, L * b, L * (0.085 + i * 0.028), L * z));
        for (const z of [-0.16, -0.02]) { box(w * 0.3, L * 0.06, L * 0.055, paint('#e0672b'), 0, L * 0.227, L * z); box(w * 0.32, L * 0.014, L * 0.057, glass, 0, L * 0.26, L * z); }
      } else if (kind === 'yacht') {
        const w = L * 0.24;
        hull(w, L, L * 0.035, paint('#16263d'), 0); hull(w * 1.02, L, L * 0.06, white, L * 0.035);
        cabin(w * 0.8, L * 0.07, L * 0.52, L * 0.095, -L * 0.1); cabin(w * 0.62, L * 0.055, L * 0.3, L * 0.165, -L * 0.14);
        box(w * 0.55, L * 0.012, L * 0.2, white, 0, L * 0.255, -L * 0.17);
        for (const x of [-1, 1]) box(L * 0.01, L * 0.04, L * 0.01, white, x * w * 0.24, L * 0.235, -L * 0.2);
        box(L * 0.008, L * 0.12, L * 0.008, white, 0, L * 0.32, -L * 0.18);
      } else {                                                   // sailing yacht
        hull(L * 0.24, L, L * 0.08, white, 0); box(L * 0.14, L * 0.045, L * 0.3, white, 0, L * 0.1, -L * 0.08);
        box(L * 0.014, L * 1.15, L * 0.014, paint('#c9ced4'), 0, L * 0.65, L * 0.05);
        const sail = std('#ffffff', 0.8, 0, { side: THREE.DoubleSide, emissive: '#777c84', emissiveIntensity: 0.3 });
        for (const [a, b, c] of [[[0.04, 0.17], [-0.42, 0.17], [0.04, 1.2]], [[0.07, 0.13], [0.5, 0.11], [0.07, 1.05]]]) {
          const s = new THREE.BufferGeometry().setFromPoints([a, b, c].map(([z, y]) => new THREE.Vector3(0, y * L, z * L)));
          s.computeVertexNormals(); add(g, s, sail);
        }
      }
      g.position.y = -0.5;
      this.el.object3D.add(g);
    }
  });

  /* A round foam swim ring that bobs on the water; click it to make it hop. */
  AFRAME.registerComponent('swim-ring', {
    schema: { seed: { default: 0 } },
    init() {
      const foam = std('#ff7a00', 0.6, 0, { emissive: '#7a2e00', emissiveIntensity: 0.35 });
      const group = new THREE.Group();
      add(group, new THREE.TorusGeometry(0.5, 0.17, 18, 48), foam).rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) {                 // white grip bands
        const band = add(group, new THREE.TorusGeometry(0.175, 0.022, 8, 28), std('#ffffff', 0.5), Math.cos(i * Math.PI / 2) * 0.5, 0, Math.sin(i * Math.PI / 2) * 0.5);
        band.rotation.y = -i * Math.PI / 2;
      }
      group.scale.setScalar(1.4);
      this.el.setObject3D('mesh', group);
    },
    tick(time) {
      const t = time / 1000 + this.data.seed, m = this.el.getObject3D('mesh');
      m.position.y = Math.sin(t * 1.6) * 0.025;
      m.rotation.set(Math.sin(t * 1.1) * 0.04, t * 0.15, Math.cos(t * 1.3) * 0.04);
    }
  });

  /* A flock of white egrets that feeds in the grass by day and flutters off if you come close. */
  AFRAME.registerComponent('birds', {
    schema: { n: { default: 6 } },
    init() {
      const round = new THREE.SphereGeometry(1, 16, 10), cone = new THREE.ConeGeometry(1, 1, 8);
      const white = std('#fbfbf6', 0.75, 0, { emissive: '#777770', emissiveIntensity: 0.35, side: THREE.DoubleSide });
      const bill = std('#f2b21d', 0.45), leg = std('#1b1b1b', 0.6), eye = std('#101010', 0.3);
      const wingGeo = new THREE.SphereGeometry(1, 14, 6).scale(0.13, 0.014, 0.27).translate(-0.02, 0, 0.23);
      const neckGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        [[0, 0, 0], [0.1, 0.05, 0], [0.11, 0.15, 0], [0.1, 0.23, 0], [0.15, 0.28, 0]].map(v => new THREE.Vector3(...v))), 24, 0.024, 8);
      this.cam = new THREE.Vector3();
      const spot = () => [(Math.random() - 0.5) * 3.6, (Math.random() - 0.5) * 3.6];
      this.birds = Array.from({ length: this.data.n }, () => {
        const bird = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
        body.position.y = 0.38; bird.add(body);
        add(body, round, white).scale.set(0.19, 0.105, 0.09);
        add(body, cone, white, -0.23, -0.01, 0).scale.set(0.055, 0.17, 0.035);      // tail
        body.children[1].rotation.z = Math.PI / 2 + 0.15;
        head.position.set(0.13, 0.02, 0); body.add(head);                             // neck and head peck together
        add(head, neckGeo, white);
        add(head, round, white, 0.17, 0.285, 0).scale.set(0.05, 0.037, 0.035);
        const tip = add(head, cone, bill, 0.265, 0.272, 0); tip.scale.set(0.015, 0.15, 0.015); tip.rotation.z = -Math.PI / 2 - 0.12;
        [-1, 1].forEach(side => add(head, round, eye, 0.19, 0.295, side * 0.031).scale.setScalar(0.008));
        const wings = [-1, 1].map(side => {
          const w = new THREE.Mesh(wingGeo, white); w.position.set(0, 0.04, side * 0.06); w.scale.z = side; body.add(w);
          return w;
        });
        [-0.04, 0.04].forEach(z => {                                                  // long black legs and toes
          add(bird, new THREE.CylinderGeometry(0.009, 0.009, 0.32, 6), leg, -0.01, 0.16, z);
          add(bird, new THREE.BoxGeometry(0.09, 0.012, 0.014), leg, 0.025, 0.008, z);
        });
        const [x, z] = spot();
        bird.position.set(x, 0, z); bird.rotation.y = Math.random() * 6.3;
        this.el.object3D.add(bird);
        return { bird, head, body, wings, seed: Math.random() * 9, from: [x, z], to: [x, z], t: 1, speed: 1, high: 0 };
      });
      this.spot = spot;
    },
    tick(time, dt) {
      const root = this.el.object3D;
      root.visible = this.el.sceneEl.components['day-night'].n < 0.45;
      if (!root.visible) return;
      this.el.sceneEl.camera.getWorldPosition(this.cam);
      const t = time / 1000, step = Math.min(dt, 50) / 1000;
      this.birds.forEach(b => {
        if (b.t >= 1) {
          const scared = Math.hypot(this.cam.x - root.position.x - b.bird.position.x, this.cam.z - root.position.z - b.bird.position.z) < 2.8;
          if (scared || Math.random() < step * 0.25) {
            b.from = [b.bird.position.x, b.bird.position.z]; b.to = this.spot(); b.t = 0;
            b.high = scared ? 2.2 : 0.12; b.speed = scared ? 0.55 : 1.8;
            b.bird.rotation.y = Math.atan2(-(b.to[1] - b.from[1]), b.to[0] - b.from[0]);
          }
        } else {
          b.t = Math.min(1, b.t + step * b.speed);
          b.bird.position.set(b.from[0] + (b.to[0] - b.from[0]) * b.t, Math.sin(b.t * Math.PI) * b.high, b.from[1] + (b.to[1] - b.from[1]) * b.t);
        }
        const flying = b.t < 1 && b.high > 1;
        b.wings.forEach((w, i) => { w.scale.setComponent(2, (i ? 1 : -1) * (flying ? 1 : 0.22)); w.position.z = (i ? 1 : -1) * 0.075; w.rotation.x = flying ? (i ? -1 : 1) * Math.sin(t * 13 + b.seed) * 0.8 : (i ? 1.2 : -1.2); });
        const peck = !flying && Math.sin(t * 1.1 + b.seed) > 0.1 ? 0.75 + 0.25 * Math.abs(Math.sin(t * 7 + b.seed)) : 0;
        b.head.rotation.z = -peck * 1.75;
        b.body.rotation.z = -peck * 0.35;
      });
    }
  });
})();
