/* Basketball court, golf course and children's playground. */
(() => {
  const std = (color, roughness = 0.6, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  function add(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const box = (p, w, h, d, mat, x, y, z, ...r) => add(p, new THREE.BoxGeometry(w, h, d), mat, x, y, z, ...r);
  const tube = (p, r, a, b, mat) => { // round bar between two points
    const va = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(va);
    const m = add(p, new THREE.CylinderGeometry(r, r, d.length(), 10), mat);
    m.position.copy(va).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  };
  function painted(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
  function flat(parent, w, d, map, y, x = 0, z = 0) {
    const m = add(parent, new THREE.PlaneGeometry(w, d), std('#ffffff', 0.92, 0, { map }), x, y, z, -Math.PI / 2);
    m.castShadow = false;
    return m;
  }

  /* 9 m x 17 m court, long side along z. */
  AFRAME.registerComponent('court', {
    init() {
      const root = this.el.object3D, S = 100; // pixels per metre
      flat(root, 9, 17, painted(9 * S, 17 * S, g => {
        g.fillStyle = '#1f6f73'; g.fillRect(0, 0, 900, 1700);
        g.fillStyle = '#c4683f'; g.fillRect(50, 50, 800, 1600);
        g.fillStyle = '#28486e'; g.fillRect(300, 50, 300, 430); g.fillRect(300, 1220, 300, 430);
        g.strokeStyle = '#fff'; g.lineWidth = 9;
        g.strokeRect(50, 50, 800, 1600);
        g.beginPath(); g.moveTo(50, 850); g.lineTo(850, 850); g.stroke();
        g.beginPath(); g.arc(450, 850, 130, 0, Math.PI * 2); g.stroke();
        for (const [y, a, b] of [[50, 0, Math.PI], [1650, Math.PI, Math.PI * 2]]) {
          const s = y < 850 ? 1 : -1;
          g.strokeRect(300, Math.min(y, y + s * 430), 300, 430);
          g.beginPath(); g.arc(450, y + s * 430, 130, a, b); g.stroke();
          g.beginPath(); g.arc(450, y + s * 110, 370, a + 0.12, b - 0.12); g.stroke();
        }
      }), 0.06);
      const steel = std('#1c1d20', 0.35, 0.8), rim = std('#ff6a13', 0.4, 0.4);
      const glass = std('#dff3f7', 0.05, 0.3, { transparent: true, opacity: 0.35 });
      const net = new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true });
      [-1, 1].forEach(s => {
        tube(root, 0.09, [0, 0, s * 8.6], [0, 3.1, s * 8.6], steel);
        tube(root, 0.07, [0, 3.05, s * 8.6], [0, 3.35, s * 7.75], steel);
        box(root, 1.8, 1.05, 0.05, glass, 0, 3.45, s * 7.7);
        [[1.84, 0.05, 0, 3.98], [1.84, 0.05, 0, 2.92], [0.05, 1.1, -0.9, 3.45], [0.05, 1.1, 0.9, 3.45]]
          .forEach(([w, h, x, y]) => box(root, w, h, 0.07, steel, x, y, s * 7.7));
        add(root, new THREE.TorusGeometry(0.24, 0.022, 8, 32), rim, 0, 3.05, s * 7.4, Math.PI / 2);
        add(root, new THREE.CylinderGeometry(0.23, 0.14, 0.4, 14, 3, true), net, 0, 2.84, s * 7.4);
      });
    }
  });

  /* Golf course: painted turf, pond, bunkers, flags and tee boxes. Local metres, 36 wide x 68 long. */
  AFRAME.registerComponent('golf', {
    init() {
      const root = this.el.object3D, S = 28, W = 36, D = 68;
      const px = x => (x + W / 2) * S, pz = z => (z + D / 2) * S;
      let seed = 11;
      const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const holes = [[-9, -25], [9, -6], [-8, 14]], bunkers = [[-3, -23, 2.6, 1.6], [-13, -19, 1.8, 2.4], [13, -10, 2.2, 3], [-13, 10, 2, 2.6], [-2, 17, 2.8, 1.5]];
      flat(root, W, D, painted(W * S, D * S, g => {
        g.fillStyle = '#3f6d2c'; g.fillRect(0, 0, W * S, D * S);
        for (let i = 0; i < 26000; i++) { g.fillStyle = rand() > 0.5 ? '#4b7c33' : '#365f27'; g.fillRect(rand() * W * S, rand() * D * S, 3, 6); }
        const blob = (x, z, rx, rz, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(px(x), pz(z), rx * S, rz * S, 0, 0, Math.PI * 2); g.fill(); };
        // fairways with mown stripes
        g.save(); g.beginPath();
        [[[10, 27], [2, -2], [-9, -25]], [[-10, -8], [2, -14], [9, -6]], [[10, 8], [2, 22], [-8, 14]]].forEach(([a, b, c]) => {
          for (let i = 0; i <= 30; i++) {
            const t = i / 30, x = (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0], z = (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1];
            g.moveTo(px(x) + 4.2 * S, pz(z)); g.arc(px(x), pz(z), 4.2 * S, 0, Math.PI * 2);
          }
        });
        g.clip();
        for (let z = -34, i = 0; z < 34; z += 2, i++) { g.fillStyle = i % 2 ? '#6fa843' : '#629a3a'; g.fillRect(0, pz(z), W * S, 2 * S); }
        g.restore();
        holes.forEach(([x, z]) => { blob(x, z, 5, 4.4, '#76b84a'); blob(x, z, 4, 3.5, '#8fd05c'); });
        bunkers.forEach(([x, z, rx, rz]) => { blob(x, z, rx + 0.25, rz + 0.25, '#c9ae72'); blob(x, z, rx, rz, '#ecd8a6'); });
        blob(7, -23, 7.3, 5.6, '#8f8a6a'); // pond bank
      }), 0.045);

      const water = std('#4fc3d9', 0.04, 0.4, { map: picture('water.jpg', [3, 3]), normalMap: picture('water_n.jpg', [3, 3]) });
      this.map = water.map;
      const pond = add(root, new THREE.CircleGeometry(1, 48), water, 7, 0.07, -23, -Math.PI / 2);
      pond.scale.set(6.8, 5.1, 1); pond.castShadow = false;

      const white = std('#f7f6f3', 0.4), dark = std('#111111', 0.9), red = std('#d02a2a', 0.6, 0, { side: THREE.DoubleSide });
      this.flags = holes.map(([x, z]) => {
        add(root, new THREE.CircleGeometry(0.16, 20), dark, x, 0.075, z, -Math.PI / 2);
        tube(root, 0.025, [x, 0, z], [x, 2.3, z], white);
        const flag = new THREE.Group(); flag.position.set(x, 2.08, z);
        add(flag, new THREE.PlaneGeometry(0.75, 0.42), red, 0.38, 0, 0);
        root.add(flag);
        add(root, new THREE.SphereGeometry(0.07, 12, 8), white, x + 1.1, 0.11, z + 0.8);
        return flag;
      });
      this.flags.forEach(f => f.traverse(m => { m.castShadow = false; }));
      [[10, 27], [-10, -8], [10, 8]].forEach(([x, z]) => {
        box(root, 3.4, 0.08, 2.4, std('#6fae47', 0.95), x, 0.06, z);
        [-1.3, 1.3].forEach(dx => add(root, new THREE.SphereGeometry(0.16, 14, 10), white, x + dx, 0.2, z));
        add(root, new THREE.SphereGeometry(0.07, 12, 8), white, x, 0.17, z - 0.3);
      });
    },
    tick(time) {
      const t = time / 1000;
      this.map.offset.set(t * 0.02, t * 0.012);
      this.flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 2.2 + i) * 0.35; });
    }
  });

  /* Curved stainless-steel grab rails and ladders around the pool. */
  AFRAME.registerComponent('pool-rails', {
    init() {
      const root = this.el.object3D, chrome = std('#e8edf2', 0.12, 1), step = std('#c9ced3', 0.3, 0.9);
      // [x, z, turn]: each rail hoops from the deck over the coping and down into the water
      [[14.5, 9.6, 0], [27.5, 9.6, 0], [14.5, 20.4, Math.PI], [27.5, 20.4, Math.PI], [12.1, 15, Math.PI / 2], [29.9, 15, -Math.PI / 2]]
        .forEach(([x, z, turn]) => {
          const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = turn; root.add(g);
          [-0.32, 0.32].forEach(dx => {
            const curve = new THREE.CatmullRomCurve3([[dx, 0.16, -0.55], [dx, 1.0, -0.5], [dx, 1.32, -0.12], [dx, 1.2, 0.34], [dx, 0.75, 0.55], [dx, 0.3, 0.58]]
              .map(p => new THREE.Vector3(...p)));
            add(g, new THREE.TubeGeometry(curve, 40, 0.035, 10), chrome);
          });
          [0.52, 0.8].forEach(y => box(g, 0.62, 0.04, 0.14, step, 0, y, 0.56));
        });
    }
  });

  /* Playground with a slide tower, swings, see-saw, merry-go-round and sand pit. 11 m x 14 m. */
  AFRAME.registerComponent('playground', {
    init() {
      const root = this.el.object3D;
      const red = std('#e0473c', 0.35), yellow = std('#f4b81f', 0.35), blue = std('#2178c4', 0.35), green = std('#3aa35b', 0.45);
      const steel = std('#c3c8ce', 0.25, 0.9), wood = std('#8a5a36', 0.6), sand = std('#e8d3a0', 1);
      flat(root, 11, 14, painted(550, 700, g => {
        g.fillStyle = '#35606b'; g.fillRect(0, 0, 550, 700);
        [['#e0473c', 120, 140, 90], ['#f4b81f', 420, 250, 70], ['#3aa35b', 170, 500, 110], ['#2178c4', 440, 590, 80]]
          .forEach(([c, x, y, r]) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); });
      }), 0.05);

      // slide tower
      const t = new THREE.Group(); t.position.set(-2.6, 0, -3.8); root.add(t);
      [-0.8, 0.8].forEach(x => [-0.8, 0.8].forEach(z => tube(t, 0.08, [x, 0, z], [x, 2.7, z], blue)));
      box(t, 1.8, 0.12, 1.8, wood, 0, 1.4, 0);
      add(t, new THREE.ConeGeometry(1.5, 0.8, 4), red, 0, 3.05, 0, 0, Math.PI / 4);
      [-0.82, 0.82].forEach(x => box(t, 0.08, 0.55, 1.5, yellow, x, 1.75, 0));
      for (let i = 0; i < 5; i++) box(t, 0.9, 0.07, 0.22, yellow, 0, 0.25 + i * 0.26, -2 + i * 0.25);
      [-0.5, 0.5].forEach(x => tube(t, 0.04, [x, 0, -2.1], [x, 1.5, -0.8], steel));
      const run = [[0.9, 1.45], [1.5, 1.2], [2.6, 0.45], [3.2, 0.3], [3.6, 0.3]];
      for (let i = 0; i < run.length - 1; i++) {
        const [z0, y0] = run[i], [z1, y1] = run[i + 1], len = Math.hypot(z1 - z0, y1 - y0) + 0.05, a = Math.atan2(y0 - y1, z1 - z0);
        box(t, 0.8, 0.06, len, yellow, 0, (y0 + y1) / 2, (z0 + z1) / 2, a);
        [-0.43, 0.43].forEach(x => box(t, 0.07, 0.24, len, red, x, (y0 + y1) / 2 + 0.1, (z0 + z1) / 2, a));
      }
      // swings
      const s = new THREE.Group(); s.position.set(2.4, 0, -3.5); root.add(s);
      [-1.7, 1.7].forEach(x => [-0.8, 0.8].forEach(z => tube(s, 0.07, [x, 0, z], [x, 2.6, 0], red)));
      tube(s, 0.07, [-1.8, 2.6, 0], [1.8, 2.6, 0], blue);
      this.swings = [-0.75, 0.75].map(x => {
        const seat = new THREE.Group(); seat.position.set(x, 2.6, 0); s.add(seat);
        [-0.25, 0.25].forEach(dx => tube(seat, 0.015, [dx, 0, 0], [dx, -2, 0], steel));
        box(seat, 0.6, 0.07, 0.28, yellow, 0, -2.02, 0);
        return seat;
      });
      // see-saw
      add(root, new THREE.CylinderGeometry(0.25, 0.25, 0.6, 20), blue, -2.5, 0.3, 2.6, Math.PI / 2);
      this.saw = new THREE.Group(); this.saw.position.set(-2.5, 0.6, 2.6); root.add(this.saw);
      box(this.saw, 3.6, 0.1, 0.35, green, 0, 0, 0);
      [-1.6, 1.6].forEach(x => { box(this.saw, 0.4, 0.1, 0.4, red, x, 0.09, 0); tube(this.saw, 0.03, [x * 0.82, 0, 0], [x * 0.82, 0.45, 0], steel); });
      // merry-go-round
      this.spin = new THREE.Group(); this.spin.position.set(2.5, 0, 2.2); root.add(this.spin);
      add(this.spin, new THREE.CylinderGeometry(1.3, 1.3, 0.14, 40), red, 0, 0.3, 0);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3, x = Math.cos(a) * 1.15, z = Math.sin(a) * 1.15;
        tube(this.spin, 0.035, [x, 0.3, z], [x, 1.05, z], steel);
        tube(this.spin, 0.035, [x, 1.05, z], [0, 1.15, 0], yellow);
      }
      tube(this.spin, 0.09, [0, 0, 0], [0, 1.2, 0], blue);
      [...this.swings, this.saw, this.spin].forEach(moving => moving.traverse(m => { m.castShadow = false; }));
      // sand pit with a bucket
      box(root, 3.2, 0.1, 2.6, sand, 0.4, 0.09, 5.2);
      [[0, -1.4, 3.5, 0.2], [0, 1.4, 3.5, 0.2], [-1.65, 0, 0.2, 2.6], [1.65, 0, 0.2, 2.6]].forEach(([x, z, w, d]) => box(root, w, 0.3, d, wood, 0.4 + x, 0.15, 5.2 + z));
      add(root, new THREE.CylinderGeometry(0.17, 0.12, 0.28, 16), blue, 1.2, 0.28, 5.4);
      add(root, new THREE.ConeGeometry(0.45, 0.45, 20), sand, -0.4, 0.36, 4.9);
    },
    tick(time) {
      const t = time / 1000;
      this.swings.forEach((s, i) => { s.rotation.x = Math.sin(t * 1.9 + i * 2) * 0.42; });
      this.saw.rotation.z = Math.sin(t * 1.3) * 0.16;
      this.spin.rotation.y = t * 0.5;
    }
  });
})();
