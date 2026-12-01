/**
 * Client de the orto : 3D (three.js) en caméra ORTHOGRAPHIQUE isométrique.
 * Pour une perspective classique, remplace OrthographicCamera par PerspectiveCamera.
 */
import * as THREE from "three";
import { bootGame, Input, Interpolator, approach, startLoop } from "../../../src/sdk/index.ts";
import { ARENA, SPEED, type PlayerView, type Snap } from "../shared.ts";

bootGame<Snap>({
  slug: "the-orto",
  title: "the orto",
  subtitle: "Arène 3D en vue isométrique. Invite tes potes avec le lien du salon.",
  multiplayer: true,
  start({ conn, root, isTyping }) {
    if (!conn) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    root.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0d0e12");
    scene.fog = new THREE.Fog("#0d0e12", 40, 90);

    // Caméra orthographique : pas de déformation de perspective, lecture « jeu de plateau ».
    const VIEW = 14;
    const camera = new THREE.OrthographicCamera(-VIEW, VIEW, VIEW, -VIEW, 0.1, 200);
    const resize = () => {
      const { width, height } = root.getBoundingClientRect();
      const aspect = width / Math.max(1, height);
      camera.left = -VIEW * aspect;
      camera.right = VIEW * aspect;
      camera.top = VIEW;
      camera.bottom = -VIEW;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(root);

    scene.add(new THREE.HemisphereLight("#b9a8ff", "#1a1d10", 1.1));
    const sun = new THREE.DirectionalLight("#ffffff", 1.4);
    sun.position.set(10, 20, 6);
    scene.add(sun);
    const ground = new THREE.Mesh(new THREE.BoxGeometry(ARENA * 2, 0.5, ARENA * 2), new THREE.MeshStandardMaterial({ color: "#1d2116" }));
    ground.position.y = -0.25;
    scene.add(ground);
    scene.add(new THREE.GridHelper(ARENA * 2, ARENA, "#d6f45b", "#2a2e22"));

    const meshes = new Map<string, THREE.Mesh>();
    const meshFor = (p: PlayerView) => {
      let m = meshes.get(p.id);
      if (!m) {
        m = new THREE.Mesh(new THREE.BoxGeometry(1, 1.6, 1), new THREE.MeshStandardMaterial({ color: new THREE.Color(`hsl(${p.hue}, 70%, 60%)`) }));
        m.position.y = 0.8;
        scene.add(m);
        meshes.set(p.id, m);
      }
      return m;
    };

    const input = new Input(root);
    const others = new Interpolator<PlayerView>(2000 / conn.welcome.snapshotRate);
    const me = { x: 0, z: 0, hue: 90, ready: false };
    let lastSent = "";
    const off = conn.on("snap", (snap) => {
      others.push(snap.at, snap.s.players.filter((p) => p.id !== conn.you));
      const mine = snap.s.players.find((p) => p.id === conn.you);
      if (!mine) return;
      if (!me.ready) Object.assign(me, { x: mine.x, z: mine.y, hue: mine.hue, ready: true });
      me.x = approach(me.x, mine.x, 6, 1 / conn.welcome.snapshotRate);
      me.z = approach(me.z, mine.y, 6, 1 / conn.welcome.snapshotRate);
    });

    const stop = startLoop({
      render(dt, now) {
        input.suspended = isTyping();
        input.update();
        // Axes écran -> axes du monde, tournés de 45° pour la vue isométrique.
        const a = input.axis();
        const mx = (a.x + a.y) * Math.SQRT1_2;
        const mz = (a.y - a.x) * Math.SQRT1_2;
        const payload = JSON.stringify({ mx, mz });
        if (payload !== lastSent) {
          conn.sendInput({ mx, mz });
          lastSent = payload;
        }
        me.x = Math.max(-ARENA, Math.min(ARENA, me.x + mx * SPEED * dt));
        me.z = Math.max(-ARENA, Math.min(ARENA, me.z + mz * SPEED * dt));

        const seen = new Set<string>();
        for (const p of [...others.sample(now), { id: conn.you, name: "", x: me.x, y: me.z, hue: me.hue }]) {
          const m = meshFor(p);
          m.position.x = p.x;
          m.position.z = p.y;
          seen.add(p.id);
        }
        for (const [id, m] of meshes) {
          if (seen.has(id)) continue;
          scene.remove(m);
          meshes.delete(id);
        }
        camera.position.set(me.x + 20, 20, me.z + 20);
        camera.lookAt(me.x, 0, me.z);
        renderer.render(scene, camera);
      },
    });
    return () => {
      stop();
      off();
      input.dispose();
      observer.disconnect();
      renderer.dispose();
    };
  },
});
