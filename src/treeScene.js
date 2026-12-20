import * as THREE from '../vendor/three/three.module.js';
import { OrbitControls } from '../vendor/three/jsm/controls/OrbitControls.js';
import { EffectComposer } from '../vendor/three/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/three/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/three/jsm/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from '../vendor/three/jsm/environments/RoomEnvironment.js';
import { THEMES, CAMERA_PRESETS } from './themes.js?v=24';
import {
  TREE_VERTEX_SHADER,
  TREE_FRAGMENT_SHADER,
  RIBBON_VERTEX_SHADER,
  RIBBON_FRAGMENT_SHADER,
  SILK_RIBBON_VERTEX_SHADER,
  SILK_RIBBON_FRAGMENT_SHADER,
  AURORA_VERTEX_SHADER,
  AURORA_FRAGMENT_SHADER,
  ICE_FLOOR_VERTEX_SHADER,
  ICE_FLOOR_FRAGMENT_SHADER,
  SNOW_VERTEX_SHADER,
  SNOW_FRAGMENT_SHADER,
  METEOR_RAIN_VERTEX_SHADER,
  METEOR_RAIN_FRAGMENT_SHADER
} from './shaders.js?v=24';

const TREE_HEIGHT = 13.8;
const BASE_RADIUS = 5.35;
const TREE_TIERS = 9;

function getSculptedTreeRadius(hNorm, theta) {
  const taper = Math.pow(1.0 - hNorm, 0.86);
  const tierPos = hNorm * TREE_TIERS;
  const tierFrac = tierPos - Math.floor(tierPos);
  const tierFlare = 0.74 + 0.36 * Math.pow(1.0 - tierFrac, 0.72);
  const branchCount = 7 + Math.floor((1.0 - hNorm) * 7);
  const scallop = 0.90 + 0.14 * Math.cos(theta * branchCount + Math.floor(tierPos) * 1.15);
  return Math.max(0.08, BASE_RADIUS * taper * tierFlare * scallop);
}

function sampleGalaxyPosition(seed1, seed2, seed3) {
  const arm = Math.floor(seed1 * 3);
  const radius = Math.pow(seed2, 0.72) * 16.5 + 0.4;
  const armAngle = (arm / 3) * Math.PI * 2;
  const spinAngle = radius * 0.48;
  const scatter = (seed3 - 0.5) * (0.65 + radius * 0.12);
  const angle = armAngle + spinAngle + scatter;

  const thickness = (Math.random() - 0.5) * (2.6 * Math.exp(-radius * 0.11) + 0.35);
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  const y = thickness + 6.4;

  const tilt = 0.32;
  const ty = (y - 6.4) * Math.cos(tilt) - z * Math.sin(tilt) + 6.4;
  const tz = (y - 6.4) * Math.sin(tilt) + z * Math.cos(tilt);
  return new THREE.Vector3(x, ty, tz);
}

function createStarFlareTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, cx);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.18, 'rgba(240, 248, 255, 0.85)');
  grad.addColorStop(0.45, 'rgba(210, 232, 255, 0.25)');
  grad.addColorStop(1.0, 'rgba(180, 215, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const drawRay = (angle, length, width, alpha) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    const rg = ctx.createLinearGradient(-length, 0, length, 0);
    rg.addColorStop(0, 'rgba(255,255,255,0)');
    rg.addColorStop(0.5, `rgba(255,252,245,${alpha})`);
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(-length, -width / 2, length * 2, width);
    ctx.restore();
  };

  drawRay(0, cx * 0.96, 4.0, 0.9);
  drawRay(Math.PI / 2, cx * 0.96, 4.0, 0.9);
  drawRay(Math.PI / 4, cx * 0.65, 2.2, 0.55);
  drawRay(-Math.PI / 4, cx * 0.65, 2.2, 0.55);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createSnowflakeTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  // Soft icy radial aura
  const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, cx * 0.92);
  aura.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
  aura.addColorStop(0.25, 'rgba(190, 238, 255, 0.45)');
  aura.addColorStop(0.65, 'rgba(140, 220, 255, 0.10)');
  aura.addColorStop(1.0, 'rgba(140, 220, 255, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, size, size);

  // Crisp 6-branch crystalline dendritic snowflake
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(160, 230, 255, 0.95)';
  ctx.shadowBlur = 10;

  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);

    // Main crystal spine
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -94);
    ctx.stroke();

    // Inner V-branches
    ctx.lineWidth = 3.0;
    [34, 58, 78].forEach((dist, idx) => {
      const len = idx === 0 ? 22 : idx === 1 ? 26 : 15;
      ctx.beginPath();
      ctx.moveTo(0, -dist);
      ctx.lineTo(-len * 0.72, -dist - len * 0.68);
      ctx.moveTo(0, -dist);
      ctx.lineTo(len * 0.72, -dist - len * 0.68);
      ctx.stroke();
    });

    // Tiny crystal tip diamond
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.beginPath();
    ctx.arc(0, -96, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Central hexagonal crystal jewel
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const x = Math.cos(a) * 18;
    const y = Math.sin(a) * 18;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createCalligraphyTexture(text = 'Merry Christmas') {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic 400 116px "Great Vibes", "Snell Roundhand", "Brush Script MT", "Georgia", serif';

  ctx.shadowColor = 'rgba(210, 240, 255, 0.95)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = 'rgba(255, 252, 245, 0.95)';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export class CelestialChristmasTree {
  constructor(container, audioEngine) {
    this.container = container;
    this.audio = audioEngine;
    this.clock = new THREE.Clock();
    this.elapsed = 0;

    this.currentThemeKey = 'frost';
    this.targetTheme = THEMES.frost;
    this.etherealBlend = 1.0; // 1 = ethereal frost-silk (no heavy baubles), 0 = luxury jeweled baubles
    this.etherealTarget = 1.0;

    this.activeColors = {
      foliageDeep: THEMES.frost.foliageDeep.clone(),
      foliageBright: THEMES.frost.foliageBright.clone(),
      goldPrimary: THEMES.frost.goldPrimary.clone(),
      goldWarm: THEMES.frost.goldWarm.clone(),
      accentGem: THEMES.frost.accentGem.clone(),
      starColor: THEMES.frost.starColor.clone(),
      auroraA: THEMES.frost.auroraA.clone(),
      auroraB: THEMES.frost.auroraB.clone(),
      skyTop: THEMES.frost.skyTop.clone(),
      skyHorizon: THEMES.frost.skyHorizon.clone(),
      ribbonColor: THEMES.frost.ribbonColor.clone()
    };

    // Cinematic opening choreography state
    this.introActive = false;
    this.introTime = 0;
    this.introApexFired = false;
    this.buildProgress = 1.0;
    this.calligraphyOpacity = 0.0;

    // Morph state (0 = tree, 1 = galaxy)
    this.morphTarget = 0;
    this.morphCurrent = 0;

    // Shockwave pulse (0..1.35)
    this.shockwave = -1;

    // Camera transition
    this.camTransition = null;

    // Interactive 3D pointer
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2(99, 99);
    this.pointer3D = new THREE.Vector3(0, 6, 0);
    this.pointerActive = 0;
    this.pointerTargetActive = 0;
    this.interactionPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

    // Dynamic FX collections
    this.wishComets = [];
    this.bursts = [];
    this.textBursts = [];
    this.flareTex = createStarFlareTexture();

    this._initRenderer();
    this._initScene();
    this._buildAuroraSky();
    this._buildDistantForest();
    this._buildIceFloor();
    this._buildFloorCalligraphy();
    this._buildTreeParticles();
    this._buildSpiralRibbons();
    this._buildSilkRibbons();
    this._buildOrnaments();
    this._buildFrostCharms();
    this._buildStarTopper();
    this._buildGiftBoxes();
    this._buildSnowAndEmbers();
    this._buildMeteorRain();
    this._buildCursorTrailSystem();
    this._bindPointerEvents();

    this.animate = this.animate.bind(this);
    this.rafId = requestAnimationFrame(this.animate);
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    this.isMobile = window.innerWidth < 768;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x050e1c, 0.0125);

    this.camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / window.innerHeight,
      0.1,
      260
    );
    const initCam = this._getResponsivePreset('orbit');
    this.camera.position.copy(initCam.position);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.target.copy(initCam.target);
    this.controls.minDistance = 6.0;
    this.controls.maxDistance = 48.0;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = initCam.autoRotateSpeed;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      THEMES.frost.bloomStrength,
      0.40,
      0.74
    );
    this.composer.addPass(this.bloomPass);
  }

  _initScene() {
    this.ambientLight = new THREE.AmbientLight(0xdbeafe, 0.55);
    this.scene.add(this.ambientLight);

    this.coreLight = new THREE.PointLight(0xa5e6ff, 12, 24, 1.5);
    this.coreLight.position.set(0, 6.2, 0);
    this.scene.add(this.coreLight);

    this.starLight = new THREE.PointLight(0xf7fcff, 16, 28, 1.4);
    this.starLight.position.set(0, TREE_HEIGHT + 0.65, 0);
    this.scene.add(this.starLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.2);
    rimLight.position.set(-12, 18, -14);
    this.scene.add(rimLight);
  }

  _buildAuroraSky() {
    const skyGeo = new THREE.SphereGeometry(118, 48, 32);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uAudioEnergy: { value: 0 },
        uSkyTop: { value: this.activeColors.skyTop },
        uSkyHorizon: { value: this.activeColors.skyHorizon },
        uAuroraA: { value: this.activeColors.auroraA },
        uAuroraB: { value: this.activeColors.auroraB }
      },
      vertexShader: AURORA_VERTEX_SHADER,
      fragmentShader: AURORA_FRAGMENT_SHADER
    });
    this.scene.add(new THREE.Mesh(skyGeo, this.skyMat));
  }

  _buildDistantForest() {
    // Ring of dark Nordic conifer silhouettes along the horizon for atmospheric depth
    const count = 84;
    const coneGeo = new THREE.ConeGeometry(1.4, 7.5, 6);
    coneGeo.translate(0, 3.75, 0);
    const forestMat = new THREE.MeshBasicMaterial({
      color: 0x05101e,
      transparent: true,
      opacity: 0.56,
      depthWrite: false
    });
    const mesh = new THREE.InstancedMesh(coneGeo, forestMat, count);
    mesh.renderOrder = -1;
    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      const radius = 42 + Math.random() * 24;
      const sx = 0.8 + Math.random() * 1.4;
      const sy = 0.65 + Math.random() * 1.55;
      dummy.position.set(Math.cos(angle) * radius, -0.3, Math.sin(angle) * radius);
      dummy.scale.set(sx, sy, sx);
      dummy.rotation.y = Math.random() * Math.PI;
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    this.scene.add(mesh);
  }

  _buildIceFloor() {
    const floorGeo = new THREE.CircleGeometry(42, 96);
    floorGeo.rotateX(-Math.PI / 2);
    this.floorMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uMorph: { value: 0 },
        uAudioEnergy: { value: 0 },
        uShockwave: { value: -1 },
        uGoldPrimary: { value: this.activeColors.goldPrimary },
        uAuroraA: { value: this.activeColors.auroraA },
        uSkyHorizon: { value: this.activeColors.skyHorizon }
      },
      vertexShader: ICE_FLOOR_VERTEX_SHADER,
      fragmentShader: ICE_FLOOR_FRAGMENT_SHADER
    });
    const floorMesh = new THREE.Mesh(floorGeo, this.floorMat);
    floorMesh.position.y = -0.02;
    this.scene.add(floorMesh);
  }

  _buildFloorCalligraphy() {
    const tex = createCalligraphyTexture('Merry Christmas');
    this.calligraphyMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 2.85), this.calligraphyMat);
    plane.position.set(0, 0.85, 6.2);
    plane.rotation.x = -0.22;
    this.calligraphyMesh = plane;
    this.scene.add(plane);

    // Refresh calligraphy once Google Webfont "Great Vibes" finishes loading
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        const freshTex = createCalligraphyTexture('Merry Christmas');
        this.calligraphyMat.map.dispose();
        this.calligraphyMat.map = freshTex;
        this.calligraphyMat.needsUpdate = true;
      });
    }
  }

  _buildTreeParticles() {
    const FOLIAGE_COUNT = this.isMobile ? 26000 : 46000;
    const LIGHT_COUNT = this.isMobile ? 7500 : 11000;

    const createLayer = (count, isFoliage) => {
      const positions = new Float32Array(count * 3);
      const galaxyPositions = new Float32Array(count * 3);
      const meta = new Float32Array(count * 4);

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const i4 = i * 4;

        let pType = 0;
        if (!isFoliage) {
          const rRoll = Math.random();
          if (rRoll > 0.78) pType = 3;
          else if (rRoll > 0.56) pType = 2;
          else pType = 1;
        }

        const hNorm = pType === 3
          ? Math.random() * 0.95
          : 1.0 - Math.pow(Math.random(), 0.56);

        const theta = Math.random() * Math.PI * 2;
        const maxR = getSculptedTreeRadius(hNorm, theta);

        let radius;
        let yOffset = 0;
        if (pType === 3) {
          radius = Math.random() * maxR * 0.22;
        } else if (pType === 1 || pType === 2) {
          radius = maxR * (0.90 + Math.random() * 0.14);
        } else {
          const shellBias = Math.pow(Math.random(), 0.36);
          radius = maxR * shellBias;
          yOffset = -Math.pow(shellBias, 2.0) * 0.42 * (1.0 - hNorm * 0.65);
        }

        positions[i3] = Math.cos(theta) * radius;
        positions[i3 + 1] = Math.max(0.15, hNorm * TREE_HEIGHT + yOffset + 0.35);
        positions[i3 + 2] = Math.sin(theta) * radius;

        const gal = sampleGalaxyPosition(Math.random(), Math.random(), Math.random());
        galaxyPositions[i3] = gal.x;
        galaxyPositions[i3 + 1] = gal.y;
        galaxyPositions[i3 + 2] = gal.z;

        const baseSize =
          pType === 0 ? 1.35 + Math.random() * 1.45 :
          pType === 1 ? 1.9 + Math.random() * 2.0 :
          pType === 2 ? 2.2 + Math.random() * 1.9 :
          1.7 + Math.random() * 1.3;

        meta[i4] = pType;
        meta[i4 + 1] = hNorm;
        meta[i4 + 2] = Math.random();
        meta[i4 + 3] = baseSize;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('aGalaxyPos', new THREE.BufferAttribute(galaxyPositions, 3));
      geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 4));
      return geo;
    };

    const makeUniforms = () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: this.pixelRatio },
      uMorph: { value: 0 },
      uBuild: { value: 1.0 },
      uAudioEnergy: { value: 0 },
      uShockwave: { value: -1 },
      uPointer3D: { value: this.pointer3D.clone() },
      uPointerActive: { value: 0 },
      uFoliageDeep: { value: this.activeColors.foliageDeep.clone() },
      uFoliageBright: { value: this.activeColors.foliageBright.clone() },
      uGoldPrimary: { value: this.activeColors.goldPrimary.clone() },
      uGoldWarm: { value: this.activeColors.goldWarm.clone() },
      uAccentGem: { value: this.activeColors.accentGem.clone() }
    });

    this.treeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: makeUniforms(),
      vertexShader: TREE_VERTEX_SHADER,
      fragmentShader: TREE_FRAGMENT_SHADER
    });

    this.treeLightsMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: makeUniforms(),
      vertexShader: TREE_VERTEX_SHADER,
      fragmentShader: TREE_FRAGMENT_SHADER
    });

    this.treePoints = new THREE.Points(createLayer(FOLIAGE_COUNT, true), this.treeMat);
    this.treeLightPoints = new THREE.Points(createLayer(LIGHT_COUNT, false), this.treeLightsMat);
    this.scene.add(this.treePoints);
    this.scene.add(this.treeLightPoints);
  }

  _buildSpiralRibbons() {
    const COUNT = this.isMobile ? 6500 : 11000;
    const positions = new Float32Array(COUNT * 3);
    const galaxyPositions = new Float32Array(COUNT * 3);
    const meta = new Float32Array(COUNT * 3);
    const turns = 5.4;

    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3;
      const strand = i % 2;
      const prog = Math.random();
      const angle = prog * Math.PI * 2 * turns + strand * Math.PI;
      const baseR = getSculptedTreeRadius(prog, angle) + 0.24;
      const widthSpread = (Math.random() - 0.5) * 0.36 * (1.0 - prog * 0.55);
      const radialJitter = (Math.random() - 0.5) * 0.14;

      positions[i3] = Math.cos(angle) * (baseR + radialJitter);
      positions[i3 + 1] = prog * TREE_HEIGHT + 0.42 + widthSpread;
      positions[i3 + 2] = Math.sin(angle) * (baseR + radialJitter);

      const galR = 3.5 + prog * 13.5;
      const galA = prog * Math.PI * 5.0 + strand * Math.PI;
      galaxyPositions[i3] = Math.cos(galA) * galR;
      galaxyPositions[i3 + 1] = 6.4 + Math.sin(galA * 2.0) * 1.4 + widthSpread;
      galaxyPositions[i3 + 2] = Math.sin(galA) * galR;

      meta[i3] = prog;
      meta[i3 + 1] = strand;
      meta[i3 + 2] = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aGalaxyPos', new THREE.BufferAttribute(galaxyPositions, 3));
    geo.setAttribute('aRibbonMeta', new THREE.BufferAttribute(meta, 3));

    this.ribbonMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.pixelRatio },
        uMorph: { value: 0 },
        uBuild: { value: 1.0 },
        uAudioEnergy: { value: 0 },
        uShockwave: { value: -1 },
        uGoldPrimary: { value: this.activeColors.goldPrimary },
        uGoldWarm: { value: this.activeColors.goldWarm }
      },
      vertexShader: RIBBON_VERTEX_SHADER,
      fragmentShader: RIBBON_FRAGMENT_SHADER
    });

    this.scene.add(new THREE.Points(geo, this.ribbonMat));
  }

  _buildSilkRibbons() {
    // Ultra-fine continuous 3D luminous silk light threads wrapping cleanly around the tree
    this.silkGroup = new THREE.Group();
    this.silkMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uBuild: { value: 1.0 },
        uMorph: { value: 0 },
        uAudioEnergy: { value: 0 },
        uRibbonColor: { value: this.activeColors.ribbonColor },
        uGoldPrimary: { value: this.activeColors.goldPrimary }
      },
      vertexShader: SILK_RIBBON_VERTEX_SHADER,
      fragmentShader: SILK_RIBBON_FRAGMENT_SHADER
    });

    const strandConfigs = [
      { turns: 6.2, offset: 0.0, radiusPad: 0.36, thickness: 0.022 },
      { turns: 5.5, offset: Math.PI * 0.72, radiusPad: 0.52, thickness: 0.015 },
      { turns: 4.8, offset: Math.PI * 1.42, radiusPad: 0.24, thickness: 0.014 }
    ];

    strandConfigs.forEach((cfg) => {
      const pts = [];
      const steps = 220;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const angle = t * Math.PI * 2 * cfg.turns + cfg.offset;
        const r = getSculptedTreeRadius(t, angle) + cfg.radiusPad * (1.0 - t * 0.72);
        const y = t * TREE_HEIGHT + 0.38;
        pts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(curve, 240, cfg.thickness, 6, false);
      this.silkGroup.add(new THREE.Mesh(tubeGeo, this.silkMat));
    });

    this.scene.add(this.silkGroup);
  }

  _buildOrnaments() {
    this.baubleCount = 240;
    this.crystalCount = 130;

    const baubleGeo = new THREE.SphereGeometry(0.20, 20, 20);
    const baubleMat = new THREE.MeshStandardMaterial({
      metalness: 0.92,
      roughness: 0.14,
      emissive: new THREE.Color('#221808'),
      emissiveIntensity: 0.42
    });

    const crystalGeo = new THREE.OctahedronGeometry(0.20, 0);
    const crystalMat = new THREE.MeshStandardMaterial({
      metalness: 0.85,
      roughness: 0.08,
      emissive: new THREE.Color('#2a3548'),
      emissiveIntensity: 0.55
    });

    this.baubleMesh = new THREE.InstancedMesh(baubleGeo, baubleMat, this.baubleCount);
    this.crystalMesh = new THREE.InstancedMesh(crystalGeo, crystalMat, this.crystalCount);

    this.baubleData = [];
    this.crystalData = [];
    this._dummy = new THREE.Object3D();

    const populate = (count, dataArr) => {
      for (let i = 0; i < count; i++) {
        const hNorm = 0.06 + (i / count) * 0.88;
        const theta = i * 2.3999632 + Math.random() * 0.35;
        const r = getSculptedTreeRadius(hNorm, theta) * (0.94 + Math.random() * 0.1);
        const treePos = new THREE.Vector3(
          Math.cos(theta) * r,
          hNorm * TREE_HEIGHT + 0.35,
          Math.sin(theta) * r
        );
        const galPos = sampleGalaxyPosition(Math.random(), Math.random(), Math.random());
        const scale = 0.65 + Math.random() * 0.68;
        dataArr.push({
          treePos,
          galPos,
          hNorm,
          scale,
          phase: Math.random() * Math.PI * 2,
          colorIndex: i % 5
        });
      }
    };

    populate(this.baubleCount, this.baubleData);
    populate(this.crystalCount, this.crystalData);
    this._applyOrnamentColors(THEMES.frost.ornamentColors);

    this.scene.add(this.baubleMesh);
    this.scene.add(this.crystalMesh);
  }

  _buildFrostCharms() {
    // 1) 36 Glowing Hexagonal Snowflake Ornaments (swaying softly on outer boughs)
    this.snowflakeCount = 36;
    const flakeTex = createSnowflakeTexture();
    this.snowflakeMat = new THREE.MeshBasicMaterial({
      map: flakeTex,
      color: 0xeaf8ff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const flakeGeo = new THREE.PlaneGeometry(0.76, 0.76);
    this.snowflakeMesh = new THREE.InstancedMesh(flakeGeo, this.snowflakeMat, this.snowflakeCount);
    this.snowflakeData = [];

    for (let i = 0; i < this.snowflakeCount; i++) {
      const hNorm = 0.08 + (i / this.snowflakeCount) * 0.84;
      const theta = i * 2.3999632 + 0.6;
      const r = getSculptedTreeRadius(hNorm, theta) + 0.28;
      this.snowflakeData.push({
        treePos: new THREE.Vector3(Math.cos(theta) * r, hNorm * TREE_HEIGHT + 0.4, Math.sin(theta) * r),
        galPos: sampleGalaxyPosition(Math.random(), Math.random(), Math.random()),
        hNorm,
        scale: 0.72 + Math.random() * 0.56,
        phase: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() > 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.55)
      });
    }
    this.scene.add(this.snowflakeMesh);

    // 2) 42 Champagne-Gold Mini 5-Point Star Charms
    this.miniStarCount = 42;
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.21 : 0.085;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = -Math.sin(a) * r;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();
    const miniStarGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 1
    });
    miniStarGeo.center();

    this.miniStarMat = new THREE.MeshStandardMaterial({
      color: 0xffe8a8,
      emissive: 0xd89b32,
      emissiveIntensity: 0.95,
      metalness: 0.94,
      roughness: 0.14
    });
    this.miniStarMesh = new THREE.InstancedMesh(miniStarGeo, this.miniStarMat, this.miniStarCount);
    this.miniStarData = [];

    for (let i = 0; i < this.miniStarCount; i++) {
      const hNorm = 0.07 + (i / this.miniStarCount) * 0.85;
      const theta = i * 2.3999632 + 2.1;
      const r = getSculptedTreeRadius(hNorm, theta) + 0.18;
      this.miniStarData.push({
        treePos: new THREE.Vector3(Math.cos(theta) * r, hNorm * TREE_HEIGHT + 0.36, Math.sin(theta) * r),
        galPos: sampleGalaxyPosition(Math.random(), Math.random(), Math.random()),
        hNorm,
        scale: 0.72 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2
      });
    }
    this.scene.add(this.miniStarMesh);

    // 3) 36 Faceted Crystal Teardrop / Icicle Pendants hanging beneath branch tips
    this.icicleCount = 36;
    const icicleGeo = new THREE.OctahedronGeometry(0.11, 0);
    icicleGeo.scale(0.82, 2.35, 0.82);
    this.icicleMat = new THREE.MeshStandardMaterial({
      color: 0xdff6ff,
      emissive: 0x3b8ec4,
      emissiveIntensity: 0.65,
      metalness: 0.90,
      roughness: 0.06
    });
    this.icicleMesh = new THREE.InstancedMesh(icicleGeo, this.icicleMat, this.icicleCount);
    this.icicleData = [];

    for (let i = 0; i < this.icicleCount; i++) {
      const hNorm = 0.06 + (i / this.icicleCount) * 0.82;
      const theta = i * 2.3999632 + 3.9;
      const r = getSculptedTreeRadius(hNorm, theta) + 0.14;
      this.icicleData.push({
        treePos: new THREE.Vector3(Math.cos(theta) * r, hNorm * TREE_HEIGHT + 0.14, Math.sin(theta) * r),
        galPos: sampleGalaxyPosition(Math.random(), Math.random(), Math.random()),
        hNorm,
        scale: 0.75 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2
      });
    }
    this.scene.add(this.icicleMesh);
  }

  _applyOrnamentColors(hexArray) {
    const tmpCol = new THREE.Color();
    for (let i = 0; i < this.baubleCount; i++) {
      tmpCol.set(hexArray[this.baubleData[i].colorIndex]);
      this.baubleMesh.setColorAt(i, tmpCol);
    }
    this.baubleMesh.instanceColor.needsUpdate = true;

    for (let i = 0; i < this.crystalCount; i++) {
      tmpCol.set(hexArray[(this.crystalData[i].colorIndex + 2) % hexArray.length]);
      this.crystalMesh.setColorAt(i, tmpCol);
    }
    this.crystalMesh.instanceColor.needsUpdate = true;
  }

  _buildStarTopper() {
    this.starGroup = new THREE.Group();
    this.starGroup.position.set(0, TREE_HEIGHT + 0.78, 0);

    const shape = new THREE.Shape();
    const spikes = 5;
    const outerR = 0.90;
    const innerR = 0.36;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = -Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();

    const starGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.20,
      bevelEnabled: true,
      bevelThickness: 0.13,
      bevelSize: 0.08,
      bevelSegments: 2
    });
    starGeo.center();

    this.starMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xdbeeff,
      emissiveIntensity: 1.25,
      metalness: 0.92,
      roughness: 0.12
    });
    this.starMesh = new THREE.Mesh(starGeo, this.starMat);
    this.starGroup.add(this.starMesh);

    const ringGeo = new THREE.TorusGeometry(1.28, 0.018, 12, 64);
    this.starRingMat = new THREE.MeshBasicMaterial({
      color: 0xe6f6ff,
      transparent: true,
      opacity: 0.72
    });
    this.starRing1 = new THREE.Mesh(ringGeo, this.starRingMat);
    this.starRing2 = new THREE.Mesh(ringGeo, this.starRingMat);
    this.starRing2.rotation.x = Math.PI / 2;
    this.starGroup.add(this.starRing1, this.starRing2);

    const flareTex = this.flareTex;
    const flareMat = new THREE.SpriteMaterial({
      map: flareTex,
      color: 0xeaf6ff,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.56
    });
    this.starFlare = new THREE.Sprite(flareMat);
    this.starFlare.scale.set(2.8, 2.8, 1);
    this.starGroup.add(this.starFlare);

    this.scene.add(this.starGroup);
  }

  _buildGiftBoxes() {
    this.giftGroup = new THREE.Group();
    const boxColors = [0x0f4c3a, 0x9e1b32, 0xd4a24c, 0x1d2d50, 0x802446];
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0xffdf8e,
      metalness: 0.88,
      roughness: 0.2,
      emissive: 0x553b10,
      emissiveIntensity: 0.35
    });

    const giftCount = 14;
    for (let i = 0; i < giftCount; i++) {
      const angle = (i / giftCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.28;
      const dist = 2.6 + Math.random() * 2.6;
      const w = 0.65 + Math.random() * 0.58;
      const h = 0.55 + Math.random() * 0.65;
      const d = 0.65 + Math.random() * 0.58;

      const boxGroup = new THREE.Group();
      const boxMat = new THREE.MeshStandardMaterial({
        color: boxColors[i % boxColors.length],
        metalness: 0.45,
        roughness: 0.32
      });
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
      box.position.y = h / 2;
      boxGroup.add(box);

      const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, h + 0.03, 0.1), ribbonMat);
      r1.position.y = h / 2;
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, h + 0.03, d + 0.04), ribbonMat);
      r2.position.y = h / 2;
      boxGroup.add(r1, r2);

      boxGroup.position.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
      boxGroup.rotation.y = Math.random() * Math.PI;
      this.giftGroup.add(boxGroup);
    }
    this.scene.add(this.giftGroup);
  }

  _buildSnowAndEmbers() {
    const TOTAL = this.isMobile ? 2200 : 3800;
    const positions = new Float32Array(TOTAL * 3);
    const meta = new Float32Array(TOTAL * 4);

    for (let i = 0; i < TOTAL; i++) {
      const i3 = i * 3;
      const i4 = i * 4;
      const isEmber = i >= 3200 ? 1 : 0;

      const spread = isEmber ? 14 : 44;
      positions[i3] = (Math.random() - 0.5) * spread;
      positions[i3 + 1] = Math.random() * (isEmber ? 20 : 30);
      positions[i3 + 2] = (Math.random() - 0.5) * spread;

      meta[i4] = isEmber ? 0.6 + Math.random() * 1.1 : 0.75 + Math.random() * 1.45;
      meta[i4 + 1] = Math.random();
      meta[i4 + 2] = isEmber ? 1.8 + Math.random() * 2.2 : 1.2 + Math.random() * 2.4;
      meta[i4 + 3] = isEmber;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSnowMeta', new THREE.BufferAttribute(meta, 4));

    this.snowMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.pixelRatio },
        uGoldPrimary: { value: this.activeColors.goldPrimary }
      },
      vertexShader: SNOW_VERTEX_SHADER,
      fragmentShader: SNOW_FRAGMENT_SHADER
    });

    this.scene.add(new THREE.Points(geo, this.snowMat));
  }

  _buildMeteorRain() {
    // Delicate vertical falling golden-amber starlight rain streaks
    const COUNT = 130;
    const positions = new Float32Array(COUNT * 2 * 3);
    const speeds = new Float32Array(COUNT * 2);
    const phases = new Float32Array(COUNT * 2);
    const tails = new Float32Array(COUNT * 2);

    for (let i = 0; i < COUNT; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 7.0 + Math.random() * 26.0;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      const y = Math.random() * 32.0;
      const spd = 2.4 + Math.random() * 3.8;
      const ph = Math.random();

      const v0 = i * 2;
      const v1 = v0 + 1;
      positions[v0 * 3] = x;
      positions[v0 * 3 + 1] = y;
      positions[v0 * 3 + 2] = z;
      positions[v1 * 3] = x;
      positions[v1 * 3 + 1] = y;
      positions[v1 * 3 + 2] = z;

      speeds[v0] = spd;
      speeds[v1] = spd;
      phases[v0] = ph;
      phases[v1] = ph;
      tails[v0] = 0.0;
      tails[v1] = 1.0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aTail', new THREE.BufferAttribute(tails, 1));

    this.meteorMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uGoldWarm: { value: this.activeColors.goldWarm },
        uGoldPrimary: { value: this.activeColors.goldPrimary }
      },
      vertexShader: METEOR_RAIN_VERTEX_SHADER,
      fragmentShader: METEOR_RAIN_FRAGMENT_SHADER
    });

    this.scene.add(new THREE.LineSegments(geo, this.meteorMat));
  }

  _buildCursorTrailSystem() {
    this.maxTrail = 140;
    this.trailPositions = new Float32Array(this.maxTrail * 3);
    this.trailSizes = new Float32Array(this.maxTrail);
    this.trailVelocities = [];
    this.trailLife = new Float32Array(this.maxTrail);
    this.trailCursor = 0;

    for (let i = 0; i < this.maxTrail; i++) {
      this.trailPositions[i * 3 + 1] = -999;
      this.trailVelocities.push(new THREE.Vector3());
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.trailSizes, 1));

    this.trailMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPixelRatio: { value: this.pixelRatio },
        uColor: { value: this.activeColors.goldPrimary }
      },
      vertexShader: `
        uniform float uPixelRatio;
        attribute float aSize;
        varying float vAlpha;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(aSize * uPixelRatio * (140.0 / max(1.0, -mv.z)), 0.0, 26.0);
          vAlpha = clamp(aSize / 3.2, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float g = exp(-d * 7.0);
          gl_FragColor = vec4(mix(uColor, vec3(1.0), g * 0.6), g * vAlpha);
        }
      `
    });

    this.trailPoints = new THREE.Points(geo, this.trailMat);
    this.scene.add(this.trailPoints);
  }

  _spawnTrailSpark(pos) {
    const idx = this.trailCursor % this.maxTrail;
    this.trailCursor++;
    this.trailPositions[idx * 3] = pos.x + (Math.random() - 0.5) * 0.25;
    this.trailPositions[idx * 3 + 1] = pos.y + (Math.random() - 0.5) * 0.25;
    this.trailPositions[idx * 3 + 2] = pos.z + (Math.random() - 0.5) * 0.25;
    this.trailVelocities[idx].set(
      (Math.random() - 0.5) * 0.8,
      0.5 + Math.random() * 0.9,
      (Math.random() - 0.5) * 0.8
    );
    this.trailLife[idx] = 1.0;
    this.trailSizes[idx] = 2.4 + Math.random() * 1.2;
  }

  _bindPointerEvents() {
    const dom = this.renderer.domElement;

    const updatePointer = (clientX, clientY) => {
      this.pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
      this.pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
      this.pointerTargetActive = 1.0;

      const camDir = new THREE.Vector3();
      this.camera.getWorldDirection(camDir);
      this.interactionPlane.setFromNormalAndCoplanarPoint(camDir.negate(), new THREE.Vector3(0, 6.2, 0));
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.interactionPlane, hit)) {
        this.pointer3D.lerp(hit, 0.45);
        if (Math.random() > 0.35) {
          this._spawnTrailSpark(this.pointer3D);
        }
      }
    };

    dom.addEventListener('pointermove', (e) => {
      updatePointer(e.clientX, e.clientY);
    });

    dom.addEventListener('pointerleave', () => {
      this.pointerTargetActive = 0.0;
    });

    dom.addEventListener('dblclick', () => {
      this.launchFireworkShow();
    });
  }

  // Public API
  _getCameraBasis() {
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 0.0001) forward.set(0, 0, -1);
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    return { forward, right };
  }

  launchFireworkShow() {
    this.triggerShockwave();
    this.audio.playChimeBurst();

    const palette = [
      this.activeColors.goldPrimary.clone(),
      this.activeColors.accentGem.clone(),
      this.activeColors.goldWarm.clone(),
      new THREE.Color('#fff5db')
    ];

    const { forward, right } = this._getCameraBasis();
    const isPortrait = window.innerWidth < window.innerHeight;
    const wideX = isPortrait ? 4.4 : 8.6;

    // Place fireworks relative to CURRENT camera right/forward so upper-right & upper-left
    // ALWAYS burst cleanly on screen regardless of orbit angle!
    const makeSkyPos = (rightOffset, heightY, depthBack = 2.4) => {
      return new THREE.Vector3(0, heightY, 0)
        .addScaledVector(right, rightOffset)
        .addScaledVector(forward, depthBack);
    };

    const shells = [
      { delay: 0,   pos: makeSkyPos(+(wideX * 0.92), 13.2 + Math.random() * 1.0, 2.2) }, // Screen Upper-Right primary
      { delay: 180, pos: makeSkyPos(-(wideX * 0.92), 12.6 + Math.random() * 1.2, 2.2) }, // Screen Upper-Left primary
      { delay: 380, pos: makeSkyPos(+(wideX * 0.62), 14.6 + Math.random() * 0.8, 3.0) }, // Screen Top-Right high crown
      { delay: 560, pos: makeSkyPos(-(wideX * 0.62), 14.2 + Math.random() * 0.8, 3.0) }  // Screen Top-Left high crown
    ];

    shells.forEach((shell, idx) => {
      setTimeout(() => {
        this._spawnFireworkBurst(shell.pos, palette[idx % palette.length]);
      }, shell.delay);
    });

    // Summon graceful curved-arc "圣诞快乐" calligraphy flanking & arching over the tree
    if (this.textBursts.length === 0) {
      this.spawnTextParticleEffect('圣诞快乐');
    }
  }

  spawnTextParticleEffect(text = '圣诞快乐') {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 380;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '300 124px "Long Cang", "Noto Serif SC", "Songti SC", serif';
    ctx.fillStyle = '#ffffff';

    // Arrange characters along a graceful rainbow dome arch (∩) framing the upper tree
    const chars = Array.from(text);
    const isPortrait = window.innerWidth < window.innerHeight;
    const arcRadius = isPortrait ? 465 : 500;
    const arcCenterX = canvas.width / 2;
    const arcCenterY = arcRadius + 72;
    // Wider breathing gap on portrait mobile so none of the 4 characters crowd the tree crown
    const angles = chars.length === 4
      ? (isPortrait ? [-0.74, -0.34, 0.34, 0.74] : [-0.68, -0.27, 0.27, 0.68])
      : chars.map((_, i) => ((i / Math.max(1, chars.length - 1)) - 0.5) * 1.15);

    chars.forEach((ch, idx) => {
      const a = angles[idx];
      const cx = arcCenterX + Math.sin(a) * arcRadius;
      const cy = arcCenterY - Math.cos(a) * arcRadius;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a * 0.78); // Follow the tangent of the circular arch
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const targets = [];
    const step = 4;
    const scale = isPortrait ? 0.0114 : 0.0172;

    for (let y = 0; y < canvas.height; y += step) {
      for (let x = 0; x < canvas.width; x += step) {
        const alpha = imgData[(y * canvas.width + x) * 4 + 3];
        if (alpha > 120) {
          targets.push(new THREE.Vector3(
            (x - canvas.width / 2) * scale,
            (canvas.height / 2 - y) * scale,
            (Math.random() - 0.5) * 0.16
          ));
        }
      }
    }

    const count = targets.length;
    if (count === 0) return;

    const positions = new Float32Array(count * 3);
    const starts = [];
    const disperseVels = [];

    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 3.5 + Math.random() * 6.5;
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r * 0.6;
      const sz = (Math.random() - 0.5) * 3.5;
      starts.push(new THREE.Vector3(sx, sy, sz));
      positions[i * 3] = sx;
      positions[i * 3 + 1] = sy;
      positions[i * 3 + 2] = sz;

      const outDir = targets[i].clone().normalize();
      disperseVels.push(new THREE.Vector3(
        outDir.x * (1.2 + Math.random() * 2.4) + (Math.random() - 0.5) * 1.2,
        0.8 + Math.random() * 2.1,
        (Math.random() - 0.5) * 2.4
      ));
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const themeTextColor = this.activeColors.ribbonColor.clone().lerp(this.activeColors.goldPrimary, 0.35);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: themeTextColor },
        uOpacity: { value: 0.0 },
        uPixelRatio: { value: this.pixelRatio }
      },
      vertexShader: `
        uniform float uPixelRatio;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(1.55 * uPixelRatio * (46.0 / max(1.0, -mv.z)), 1.5, 4.6);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          if (d > 0.5) discard;
          float core = exp(-d * 10.5);
          vec3 col = mix(uColor, vec3(1.0), core * 0.45);
          gl_FragColor = vec4(col, (core + smoothstep(0.5, 0.0, d) * 0.28) * uOpacity * 0.82);
        }
      `
    });

    const points = new THREE.Points(geo, mat);
    points.renderOrder = 10;
    this.scene.add(points);

    this.textBursts.push({
      points,
      starts,
      targets,
      disperseVels,
      age: 0,
      formDur: 1.25,
      holdDur: 3.4,
      disperseDur: 2.2
    });
  }
  playIntroSequence() {
    this.morphTarget = 0;
    this.introActive = true;
    this.introTime = 0;
    this.introApexFired = false;
    this.buildProgress = 0.0;
    this.calligraphyOpacity = 0.0;
    this.setCameraPreset('orbit');
  }

  setTheme(key) {
    if (!THEMES[key]) return;
    this.currentThemeKey = key;
    this.targetTheme = THEMES[key];
    this.etherealTarget = this.targetTheme.etherealMode ? 1.0 : 0.0;
    this._applyOrnamentColors(this.targetTheme.ornamentColors);
    this.triggerShockwave();
  }

  toggleMorph() {
    this.morphTarget = this.morphTarget < 0.5 ? 1 : 0;
    this.triggerShockwave();
    this.audio.playChimeBurst();
    return this.morphTarget > 0.5;
  }

  triggerShockwave() {
    this.shockwave = 0.001;
  }

  _getResponsivePreset(presetKey) {
    const preset = CAMERA_PRESETS[presetKey] || CAMERA_PRESETS.orbit;
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const pos = preset.position.clone();
    const target = preset.target.clone();

    if (aspect < 0.95) {
      const portraitFactor = THREE.MathUtils.clamp(0.95 / Math.max(0.42, aspect), 1.0, 1.48);
      const offset = pos.clone().sub(target).multiplyScalar(portraitFactor);
      target.y -= 0.72 * (portraitFactor - 0.85);
      pos.copy(target).add(offset);
    }

    return {
      position: pos,
      target,
      autoRotateSpeed: preset.autoRotateSpeed
    };
  }

  setCameraPreset(presetKey) {
    if (!CAMERA_PRESETS[presetKey]) return;
    this.currentPresetKey = presetKey;
    const preset = this._getResponsivePreset(presetKey);
    this.camTransition = {
      startPos: this.camera.position.clone(),
      endPos: preset.position,
      startTarget: this.controls.target.clone(),
      endTarget: preset.target,
      progress: 0,
      duration: 1.35
    };
    this.controls.autoRotateSpeed = preset.autoRotateSpeed;
  }

  launchWishComet(onApexCallback) {
    this.audio.playChimeBurst();
    const orbGeo = new THREE.SphereGeometry(0.24, 16, 16);
    const orbMat = new THREE.MeshBasicMaterial({ color: 0xfff5d6 });
    const orb = new THREE.Mesh(orbGeo, orbMat);

    const glowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createStarFlareTexture(),
        color: 0xffd97d,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    glowSprite.scale.set(2.4, 2.4, 1);
    orb.add(glowSprite);
    this.scene.add(orb);

    this.wishComets.push({
      mesh: orb,
      progress: 0,
      startAngle: Math.random() * Math.PI * 2,
      onApex: onApexCallback
    });
  }

  _spawnFireworkBurst(origin, customColor) {
    // True 3D Chrysanthemum Trailing Particle Firework:
    // 140 radial spark rays x 7 fading trail particles per ray = 980 crisp glittering sparks!
    const RAYS = 140;
    const TRAIL = 7;
    const total = RAYS * TRAIL;
    const positions = new Float32Array(total * 3);
    const trailRatios = new Float32Array(total);
    const heads = [];
    const velocities = [];
    const history = [];

    for (let r = 0; r < RAYS; r++) {
      // Uniform Fibonacci sphere distribution for authentic round peony/chrysanthemum firework shape
      const phi = Math.acos(1 - 2 * ((r + 0.5) / RAYS));
      const theta = Math.PI * (1 + Math.sqrt(5)) * r + (Math.random() - 0.5) * 0.14;
      const isInner = r % 5 === 0;
      const speed = (isInner ? 4.2 + Math.random() * 1.6 : 8.2 + Math.random() * 2.8);

      heads.push(origin.clone());
      velocities.push(new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed + 1.4,
        Math.sin(phi) * Math.sin(theta) * speed
      ));

      const rayHist = [];
      for (let t = 0; t < TRAIL; t++) {
        rayHist.push(origin.clone());
        const idx = r * TRAIL + t;
        positions[idx * 3] = origin.x;
        positions[idx * 3 + 1] = origin.y;
        positions[idx * 3 + 2] = origin.z;
        trailRatios[idx] = t / (TRAIL - 1); // 0 = bright head, 1 = faint tail
      }
      history.push(rayHist);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aTrail', new THREE.BufferAttribute(trailRatios, 1));

    const baseCol = customColor ? customColor.clone() : this.activeColors.goldPrimary.clone();
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: baseCol },
        uLife: { value: 1.0 },
        uPixelRatio: { value: this.pixelRatio }
      },
      vertexShader: `
        uniform float uPixelRatio;
        uniform float uLife;
        attribute float aTrail;
        varying float vTrail;
        void main() {
          vTrail = aTrail;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float headScale = mix(3.4, 1.1, aTrail) * (0.45 + 0.55 * uLife);
          gl_PointSize = clamp(headScale * uPixelRatio * (52.0 / max(1.0, -mv.z)), 1.2, 12.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uLife;
        varying float vTrail;
        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          if (d > 0.5) discard;
          float dotGlow = exp(-d * 9.0);
          float tailFade = pow(1.0 - vTrail, 1.7);
          vec3 col = mix(uColor, vec3(1.0, 0.98, 0.92), dotGlow * (1.0 - vTrail) * 0.75);
          float alpha = (dotGlow + smoothstep(0.5, 0.0, d) * 0.35) * tailFade * clamp(uLife * 1.35, 0.0, 1.0);
          gl_FragColor = vec4(col, alpha);
        }
      `
    });

    const points = new THREE.Points(geo, mat);
    this.scene.add(points);

    this.bursts.push({
      points,
      heads,
      velocities,
      history,
      rays: RAYS,
      trail: TRAIL,
      life: 1.0
    });
  }

  captureSnapshot() {
    this.composer.render();
    return this.renderer.domElement.toDataURL('image/png');
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
  }

  _updateThemeLerp(dt) {
    const k = Math.min(1, dt * 3.2);
    const t = this.targetTheme;
    const a = this.activeColors;
    a.foliageDeep.lerp(t.foliageDeep, k);
    a.foliageBright.lerp(t.foliageBright, k);
    a.goldPrimary.lerp(t.goldPrimary, k);
    a.goldWarm.lerp(t.goldWarm, k);
    a.accentGem.lerp(t.accentGem, k);
    a.starColor.lerp(t.starColor, k);
    a.auroraA.lerp(t.auroraA, k);
    a.auroraB.lerp(t.auroraB, k);
    a.skyTop.lerp(t.skyTop, k);
    a.skyHorizon.lerp(t.skyHorizon, k);
    a.ribbonColor.lerp(t.ribbonColor, k);

    this.etherealBlend += (this.etherealTarget - this.etherealBlend) * k;
    this.bloomPass.strength += (t.bloomStrength - this.bloomPass.strength) * k;
    this.starMat.emissive.lerp(t.starColor, k);
    this.starLight.color.lerp(t.starColor, k);
    this.coreLight.color.lerp(t.goldWarm, k);
    this.starRingMat.color.lerp(t.ribbonColor, k);
    this.starFlare.material.color.lerp(t.starColor, k);
    if (this.snowflakeMat) {
      this.snowflakeMat.color.lerp(t.ribbonColor, k);
    }
    if (this.miniStarMat) {
      this.miniStarMat.color.lerp(t.goldPrimary, k);
      this.miniStarMat.emissive.lerp(t.goldWarm, k);
    }
    if (this.icicleMat) {
      this.icicleMat.color.lerp(t.accentGem, k);
      this.icicleMat.emissive.lerp(t.foliageBright, k);
    }
  }

  _updateOrnaments(time, morph) {
    const dummy = this._dummy;
    // In ethereal frost-silk mode, hide opaque metallic baubles and keep only ultra-delicate miniature ice crystals
    const baubleVis = Math.max(0, 1.0 - this.etherealBlend);
    const crystalScaleMult = THREE.MathUtils.lerp(1.0, 0.38, this.etherealBlend);

    this.baubleMesh.visible = baubleVis > 0.03 && this.buildProgress > 0.12;
    this.crystalMesh.visible = this.buildProgress > 0.12;

    const updateSet = (mesh, dataArr, isCrystal, visMult) => {
      if (!mesh.visible) return;
      for (let i = 0; i < dataArr.length; i++) {
        const d = dataArr[i];
        const buildMask = THREE.MathUtils.smoothstep(this.buildProgress, d.hNorm * 0.78, d.hNorm * 0.78 + 0.16);
        const pos = dummy.position;
        pos.lerpVectors(d.treePos, d.galPos, morph);

        if (morph > 0.01) {
          const orb = time * 0.22 * morph;
          const x = pos.x * Math.cos(orb) - pos.z * Math.sin(orb);
          const z = pos.x * Math.sin(orb) + pos.z * Math.cos(orb);
          pos.x = x;
          pos.z = z;
        }

        pos.y += Math.sin(time * 1.6 + d.phase) * (0.04 + morph * 0.22);
        dummy.rotation.set(
          isCrystal ? time * 0.8 + d.phase : 0,
          time * 0.6 + d.phase,
          isCrystal ? time * 0.5 : 0
        );
        const s = d.scale * visMult * buildMask * (1.0 - morph * 0.2);
        dummy.scale.setScalar(Math.max(0.0001, s));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };

    updateSet(this.baubleMesh, this.baubleData, false, baubleVis);
    updateSet(this.crystalMesh, this.crystalData, true, crystalScaleMult);
  }

  _updateFrostCharms(time, morph, energy) {
    const dummy = this._dummy;
    const pulse = 1.0 + energy * 0.22;

    const updateCharm = (mesh, dataArr, mode) => {
      if (!mesh) return;
      mesh.visible = this.buildProgress > 0.1;
      if (!mesh.visible) return;
      for (let i = 0; i < dataArr.length; i++) {
        const d = dataArr[i];
        const buildMask = THREE.MathUtils.smoothstep(this.buildProgress, d.hNorm * 0.78, d.hNorm * 0.78 + 0.18);
        const pos = dummy.position;
        pos.lerpVectors(d.treePos, d.galPos, morph);

        if (morph > 0.01) {
          const orb = time * 0.20 * morph;
          const x = pos.x * Math.cos(orb) - pos.z * Math.sin(orb);
          const z = pos.x * Math.sin(orb) + pos.z * Math.cos(orb);
          pos.x = x;
          pos.z = z;
        }

        // Gentle breeze sway & music-reactive shimmer
        pos.y += Math.sin(time * 1.5 + d.phase) * (0.055 + morph * 0.2);

        if (mode === 'flake') {
          dummy.rotation.set(
            Math.sin(time * 0.9 + d.phase) * 0.18,
            time * d.rotSpeed + d.phase,
            Math.cos(time * 0.8 + d.phase) * 0.22
          );
        } else if (mode === 'star') {
          dummy.rotation.set(
            Math.sin(time * 1.1 + d.phase) * 0.15,
            time * 0.95 + d.phase,
            Math.sin(time * 1.4 + d.phase) * 0.12
          );
        } else {
          // Icicle teardrop sways like a hanging crystal pendulum
          dummy.rotation.set(
            Math.sin(time * 1.3 + d.phase) * 0.14,
            time * 0.75 + d.phase,
            Math.cos(time * 1.1 + d.phase) * 0.14
          );
        }

        const twinkleScale = 0.92 + 0.14 * Math.sin(time * 2.8 + d.phase);
        const s = d.scale * buildMask * twinkleScale * pulse * (1.0 - morph * 0.15);
        dummy.scale.setScalar(Math.max(0.0001, s));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };

    updateCharm(this.snowflakeMesh, this.snowflakeData, 'flake');
    updateCharm(this.miniStarMesh, this.miniStarData, 'star');
    updateCharm(this.icicleMesh, this.icicleData, 'icicle');
  }

  _updateDynamicFX(dt) {
    let trailDirty = false;
    for (let i = 0; i < this.maxTrail; i++) {
      if (this.trailLife[i] > 0) {
        this.trailLife[i] -= dt * 1.45;
        if (this.trailLife[i] <= 0) {
          this.trailLife[i] = 0;
          this.trailSizes[i] = 0;
          this.trailPositions[i * 3 + 1] = -999;
        } else {
          this.trailPositions[i * 3] += this.trailVelocities[i].x * dt;
          this.trailPositions[i * 3 + 1] += this.trailVelocities[i].y * dt;
          this.trailPositions[i * 3 + 2] += this.trailVelocities[i].z * dt;
          this.trailSizes[i] = this.trailLife[i] * 3.0;
        }
        trailDirty = true;
      }
    }
    if (trailDirty) {
      this.trailPoints.geometry.attributes.position.needsUpdate = true;
      this.trailPoints.geometry.attributes.aSize.needsUpdate = true;
    }

    for (let i = this.wishComets.length - 1; i >= 0; i--) {
      const c = this.wishComets[i];
      c.progress += dt * 0.42;
      const p = Math.min(1, c.progress);
      const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const angle = c.startAngle + ease * Math.PI * 6.5;
      const radius = (1.0 - ease) * (BASE_RADIUS + 1.2) + 0.15;
      const y = ease * (TREE_HEIGHT + 0.78);

      c.mesh.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      this._spawnTrailSpark(c.mesh.position);

      if (c.progress >= 1.0) {
        this.scene.remove(c.mesh);
        this.triggerShockwave();
        this._spawnFireworkBurst(new THREE.Vector3(0, TREE_HEIGHT + 0.78, 0));
        if (c.onApex) c.onApex();
        this.wishComets.splice(i, 1);
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life -= dt * 0.42;
      if (b.life <= 0) {
        this.scene.remove(b.points);
        b.points.geometry.dispose();
        b.points.material.dispose();
        this.bursts.splice(i, 1);
        continue;
      }
      const posAttr = b.points.geometry.attributes.position;
      const arr = posAttr.array;
      for (let r = 0; r < b.rays; r++) {
        // Shift trail history backward
        const rayHist = b.history[r];
        for (let t = b.trail - 1; t > 0; t--) {
          rayHist[t].lerp(rayHist[t - 1], 0.55);
        }
        // Advance spark head with air drag & gentle gravity arc
        b.velocities[r].multiplyScalar(0.955);
        b.velocities[r].y -= 2.9 * dt;
        b.heads[r].addScaledVector(b.velocities[r], dt);
        rayHist[0].copy(b.heads[r]);

        for (let t = 0; t < b.trail; t++) {
          const idx = (r * b.trail + t) * 3;
          arr[idx] = rayHist[t].x;
          arr[idx + 1] = rayHist[t].y;
          arr[idx + 2] = rayHist[t].z;
        }
      }
      posAttr.needsUpdate = true;
      b.points.material.uniforms.uLife.value = b.life;
    }

    // "圣诞快乐" 3D Particle Text: Gather -> Shimmer Hold -> Disperse into Stardust
    const camAngle = Math.atan2(this.camera.position.x, this.camera.position.z);
    for (let i = this.textBursts.length - 1; i >= 0; i--) {
      const tb = this.textBursts[i];
      tb.age += dt;
      const totalDur = tb.formDur + tb.holdDur + tb.disperseDur;
      if (tb.age >= totalDur) {
        this.scene.remove(tb.points);
        tb.points.geometry.dispose();
        tb.points.material.dispose();
        this.textBursts.splice(i, 1);
        continue;
      }

      // Sync floating text color smoothly with active theme
      const liveTextCol = this.activeColors.ribbonColor.clone().lerp(this.activeColors.goldPrimary, 0.35);
      tb.points.material.uniforms.uColor.value.lerp(liveTextCol, Math.min(1, dt * 4.0));

      // Position curved arch gracefully framing the upper Christmas tree & star crown
      // Lift higher on portrait mobile so it has generous breathing room above/around the canopy
      const isPortrait = window.innerWidth < window.innerHeight;
      const archY = isPortrait ? 13.5 : 12.1;
      tb.points.position.set(Math.sin(camAngle) * 1.8, archY, Math.cos(camAngle) * 1.8);
      tb.points.lookAt(this.camera.position.x, archY - 0.5, this.camera.position.z);

      const posAttr = tb.points.geometry.attributes.position;
      const arr = posAttr.array;

      if (tb.age < tb.formDur) {
        const t = tb.age / tb.formDur;
        const ease = 1 - Math.pow(1 - t, 3);
        tb.points.material.uniforms.uOpacity.value = Math.min(0.98, t * 1.4);
        for (let j = 0; j < tb.targets.length; j++) {
          const s = tb.starts[j];
          const tgt = tb.targets[j];
          arr[j * 3] = s.x + (tgt.x - s.x) * ease;
          arr[j * 3 + 1] = s.y + (tgt.y - s.y) * ease;
          arr[j * 3 + 2] = s.z + (tgt.z - s.z) * ease;
        }
      } else if (tb.age < tb.formDur + tb.holdDur) {
        tb.points.material.uniforms.uOpacity.value = 0.94 + 0.06 * Math.sin(this.elapsed * 5.0);
        for (let j = 0; j < tb.targets.length; j++) {
          const tgt = tb.targets[j];
          arr[j * 3] = tgt.x + Math.sin(this.elapsed * 2.6 + j * 0.3) * 0.02;
          arr[j * 3 + 1] = tgt.y + Math.cos(this.elapsed * 2.2 + j * 0.5) * 0.02;
          arr[j * 3 + 2] = tgt.z;
        }
      } else {
        const dAge = tb.age - (tb.formDur + tb.holdDur);
        const dtFrac = dAge / tb.disperseDur;
        tb.points.material.uniforms.uOpacity.value = Math.max(0, (1 - dtFrac) * (1 - dtFrac));
        for (let j = 0; j < tb.targets.length; j++) {
          const v = tb.disperseVels[j];
          arr[j * 3] += v.x * dt;
          arr[j * 3 + 1] += v.y * dt;
          arr[j * 3 + 2] += v.z * dt;
        }
      }
      posAttr.needsUpdate = true;
    }
  }

  animate() {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    const energy = this.audio.getEnergy();
    this._updateThemeLerp(dt);

    // Advance cinematic opening choreography
    if (this.introActive) {
      this.introTime += dt;
      const weaveT = THREE.MathUtils.clamp((this.introTime - 0.35) / 4.8, 0, 1);
      this.buildProgress = 1 - Math.pow(1 - weaveT, 2.6);

      if (this.introTime > 5.15 && !this.introApexFired) {
        this.introApexFired = true;
        this.launchFireworkShow();
      }

      if (this.introTime > 5.6) {
        this.calligraphyOpacity = Math.min(0.88, this.calligraphyOpacity + dt * 0.65);
      }
      if (this.introTime > 8.5) {
        this.introActive = false;
        this.buildProgress = 1.0;
      }
    } else {
      this.calligraphyOpacity = THREE.MathUtils.lerp(
        this.calligraphyOpacity,
        (1.0 - this.morphCurrent) * 0.85,
        Math.min(1, dt * 2.5)
      );
    }

    this.calligraphyMat.opacity = this.calligraphyOpacity * (1.0 - this.morphCurrent);
    // Keep "Merry Christmas" gracefully centered in front of the tree base facing the camera
    const camAngle = Math.atan2(this.camera.position.x, this.camera.position.z);
    this.calligraphyMesh.position.set(Math.sin(camAngle) * 6.4, 0.78, Math.cos(camAngle) * 6.4);
    this.calligraphyMesh.lookAt(this.camera.position.x, 2.0, this.camera.position.z);

    this.morphCurrent += (this.morphTarget - this.morphCurrent) * Math.min(1, dt * 2.2);
    this.pointerActive += (this.pointerTargetActive - this.pointerActive) * Math.min(1, dt * 6.0);

    if (this.shockwave > 0) {
      this.shockwave += dt * 0.92;
      if (this.shockwave > 1.35) this.shockwave = -1;
    }

    if (this.camTransition) {
      this.camTransition.progress += dt / this.camTransition.duration;
      const t = Math.min(1, this.camTransition.progress);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camTransition.startPos, this.camTransition.endPos, ease);
      this.controls.target.lerpVectors(this.camTransition.startTarget, this.camTransition.endTarget, ease);
      if (t >= 1) this.camTransition = null;
    }

    for (const mat of [this.treeMat, this.treeLightsMat]) {
      mat.uniforms.uTime.value = this.elapsed;
      mat.uniforms.uMorph.value = this.morphCurrent;
      mat.uniforms.uBuild.value = this.buildProgress;
      mat.uniforms.uAudioEnergy.value = energy;
      mat.uniforms.uShockwave.value = this.shockwave;
      mat.uniforms.uPointerActive.value = this.pointerActive;
      mat.uniforms.uPointer3D.value.copy(this.pointer3D);
      mat.uniforms.uFoliageDeep.value.copy(this.activeColors.foliageDeep);
      mat.uniforms.uFoliageBright.value.copy(this.activeColors.foliageBright);
      mat.uniforms.uGoldPrimary.value.copy(this.activeColors.goldPrimary);
      mat.uniforms.uGoldWarm.value.copy(this.activeColors.goldWarm);
      mat.uniforms.uAccentGem.value.copy(this.activeColors.accentGem);
    }

    this.ribbonMat.uniforms.uTime.value = this.elapsed;
    this.ribbonMat.uniforms.uMorph.value = this.morphCurrent;
    this.ribbonMat.uniforms.uBuild.value = this.buildProgress;
    this.ribbonMat.uniforms.uAudioEnergy.value = energy;
    this.ribbonMat.uniforms.uShockwave.value = this.shockwave;

    this.silkMat.uniforms.uTime.value = this.elapsed;
    this.silkMat.uniforms.uBuild.value = this.buildProgress;
    this.silkMat.uniforms.uMorph.value = this.morphCurrent;
    this.silkMat.uniforms.uAudioEnergy.value = energy;

    this.skyMat.uniforms.uTime.value = this.elapsed;
    this.skyMat.uniforms.uAudioEnergy.value = energy;

    this.floorMat.uniforms.uTime.value = this.elapsed;
    this.floorMat.uniforms.uMorph.value = this.morphCurrent;
    this.floorMat.uniforms.uAudioEnergy.value = energy;
    this.floorMat.uniforms.uShockwave.value = this.shockwave;

    this.snowMat.uniforms.uTime.value = this.elapsed;
    this.meteorMat.uniforms.uTime.value = this.elapsed;

    // Star topper blooms smoothly at end of weave
    const starBuild = THREE.MathUtils.smoothstep(this.buildProgress, 0.78, 1.0);
    this.starMesh.rotation.y = this.elapsed * 0.9;
    this.starRing1.rotation.x = this.elapsed * 0.65;
    this.starRing1.rotation.y = this.elapsed * 0.45;
    this.starRing2.rotation.y = -this.elapsed * 0.7;
    this.starRing2.rotation.z = this.elapsed * 0.5;
    const starScale = starBuild * (1.0 + Math.sin(this.elapsed * 2.8) * 0.05 + energy * 0.22);
    this.starGroup.scale.setScalar(Math.max(0.0001, starScale));
    this.starGroup.position.y = THREE.MathUtils.lerp(TREE_HEIGHT + 0.78, 6.4, this.morphCurrent);
    this.starFlare.scale.setScalar(2.6 + energy * 0.9 + Math.sin(this.elapsed * 3.5) * 0.25);

    // Luxury gift boxes visible in non-ethereal themes (emerald / rosegold / cyber)
    const giftScale = Math.max(0.001, (1.0 - this.morphCurrent * 1.15) * (1.0 - this.etherealBlend) * this.buildProgress);
    this.giftGroup.scale.setScalar(giftScale);
    this.giftGroup.visible = giftScale > 0.02;

    this._updateOrnaments(this.elapsed, this.morphCurrent);
    this._updateFrostCharms(this.elapsed, this.morphCurrent, energy);
    this._updateDynamicFX(dt);

    this.controls.update();
    this.composer.render();
  }
}
