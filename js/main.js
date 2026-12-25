/* 3-Act Camera Director:
   Act 1 (0-10s): Green Christmas Tree with Pink Decor, Gifts & Animated Train
   Act 2 (10-15.5s): Pan to the Christmas Table with the Snow Globe on top
   Act 3 (15.5-22s): Zoom straight into the Snow Globe to see the couple
   Climax (22s+): Sweet kiss + 3D pink heart overhead + exact dedication + free orbit */
(function () {
  'use strict';

  const M = Math3D;

  const DEDICATION =
    'Feliz Navidad, eres la mejor novia del mundo y quiero pasar todas mis navidades contigo.';

  const T_TREE_END = 9.5;
  const T_TABLE_END = 15.0;
  const T_ZOOM_END = 21.2;
  const T_KISS_START = 22.2;
  const T_KISS_END = 26.2;
  const T_INTERACTIVE = 28.5;

  const canvas = document.getElementById('gl-canvas');
  const introOverlay = document.getElementById('intro-overlay');
  const startBtn = document.getElementById('start-btn');
  const dedicationWrap = document.getElementById('dedication-wrap');
  const dedicationText = document.getElementById('dedication-text');
  const hintPill = document.getElementById('hint-pill');
  const controls = document.getElementById('controls');
  const tableBtn = document.getElementById('table-btn');
  const skipKissBtn = document.getElementById('skip-kiss-btn');
  const densityBtn = document.getElementById('density-btn');
  const replayBtn = document.getElementById('replay-btn');
  const muteBtn = document.getElementById('mute-btn');
  const mediaEl = document.getElementById('bg-music');

  const renderer = new MicroAsciiRenderer(canvas);
  const scene = new ChristmasScene(renderer);
  const music = new MusicController(mediaEl);

  const treeFocus = scene.getTreeFocus();
  const tableFocus = scene.getTableGlobeFocus();
  const coupleFocus = scene.getCoupleFocus();
  const globeCenter = scene.getGlobeCenter();

  let started = false;
  let sceneTime = 0;
  let totalTime = 0;
  let lastFrame = performance.now();
  let typedCount = 0;
  let typingAccum = 0;

  let userYaw = 0;
  let userPitch = 0;
  let userZoom = 1;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let pinchStartDist = 0;

  function orbitPos(target, yaw, pitch, dist) {
    return [
      target[0] + Math.sin(yaw) * Math.cos(pitch) * dist,
      target[1] + Math.sin(pitch) * dist,
      target[2] + Math.cos(yaw) * Math.cos(pitch) * dist,
    ];
  }

  function lerp3(a, b, t) {
    return [M.lerp(a[0], b[0], t), M.lerp(a[1], b[1], t), M.lerp(a[2], b[2], t)];
  }

  function getCameraState(t) {
    const aspect = renderer.width / renderer.height;
    const portraitPull = aspect < 1 ? (1 - aspect) * 2.2 : 0;

    // Shot 1: Hero view of green tree with pink decor, gifts & animated train
    const treeYaw = 0.25 + Math.sin(t * 0.34) * 0.32;
    const treePitch = 0.16;
    const treeDist = 4.35 + portraitPull;
    const treePos = orbitPos(treeFocus, treeYaw, treePitch, treeDist);

    // Shot 2: Cozy Christmas table showing the snow globe & candles on top
    const tableYaw = -0.18 + Math.sin((t - T_TREE_END) * 0.28) * 0.12;
    const tablePitch = 0.24;
    const tableDist = 2.65 + portraitPull * 0.65;
    const tablePos = orbitPos(tableFocus, tableYaw, tablePitch, tableDist);

    // Shot 3: Crisp close-up inside the snow globe looking at the couple & heart
    const closeTarget = [coupleFocus[0], coupleFocus[1] + 0.12, coupleFocus[2]];
    const closeYaw = Math.sin((t - T_ZOOM_END) * 0.32) * 0.04 + userYaw;
    const closePitch = M.clamp(0.05 + userPitch, -0.45, 0.65);
    const closeDist = M.clamp(1.52 * userZoom + (aspect < 0.85 ? 0.3 : 0), 0.72, 6.0);
    const closePos = orbitPos(closeTarget, closeYaw, closePitch, closeDist);

    if (t <= T_TREE_END) {
      return { pos: treePos, target: treeFocus, fov: aspect < 0.9 ? 50 : 44 };
    }
    if (t <= T_TABLE_END) {
      const u = M.easeInOutCubic((t - T_TREE_END) / (T_TABLE_END - T_TREE_END));
      return {
        pos: lerp3(treePos, tablePos, u),
        target: lerp3(treeFocus, tableFocus, u),
        fov: M.lerp(aspect < 0.9 ? 50 : 44, 44, u),
      };
    }
    if (t <= T_ZOOM_END) {
      const u = M.easeInOutCubic((t - T_TABLE_END) / (T_ZOOM_END - T_TABLE_END));
      return {
        pos: lerp3(tablePos, closePos, u),
        target: lerp3(tableFocus, closeTarget, u),
        fov: M.lerp(44, 42, u),
      };
    }
    return { pos: closePos, target: closeTarget, fov: 42 };
  }

  function resetInteractive() {
    userYaw = 0;
    userPitch = 0;
    userZoom = 1;
  }

  function startExperience() {
    if (started) return;
    started = true;
    sceneTime = 0;
    typedCount = 0;
    typingAccum = 0;
    dedicationText.textContent = '';
    dedicationWrap.classList.remove('visible');
    hintPill.classList.remove('visible');
    introOverlay.classList.add('hidden');
    controls.classList.add('visible');
    resetInteractive();
    music.start();
  }

  function replayExperience() {
    sceneTime = 0;
    typedCount = 0;
    typingAccum = 0;
    dedicationText.textContent = '';
    dedicationWrap.classList.remove('visible');
    hintPill.classList.remove('visible');
    resetInteractive();
    music.restart();
  }

  startBtn.addEventListener('click', startExperience);
  replayBtn.addEventListener('click', replayExperience);
  tableBtn.addEventListener('click', () => {
    if (!started) startExperience();
    sceneTime = T_TABLE_END - 0.1;
    resetInteractive();
  });
  skipKissBtn.addEventListener('click', () => {
    if (!started) startExperience();
    sceneTime = T_KISS_START - 0.4;
    resetInteractive();
  });
  densityBtn.addEventListener('click', () => {
    const mode = renderer.toggleDensity();
    densityBtn.textContent = mode === 'ultra' ? '✦ Ultra HD' : '✦ Fina';
  });
  muteBtn.addEventListener('click', () => {
    const muted = music.toggleMute();
    muteBtn.textContent = muted ? '♪ Silencio' : '♪ Música';
    muteBtn.classList.toggle('muted', muted);
  });

  // Mouse & touch orbit/zoom
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging || sceneTime < T_ZOOM_END) return;
    userYaw -= (e.clientX - lastX) * 0.008;
    userPitch = M.clamp(userPitch + (e.clientY - lastY) * 0.006, -0.45, 0.72);
    lastX = e.clientX;
    lastY = e.clientY;
  });
  canvas.addEventListener('pointerup', (e) => {
    dragging = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
  });
  canvas.addEventListener('wheel', (e) => {
    if (sceneTime < T_ZOOM_END) return;
    e.preventDefault();
    userZoom = M.clamp(userZoom + e.deltaY * 0.0014, 0.65, 5.2);
  }, { passive: false });
  canvas.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
      pinchStartDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
    }
  }, { passive: true });
  canvas.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2 && sceneTime >= T_ZOOM_END && pinchStartDist > 0) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      userZoom = M.clamp(userZoom * (pinchStartDist / dist), 0.65, 5.2);
      pinchStartDist = dist;
    }
  }, { passive: true });

  window.addEventListener('resize', () => renderer.resize());

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    totalTime += dt;
    if (started) sceneTime += dt;

    // Gentle tree preview behind intro greeting card
    const cam = started ? getCameraState(sceneTime) : getCameraState(totalTime * 0.35);

    const kissProgress = started
      ? M.clamp((sceneTime - T_KISS_START) / (T_KISS_END - T_KISS_START), 0, 1)
      : 0;

    if (started && sceneTime >= T_KISS_START + 2.0) {
      dedicationWrap.classList.add('visible');
      typingAccum += dt;
      while (typingAccum >= 0.042 && typedCount < DEDICATION.length) {
        typingAccum -= 0.042;
        typedCount++;
        dedicationText.textContent = DEDICATION.slice(0, typedCount);
      }
    }

    if (started && sceneTime >= T_INTERACTIVE) {
      hintPill.classList.add('visible');
    }

    const camDistToGlobe = Math.hypot(
      cam.pos[0] - globeCenter[0],
      cam.pos[1] - globeCenter[1],
      cam.pos[2] - globeCenter[2]
    );

    scene.update(dt, totalTime);
    renderer.beginScenePass(cam.pos, cam.target, cam.fov, totalTime);
    scene.render(renderer, totalTime, kissProgress, camDistToGlobe);
    renderer.presentMicroAscii();

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
