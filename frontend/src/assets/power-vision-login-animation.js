(function () {
  "use strict";

  const THREE_URL =
    "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";

  let active = false;

  function loadThree(callback) {
    if (window.THREE) {
      callback();
      return;
    }

    const existing = document.querySelector(
      'script[data-pv-three="true"]'
    );

    if (existing) {
      existing.addEventListener("load", callback, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = THREE_URL;
    script.async = true;
    script.dataset.pvThree = "true";
    script.onload = callback;
    script.onerror = function () {
      console.error("Power Vision: Three.js could not be loaded.");
    };

    document.head.appendChild(script);
  }

  function initialize() {
    const canvas = document.getElementById("pv-particle-canvas");
    if (!canvas || !window.THREE || active) return;

    active = true;

    const THREE = window.THREE;
    const COUNT = 6500;

    let renderer;

    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        alpha: true,
        antialias: true
      });
    } catch (error) {
      console.error("Power Vision animation WebGL error:", error);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.z = 5.4;

    const globe = new Float32Array(COUNT * 3);
    const bulb = new Float32Array(COUNT * 3);
    const scatter = new Float32Array(COUNT * 3);
    const positions = new Float32Array(COUNT * 3);
    const colors = new Float32Array(COUNT * 3);
    const delays = new Float32Array(COUNT);

    const golden = Math.PI * (3 - Math.sqrt(5));

    function bulbRadius(y) {
      if (y > 0.25) {
        const v = (y - 0.25) / 1.05;
        return Math.sqrt(Math.max(0, 1 - v * v)) * 0.88;
      }

      if (y > -0.55) {
        const t = (y + 0.55) / 0.8;
        return 0.35 + 0.45 * t;
      }

      return 0.34;
    }

    for (let i = 0; i < COUNT; i++) {
      const y = 1 - 2 * (i + 0.5) / COUNT;
      const radius = Math.sqrt(1 - y * y);
      const angle = golden * i;

      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      globe.set([
        x * 1.25,
        y * 1.25,
        z * 1.25
      ], i * 3);

      const sy = -1.1 + Math.random() * 2.3;
      const sr = bulbRadius(sy);
      const sa = Math.random() * Math.PI * 2;

      const bx = Math.cos(sa) * sr;
      const bz = Math.sin(sa) * sr;

      bulb.set([
        bx,
        sy - 0.05,
        bz
      ], i * 3);

      const a = Math.random() * Math.PI * 2;
      const b = Math.random() * 2 - 1;
      const r = Math.sqrt(1 - b * b);
      const distance = 2.5 + Math.random() * 3.5;

      scatter.set([
        Math.cos(a) * r * distance,
        b * distance,
        Math.sin(a) * r * distance
      ], i * 3);

      delays[i] = Math.random() * 0.5;
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(positions, 3)
    );

    geometry.setAttribute(
      "color",
      new THREE.BufferAttribute(colors, 3)
    );

    const material = new THREE.PointsMaterial({
      size: 0.025,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    const warmLight = new THREE.PointLight(0xffbb60, 0, 8);
    warmLight.position.set(0, 0.3, 1);
    scene.add(warmLight);

    const blue = new THREE.Color("#06c4e8");
    const purple = new THREE.Color("#8b3dff");
    const warm = new THREE.Color("#ffe4a0");
    const color = new THREE.Color();

    let startTime = performance.now();
    let animationFrame = 0;

    function clamp(value, min, max) {
      return Math.max(min, Math.min(max, value));
    }

    function ease(value) {
      const t = clamp(value, 0, 1);
      return t * t * (3 - 2 * t);
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);

      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }

    function reset() {
      startTime = performance.now();
      particles.visible = true;
    }

    const replay = document.querySelector("[data-replay-animation]");

    if (replay) {
      replay.addEventListener("click", reset);
    }

    window.addEventListener("resize", resize);
    resize();

    const label = document.getElementById("pv-animation-label");

    function render(now) {
      const t = (now - startTime) / 1000;

      const earthProgress = ease(t / 2.8);
      const scatterProgress = ease((t - 4.0) / 1.7);
      const bulbProgress = ease((t - 6.2) / 2.8);
      const glowProgress = ease((t - 8.5) / 1.2);

      for (let i = 0; i < COUNT; i++) {
        const j = i * 3;
        const delay = delays[i];

        let px, py, pz;

        if (t < 4.0) {
          const p = ease(earthProgress * 1.4 - delay);

          px = scatter[j] + (globe[j] - scatter[j]) * p;
          py = scatter[j + 1] + (globe[j + 1] - scatter[j + 1]) * p;
          pz = scatter[j + 2] + (globe[j + 2] - scatter[j + 2]) * p;

          color.setRGB(0.12, 0.58, 0.95);
        } else if (t < 6.2) {
          const p = scatterProgress;

          px = globe[j] + (scatter[j] - globe[j]) * p;
          py = globe[j + 1] + (scatter[j + 1] - globe[j + 1]) * p;
          pz = globe[j + 2] + (scatter[j + 2] - globe[j + 2]) * p;

          color.set(blue);
        } else {
          const p = ease(bulbProgress * 1.5 - delay);

          const reverseIndex = (COUNT - 1 - i) * 3;

          px =
            scatter[reverseIndex] +
            (bulb[j] - scatter[reverseIndex]) * p;

          py =
            scatter[reverseIndex + 1] +
            (bulb[j + 1] - scatter[reverseIndex + 1]) * p;

          pz =
            scatter[reverseIndex + 2] +
            (bulb[j + 2] - scatter[reverseIndex + 2]) * p;

          color.copy(blue).lerp(purple, 0.45).lerp(warm, glowProgress);
        }

        positions[j] = px;
        positions[j + 1] = py;
        positions[j + 2] = pz;

        colors[j] = color.r;
        colors[j + 1] = color.g;
        colors[j + 2] = color.b;
      }

      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;

      if (t < 4.0) {
        particles.visible = true;
        particles.rotation.y = t * 0.55;
        particles.rotation.x = 0.18;
        material.opacity = 1;

        if (label) label.textContent = "EARTH · GLOBAL VISION";
      } else if (t < 6.2) {
        particles.visible = true;
        particles.rotation.y = t * 0.55;
        material.opacity = 1 - scatterProgress;

        if (label) label.textContent = "ENERGY TRANSFORMATION";
      } else {
        particles.visible = true;
        particles.rotation.y = (t - 6.2) * 0.45;
        particles.rotation.x = 0;
        material.opacity = bulbProgress;

        if (label) label.textContent = "ILLUMINATING YOUR BUSINESS";

        warmLight.intensity = glowProgress * 2.5;
        warmLight.position.y = 0.3 + Math.sin(t * 2) * 0.04;
      }

      if (t > 11) {
        particles.rotation.y += 0.002;
      }

      renderer.render(scene, camera);
      animationFrame = requestAnimationFrame(render);
    }

    cancelAnimationFrame(animationFrame);
    requestAnimationFrame(render);
  }

  function watchForCanvas() {
    if (document.getElementById("pv-particle-canvas")) {
      loadThree(initialize);
      return;
    }

    const observer = new MutationObserver(function () {
      if (document.getElementById("pv-particle-canvas")) {
        observer.disconnect();
        loadThree(initialize);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", watchForCanvas);
  } else {
    watchForCanvas();
  }
})();