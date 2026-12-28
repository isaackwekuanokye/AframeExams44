/* Horses on the shore, built from smooth shapes and animated in code. */
(() => {
  const UP = new THREE.Vector3(0, 1, 0);
  // Adds a tapered limb between two points, with rounded ends.
  function limb(parent, mat, a, b, ra, rb) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rb, ra, d.length(), 12, 1, true), mat);
    mesh.position.copy(va).addScaledVector(d, 0.5);
    mesh.quaternion.setFromUnitVectors(UP, d.normalize());
    mesh.castShadow = false;
    parent.add(mesh);
    ball(parent, mat, a, ra); ball(parent, mat, b, rb);
  }
  function ball(parent, mat, pos, r, scale) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat);
    m.position.set(...pos);
    if (scale) m.scale.set(...scale);
    m.castShadow = false;
    parent.add(m);
    return m;
  }

  AFRAME.registerComponent('horse', {
    schema: { from: { type: 'vec2' }, to: { type: 'vec2' }, coat: { default: '#6b3a1f' }, graze: { default: false }, heading: { default: 0 } },
    init() {
      const d = this.data, root = this.el.object3D;
      const coat = new THREE.MeshStandardMaterial({ color: d.coat, roughness: 0.65 });
      const hair = new THREE.MeshStandardMaterial({ color: new THREE.Color(d.coat).multiplyScalar(0.3), roughness: 0.9 });
      const hoof = new THREE.MeshStandardMaterial({ color: '#211a15', roughness: 0.5 });

      // Body: chest, barrel and hindquarters.
      ball(root, coat, [0, 1.3, 0], 0.4, [1.7, 1, 0.85]);
      ball(root, coat, [0.48, 1.34, 0], 0.39, [1, 1.05, 0.85]);
      ball(root, coat, [-0.52, 1.37, 0], 0.42, [1, 1, 0.9]);

      this.neck = new THREE.Group();
      this.neck.position.set(0.62, 1.42, 0);
      root.add(this.neck);
      limb(this.neck, coat, [0, 0, 0], [0.45, 0.62, 0], 0.27, 0.14);
      limb(this.neck, coat, [0.45, 0.66, 0], [0.86, 0.38, 0], 0.16, 0.08);
      [-0.08, 0.08].forEach(z => {
        limb(this.neck, coat, [0.45, 0.76, z], [0.42, 0.98, z * 1.3], 0.05, 0.005);
        ball(this.neck, hoof, [0.62, 0.66, z * 1.7], 0.028);
      });
      for (let i = 0; i < 7; i++) {
        const k = i / 6;
        limb(this.neck, hair, [-0.1 + 0.5 * k, 0.22 + 0.6 * k, 0], [-0.3 + 0.5 * k, 0.02 + 0.6 * k, 0.06], 0.075, 0.01);
      }

      this.tail = new THREE.Group();
      this.tail.position.set(-0.9, 1.52, 0);
      root.add(this.tail);
      limb(this.tail, hair, [0, 0, 0], [-0.28, -0.3, 0], 0.07, 0.13);
      limb(this.tail, hair, [-0.28, -0.3, 0], [-0.33, -0.95, 0], 0.13, 0.02);

      // Legs: front pair then back pair, each with a knee.
      this.legs = [[0.55, 0.2, 0], [0.55, -0.2, 0.5], [-0.62, 0.22, 0.75], [-0.62, -0.22, 0.25]].map(([x, z, phase]) => {
        const hip = new THREE.Group(), knee = new THREE.Group();
        hip.position.set(x, 1.2, z); knee.position.set(0, -0.58, 0);
        root.add(hip); hip.add(knee);
        limb(hip, coat, [0, 0, 0], [0, -0.58, 0], 0.15, 0.07);
        limb(knee, coat, [0, 0, 0], [0, -0.52, 0], 0.065, 0.048);
        limb(knee, hoof, [0.01, -0.52, 0], [0.03, -0.61, 0], 0.065, 0.085);
        return { hip, knee, phase, front: x > 0 };
      });

      // A soft shadow that travels with the horse.
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'), fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      fade.addColorStop(0, 'rgba(0,0,0,0.45)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = fade; g.fillRect(0, 0, 64, 64);
      const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.2).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
      blob.position.y = 0.035;
      root.add(blob);

      // Invisible box so the horse can be clicked.
      const hit = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 0.9), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 1.2;
      this.el.setObject3D('mesh', hit);
      this.el.classList.add('click');
      this.toss = 0;
      this.el.addEventListener('click', () => { this.toss = 1; });

      this.length = Math.hypot(d.to.x - d.from.x, d.to.y - d.from.y);
      this.dist = Math.random() * this.length; this.dir = 1; this.seed = Math.random() * 10;
      this.yaw = d.graze ? THREE.MathUtils.degToRad(d.heading) : Math.atan2(-(d.to.y - d.from.y), d.to.x - d.from.x);
      root.position.set(d.from.x, 0, d.from.y);
      root.rotation.y = this.yaw;
    },
    tick(time, dt) {
      const d = this.data, root = this.el.object3D, t = time / 1000 + this.seed;
      const step = Math.min(dt, 50) / 1000;
      let turning = false;
      if (!d.graze && this.length > 0) {
        const heading = Math.atan2(-(d.to.y - d.from.y) * this.dir, (d.to.x - d.from.x) * this.dir);
        const diff = Math.atan2(Math.sin(heading - this.yaw), Math.cos(heading - this.yaw));
        turning = Math.abs(diff) > 0.05;
        this.yaw += Math.max(-step, Math.min(step, diff));
        root.rotation.y = this.yaw;
        if (!turning) {
          this.dist += step * 1.1 * this.dir;
          if (this.dist >= this.length || this.dist <= 0) { this.dist = Math.max(0, Math.min(this.length, this.dist)); this.dir *= -1; }
          const k = this.dist / this.length;
          root.position.x = d.from.x + (d.to.x - d.from.x) * k;
          root.position.z = d.from.y + (d.to.y - d.from.y) * k;
        }
      }
      const walking = !d.graze;
      this.legs.forEach(leg => {
        const a = (t * 0.8 + leg.phase) * Math.PI * 2;
        leg.hip.rotation.z = walking ? Math.sin(a) * 0.36 : 0;
        const bend = walking ? Math.max(0, Math.cos(a)) * 0.8 : 0;
        leg.knee.rotation.z = leg.front ? -bend : bend * 0.7;
      });
      this.toss = Math.max(0, this.toss - step * 0.6);
      const head = d.graze ? -1.75 + Math.sin(t * 0.5) * 0.12 : Math.sin(t * 5) * 0.05;
      this.neck.rotation.z = head + Math.sin(this.toss * Math.PI) * (d.graze ? 2 : 0.45);
      this.tail.rotation.x = Math.sin(t * 1.7) * 0.25;
    }
  });

  /* One warm light that moves to whichever suite the visitor is in. */
  AFRAME.registerComponent('suite-light', {
    init() {
      this.light = new THREE.PointLight('#ffd6a0', 0, 9, 1);
      this.el.object3D.add(this.light);
      this.cam = new THREE.Vector3();
    },
    tick() {
      this.el.sceneEl.camera.getWorldPosition(this.cam);
      const z = [-4, 6, 16].reduce((a, b) => (Math.abs(b - this.cam.z) < Math.abs(a - this.cam.z) ? b : a));
      this.light.position.set(-22, 2.8, z);
      this.light.intensity = this.cam.x < -14 ? 1.5 - 0.9 * this.el.sceneEl.components['day-night'].n : 0;
    }
  });
})();
