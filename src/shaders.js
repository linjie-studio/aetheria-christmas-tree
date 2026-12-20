export const TREE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uMorph;
  uniform float uBuild;
  uniform float uAudioEnergy;
  uniform float uShockwave;
  uniform vec3 uPointer3D;
  uniform float uPointerActive;

  uniform vec3 uFoliageDeep;
  uniform vec3 uFoliageBright;
  uniform vec3 uGoldPrimary;
  uniform vec3 uGoldWarm;
  uniform vec3 uAccentGem;

  attribute vec3 aGalaxyPos;
  attribute vec4 aMeta; // x: type (0 foliage, 1 fairy, 2 gem, 3 core), y: heightNorm, z: phase, w: baseSize

  varying vec3 vColor;
  varying float vType;
  varying float vAlpha;
  varying float vTwinkle;

  mat2 rot2D(float a) {
    float s = sin(a);
    float c = cos(a);
    return mat2(c, -s, s, c);
  }

  void main() {
    float pType = aMeta.x;
    float hNorm = aMeta.y;
    float phase = aMeta.z;
    float baseSize = aMeta.w;

    // Opening cinematic weave choreography: particles spiral up from stardust into the tree
    float buildWindow = smoothstep(hNorm * 0.78, hNorm * 0.78 + 0.24, uBuild);
    float buildSwirl = (1.0 - buildWindow);

    // Staggered morph per particle for organic wave choreography
    float delay = hNorm * 0.28 + fract(phase * 1.73) * 0.14;
    float localMorph = smoothstep(0.0, 1.0, clamp((uMorph * 1.42) - delay, 0.0, 1.0));
    float swirlArc = sin(localMorph * 3.14159265);

    // Subtle living breeze on tree needles
    vec3 treePos = position;
    float breeze = sin(uTime * 1.35 + phase * 6.28 + treePos.y * 0.65) * 0.05 * (0.25 + hNorm);
    treePos.x += breeze;
    treePos.z += cos(uTime * 1.1 + phase * 6.28) * 0.04 * (0.25 + hNorm);

    // Pre-build stardust swirl position
    float seedAngle = phase * 6.28318 + uTime * 0.65;
    float seedRadius = 2.5 + fract(phase * 11.3) * 9.5;
    vec3 birthPos = vec3(
      cos(seedAngle) * seedRadius,
      0.6 + fract(phase * 7.1) * 3.8,
      sin(seedAngle) * seedRadius
    );
    treePos = mix(birthPos, treePos, buildWindow);
    treePos.xz = rot2D(buildSwirl * 3.8) * treePos.xz;

    // Gentle galactic orbital rotation when dispersed
    vec3 galPos = aGalaxyPos;
    float galOrbit = uTime * (0.14 + 0.12 * (1.0 - smoothstep(0.0, 18.0, length(galPos.xz))));
    galPos.xz = rot2D(galOrbit) * galPos.xz;
    galPos.y += sin(uTime * 0.8 + phase * 10.0) * 0.35;

    // Blend with vortex twist during transition
    vec3 pos = mix(treePos, galPos, localMorph);
    float twistAngle = swirlArc * (2.6 - hNorm * 1.4);
    pos.xz = rot2D(twistAngle) * pos.xz;
    pos.y += swirlArc * sin(phase * 12.56) * 1.6;

    // Shockwave energy ring sweeping from bottom to top
    float waveDist = abs(hNorm - uShockwave);
    float shock = smoothstep(0.16, 0.0, waveDist) * step(0.001, uShockwave) * step(uShockwave, 1.25);
    vec2 radialDir = normalize(pos.xz + vec2(0.0001));
    pos.xz += radialDir * shock * (0.55 + 0.35 * (1.0 - hNorm));
    pos.y += shock * 0.25;

    // 3D Pointer magic repulsion & swirl eddy
    float pointerGlow = 0.0;
    if (uPointerActive > 0.01) {
      vec3 toParticle = pos - uPointer3D;
      float dist = length(toParticle);
      float influence = smoothstep(4.2, 0.0, dist) * uPointerActive;
      if (influence > 0.001) {
        vec3 pushDir = normalize(toParticle + vec3(0.0001));
        vec3 swirlDir = normalize(vec3(-toParticle.z, 0.4, toParticle.x) + vec3(0.0001));
        pos += (pushDir * 0.95 + swirlDir * 0.85) * influence;
        pointerGlow = influence;
      }
    }

    // Color assignment by particle role
    vec3 col;
    float twinkle = 0.78 + 0.22 * sin(uTime * (2.0 + fract(phase * 3.1) * 3.2) + phase * 31.4);

    if (pType < 0.5) {
      // Foliage needles (NormalBlending): rich deep interior to luminous frosty tips
      float tipMix = clamp(fract(phase * 7.3) * 0.68 + hNorm * 0.32, 0.0, 1.0);
      col = mix(uFoliageDeep, uFoliageBright, tipMix);
      float frostTip = smoothstep(0.86, 1.0, fract(phase * 13.7));
      col = mix(col, uGoldPrimary * 0.9, frostTip * 0.38);
      col *= (0.72 + 0.24 * twinkle + uAudioEnergy * 0.12);
    } else if (pType < 1.5) {
      // Fairy lights (AdditiveBlending): crisp warm pinpoint sparkles
      col = mix(uGoldWarm, uGoldPrimary, fract(phase * 5.7));
      float spark = pow(0.5 + 0.5 * sin(uTime * (3.0 + fract(phase * 9.1) * 4.0) + phase * 40.0), 2.2);
      twinkle = 0.45 + 0.75 * spark;
      col *= (0.74 + twinkle * 0.52 + uAudioEnergy * 0.38);
    } else if (pType < 2.5) {
      // Gem sparkles (AdditiveBlending)
      col = mix(uAccentGem, vec3(1.0), 0.18 + 0.22 * twinkle);
      col *= (0.85 + uAudioEnergy * 0.42);
    } else {
      // Subtle warm/silver interior core glow
      col = mix(uGoldWarm, uGoldPrimary, hNorm);
      col *= (0.48 + 0.18 * sin(uTime * 2.0 + hNorm * 8.0) + uAudioEnergy * 0.22);
    }

    // Add shockwave & cursor stardust highlight (restrained silky shimmer)
    col = mix(col, uGoldPrimary * 1.15, clamp(shock * 0.42 + pointerGlow * 0.48, 0.0, 1.0));

    // Galaxy mode shifts foliage slightly toward starlight
    col = mix(col, mix(uFoliageBright, uGoldPrimary, fract(phase * 4.3)) * 0.95, localMorph * 0.45);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float sizeBoost = 1.0 + shock * 0.45 + pointerGlow * 0.35 + (pType > 0.5 ? uAudioEnergy * 0.25 : uAudioEnergy * 0.05);
    float perspectiveSize = baseSize * sizeBoost * uPixelRatio * (34.0 / max(1.0, -mvPosition.z));
    gl_PointSize = clamp(perspectiveSize, 1.3, 15.0);

    float buildFade = smoothstep(0.0, 0.18, uBuild) * (0.28 + 0.72 * buildWindow);
    vColor = col;
    vType = pType;
    vTwinkle = twinkle;
    vAlpha = (pType < 0.5 ? 0.86 : (pType < 1.5 ? 0.64 : (pType < 2.5 ? 0.72 : 0.16))) * buildFade;
  }
`;

export const TREE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vType;
  varying float vAlpha;
  varying float vTwinkle;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float alpha;
    vec3 finalCol = vColor;

    if (vType > 0.5 && vType < 2.5) {
      // Delicate 6-pointed diffraction star for fairy lights & gems
      float core = exp(-d * 12.0);
      float halo = smoothstep(0.5, 0.0, d) * 0.24;

      float r1 = exp(-abs(uv.y) * 34.0) * smoothstep(0.5, 0.0, abs(uv.x));
      vec2 rot60 = vec2(uv.x * 0.5 - uv.y * 0.866, uv.x * 0.866 + uv.y * 0.5);
      float r2 = exp(-abs(rot60.y) * 38.0) * smoothstep(0.45, 0.0, abs(rot60.x));
      vec2 rot120 = vec2(uv.x * 0.5 + uv.y * 0.866, -uv.x * 0.866 + uv.y * 0.5);
      float r3 = exp(-abs(rot120.y) * 38.0) * smoothstep(0.45, 0.0, abs(rot120.x));

      float rays = (r1 + (r2 + r3) * 0.45) * 0.45 * clamp(vTwinkle, 0.35, 1.15);
      alpha = clamp(core * 0.95 + halo + rays, 0.0, 1.0) * vAlpha;
      finalCol = mix(finalCol, vec3(1.0), core * 0.35);
    } else if (vType < 0.5) {
      float disc = smoothstep(0.5, 0.14, d);
      alpha = disc * vAlpha;
    } else {
      float soft = smoothstep(0.5, 0.0, d);
      alpha = soft * vAlpha;
    }

    gl_FragColor = vec4(finalCol, alpha);
  }
`;

export const RIBBON_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uMorph;
  uniform float uBuild;
  uniform float uAudioEnergy;
  uniform float uShockwave;
  uniform vec3 uGoldPrimary;
  uniform vec3 uGoldWarm;

  attribute vec3 aGalaxyPos;
  attribute vec3 aRibbonMeta; // x: progress 0..1, y: strand (0 or 1), z: seed

  varying vec3 vColor;
  varying float vAlpha;

  mat2 rot2D(float a) {
    float s = sin(a);
    float c = cos(a);
    return mat2(c, -s, s, c);
  }

  void main() {
    float prog = aRibbonMeta.x;
    float strand = aRibbonMeta.y;
    float seed = aRibbonMeta.z;

    float buildMask = smoothstep(prog * 0.82, prog * 0.82 + 0.14, uBuild);
    float localMorph = smoothstep(0.0, 1.0, clamp(uMorph * 1.3 - prog * 0.22, 0.0, 1.0));
    float swirlArc = sin(localMorph * 3.14159265);

    vec3 treePos = position;
    float shimmer = sin(prog * 28.0 - uTime * 3.2 + strand * 3.14159) * 0.08;
    treePos.y += shimmer;

    vec3 galPos = aGalaxyPos;
    galPos.xz = rot2D(uTime * 0.16 * (strand > 0.5 ? 1.0 : -0.8)) * galPos.xz;

    vec3 pos = mix(treePos, galPos, localMorph);
    pos.xz = rot2D(swirlArc * 3.2) * pos.xz;

    float flow = pow(0.5 + 0.5 * sin(prog * 22.0 - uTime * 3.8 + strand * 3.14159), 3.0);
    float shock = smoothstep(0.14, 0.0, abs(prog - uShockwave)) * step(0.001, uShockwave) * step(uShockwave, 1.25);

    vec3 col = mix(uGoldWarm, uGoldPrimary, 0.35 + 0.65 * flow);
    col = mix(col, vec3(1.0, 0.98, 0.94), flow * 0.32 + shock * 0.35);
    col *= (0.58 + flow * 0.38 + uAudioEnergy * 0.25 + shock * 0.45);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float pSize = (1.1 + flow * 1.1 + fract(seed * 9.7) * 0.9 + shock * 1.1);
    gl_PointSize = clamp(pSize * uPixelRatio * (30.0 / max(1.0, -mvPosition.z)), 1.0, 11.0);

    vColor = col;
    vAlpha = (0.14 + 0.18 * flow) * buildMask;
  }
`;

export const RIBBON_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float core = exp(-d * 7.5);
    float glow = smoothstep(0.5, 0.0, d) * 0.5;
    gl_FragColor = vec4(vColor, (core + glow) * vAlpha);
  }
`;

export const SILK_RIBBON_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SILK_RIBBON_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uBuild;
  uniform float uMorph;
  uniform float uAudioEnergy;
  uniform vec3 uRibbonColor;
  uniform vec3 uGoldPrimary;

  varying vec2 vUv;

  void main() {
    // Progressive draw along the spiral tube during opening choreography
    float drawMask = smoothstep(vUv.x - 0.06, vUv.x + 0.02, uBuild * 1.08);
    float morphFade = 1.0 - smoothstep(0.0, 0.45, uMorph);

    // Soft traveling glint along the razor-thin silk light thread
    float glint = pow(0.5 + 0.5 * sin(vUv.x * 18.0 - uTime * 2.6), 4.0);
    float endFade = smoothstep(0.0, 0.05, vUv.x) * smoothstep(1.0, 0.93, vUv.x);

    vec3 col = mix(uRibbonColor, uGoldPrimary, glint * 0.5);
    col *= (0.95 + glint * 0.75 + uAudioEnergy * 0.35);

    float alpha = (0.52 + glint * 0.42) * drawMask * morphFade * endFade;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

export const AURORA_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const AURORA_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uAudioEnergy;
  uniform vec3 uSkyTop;
  uniform vec3 uSkyHorizon;
  uniform vec3 uAuroraA;
  uniform vec3 uAuroraB;

  varying vec3 vWorldPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.02 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldPos);
    vec3 sky = mix(uSkyHorizon, uSkyTop, pow(clamp(dir.y * 1.15 + 0.05, 0.0, 1.0), 0.72));

    if (dir.y > -0.02) {
      vec2 p = dir.xz / (dir.y + 0.24);
      float wave1 = fbm(vec2(p.x * 0.55 + uTime * 0.035, p.y * 0.35 - uTime * 0.02));
      float wave2 = fbm(vec2(p.x * 1.1 - uTime * 0.05, p.y * 0.65 + wave1 * 1.6));
      float ribbon = smoothstep(0.40, 0.78, wave2) * smoothstep(0.0, 0.20, dir.y) * smoothstep(0.95, 0.26, dir.y);
      float verticalStreaks = 0.65 + 0.35 * sin(p.x * 6.0 + wave1 * 8.0 + uTime * 0.4);

      vec3 auroraCol = mix(uAuroraA, uAuroraB, smoothstep(0.25, 0.75, wave1));
      sky += auroraCol * ribbon * verticalStreaks * (0.48 + uAudioEnergy * 0.24);
    }

    if (dir.y > 0.02) {
      vec2 starSpace = dir.xz / (dir.y + 0.35) * 90.0;
      vec2 starGrid = floor(starSpace);
      vec2 starUv = fract(starSpace) - 0.5;
      float starRand = hash(starGrid);
      if (starRand > 0.985) {
        // True circular pinpoint star (never a blocky tilted rhombus)
        vec2 jitter = vec2(hash(starGrid + 13.7), hash(starGrid + 41.3)) - 0.5;
        float distToStar = length(starUv - jitter * 0.45);
        float starDot = smoothstep(0.14, 0.0, distToStar);
        float twinkle = 0.45 + 0.55 * sin(uTime * (2.2 + fract(starRand * 17.0) * 2.5) + starRand * 100.0);
        sky += vec3(0.92, 0.96, 1.0) * starDot * twinkle * smoothstep(0.02, 0.22, dir.y) * 0.95;
      }
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export const ICE_FLOOR_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const ICE_FLOOR_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uMorph;
  uniform float uAudioEnergy;
  uniform float uShockwave;
  uniform vec3 uGoldPrimary;
  uniform vec3 uAuroraA;
  uniform vec3 uSkyHorizon;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    float r = length(vWorldPos.xz);
    float fade = smoothstep(38.0, 2.0, r);

    vec3 baseCol = uSkyHorizon * 0.52;

    float centerPool = exp(-r * 0.22) * (0.44 - uMorph * 0.22);
    vec3 poolCol = mix(uAuroraA, uGoldPrimary, 0.55) * centerPool * (0.58 + uAudioEnergy * 0.25);

    // Delicate concentric orbital rings around the tree base
    float ring1 = smoothstep(0.09, 0.0, abs(r - 6.2)) * 0.36;
    float ring2 = smoothstep(0.10, 0.0, abs(r - 9.8)) * 0.20;
    float ring3 = smoothstep(0.11, 0.0, abs(r - 13.6)) * 0.11;
    float ripple = sin(r * 2.2 - uTime * 1.4) * 0.5 + 0.5;
    float shimmer = pow(ripple, 6.0) * exp(-r * 0.11) * 0.12;

    float swRadius = uShockwave * 18.0;
    float swRing = smoothstep(0.8, 0.0, abs(r - swRadius)) * step(0.001, uShockwave) * step(uShockwave, 1.25);

    vec3 col = baseCol + poolCol + uGoldPrimary * (ring1 + ring2 + ring3 + shimmer + swRing * 0.55);
    float alpha = clamp(fade * (0.86 + centerPool * 0.25), 0.0, 0.96);

    gl_FragColor = vec4(col, alpha);
  }
`;

export const SNOW_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec3 uGoldPrimary;

  attribute vec4 aSnowMeta; // x: speed, y: phase, z: size, w: isEmber (0 snow, 1 golden ember)

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float speed = aSnowMeta.x;
    float phase = aSnowMeta.y;
    float size = aSnowMeta.z;
    float isEmber = aSnowMeta.w;

    vec3 pos = position;

    if (isEmber < 0.5) {
      float hSpan = 30.0;
      pos.y = mod(pos.y - uTime * speed, hSpan) - 1.5;
      pos.x += sin(uTime * 0.65 + phase * 6.28 + pos.y * 0.25) * 0.9;
      pos.z += cos(uTime * 0.52 + phase * 6.28 + pos.y * 0.2) * 0.9;
      vColor = vec3(0.88, 0.94, 1.0);
      vAlpha = smoothstep(-1.5, 2.0, pos.y) * smoothstep(28.5, 22.0, pos.y) * 0.42;
    } else {
      float hSpan = 20.0;
      pos.y = mod(pos.y + uTime * speed, hSpan);
      float angle = uTime * 0.45 + phase * 6.28;
      pos.x += sin(angle) * 0.65;
      pos.z += cos(angle) * 0.65;
      vColor = mix(uGoldPrimary, vec3(1.0, 0.96, 0.85), 0.35);
      vAlpha = smoothstep(0.0, 3.0, pos.y) * smoothstep(20.0, 14.0, pos.y) * 0.52;
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = clamp(size * uPixelRatio * (32.0 / max(1.0, -mvPosition.z)), 1.0, 6.5);
  }
`;

export const SNOW_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float glow = smoothstep(0.5, 0.05, d);
    gl_FragColor = vec4(vColor, glow * vAlpha);
  }
`;

export const METEOR_RAIN_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  attribute float aSpeed;
  attribute float aPhase;
  attribute float aTail; // 0 = head (bottom), 1 = tail (top)

  varying float vTail;
  varying float vFade;

  void main() {
    vec3 pos = position;
    float hSpan = 32.0;
    float yHead = mod(pos.y - uTime * aSpeed + aPhase * hSpan, hSpan) - 2.0;
    float streakLen = 1.6 + aSpeed * 0.42;
    pos.y = yHead + aTail * streakLen;

    vTail = aTail;
    vFade = smoothstep(-1.5, 4.0, yHead) * smoothstep(30.0, 22.0, yHead);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const METEOR_RAIN_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uGoldWarm;
  uniform vec3 uGoldPrimary;
  varying float vTail;
  varying float vFade;

  void main() {
    float headGlow = pow(1.0 - vTail, 2.2);
    vec3 col = mix(uGoldWarm, uGoldPrimary, headGlow);
    float alpha = headGlow * vFade * 0.55;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;
