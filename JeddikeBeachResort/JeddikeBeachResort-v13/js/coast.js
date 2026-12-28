/* The seaside: sky and daylight, ocean, beach, palms and planting. */
function picture(name, repeat) {
  const t = new THREE.TextureLoader().load(`assets/textures/${name}`);
  t.colorSpace = name.includes('_n') ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (repeat) t.repeat.set(...repeat);
  return t;
}

/* Sky with sun, moving clouds and stars. It also drives all lighting and the reflections. */
AFRAME.registerComponent('day-night', {
  init() {
    this.n = 0; this.target = 0; this.baked = -1;
    this.sunDir = new THREE.Vector3(0.75, 0.55, 0.35).normalize();
    this.uniforms = { night: { value: 0 }, time: { value: 0 }, sunDir: { value: this.sunDir } };
    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: `varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float night; uniform float time; uniform vec3 sunDir; varying vec3 dir;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
        void main() {
          vec3 d = normalize(dir); float up = max(d.y, 0.0);
          vec3 col = mix(vec3(0.55, 0.72, 0.86), vec3(0.055, 0.22, 0.60), pow(up, 0.55));
          float s = max(dot(d, sunDir), 0.0);
          col += vec3(1.0, 0.82, 0.55) * (pow(s, 900.0) * 8.0 + pow(s, 12.0) * 0.18);
          vec2 p = d.xz / (up + 0.12) * 1.6 + vec2(time * 0.07, time * 0.025);
          vec2 q = p + vec2(time * 0.025, 0.0);
          float c = noise(p) * 0.55 + noise(q * 2.3) * 0.28 + noise(p * 5.1) * 0.12 + noise(p * 11.0) * 0.05;
          float cloud = smoothstep(0.50, 0.80, c) * smoothstep(0.02, 0.2, up);
          col = mix(col, vec3(0.92, 0.93, 0.95), cloud * 0.85);
          vec3 dark = mix(vec3(0.025, 0.045, 0.09), vec3(0.001, 0.003, 0.015), pow(up, 0.5));
          dark += vec3(step(0.997, hash(floor(d.xz / (up + 0.3) * 260.0))) * up) * (1.0 - cloud);
          dark += vec3(0.7, 0.75, 0.9) * (pow(s, 2500.0) * 2.0 + pow(s, 40.0) * 0.06) + cloud * 0.015;
          gl_FragColor = vec4(mix(col, dark, night), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), this.material);
    dome.frustumCulled = false;
    this.el.object3D.add(dome);
    this.envScene = new THREE.Scene();
    this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), this.material));
    this.el.object3D.fog = this.fog = new THREE.Fog('#c5dbe8', 90, 520);
    this.el.addEventListener('toggle-night', () => { this.target = this.target ? 0 : 1; });
    this.el.addEventListener('resort-ready', () => { this.baked = -1; });
  },
  // Turns the sky into an environment map, so water, glass and floors reflect it.
  reflect() {
    if (!this.el.renderer) return;
    this.pmrem = this.pmrem || new THREE.PMREMGenerator(this.el.renderer);
    const old = this.env;
    this.env = this.pmrem.fromScene(this.envScene, 0.02);
    this.el.object3D.environment = this.env.texture;
    if (old) old.dispose();
  },
  tick(t, dt) {
    this.uniforms.time.value = t / 1000;
    const step = Math.min(dt / 1500, 1);
    this.n += Math.max(-step, Math.min(step, this.target - this.n));
    if (this.n === this.baked) return;
    const n = this.n;
    this.uniforms.night.value = n;
    this.fog.color.set('#c5dbe8').lerp(new THREE.Color('#0a1226'), n);
    const set = (id, day, night, col) => {
      const l = document.querySelector(id).getObject3D('light');
      if (l) { l.intensity = day + (night - day) * n; l.color.set(col[0]).lerp(new THREE.Color(col[1]), n); }
    };
    set('#sun', 2.7, 0.35, ['#ffe4bd', '#8fa8ff']);
    set('#hemi', 0.55, 0.3, ['#cfe6ff', '#33447a']);
    document.querySelectorAll('.lamp-light').forEach(el => { const l = el.getObject3D('light'); if (l) l.intensity = n * 6; });
    material('#fff2c4').emissive.set('#ffc766');
    material('#fff2c4').emissiveIntensity = n * 1.5;
    material('#fff1d6').emissiveIntensity = 0.9 + n * 0.5;
    material('#8fe9ff').emissiveIntensity = 0.6 + n * 1.2;
    material('#f8f7f4').emissiveIntensity = 0.3 - n * 0.26;
    const water = document.querySelector('[water]').components.water;
    if (water) water.mat.emissiveIntensity = n * 0.5;
    if (n === this.target) { this.reflect(); this.baked = n; }
  }
});

AFRAME.registerComponent('sea', {
  init() {
    this.waves = picture('water_n.jpg', [90, 90]);
    const geo = new THREE.PlaneGeometry(1200, 1200, 1, 1).rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: '#0b5566', normalMap: this.waves, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.12, metalness: 0.35 });
    const sea = new THREE.Mesh(geo, mat);
    sea.position.y = -0.45;
    this.el.object3D.add(sea);
    // Foam rolling in along the two shores.
    this.foam = [[41.9, -8, 76, Math.PI / 2], [-30, -45.9, 145, 0], [7.9, 50, 36, Math.PI / 2], [25, 31.9, 34, 0]].map(([x, z, len, turn], i) => {
      const map = picture('foam.png', [len / 9, 1]);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 2.4).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
      m.position.set(x, -0.42, z); m.rotation.y = turn;
      this.el.object3D.add(m);
      return { m, map, x, z, i };
    });
  },
  tick(time) {
    const t = time / 1000;
    this.waves.offset.set(t * 0.035, t * 0.022);
    const night = this.el.sceneEl.components['day-night'].n;
    this.foam.forEach(f => {
      const push = Math.sin(t * 0.9 + f.i * 2) * 0.7;
      if (f.i === 0 || f.i === 2) f.m.position.x = f.x + push; else f.m.position.z = f.z + (f.i === 1 ? -push : push);
      f.map.offset.x = t * 0.02;
      f.m.material.opacity = 0.75 - push * 0.3;
      f.m.material.color.setScalar(1 - night * 0.8);
    });
  }
});

/* Sand that slopes down into the sea, with rocks and planting. */
AFRAME.registerComponent('beach', {
  init() {
    const g = new THREE.PlaneGeometry(170, 120, 170, 120).rotateX(-Math.PI / 2).translate(-35, 0, 8);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const out = Math.max(x - 40, -44 - z, -92 - x, Math.min(x - 6, z - 30), 0); // the last term is the cove by the entrance
      p.setY(i, -0.02 - Math.min(out * 0.24, 1.6));
      uv.setXY(i, x / 5, z / 5);
    }
    g.computeVertexNormals();
    const sand = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: picture('sand.jpg'), normalMap: picture('sand_n.jpg'), roughness: 1 }));
    sand.receiveShadow = true;
    this.el.object3D.add(sand);

    let seed = 5;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const rockGeo = new THREE.IcosahedronGeometry(1, 1);
    const rp = rockGeo.attributes.position;
    for (let i = 0; i < rp.count; i++) {
      const k = 0.8 + 0.3 * Math.abs(Math.sin(rp.getX(i) * 7 + rp.getY(i) * 13 + rp.getZ(i) * 5));
      rp.setXYZ(i, rp.getX(i) * k, rp.getY(i) * k, rp.getZ(i) * k);
    }
    rockGeo.computeVertexNormals();
    const rocks = new THREE.InstancedMesh(rockGeo, new THREE.MeshStandardMaterial({ color: '#7d756a', normalMap: picture('plaster_n.jpg'), roughness: 0.95 }), 70);
    const o = new THREE.Object3D();
    for (let i = 0; i < 70; i++) {
      const east = i < 35;
      const x = east ? 41 + rand() * 3 : -94 + rand() * 129, z = east ? -44 + rand() * 70 : -45 - rand() * 3;
      o.position.set(x, east && z > 3.5 && z < 12.5 ? -20 : -0.5, z); o.rotation.set(rand() * 3, rand() * 3, rand() * 3); // none by the pier
      o.scale.set(0.4 + rand() * 0.9, 0.3 + rand() * 0.6, 0.4 + rand() * 0.9);
      o.updateMatrix(); rocks.setMatrixAt(i, o.matrix);
    }
    this.el.object3D.add(rocks);

    // Shrubs: three crossed leaf cards each, drawn in one call.
    const spots = [];
    for (let x = -42; x <= 28; x += 2.6) spots.push([x, 24.8], [x, -33]);
    for (let z = -30; z <= 40; z += 2.8) spots.push([-88, z]);
    [-30, -12, 1, 24].forEach(z => spots.push([28.5, z], [29.5, z + 1.2]));
    const leafMat = new THREE.MeshStandardMaterial({ map: picture('leaves.png'), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 });
    const bush = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.8, 1.5).translate(0, 0.65, 0), leafMat, spots.length * 3);
    let k = 0;
    spots.filter(([x]) => Math.abs(x) > 5).forEach(([x, z]) => {
      const s = 0.7 + rand() * 0.6, a = rand() * 3;
      for (let j = 0; j < 3; j++) {
        o.position.set(x, 0, z); o.rotation.set(0, a + j * Math.PI / 3, 0); o.scale.setScalar(s);
        o.updateMatrix(); bush.setMatrixAt(k++, o.matrix);
      }
    });
    bush.count = k;
    this.el.object3D.add(bush);
  }
});

/* Coconut palm: a curved, ringed trunk and drooping fronds that sway. */
const PALM = {};
AFRAME.registerComponent('palm', {
  schema: { height: { default: 6 } },
  init() {
    const h = this.data.height;
    if (!PALM.bark) {
      PALM.bark = new THREE.MeshStandardMaterial({ map: picture('wood.jpg', [1, 6]), color: '#c9b39a', normalMap: picture('wood_n.jpg', [1, 6]), roughness: 1 });
      PALM.leaf = new THREE.MeshStandardMaterial({ map: picture('frond.png'), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.65 });
      PALM.nut = new THREE.MeshStandardMaterial({ color: '#5a3d22', roughness: 0.8 });
      const f = new THREE.PlaneGeometry(3.6, 1.3, 10, 2).rotateX(-Math.PI / 2).translate(1.8, 0, 0);
      const p = f.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) / 3.6;
        p.setY(i, 1.1 * x - 2.1 * x * x - Math.abs(p.getZ(i)) * 0.35);
      }
      f.computeVertexNormals();
      PALM.frond = f;
      PALM.coconut = new THREE.SphereGeometry(0.17, 10, 8);
    }
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.1, h * 0.6, 0), new THREE.Vector3(1.1, h, 0));
    const tube = new THREE.TubeGeometry(curve, 24, 0.2, 9);
    // Taper the trunk and add the bark rings.
    const p = tube.attributes.position, centre = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const u = Math.floor(i / 10) / 24;
      curve.getPointAt(u, centre);
      v.fromBufferAttribute(p, i).sub(centre).multiplyScalar(1.35 - 0.6 * u + (Math.floor(i / 10) % 2) * 0.1).add(centre);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    const trunk = new THREE.Mesh(tube, PALM.bark);
    trunk.castShadow = true;
    this.el.object3D.add(trunk);
    const crown = make(this.el, { position: `1.1 ${h} 0`, sway: '' });
    const add = mesh => { mesh.castShadow = true; crown.object3D.add(mesh); };
    if (!PALM.crown) {
      const pos = [], nor = [], uv = [], leaf = new THREE.Object3D();
      for (let i = 0; i < 11; i++) {
        leaf.rotation.set(0, i * 2.4, (i % 3) * 0.28 - 0.15);
        leaf.scale.setScalar(0.85 + (i % 4) * 0.08);
        leaf.updateMatrix();
        const g = PALM.frond.toNonIndexed().applyMatrix4(leaf.matrix);
        pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
      }
      PALM.crown = new THREE.BufferGeometry();
      PALM.crown.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      PALM.crown.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      PALM.crown.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    }
    add(new THREE.Mesh(PALM.crown, PALM.leaf));
    for (let i = 0; i < 4; i++) {
      const nut = new THREE.Mesh(PALM.coconut, PALM.nut);
      nut.position.set(Math.cos(i * 1.6) * 0.22, -0.22, Math.sin(i * 1.6) * 0.22);
      add(nut);
    }
  }
});
