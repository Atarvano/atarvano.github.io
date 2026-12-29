/* ==========================================================================
   Atarvano v33 — Self-Contained Three.js WebGL Continuous Camera Journey
   Curved 3D creator backdrop (GLSL crossfade: ascii-hall -> halftone-bust -> concrete)
   + Z-depth architectural rings + streaming #da5c2c & ash dust motes
   ========================================================================== */
import * as THREE from "./assets/vendor/three.module.min.js";

(function () {
  "use strict";

  const canvas = document.getElementById("bg3d");
  if (!canvas) return;

  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FINE = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      stencil: false,
      depth: true
    });
  } catch (e) {
    return; // Clean CSS fallback
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    46,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.1,
    80
  );
  camera.position.set(0, 0, 6.2);

  /* ---- Texture Loader (Atarvano's curated X creator backdrops) ---- */
  const loader = new THREE.TextureLoader();
  function loadTex(url) {
    const t = loader.load(url);
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  const texAscii = loadTex("assets/bg/ascii-hall.webp");
  const texBust = loadTex("assets/bg/halftone-bust.webp");
  const texConcreteDark = loadTex("assets/bg/desktop-concrete-dark.webp");
  const texConcreteLight = loadTex("assets/bg/desktop-concrete-light.webp");

  /* ---- Curved 3D Architectural Backdrop Plane ---- */
  const bgGeo = new THREE.PlaneGeometry(24, 15, 44, 28);
  const posAttr = bgGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    // Gentle concave architectural wrap so camera pan/dolly reveals real 3D curvature
    const zCurve = -(x * x) * 0.018 - (y * y) * 0.012;
    posAttr.setZ(i, zCurve);
  }
  bgGeo.computeVertexNormals();

  const initialLight = document.documentElement.getAttribute("data-theme") === "light" ? 1.0 : 0.0;

  const bgUniforms = {
    uTexAscii: { value: texAscii },
    uTexBust: { value: texBust },
    uTexConcreteDark: { value: texConcreteDark },
    uTexConcreteLight: { value: texConcreteLight },
    uScroll: { value: 0.0 },
    uTheme: { value: initialLight },
    uTime: { value: 0.0 },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uAspect: { value: window.innerWidth / Math.max(1, window.innerHeight) }
  };

  const bgMat = new THREE.ShaderMaterial({
    uniforms: bgUniforms,
    depthWrite: false,
    vertexShader: `
      uniform float uTime;
      uniform float uScroll;
      varying vec2 vUv;
      varying float vDepth;
      void main() {
        vUv = uv;
        vec3 p = position;
        float wave = sin(p.x * 0.35 + uTime * 0.35 + uScroll * 4.5) * 0.14
                   + cos(p.y * 0.45 - uTime * 0.25) * 0.10;
        p.z += wave;
        vDepth = p.z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uTexAscii;
      uniform sampler2D uTexBust;
      uniform sampler2D uTexConcreteDark;
      uniform sampler2D uTexConcreteLight;
      uniform float uScroll;
      uniform float uTheme;
      uniform float uTime;
      uniform vec2 uMouse;
      varying vec2 vUv;
      varying float vDepth;

      void main() {
        // Subtle parallax UV drift driven by scroll + pointer
        vec2 uv = vUv;
        uv.x += uMouse.x * 0.014;
        uv.y += uMouse.y * 0.010;

        // Slight zoom-in per scene section for continuous forward momentum
        vec2 uvAscii = (uv - 0.5) * (1.0 - uScroll * 0.12) + 0.5;
        vec2 uvBust = (uv - 0.5) * (0.96 - (uScroll - 0.35) * 0.10) + 0.5 + vec2(-0.08, 0.04);
        vec2 uvConc = (uv - 0.5) * (1.04 - (uScroll - 0.72) * 0.08) + 0.5;

        vec3 cAscii = texture2D(uTexAscii, clamp(uvAscii, 0.0, 1.0)).rgb;
        vec3 cBust  = texture2D(uTexBust,  clamp(uvBust, 0.0, 1.0)).rgb;
        vec3 cConcD = texture2D(uTexConcreteDark,  clamp(uvConc, 0.0, 1.0)).rgb;
        vec3 cConcL = texture2D(uTexConcreteLight, clamp(uvConc, 0.0, 1.0)).rgb;

        // Scene weights across normalized scroll 0..1:
        // 0.00..0.28: ascii-hall (Lock + Home)
        // 0.24..0.66: halftone-bust (Chat + Statement + Breath)
        // 0.60..1.00: concrete (Burst + Desktop OS + Closing)
        float wBust = smoothstep(0.18, 0.34, uScroll) * (1.0 - smoothstep(0.56, 0.72, uScroll));
        float wConc = smoothstep(0.56, 0.72, uScroll);
        float wAscii = clamp(1.0 - wBust - wConc, 0.0, 1.0);

        // Dark mode palette (#0c0b0a base)
        vec3 darkBase = vec3(0.047, 0.043, 0.039);
        vec3 darkTex =
          mix(darkBase, cAscii, 0.34) * wAscii +
          mix(darkBase, cBust,  0.22) * wBust +
          mix(darkBase, cConcD, 0.30) * wConc;

        // Light mode palette (#f4f2ee warm paper base)
        vec3 lightBase = vec3(0.957, 0.949, 0.933);
        vec3 invAscii = vec3(1.0) - cAscii;
        vec3 invBust  = vec3(1.0) - cBust;
        vec3 lightTex =
          mix(lightBase, invAscii, 0.16) * wAscii +
          mix(lightBase, invBust,  0.11) * wBust +
          mix(lightBase, cConcL,   0.32) * wConc;

        vec3 col = mix(darkTex, lightTex, uTheme);

        // Subtle warm #da5c2c signal ember glow that travels smoothly across scroll
        vec2 glowPos = vec2(
          0.5 + sin(uScroll * 6.2831 + 0.6) * 0.26 + uMouse.x * 0.08,
          0.52 + cos(uScroll * 4.2) * 0.18 + uMouse.y * 0.06
        );
        float dist = length((vUv - glowPos) * vec2(1.4, 1.0));
        float ember = exp(-dist * dist * 4.2) * (0.095 - uTheme * 0.045);
        vec3 accent = vec3(0.855, 0.361, 0.173); // #da5c2c
        col += accent * ember;

        // Soft edge vignette for focus & legibility
        float vig = length((vUv - 0.5) * vec2(1.25, 1.15));
        float vigAmt = smoothstep(0.35, 1.05, vig);
        col = mix(col, mix(darkBase, lightBase, uTheme), vigAmt * 0.52);

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const bgMesh = new THREE.Mesh(bgGeo, bgMat);
  bgMesh.position.set(0, 0, -9.5);
  scene.add(bgMesh);

  /* ---- Architectural Depth Frames (camera flies past these in Z-space) ---- */
  const frameGroup = new THREE.Group();
  const frameMat = new THREE.LineBasicMaterial({
    color: 0xda5c2c,
    transparent: true,
    opacity: initialLight > 0.5 ? 0.14 : 0.16
  });
  const frameZPositions = [-1.8, -5.8, -9.8, -13.8];
  const frames = [];
  for (let i = 0; i < frameZPositions.length; i++) {
    const w = 10.2 + (i % 2) * 1.4;
    const h = 6.0 + (i % 2) * 0.6;
    const rectGeo = new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, h));
    const line = new THREE.LineSegments(rectGeo, frameMat);
    line.position.set((i % 2 === 0 ? -0.25 : 0.25), 0, frameZPositions[i]);
    line.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.018;
    frameGroup.add(line);
    frames.push({ mesh: line, baseZ: frameZPositions[i] });
  }
  scene.add(frameGroup);

  /* ---- Floating 3D Warm #da5c2c & Ash Dust Motes ---- */
  const MOTE_COUNT = window.innerWidth <= 768 ? 95 : 165;
  const motePos = new Float32Array(MOTE_COUNT * 3);
  const moteCol = new Float32Array(MOTE_COUNT * 3);
  const moteSeed = new Float32Array(MOTE_COUNT);

  const cAccent = new THREE.Color(0xda5c2c);
  const cAshDark = new THREE.Color(0xcbc4bc);
  const cAshLight = new THREE.Color(0x5c554e);

  for (let i = 0; i < MOTE_COUNT; i++) {
    motePos[i * 3]     = (Math.random() - 0.5) * 16.0;
    motePos[i * 3 + 1] = (Math.random() - 0.5) * 10.0;
    motePos[i * 3 + 2] = -14.0 + Math.random() * 19.0; // -14 .. +5
    moteSeed[i] = Math.random() * Math.PI * 2;

    const isAccent = Math.random() < 0.34;
    const c = isAccent ? cAccent : (initialLight > 0.5 ? cAshLight : cAshDark);
    moteCol[i * 3]     = c.r;
    moteCol[i * 3 + 1] = c.g;
    moteCol[i * 3 + 2] = c.b;
  }

  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute("color", new THREE.BufferAttribute(moteCol, 3));

  const moteMat = new THREE.PointsMaterial({
    size: window.innerWidth <= 768 ? 0.055 : 0.048,
    vertexColors: true,
    transparent: true,
    opacity: initialLight > 0.5 ? 0.45 : 0.52,
    depthWrite: false,
    sizeAttenuation: true
  });

  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  /* ---- State & Smooth Camera Controller ---- */
  let targetScroll = 0;
  let currentScroll = 0;
  let scrollVel = 0;
  let targetTheme = initialLight;
  let currentTheme = initialLight;
  let mouseX = 0, mouseY = 0;
  let smoothMX = 0, smoothMY = 0;
  let rafId = 0;
  let lastT = performance.now();
  let running = true;

  if (FINE && !REDUCED) {
    window.addEventListener("pointermove", (ev) => {
      mouseX = (ev.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      mouseY = -(ev.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    }, { passive: true });
  }

  function syncThemeColors(isLight) {
    targetTheme = isLight ? 1.0 : 0.0;
    frameMat.opacity = isLight ? 0.12 : 0.15;
    moteMat.opacity = isLight ? 0.42 : 0.52;
  }

  // Watch data-theme changes automatically
  new MutationObserver(() => {
    syncThemeColors(document.documentElement.getAttribute("data-theme") === "light");
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  function onResize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    bgUniforms.uAspect.value = w / h;
    if (REDUCED) renderer.render(scene, camera);
  }
  window.addEventListener("resize", onResize, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      running = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    } else if (!REDUCED) {
      running = true;
      lastT = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  });

  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;

    // Smoothly track scroll & theme
    const prevScroll = currentScroll;
    currentScroll += (targetScroll - currentScroll) * Math.min(1, dt * 11);
    scrollVel += ((currentScroll - prevScroll) / dt - scrollVel) * Math.min(1, dt * 8);
    currentTheme += (targetTheme - currentTheme) * Math.min(1, dt * 6);

    smoothMX += (mouseX - smoothMX) * Math.min(1, dt * 5);
    smoothMY += (mouseY - smoothMY) * Math.min(1, dt * 5);

    const t = now * 0.001;
    bgUniforms.uScroll.value = currentScroll;
    bgUniforms.uTheme.value = currentTheme;
    bgUniforms.uTime.value = t;
    bgUniforms.uMouse.value.set(smoothMX, smoothMY);

    // Continuous 3D camera dolly & gentle cinematic arc along scroll
    const camZ = 6.2 - currentScroll * 2.4;
    const camX = Math.sin(currentScroll * Math.PI * 2.0) * 0.42 + smoothMX * 0.32;
    const camY = Math.cos(currentScroll * Math.PI * 1.5) * 0.22 + smoothMY * 0.20;
    camera.position.set(camX, camY, camZ);
    camera.rotation.y = -smoothMX * 0.045 - Math.sin(currentScroll * Math.PI * 2.0) * 0.028;
    camera.rotation.x = smoothMY * 0.032 - Math.max(-0.08, Math.min(0.08, scrollVel * 0.06));
    camera.rotation.z = Math.sin(currentScroll * Math.PI * 3.0) * 0.008;

    // Keep backdrop centered in Z relative to camera so it never clips
    bgMesh.position.z = camZ - 14.5;

    // Architectural depth frames loop smoothly past the camera as you scroll
    const travel = currentScroll * 16.0;
    for (let i = 0; i < frames.length; i++) {
      let z = frames[i].baseZ + travel;
      // Wrap cleanly in [-14.5, +1.5]
      while (z > 2.2) z -= 16.0;
      while (z < -13.8) z += 16.0;
      frames[i].mesh.position.z = z;
    }

    // Stream 3D dust motes gently in Z + ambient drift
    const pos = moteGeo.attributes.position.array;
    const zShift = dt * (0.28 + Math.max(-1.5, Math.min(1.5, scrollVel * 6.5)));
    for (let i = 0; i < MOTE_COUNT; i++) {
      const idx = i * 3;
      const seed = moteSeed[i];
      pos[idx]     += Math.sin(t * 0.4 + seed) * dt * 0.05;
      pos[idx + 1] += Math.cos(t * 0.35 + seed) * dt * 0.04;
      let z = pos[idx + 2] + zShift;
      if (z > 5.5) z -= 19.5;
      if (z < -14.0) z += 19.5;
      pos[idx + 2] = z;
    }
    moteGeo.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(loop);
  }

  /* ---- Public Bridge for motion.js ---- */
  window.Atarvano3D = {
    setScroll(norm) {
      targetScroll = Math.max(0, Math.min(1, norm));
      if (REDUCED) {
        currentScroll = targetScroll;
        bgUniforms.uScroll.value = currentScroll;
        renderer.render(scene, camera);
      }
    },
    setTheme(isLight) {
      syncThemeColors(!!isLight);
    }
  };

  document.documentElement.classList.add("has-bg3d");
  window.__threeActive = true;

  if (REDUCED) {
    renderer.render(scene, camera);
  } else {
    rafId = requestAnimationFrame(loop);
  }
})();
