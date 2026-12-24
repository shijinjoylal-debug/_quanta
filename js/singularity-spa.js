(function () {
  const { useState, useEffect, useRef, useCallback, createElement: h } = React;

  const RADIATION_TONES = [
    { r: 217, g: 119, b: 6 },
    { r: 37, g: 99, b: 235 },
    { r: 180, g: 83, b: 9 },
    { r: 51, g: 65, b: 85 },
    { r: 154, g: 52, b: 18 }
  ];

  const GLOBE_PRESETS = [
    {
      selector: '.phrase1',
      mode: 'rise',
      mistColors: ['rgba(56, 189, 248, 0.24)', 'rgba(14, 165, 233, 0.16)', 'rgba(148, 163, 184, 0.14)'],
      emberColor: 'rgba(125, 211, 252, 0.85)',
      coreGlow: 'rgba(56, 189, 248, 0.18)',
      speed: 0.55
    },
    {
      selector: '.phrase2',
      mode: 'swirl',
      mistColors: ['rgba(139, 92, 246, 0.25)', 'rgba(99, 102, 241, 0.18)', 'rgba(196, 181, 253, 0.12)'],
      emberColor: 'rgba(196, 181, 253, 0.85)',
      coreGlow: 'rgba(139, 92, 246, 0.2)',
      speed: 0.72
    },
    {
      selector: '.phrase3',
      mode: 'boil',
      mistColors: ['rgba(220, 38, 38, 0.28)', 'rgba(234, 88, 12, 0.2)', 'rgba(127, 29, 29, 0.22)'],
      emberColor: 'rgba(252, 165, 165, 0.92)',
      coreGlow: 'rgba(220, 38, 38, 0.26)',
      speed: 0.95
    },
    {
      selector: '.phrase4',
      mode: 'drift',
      mistColors: ['rgba(217, 119, 6, 0.24)', 'rgba(120, 53, 15, 0.22)', 'rgba(168, 162, 158, 0.16)'],
      emberColor: 'rgba(253, 186, 116, 0.85)',
      coreGlow: 'rgba(217, 119, 6, 0.2)',
      speed: 0.62
    },
    {
      selector: '.phrase5',
      mode: 'eclipse',
      mistColors: ['rgba(156, 163, 175, 0.22)', 'rgba(127, 29, 29, 0.2)', 'rgba(75, 85, 99, 0.18)'],
      emberColor: 'rgba(248, 113, 113, 0.8)',
      coreGlow: 'rgba(153, 27, 27, 0.22)',
      speed: 0.45
    }
  ];

  function rgbaStr(tone, alpha) {
    return `rgba(${tone.r}, ${tone.g}, ${tone.b}, ${Math.max(0, Math.min(1, alpha))})`;
  }

  function lerpTone(a, b, t) {
    const k = Math.max(0, Math.min(1, t));
    return {
      r: Math.round(a.r + (b.r - a.r) * k),
      g: Math.round(a.g + (b.g - a.g) * k),
      b: Math.round(a.b + (b.b - a.b) * k)
    };
  }

  function drawGradientOrb(ctx, x, y, radius, tone, alpha) {
    if (alpha <= 0.005 || radius <= 0.2) return;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, `rgba(255, 252, 242, ${alpha})`);
    grad.addColorStop(0.32, rgbaStr(tone, alpha * 0.82));
    grad.addColorStop(0.68, rgbaStr(tone, alpha * 0.28));
    grad.addColorStop(1, rgbaStr(tone, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRadiativeAtom(ctx, x, y, radius, angle, tone, alpha) {
    if (alpha <= 0.005) return;
    ctx.save();
    ctx.translate(x, y);

    const cloudGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.45);
    cloudGrad.addColorStop(0, rgbaStr(tone, alpha * 0.2));
    cloudGrad.addColorStop(0.6, rgbaStr(tone, alpha * 0.06));
    cloudGrad.addColorStop(1, rgbaStr(tone, 0));
    ctx.fillStyle = cloudGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
    ctx.fill();

    drawGradientOrb(ctx, 0, 0, Math.max(2.1, radius * 0.44), tone, alpha);

    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate(angle + (i * Math.PI) / 3);
      const orbitGrad = ctx.createLinearGradient(-radius, 0, radius, 0);
      orbitGrad.addColorStop(0, rgbaStr(tone, alpha * 0.16));
      orbitGrad.addColorStop(0.5, rgbaStr(tone, alpha * 0.62));
      orbitGrad.addColorStop(1, rgbaStr(tone, alpha * 0.16));
      ctx.strokeStyle = orbitGrad;
      ctx.lineWidth = Math.max(0.55, radius * 0.09);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius, radius * 0.36, 0, 0, Math.PI * 2);
      ctx.stroke();

      const ePhase = angle * (1.7 + i * 0.4) + i * 2.1;
      drawGradientOrb(
        ctx,
        Math.cos(ePhase) * radius,
        Math.sin(ePhase) * radius * 0.36,
        Math.max(1.4, radius * 0.25),
        tone,
        alpha * 0.92
      );
      ctx.restore();
    }
    ctx.restore();
  }

  function launchUniverseZoom(canvas, originX, originY, prefersReducedMotion) {
    if (!canvas) return () => {};
    const ctx = canvas.getContext('2d');
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(vw * dpr);
    canvas.height = Math.floor(vh * dpr);
    canvas.style.width = vw + 'px';
    canvas.style.height = vh + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const maxRadius = Math.hypot(Math.max(originX, vw - originX), Math.max(originY, vh - originY)) * 1.15;
    const plasmaClouds = [
      { radius: 14, targetR: maxRadius * 0.52, speed: 0.075, tone: RADIATION_TONES[0], alpha: 0.34 },
      { radius: 12, targetR: maxRadius * 0.72, speed: 0.052, tone: RADIATION_TONES[1], alpha: 0.28 },
      { radius: 10, targetR: maxRadius * 0.38, speed: 0.09, tone: RADIATION_TONES[2], alpha: 0.22 }
    ];

    const portalRings = prefersReducedMotion
      ? []
      : Array.from({ length: 6 }, (_, idx) => ({
          z: 0.65 + idx * 0.22,
          zSpeed: 0.024,
          accel: 1.035,
          baseRadius: 155,
          tone: idx % 2 === 0 ? RADIATION_TONES[1] : RADIATION_TONES[0],
          alpha: 0.58 - idx * 0.05
        }));

    const shockwaves = [
      { radius: 4, width: 60, speed: 18.5, tone: RADIATION_TONES[0], alpha: 0.72, delay: 0 },
      { radius: 3, width: 98, speed: 14.2, tone: RADIATION_TONES[1], alpha: 0.54, delay: 4 },
      { radius: 2, width: 126, speed: 10.8, tone: RADIATION_TONES[2], alpha: 0.38, delay: 10 }
    ];

    const rayCount = prefersReducedMotion ? 14 : 46;
    const radiationRays = Array.from({ length: rayCount }, (_, idx) => {
      const angle = (idx / rayCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
      return {
        angle,
        rotSpeed: (Math.random() - 0.5) * 0.0028,
        spread: 0.009 + Math.random() * 0.032,
        length: 18,
        maxLength: maxRadius * (0.48 + Math.random() * 0.55),
        growth: 0.095 + Math.random() * 0.085,
        tone: idx % 2 === 0 ? RADIATION_TONES[1] : RADIATION_TONES[0],
        alpha: 0.2 + Math.random() * 0.26,
        decay: 0.955 + Math.random() * 0.015
      };
    });

    const warpStreakCount = prefersReducedMotion ? 30 : 185;
    const warpStreaks = Array.from({ length: warpStreakCount }, (_, i) => {
      const angle = Math.random() * Math.PI * 2;
      const radial = 0.04 + Math.pow(Math.random(), 0.85) * 0.92;
      const z = 0.42 + Math.random() * 1.05;
      const isBlue = i % 2 === 0;
      return {
        x3d: Math.cos(angle) * radial * vw * 0.36,
        y3d: Math.sin(angle) * radial * vh * 0.36,
        z,
        prevZ: z,
        zSpeed: 0.018 + Math.random() * 0.032,
        accel: 1.032,
        baseWidth: 1.0 + Math.random() * 1.8,
        startTone: isBlue ? RADIATION_TONES[1] : RADIATION_TONES[0],
        coolTone: isBlue ? RADIATION_TONES[3] : RADIATION_TONES[4],
        life: 0,
        maxLife: 62 + Math.random() * 44,
        alpha: 0.78 + Math.random() * 0.22
      };
    });

    const atomCount = prefersReducedMotion ? 14 : 58;
    const zoomAtoms = Array.from({ length: atomCount }, (_, i) => {
      const angle = (i / atomCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.38;
      const radial = 0.06 + Math.pow(Math.random(), 0.85) * 0.78;
      return {
        x3d: Math.cos(angle) * radial * vw * 0.32,
        y3d: Math.sin(angle) * radial * vh * 0.32,
        z: 0.45 + Math.random() * 1.05,
        zSpeed: 0.013 + Math.random() * 0.02,
        accel: 1.024,
        baseRadius: 3.2 + Math.random() * 3.6,
        spin: Math.random() * Math.PI * 2,
        spinSpeed: (Math.random() - 0.5) * 0.14 + 0.06,
        tone: RADIATION_TONES[i % 3],
        age: 0,
        alpha: 0.92
      };
    });

    let frame = 0;
    let spotAlpha = prefersReducedMotion ? 0.55 : 1.0;
    let spotRadius = 16;
    let coronaAlpha = prefersReducedMotion ? 0.45 : 0.94;
    let coronaRadius = 44;
    let rafId = null;
    const tiltAngle = -0.3;

    function step() {
      frame++;
      const camT = prefersReducedMotion ? 0 : Math.min(1, frame / 55);
      const camEase = 1 - Math.pow(1 - camT, 2);
      const vpX = originX + 0.085 * vw * camEase;
      const vpY = originY - 0.065 * vh * camEase;

      ctx.clearRect(0, 0, vw, vh);

      for (let i = plasmaClouds.length - 1; i >= 0; i--) {
        const c = plasmaClouds[i];
        c.radius += (c.targetR - c.radius) * c.speed;
        c.alpha *= 0.964;
        if (c.alpha <= 0.005) { plasmaClouds.splice(i, 1); continue; }
        const pGrad = ctx.createRadialGradient(vpX, vpY, 0, vpX, vpY, c.radius);
        pGrad.addColorStop(0, rgbaStr(c.tone, c.alpha));
        pGrad.addColorStop(0.45, rgbaStr(c.tone, c.alpha * 0.42));
        pGrad.addColorStop(1, rgbaStr(c.tone, 0));
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.arc(vpX, vpY, c.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = radiationRays.length - 1; i >= 0; i--) {
        const ray = radiationRays[i];
        ray.angle += ray.rotSpeed + 0.0022;
        ray.length += (ray.maxLength - ray.length) * ray.growth;
        ray.alpha *= ray.decay;
        if (ray.alpha <= 0.005) { radiationRays.splice(i, 1); continue; }
        const tipX = vpX + Math.cos(ray.angle) * ray.length;
        const tipY = vpY + Math.sin(ray.angle) * ray.length;
        const rayGrad = ctx.createLinearGradient(vpX, vpY, tipX, tipY);
        rayGrad.addColorStop(0, `rgba(255, 252, 240, ${ray.alpha})`);
        rayGrad.addColorStop(0.2, rgbaStr(ray.tone, ray.alpha * 0.72));
        rayGrad.addColorStop(1, rgbaStr(ray.tone, 0));
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(vpX, vpY);
        ctx.lineTo(vpX + Math.cos(ray.angle - ray.spread) * ray.length, vpY + Math.sin(ray.angle - ray.spread) * ray.length);
        ctx.lineTo(vpX + Math.cos(ray.angle + ray.spread) * ray.length, vpY + Math.sin(ray.angle + ray.spread) * ray.length);
        ctx.closePath();
        ctx.fill();
      }

      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        if (frame < sw.delay) continue;
        sw.radius += sw.speed;
        sw.speed *= 0.976;
        sw.alpha *= 0.95;
        if (sw.alpha <= 0.006 || sw.radius > maxRadius * 1.15) { shockwaves.splice(i, 1); continue; }
        ctx.save();
        ctx.translate(vpX, vpY);
        ctx.rotate(tiltAngle);
        ctx.scale(1, 0.8);
        const outerR = sw.radius + sw.width * 0.55;
        const swGrad = ctx.createRadialGradient(0, 0, Math.max(0, sw.radius - sw.width), 0, 0, outerR);
        swGrad.addColorStop(0, rgbaStr(sw.tone, 0));
        swGrad.addColorStop(0.55, rgbaStr(sw.tone, sw.alpha * 0.25));
        swGrad.addColorStop(0.76, rgbaStr(sw.tone, sw.alpha * 0.62));
        swGrad.addColorStop(0.88, `rgba(255, 252, 244, ${sw.alpha * 0.55})`);
        swGrad.addColorStop(1, rgbaStr(sw.tone, 0));
        ctx.fillStyle = swGrad;
        ctx.beginPath();
        ctx.arc(0, 0, outerR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (let i = portalRings.length - 1; i >= 0; i--) {
        const pr = portalRings[i];
        pr.z -= pr.zSpeed;
        pr.zSpeed *= pr.accel;
        if (pr.z <= 0.06) { portalRings.splice(i, 1); continue; }
        const r = pr.baseRadius / pr.z;
        const curAlpha = pr.alpha * Math.min(1, pr.z / 0.22) * Math.min(1, (1.85 - pr.z) * 0.9);
        if (curAlpha <= 0.005 || r > maxRadius * 1.8) { portalRings.splice(i, 1); continue; }
        ctx.save();
        ctx.translate(vpX - (1.0 - pr.z) * 28, vpY + (1.0 - pr.z) * 18);
        ctx.rotate(tiltAngle * 0.65);
        ctx.scale(1, 0.86);
        const ringGrad = ctx.createRadialGradient(0, 0, Math.max(0, r - 24), 0, 0, r + 24);
        ringGrad.addColorStop(0, rgbaStr(pr.tone, 0));
        ringGrad.addColorStop(0.5, rgbaStr(pr.tone, curAlpha));
        ringGrad.addColorStop(1, rgbaStr(pr.tone, 0));
        ctx.strokeStyle = ringGrad;
        ctx.lineWidth = Math.max(2, 10 / pr.z);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = warpStreaks.length - 1; i >= 0; i--) {
        const s = warpStreaks[i];
        s.life++;
        s.prevZ = s.z;
        s.z -= prefersReducedMotion ? s.zSpeed * 0.45 : s.zSpeed;
        if (!prefersReducedMotion) s.zSpeed *= s.accel;
        if (s.z <= 0.04 || s.life >= s.maxLife) { warpStreaks.splice(i, 1); continue; }
        const sx = vpX + s.x3d / s.z - (1.2 - s.z) * 42;
        const sy = vpY + s.y3d / s.z + (1.2 - s.z) * 28;
        const px = vpX + s.x3d / s.prevZ - (1.2 - s.prevZ) * 42;
        const py = vpY + s.y3d / s.prevZ + (1.2 - s.prevZ) * 28;
        if (sx < -120 || sx > vw + 120 || sy < -120 || sy > vh + 120) { warpStreaks.splice(i, 1); continue; }
        const curAlpha = s.alpha * Math.min(1, (1.4 - s.z) * 0.9) * Math.max(0, 1 - Math.pow(s.life / s.maxLife, 1.5));
        const tone = lerpTone(s.startTone, s.coolTone, s.life / s.maxLife);
        const width = s.baseWidth * (0.65 + (1.2 - s.z) * 1.1);
        const streakGrad = ctx.createLinearGradient(px, py, sx, sy);
        streakGrad.addColorStop(0, rgbaStr(tone, 0));
        streakGrad.addColorStop(0.5, rgbaStr(tone, curAlpha * 0.55));
        streakGrad.addColorStop(1, rgbaStr(tone, curAlpha));
        ctx.strokeStyle = streakGrad;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(sx, sy);
        ctx.stroke();
        drawGradientOrb(ctx, sx, sy, width * 2.1, tone, curAlpha * 0.9);
      }

      for (let i = zoomAtoms.length - 1; i >= 0; i--) {
        const a = zoomAtoms[i];
        a.age++;
        a.spin += a.spinSpeed;
        a.z -= prefersReducedMotion ? a.zSpeed * 0.45 : a.zSpeed;
        if (!prefersReducedMotion) a.zSpeed *= a.accel;
        if (a.z <= 0.06) { zoomAtoms.splice(i, 1); continue; }
        const sx = vpX + a.x3d / a.z - (1.2 - a.z) * 38;
        const sy = vpY + a.y3d / a.z + (1.2 - a.z) * 24;
        if (sx < -60 || sx > vw + 60 || sy < -60 || sy > vh + 60) { zoomAtoms.splice(i, 1); continue; }
        const scale = Math.min(2.2, 0.55 / Math.max(0.18, a.z));
        drawRadiativeAtom(ctx, sx, sy, a.baseRadius * scale, a.spin, a.tone, a.alpha * Math.min(1, a.age / 8) * (a.z < 0.2 ? a.z / 0.2 : 1));
      }

      if (coronaAlpha > 0.008) {
        coronaRadius += (maxRadius * 0.34 - coronaRadius) * 0.14;
        const cg = ctx.createRadialGradient(vpX, vpY, 0, vpX, vpY, coronaRadius);
        cg.addColorStop(0, `rgba(255, 255, 255, ${coronaAlpha})`);
        cg.addColorStop(0.22, `rgba(253, 224, 155, ${coronaAlpha * 0.92})`);
        cg.addColorStop(0.48, `rgba(217, 119, 6, ${coronaAlpha * 0.56})`);
        cg.addColorStop(0.76, `rgba(37, 99, 235, ${coronaAlpha * 0.24})`);
        cg.addColorStop(1, 'rgba(37, 99, 235, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(vpX, vpY, coronaRadius, 0, Math.PI * 2);
        ctx.fill();
        coronaAlpha *= 0.9;
      }

      if (spotAlpha > 0.008) {
        spotRadius += 4.2;
        const sg = ctx.createRadialGradient(vpX, vpY, 0, vpX, vpY, spotRadius);
        sg.addColorStop(0, `rgba(255, 255, 255, ${spotAlpha})`);
        sg.addColorStop(0.42, `rgba(255, 250, 232, ${spotAlpha * 0.95})`);
        sg.addColorStop(0.75, `rgba(245, 158, 11, ${spotAlpha * 0.52})`);
        sg.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(vpX, vpY, spotRadius, 0, Math.PI * 2);
        ctx.fill();
        spotAlpha *= 0.87;
      }

      const alive =
        spotAlpha > 0.008 ||
        coronaAlpha > 0.008 ||
        plasmaClouds.length > 0 ||
        portalRings.length > 0 ||
        radiationRays.length > 0 ||
        shockwaves.length > 0 ||
        warpStreaks.length > 0 ||
        zoomAtoms.length > 0;

      if (alive) {
        rafId = requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, vw, vh);
        rafId = null;
      }
    }

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, vw, vh);
    };
  }

  function AtomEmblem() {
    return h(
      'div',
      { className: 'spa-atom-wrap', 'aria-hidden': 'true' },
      h(
        'svg',
        { className: 'spa-atom-svg', viewBox: '0 0 120 120' },
        h(
          'defs',
          null,
          h(
            'radialGradient',
            { id: 'spaNucleusGlow', cx: '50%', cy: '50%', r: '50%' },
            h('stop', { offset: '0%', stopColor: '#ffffff' }),
            h('stop', { offset: '32%', stopColor: '#f59e0b', stopOpacity: '0.72' }),
            h('stop', { offset: '68%', stopColor: '#2563eb', stopOpacity: '0.22' }),
            h('stop', { offset: '100%', stopColor: '#ffffff', stopOpacity: '0' })
          ),
          h(
            'linearGradient',
            { id: 'spaOrbitBlue', x1: '0%', y1: '0%', x2: '100%', y2: '0%' },
            h('stop', { offset: '0%', stopColor: '#2563eb', stopOpacity: '0.14' }),
            h('stop', { offset: '50%', stopColor: '#1d4ed8', stopOpacity: '0.78' }),
            h('stop', { offset: '100%', stopColor: '#2563eb', stopOpacity: '0.14' })
          ),
          h(
            'linearGradient',
            { id: 'spaOrbitWarm', x1: '0%', y1: '0%', x2: '100%', y2: '0%' },
            h('stop', { offset: '0%', stopColor: '#d97706', stopOpacity: '0.14' }),
            h('stop', { offset: '50%', stopColor: '#b45309', stopOpacity: '0.78' }),
            h('stop', { offset: '100%', stopColor: '#d97706', stopOpacity: '0.14' })
          ),
          h(
            'linearGradient',
            { id: 'spaOrbitSlate', x1: '0%', y1: '0%', x2: '100%', y2: '0%' },
            h('stop', { offset: '0%', stopColor: '#475569', stopOpacity: '0.12' }),
            h('stop', { offset: '50%', stopColor: '#334155', stopOpacity: '0.65' }),
            h('stop', { offset: '100%', stopColor: '#475569', stopOpacity: '0.12' })
          ),
          h(
            'radialGradient',
            { id: 'spaElectronBlue', cx: '50%', cy: '50%', r: '50%' },
            h('stop', { offset: '0%', stopColor: '#ffffff' }),
            h('stop', { offset: '45%', stopColor: '#2563eb' }),
            h('stop', { offset: '100%', stopColor: '#2563eb', stopOpacity: '0' })
          ),
          h(
            'radialGradient',
            { id: 'spaElectronWarm', cx: '50%', cy: '50%', r: '50%' },
            h('stop', { offset: '0%', stopColor: '#ffffff' }),
            h('stop', { offset: '45%', stopColor: '#d97706' }),
            h('stop', { offset: '100%', stopColor: '#d97706', stopOpacity: '0' })
          )
        ),
        h(
          'g',
          { transform: 'rotate(-28 60 60)' },
          h('ellipse', { className: 'spa-atom-orbit spa-atom-orbit-1', cx: 60, cy: 60, rx: 48, ry: 18, strokeDasharray: '180 28' }),
          h('circle', { cx: 60, cy: 60, r: 5.5, fill: 'url(#spaElectronBlue)' },
            h('animateMotion', { dur: '2.5s', repeatCount: 'indefinite', path: 'M 48 0 A 48 18 0 1 1 -48 0 A 48 18 0 1 1 48 0' })
          )
        ),
        h(
          'g',
          { transform: 'rotate(32 60 60)' },
          h('ellipse', { className: 'spa-atom-orbit spa-atom-orbit-2', cx: 60, cy: 60, rx: 48, ry: 18, strokeDasharray: '172 36' }),
          h('circle', { cx: 60, cy: 60, r: 5.2, fill: 'url(#spaElectronWarm)' },
            h('animateMotion', { dur: '3.2s', repeatCount: 'indefinite', path: 'M -48 0 A 48 18 0 1 1 48 0 A 48 18 0 1 1 -48 0' })
          )
        ),
        h(
          'g',
          { transform: 'rotate(90 60 60)' },
          h('ellipse', { className: 'spa-atom-orbit spa-atom-orbit-3', cx: 60, cy: 60, rx: 48, ry: 18, strokeDasharray: '168 40' }),
          h('circle', { cx: 60, cy: 60, r: 5, fill: 'url(#spaElectronBlue)' },
            h('animateMotion', { dur: '2.1s', repeatCount: 'indefinite', path: 'M 48 0 A 48 18 0 1 1 -48 0 A 48 18 0 1 1 48 0' })
          )
        ),
        h('circle', { cx: 60, cy: 60, r: 23, fill: 'url(#spaNucleusGlow)', opacity: '0.9' }),
        h(
          'g',
          { className: 'spa-nucleus-core' },
          h('circle', { cx: 57.5, cy: 58.5, r: 3.8, fill: '#2563eb', opacity: '0.9' }),
          h('circle', { cx: 62.5, cy: 59.5, r: 3.7, fill: '#d97706', opacity: '0.9' }),
          h('circle', { cx: 60, cy: 62.5, r: 3.6, fill: '#9a3412', opacity: '0.85' }),
          h('circle', { cx: 60, cy: 57.5, r: 3.2, fill: '#ffffff' })
        )
      )
    );
  }

  function SingularityRing({ phase, onIgnite, loading }) {
    const ringRef = useRef(null);

    const handleMouseMove = (e) => {
      if (phase !== 'home' || !ringRef.current) return;
      const rect = ringRef.current.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      ringRef.current.style.animation = 'none';
      ringRef.current.style.transform = `rotateY(${nx * 13}deg) rotateX(${-ny * 13}deg) scale(1.025)`;
    };

    const handleMouseLeave = () => {
      if (phase !== 'home' || !ringRef.current) return;
      ringRef.current.style.transform = '';
      ringRef.current.style.animation = '';
    };

    const handleClick = () => {
      if (!ringRef.current) return;
      const rect = ringRef.current.getBoundingClientRect();
      onIgnite(rect.left + rect.width / 2, rect.top + rect.height / 2);
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleClick();
      }
    };

    const className =
      'singularity-portal' +
      (phase === 'charging' ? ' is-charging' : '') +
      (phase === 'exploding' ? ' is-exploding' : '');

    return h(
      'div',
      { className: 'singularity-portal-wrap' },
      h('div', { className: 'singularity-portal-halo', 'aria-hidden': 'true' }),
      h('div', { className: 'singularity-portal-ring', 'aria-hidden': 'true' }),
      h(
        'div',
        {
          ref: ringRef,
          className,
          role: 'button',
          tabIndex: 0,
          'aria-label': 'Ignite Big Bang animation and reveal Quantum Mechanics page',
          onClick: handleClick,
          onKeyDown: handleKeyDown,
          onMouseMove: handleMouseMove,
          onMouseLeave: handleMouseLeave
        },
        h(AtomEmblem),
        h('div', { className: 'singularity-portal-eyebrow' }, 'Quantum World'),
        h('h2', { className: 'singularity-portal-title' }, 'Quantum Mechanics'),
        h(
          'p',
          { className: 'singularity-portal-desc' },
          '"Inside awaits a spooky, dangerous, and mysterious quantum realm."'
        ),
        h(
          'span',
          { className: 'singularity-portal-cta' },
          h('span', { className: 'spa-cta-dot', 'aria-hidden': 'true' }),
          loading ? 'Loading...' : 'Click to Ignite'
        )
      ),
      loading ? h('div', { className: 'spa-loading-note' }, 'Loading Quantum Mechanics...') : null
    );
  }

  function QuantumContentView({ html, fallbackIframe, onBack, onReplay, prefersReducedMotion }) {
    const contentRef = useRef(null);
    const ambientRef = useRef(null);
    const [revealed, setRevealed] = useState(false);

    useEffect(() => {
      const id = requestAnimationFrame(() => setRevealed(true));
      return () => cancelAnimationFrame(id);
    }, []);

    // Ambient cosmos particles canvas
    useEffect(() => {
      if (fallbackIframe || !ambientRef.current) return;
      const canvas = ambientRef.current;
      const ctx = canvas.getContext('2d');
      let vw = window.innerWidth;
      let vh = window.innerHeight;
      let rafId = null;

      function resize() {
        vw = window.innerWidth;
        vh = window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(vw * dpr);
        canvas.height = Math.floor(vh * dpr);
        canvas.style.width = vw + 'px';
        canvas.style.height = vh + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      resize();
      window.addEventListener('resize', resize);

      const motes = Array.from({ length: 64 }, (_, idx) => ({
        x: Math.random() * vw,
        y: Math.random() * vh,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        r: 1.6 + Math.random() * 2.4,
        tone: RADIATION_TONES[idx % RADIATION_TONES.length],
        alpha: 0.14 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
        isMiniAtom: idx % 4 === 0,
        atomRadius: 4.5 + Math.random() * 3.2
      }));

      let tick = 0;
      function render() {
        ctx.clearRect(0, 0, vw, vh);
        tick += 0.012;
        for (const m of motes) {
          if (!prefersReducedMotion) {
            m.x += m.vx;
            m.y += m.vy;
          }
          if (m.x < -24) m.x = vw + 24;
          if (m.x > vw + 24) m.x = -24;
          if (m.y < -24) m.y = vh + 24;
          if (m.y > vh + 24) m.y = -24;
          const pulse = 0.7 + 0.3 * Math.sin(tick + m.phase);
          if (m.isMiniAtom) {
            drawRadiativeAtom(ctx, m.x, m.y, m.atomRadius, tick * 0.8 + m.phase, m.tone, m.alpha * 0.85 * pulse);
          } else {
            drawGradientOrb(ctx, m.x, m.y, m.r, m.tone, m.alpha * pulse);
          }
        }
        rafId = requestAnimationFrame(render);
      }

      rafId = requestAnimationFrame(render);
      return () => {
        window.removeEventListener('resize', resize);
        if (rafId) cancelAnimationFrame(rafId);
      };
    }, [fallbackIframe, prefersReducedMotion]);

    // Procedural containment globe mist canvases inside loaded q_m.html content
    useEffect(() => {
      if (fallbackIframe || !contentRef.current) return;
      const root = contentRef.current;
      const instances = [];

      GLOBE_PRESETS.forEach((preset) => {
        const el = root.querySelector(preset.selector);
        if (!el) return;
        const existing = el.querySelector('.globe-mist-canvas');
        if (existing) existing.remove();

        const canvas = document.createElement('canvas');
        canvas.className = 'globe-mist-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        el.prepend(canvas);
        const ctx = canvas.getContext('2d');

        const puffs = Array.from({ length: 14 }, (_, idx) => ({
          angle: (idx / 14) * Math.PI * 2 + Math.random() * 0.5,
          dist: 0.12 + Math.random() * 0.52,
          x: Math.random(),
          y: Math.random(),
          rScale: 0.28 + Math.random() * 0.28,
          phase: Math.random() * Math.PI * 2,
          color: preset.mistColors[idx % preset.mistColors.length],
          driftRate: (0.4 + Math.random() * 0.8) * preset.speed
        }));

        const embers = Array.from({ length: 18 }, () => ({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 0.0022,
          vy: -(0.001 + Math.random() * 0.0028) * preset.speed,
          r: 0.9 + Math.random() * 1.8,
          phase: Math.random() * Math.PI * 2
        }));

        const inst = { el, canvas, ctx, preset, puffs, embers, size: 300, hovered: false };
        const onEnter = () => { inst.hovered = true; };
        const onLeave = () => { inst.hovered = false; };
        el.addEventListener('mouseenter', onEnter);
        el.addEventListener('mouseleave', onLeave);
        inst.cleanup = () => {
          el.removeEventListener('mouseenter', onEnter);
          el.removeEventListener('mouseleave', onLeave);
          canvas.remove();
        };
        instances.push(inst);
      });

      function resizeGlobes() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        instances.forEach((g) => {
          const size = Math.max(200, Math.round(g.el.offsetWidth || 300));
          g.size = size;
          g.canvas.width = Math.floor(size * dpr);
          g.canvas.height = Math.floor(size * dpr);
          g.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        });
      }

      resizeGlobes();
      window.addEventListener('resize', resizeGlobes);

      let tick = 0;
      let rafId = null;
      function render() {
        tick += prefersReducedMotion ? 0.002 : 0.018;
        instances.forEach((g) => {
          const { ctx, size, preset, puffs, embers, hovered } = g;
          const cx = size / 2;
          const cy = size / 2;
          const speedBoost = hovered ? 1.55 : 1.0;

          ctx.clearRect(0, 0, size, size);

          const pulse = 0.78 + 0.22 * Math.sin(tick * 1.6 * preset.speed);
          const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * (hovered ? 0.46 : 0.4));
          coreGrad.addColorStop(0, preset.coreGlow);
          coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.globalAlpha = pulse;
          ctx.fillStyle = coreGrad;
          ctx.beginPath();
          ctx.arc(cx, cy, size * 0.46, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalCompositeOperation = 'lighter';
          puffs.forEach((p) => {
            let px, py;
            const t = tick * p.driftRate * speedBoost;
            if (preset.mode === 'swirl') {
              const a = p.angle + t * 0.45;
              const d = p.dist * (0.85 + 0.15 * Math.sin(t + p.phase));
              px = cx + Math.cos(a) * d * size * 0.62;
              py = cy + Math.sin(a) * d * size * 0.62;
            } else if (preset.mode === 'rise' || preset.mode === 'boil') {
              if (!prefersReducedMotion) {
                p.y -= 0.0018 * p.driftRate * speedBoost;
                if (p.y < -0.25) p.y = 1.25;
              }
              px = p.x * size + Math.sin(t + p.phase) * size * 0.12;
              py = p.y * size;
            } else {
              if (!prefersReducedMotion) {
                p.x += 0.0014 * p.driftRate * speedBoost;
                if (p.x > 1.25) p.x = -0.25;
              }
              px = p.x * size;
              py = p.y * size + Math.cos(t + p.phase) * size * 0.09;
            }
            const pr = size * p.rScale;
            const mGrad = ctx.createRadialGradient(px, py, 0, px, py, pr);
            mGrad.addColorStop(0, p.color);
            mGrad.addColorStop(0.6, p.color.replace(/[\d.]+\)$/, '0.05)'));
            mGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.globalAlpha = hovered ? 0.95 : 0.78;
            ctx.fillStyle = mGrad;
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.fill();
          });

          embers.forEach((e) => {
            if (!prefersReducedMotion) {
              e.x += e.vx * speedBoost;
              e.y += e.vy * speedBoost;
              if (e.y < -0.05) { e.y = 1.05; e.x = Math.random(); }
              if (e.x < -0.05) e.x = 1.05;
              if (e.x > 1.05) e.x = -0.05;
            }
            ctx.globalAlpha = (0.45 + 0.55 * Math.sin(tick * 2.4 + e.phase)) * (hovered ? 0.95 : 0.7);
            ctx.fillStyle = preset.emberColor;
            ctx.beginPath();
            ctx.arc(e.x * size, e.y * size, e.r, 0, Math.PI * 2);
            ctx.fill();
          });

          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 1;
        });
        rafId = requestAnimationFrame(render);
      }

      rafId = requestAnimationFrame(render);
      return () => {
        window.removeEventListener('resize', resizeGlobes);
        if (rafId) cancelAnimationFrame(rafId);
        instances.forEach((g) => g.cleanup());
      };
    }, [html, fallbackIframe, prefersReducedMotion]);

    return h(
      'div',
      { className: 'spa-qm-view' },
      fallbackIframe
        ? h('iframe', {
            className: 'spa-qm-iframe',
            src: 'pages/q_m.html',
            title: 'Quantum Mechanics'
          })
        : [
            h('div', { key: 'bg', className: 'spa-bg-artwork', 'aria-hidden': 'true' }),
            h('canvas', { key: 'amb', id: 'spa-ambient-cosmos', ref: ambientRef, 'aria-hidden': 'true' }),
            h(
              'main',
              { key: 'main', className: 'spa-page-shell' },
              h('div', {
                ref: contentRef,
                className: 'entry_anim' + (revealed ? ' is-revealed' : ''),
                dangerouslySetInnerHTML: { __html: html }
              })
            )
          ],
      h(
        'div',
        { className: 'spa-controls' },
        h(
          'button',
          { type: 'button', className: 'spa-control-btn', onClick: onBack },
          '← Back to Home'
        ),
        !fallbackIframe
          ? h(
              'button',
              { type: 'button', className: 'spa-control-btn', onClick: onReplay },
              '↻ Replay Ignition'
            )
          : null
      )
    );
  }

  function SingularityApp() {
    const [phase, setPhase] = useState('home'); // 'home' | 'charging' | 'exploding' | 'loaded'
    const [loading, setLoading] = useState(false);
    const [qmHtml, setQmHtml] = useState('');
    const [fallbackIframe, setFallbackIframe] = useState(false);
    const bangCanvasRef = useRef(null);
    const stopZoomRef = useRef(null);
    const busyRef = useRef(false);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const loadQmContent = useCallback(async () => {
      if (qmHtml) return { html: qmHtml, iframe: false };
      if (window.location.protocol === 'file:') {
        return { html: '', iframe: true };
      }
      try {
        const res = await fetch('pages/q_m.html', { cache: 'no-cache' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const text = await res.text();
        const doc = new DOMParser().parseFromString(text, 'text/html');
        const entry = doc.querySelector('#entryContent');
        if (!entry) throw new Error('Missing #entryContent');
        // Rewrite paths relative to pages/q_m.html so they work from root index.html
        const resolveFromPages = (raw) => {
          if (!raw) return raw;
          const trimmed = raw.trim();
          if (
            trimmed.startsWith('#') ||
            trimmed.startsWith('/') ||
            /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(trimmed) ||
            /^(?:mailto|tel|javascript|data):/i.test(trimmed)
          ) {
            return trimmed;
          }
          if (trimmed.startsWith('../')) return trimmed.slice(3);
          return 'pages/' + trimmed.replace(/^\.\//, '');
        };
        entry.querySelectorAll('[src]').forEach((el) => {
          el.setAttribute('src', resolveFromPages(el.getAttribute('src')));
        });
        entry.querySelectorAll('[href]').forEach((el) => {
          el.setAttribute('href', resolveFromPages(el.getAttribute('href')));
        });
        return { html: entry.innerHTML, iframe: false };
      } catch (err) {
        console.warn('SPA fetch fallback to iframe for pages/q_m.html:', err);
        return { html: '', iframe: true };
      }
    }, [qmHtml]);

    const igniteAndLoad = useCallback(
      async (originX, originY) => {
        if (busyRef.current || phase === 'loaded') return;
        busyRef.current = true;
        setLoading(true);

        const contentPromise = loadQmContent();
        setPhase('charging');

        const chargeDelay = prefersReducedMotion ? 40 : 150;
        setTimeout(async () => {
          setPhase('exploding');
          if (stopZoomRef.current) stopZoomRef.current();
          stopZoomRef.current = launchUniverseZoom(
            bangCanvasRef.current,
            originX,
            originY,
            prefersReducedMotion
          );

          const result = await contentPromise;
          setQmHtml(result.html);
          setFallbackIframe(result.iframe);
          setLoading(false);
          setPhase('loaded');
          document.body.classList.add('spa-qm-active');
          window.scrollTo(0, 0);
          if (window.location.hash !== '#quantum-mechanics') {
            window.history.pushState({ view: 'qm' }, '', '#quantum-mechanics');
          }
          busyRef.current = false;
        }, chargeDelay);
      },
      [loadQmContent, phase, prefersReducedMotion]
    );

    const handleBackHome = useCallback(() => {
      if (stopZoomRef.current) {
        stopZoomRef.current();
        stopZoomRef.current = null;
      }
      document.body.classList.remove('spa-qm-active');
      setPhase('home');
      setLoading(false);
      busyRef.current = false;
      window.scrollTo(0, 0);
      if (window.location.hash === '#quantum-mechanics') {
        window.history.pushState({ view: 'home' }, '', window.location.pathname + window.location.search);
      }
    }, []);

    const handleReplay = useCallback(() => {
      handleBackHome();
      setTimeout(() => {
        igniteAndLoad(window.innerWidth / 2, 160);
      }, 120);
    }, [handleBackHome, igniteAndLoad]);

    // Sync with browser Back / Forward & direct #quantum-mechanics URL
    useEffect(() => {
      const syncFromHash = () => {
        if (window.location.hash === '#quantum-mechanics') {
          if (phase !== 'loaded' && !busyRef.current) {
            loadQmContent().then((result) => {
              setQmHtml(result.html);
              setFallbackIframe(result.iframe);
              setPhase('loaded');
              document.body.classList.add('spa-qm-active');
              window.scrollTo(0, 0);
            });
          }
        } else if (phase === 'loaded') {
          document.body.classList.remove('spa-qm-active');
          setPhase('home');
          busyRef.current = false;
        }
      };

      syncFromHash();
      window.addEventListener('popstate', syncFromHash);
      return () => window.removeEventListener('popstate', syncFromHash);
    }, [loadQmContent, phase]);

    // Hook the "Quantum mechanics" button in index.html to launch the same SPA workflow
    useEffect(() => {
      const link = document.querySelector('a[href="pages/q_m.html"]');
      if (!link) return;
      const onClick = (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        const rect = link.getBoundingClientRect();
        igniteAndLoad(rect.left + rect.width / 2, rect.top + rect.height / 2);
      };
      link.addEventListener('click', onClick);
      return () => link.removeEventListener('click', onClick);
    }, [igniteAndLoad]);

    return h(
      React.Fragment,
      null,
      h('canvas', { id: 'spa-bigbang-canvas', ref: bangCanvasRef, 'aria-hidden': 'true' }),
      phase === 'loaded'
        ? h(QuantumContentView, {
            html: qmHtml,
            fallbackIframe,
            onBack: handleBackHome,
            onReplay: handleReplay,
            prefersReducedMotion
          })
        : h(SingularityRing, {
            phase,
            onIgnite: igniteAndLoad,
            loading
          })
    );
  }

  function mount() {
    const rootEl = document.getElementById('singularity-spa-root');
    if (!rootEl || !window.React || !window.ReactDOM) return;
    const root = ReactDOM.createRoot(rootEl);
    root.render(h(SingularityApp));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
