import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { THEMES, CAMERA_PRESETS } from './themes.js';
import {
  TREE_VERTEX_SHADER,
  TREE_FRAGMENT_SHADER,
  RIBBON_VERTEX_SHADER,
  RIBBON_FRAGMENT_SHADER,
  AURORA_VERTEX_SHADER,
  AURORA_FRAGMENT_SHADER,
  ICE_FLOOR_VERTEX_SHADER,
  ICE_FLOOR_FRAGMENT_SHADER,
  SNOW_VERTEX_SHADER,
  SNOW_FRAGMENT_SHADER
} from './shaders.js';

const TREE_HEIGHT = 13.8;
const BASE_RADIUS = 5.35;
const TREE_TIERS = 9;

// Helper to compute sculpted tiered conifer radius at height hNorm (0..1) and angle theta
function getSculptedTreeRadius(hNorm, theta) {
  const taper = Math.pow(1.0 - hNorm, 0.86);
  const tierPos = hNorm * TREE_TIERS;
  const tierFrac = tierPos - Math.floor(tierPos);
  // Each tier flares out at its bottom and tucks gently under the tier above
  const tierFlare = 0.74 + 0.36 * Math.pow(1.0 - tierFrac, 0.72);
  const branchCount = 7 + Math.floor((1.0 - hNorm) * 7);
  const scallop = 0.90 + 0.14 * Math.cos(theta * branchCount + Math.floor(tierPos) * 1.15);
  return Math.max(0.08, BASE_RADIUS * taper * tierFlare * scallop);
}

// Helper to map a particle into a 3D tilted 3-arm spiral galaxy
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

  // Tilt galaxy slightly for dramatic 3D perspective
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

  // Soft radial glow
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, cx);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.18, 'rgba(255, 244, 204, 0.85)');
  grad.addColorStop(0.45, 'rgba(255, 210, 120, 0.25)');
  grad.addColorStop(1.0, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Crisp 4-point + diagonal optical rays
  const drawRay = (angle, length, width, alpha) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    const rg = ctx.createLinearGradient(-length, 0, length, 0);
    rg.addColorStop(0, 'rgba(255,255,255,0)');
    rg.addColorStop(0.5, `rgba(255,250,235,${alpha})`);
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(-length, -width / 2, length * 2, width);
    ctx.restore();
  };

  drawRay(0, cx * 0.96, 4.5, 0.9);
  drawRay(Math.PI / 2, cx * 0.96, 4.5, 0.9);
  drawRay(Math.PI / 4, cx * 0.68, 2.5, 0.55);
  drawRay(-Math.PI / 4, cx * 0.68, 2.5, 0.55);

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

    this.currentThemeKey = 'emerald';
    this.targetTheme = THEMES.emerald;
    this.activeColors = {
      foliageDeep: THEMES.emerald.foliageDeep.clone(),
      foliageBright: THEMES.emerald.foliageBright.clone(),
      goldPrimary: THEMES.emerald.goldPrimary.clone(),
      goldWarm: THEMES.emerald.goldWarm.clone(),
      accentGem: THEMES.emerald.accentGem.clone(),
      starColor: THEMES.emerald.starColor.clone(),
      auroraA: THEMES.emerald.auroraA.clone(),
      auroraB: THEMES.emerald.auroraB.clone(),
      skyTop: THEMES.emerald.skyTop.clone(),
      skyHorizon: THEMES.emerald.skyHorizon.clone()
    };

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
    this.trailParticles = [];

    this._initRenderer();
    this._initScene();
    this._buildAuroraSky();
    this._buildIceFloor();
    this._buildTreeParticles();
    this._buildSpiralRibbons();
    this._buildOrnaments();
    this._buildStarTopper();
    this._buildGiftBoxes();
    this._buildSnowAndEmbers();
    this._buildCursorTrailSystem();
    this._bindPointerEvents();

    this.animate = this.animate.bind(this);
    this.rafId = requestAnimationFrame(this.animate);
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true // Enables crisp PNG snapshots
    });
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x050b16, 0.0115);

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

    // Subtle procedural studio environment for metallic ornament reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Post-processing HDR Bloom
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      THEMES.emerald.bloomStrength,
      0.38,
      0.78
    );
    this.composer.addPass(this.bloomPass);
  }

  _initScene() {
    this.ambientLight = new THREE.AmbientLight(0xdbeafe, 0.55);
    this.scene.add(this.ambientLight);

    // Warm golden inner tree light
    this.coreLight = new THREE.PointLight(0xffcf70, 14, 24, 1.5);
    this.coreLight.position.set(0, 6.2, 0);
    this.scene.add(this.coreLight);

    // Top star light
    this.starLight = new THREE.PointLight(0xfff1bd, 18, 28, 1.4);
    this.starLight.position.set(0, TREE_HEIGHT + 0.65, 0);
    this.scene.add(this.starLight);

    // Rim moonlight
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.2);
    rimLight.position.set(-12, 18, -14);
    this.scene.add(rimLight);
  }

  _buildAuroraSky() {
    const skyGeo = new THREE.SphereGeometry(115, 48, 32);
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
    const skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    this.scene.add(skyMesh);
  }

  _buildIceFloor() {
    const floorGeo = new THREE.CircleGeometry(38, 96);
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

  _buildTreeParticles() {
    // Split into 2 dedicated layers:
    // 1) 45,000 velvet conifer foliage needles (NormalBlending -> rich deep color, zero whiteout!)
    // 2) 11,000 sparkling fairy lights, gems & warm core (AdditiveBlending -> crisp pinpoint sparkle!)
    const FOLIAGE_COUNT = 45000;
    const LIGHT_COUNT = 11000;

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
          if (rRoll > 0.78) pType = 3; // warm core
          else if (rRoll > 0.56) pType = 2; // gem sparkle
          else pType = 1; // fairy light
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
          pType === 0 ? 1.45 + Math.random() * 1.55 :
          pType === 1 ? 2.0 + Math.random() * 2.1 :
          pType === 2 ? 2.3 + Math.random() * 2.0 :
          1.8 + Math.random() * 1.4;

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

    const sharedUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: this.pixelRatio },
      uMorph: { value: 0 },
      uAudioEnergy: { value: 0 },
      uShockwave: { value: -1 },
      uPointer3D: { value: this.pointer3D },
      uPointerActive: { value: 0 },
      uFoliageDeep: { value: this.activeColors.foliageDeep },
      uFoliageBright: { value: this.activeColors.foliageBright },
      uGoldPrimary: { value: this.activeColors.goldPrimary },
      uGoldWarm: { value: this.activeColors.goldWarm },
      uAccentGem: { value: this.activeColors.accentGem }
    };

    this.treeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: sharedUniforms,
      vertexShader: TREE_VERTEX_SHADER,
      fragmentShader: TREE_FRAGMENT_SHADER
    });

    this.treeLightsMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: sharedUniforms,
      vertexShader: TREE_VERTEX_SHADER,
      fragmentShader: TREE_FRAGMENT_SHADER
    });

    this.treePoints = new THREE.Points(createLayer(FOLIAGE_COUNT, true), this.treeMat);
    this.treeLightPoints = new THREE.Points(createLayer(LIGHT_COUNT, false), this.treeLightsMat);
    this.scene.add(this.treePoints);
    this.scene.add(this.treeLightPoints);
  }

  _buildSpiralRibbons() {
    const COUNT = 12000;
    const positions = new Float32Array(COUNT * 3);
    const galaxyPositions = new Float32Array(COUNT * 3);
    const meta = new Float32Array(COUNT * 3);

    const turns = 5.4;

    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3;
      const strand = i % 2; // 2 interwoven golden ribbons
      const prog = Math.random();
      const angle = prog * Math.PI * 2 * turns + strand * Math.PI;
      const baseR = getSculptedTreeRadius(prog, angle) + 0.24;

      // Ribbon width spread
      const widthSpread = (Math.random() - 0.5) * 0.42 * (1.0 - prog * 0.55);
      const radialJitter = (Math.random() - 0.5) * 0.16;

      const x = Math.cos(angle) * (baseR + radialJitter);
      const z = Math.sin(angle) * (baseR + radialJitter);
      const y = prog * TREE_HEIGHT + 0.42 + widthSpread;

      positions[i3] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;

      // In galaxy mode, ribbons become luminous twin rings / spiral arms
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
        uAudioEnergy: { value: 0 },
        uShockwave: { value: -1 },
        uGoldPrimary: { value: this.activeColors.goldPrimary },
        uGoldWarm: { value: this.activeColors.goldWarm }
      },
      vertexShader: RIBBON_VERTEX_SHADER,
      fragmentShader: RIBBON_FRAGMENT_SHADER
    });

    this.ribbonPoints = new THREE.Points(geo, this.ribbonMat);
    this.scene.add(this.ribbonPoints);
  }

  _buildOrnaments() {
    // 240 glossy metallic baubles + 130 faceted crystal diamonds
    this.baubleCount = 240;
    this.crystalCount = 130;

    const baubleGeo = new THREE.SphereGeometry(0.21, 20, 20);
    const baubleMat = new THREE.MeshStandardMaterial({
      metalness: 0.92,
      roughness: 0.14,
      emissive: new THREE.Color('#221808'),
      emissiveIntensity: 0.45
    });

    const crystalGeo = new THREE.OctahedronGeometry(0.22, 0);
    const crystalMat = new THREE.MeshStandardMaterial({
      metalness: 0.85,
      roughness: 0.08,
      emissive: new THREE.Color('#302612'),
      emissiveIntensity: 0.65
    });

    this.baubleMesh = new THREE.InstancedMesh(baubleGeo, baubleMat, this.baubleCount);
    this.crystalMesh = new THREE.InstancedMesh(crystalGeo, crystalMat, this.crystalCount);

    this.baubleData = [];
    this.crystalData = [];
    this._dummy = new THREE.Object3D();

    const populate = (count, dataArr) => {
      for (let i = 0; i < count; i++) {
        const hNorm = 0.06 + (i / count) * 0.88;
        const theta = i * 2.3999632 + Math.random() * 0.35; // Golden angle distribution
        const r = getSculptedTreeRadius(hNorm, theta) * (0.94 + Math.random() * 0.1);
        const treePos = new THREE.Vector3(
          Math.cos(theta) * r,
          hNorm * TREE_HEIGHT + 0.35,
          Math.sin(theta) * r
        );
        const galPos = sampleGalaxyPosition(Math.random(), Math.random(), Math.random());
        const scale = 0.68 + Math.random() * 0.72;
        dataArr.push({
          treePos,
          galPos,
          scale,
          phase: Math.random() * Math.PI * 2,
          colorIndex: i % 5
        });
      }
    };

    populate(this.baubleCount, this.baubleData);
    populate(this.crystalCount, this.crystalData);

    this._applyOrnamentColors(THEMES.emerald.ornamentColors);

    this.scene.add(this.baubleMesh);
    this.scene.add(this.crystalMesh);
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

    // Sculpted 3D 5-point Bethlehem Star
    const shape = new THREE.Shape();
    const spikes = 5;
    const outerR = 0.92;
    const innerR = 0.38;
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
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.09,
      bevelSegments: 2
    });
    starGeo.center();

    this.starMat = new THREE.MeshStandardMaterial({
      color: 0xffe9a8,
      emissive: 0xd9a036,
      emissiveIntensity: 1.15,
      metalness: 0.92,
      roughness: 0.14
    });
    this.starMesh = new THREE.Mesh(starGeo, this.starMat);
    this.starGroup.add(this.starMesh);

    // Delicate intersecting celestial gyro rings
    const ringGeo = new THREE.TorusGeometry(1.32, 0.022, 12, 64);
    this.starRingMat = new THREE.MeshBasicMaterial({
      color: 0xffe49e,
      transparent: true,
      opacity: 0.75
    });
    this.starRing1 = new THREE.Mesh(ringGeo, this.starRingMat);
    this.starRing2 = new THREE.Mesh(ringGeo, this.starRingMat);
    this.starRing2.rotation.x = Math.PI / 2;
    this.starGroup.add(this.starRing1, this.starRing2);

    // Volumetric optical lens-flare corona sprite
    const flareTex = createStarFlareTexture();
    const flareMat = new THREE.SpriteMaterial({
      map: flareTex,
      color: 0xffe49e,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.55
    });
    this.starFlare = new THREE.Sprite(flareMat);
    this.starFlare.scale.set(2.6, 2.6, 1);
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

      // Cross metallic ribbons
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
    const TOTAL = 4000;
    const positions = new Float32Array(TOTAL * 3);
    const meta = new Float32Array(TOTAL * 4);

    for (let i = 0; i < TOTAL; i++) {
      const i3 = i * 3;
      const i4 = i * 4;
      const isEmber = i >= 3400 ? 1 : 0;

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

    const snowPoints = new THREE.Points(geo, this.snowMat);
    this.scene.add(snowPoints);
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
          gl_PointSize = clamp(aSize * uPixelRatio * (150.0 / max(1.0, -mv.z)), 0.0, 32.0);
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
    this.trailSizes[idx] = 2.6 + Math.random() * 1.4;
  }

  _bindPointerEvents() {
    const dom = this.renderer.domElement;

    const updatePointer = (clientX, clientY) => {
      this.pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
      this.pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
      this.pointerTargetActive = 1.0;

      // Cast onto camera-facing plane passing through tree center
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
      this.triggerShockwave();
      this._spawnFireworkBurst(new THREE.Vector3(0, TREE_HEIGHT + 0.78, 0));
      this.audio.playChimeBurst();
    });
  }

  // Public API
  setTheme(key) {
    if (!THEMES[key]) return;
    this.currentThemeKey = key;
    this.targetTheme = THEMES[key];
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

    // On portrait / mobile screens, pull camera back smoothly and nudge look-target slightly
    // so the entire Christmas tree sits dead-center between top header and slim bottom dock.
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

  _spawnFireworkBurst(origin) {
    const count = 160;
    const positions = new Float32Array(count * 3);
    const velocities = [];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;

      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const speed = 2.6 + Math.random() * 5.2;
      velocities.push(new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed + 1.1,
        Math.sin(phi) * Math.sin(theta) * speed
      ));
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: this.activeColors.goldPrimary.clone(),
      size: 0.28,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const points = new THREE.Points(geo, mat);
    this.scene.add(points);

    this.bursts.push({
      points,
      velocities,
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

    this.bloomPass.strength += (t.bloomStrength - this.bloomPass.strength) * k;
    this.starMat.emissive.lerp(t.goldPrimary, k);
    this.starLight.color.lerp(t.starColor, k);
    this.coreLight.color.lerp(t.goldWarm, k);
    this.starRingMat.color.lerp(t.goldPrimary, k);
    this.starFlare.material.color.lerp(t.starColor, k);
  }

  _updateOrnaments(time, morph) {
    const dummy = this._dummy;
    const updateSet = (mesh, dataArr, isCrystal) => {
      for (let i = 0; i < dataArr.length; i++) {
        const d = dataArr[i];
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
        const s = d.scale * (1.0 - morph * 0.2);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };

    updateSet(this.baubleMesh, this.baubleData, false);
    updateSet(this.crystalMesh, this.crystalData, true);
  }

  _updateDynamicFX(dt) {
    // Cursor trail particles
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
          this.trailSizes[i] = this.trailLife[i] * 3.4;
        }
        trailDirty = true;
      }
    }
    if (trailDirty) {
      this.trailPoints.geometry.attributes.position.needsUpdate = true;
      this.trailPoints.geometry.attributes.aSize.needsUpdate = true;
    }

    // Wish comets spiraling up to the star topper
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

    // Firework bursts
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life -= dt * 0.72;
      if (b.life <= 0) {
        this.scene.remove(b.points);
        b.points.geometry.dispose();
        b.points.material.dispose();
        this.bursts.splice(i, 1);
        continue;
      }
      const posAttr = b.points.geometry.attributes.position;
      for (let j = 0; j < b.velocities.length; j++) {
        b.velocities[j].multiplyScalar(0.975);
        b.velocities[j].y -= 2.4 * dt;
        posAttr.array[j * 3] += b.velocities[j].x * dt;
        posAttr.array[j * 3 + 1] += b.velocities[j].y * dt;
        posAttr.array[j * 3 + 2] += b.velocities[j].z * dt;
      }
      posAttr.needsUpdate = true;
      b.points.material.opacity = b.life;
    }
  }

  animate() {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    const energy = this.audio.getEnergy();
    this._updateThemeLerp(dt);

    // Smooth morph
    this.morphCurrent += (this.morphTarget - this.morphCurrent) * Math.min(1, dt * 2.2);

    // Smooth pointer influence
    this.pointerActive += (this.pointerTargetActive - this.pointerActive) * Math.min(1, dt * 6.0);

    // Advance shockwave
    if (this.shockwave > 0) {
      this.shockwave += dt * 0.92;
      if (this.shockwave > 1.35) this.shockwave = -1;
    }

    // Smooth camera preset transition
    if (this.camTransition) {
      this.camTransition.progress += dt / this.camTransition.duration;
      const t = Math.min(1, this.camTransition.progress);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camTransition.startPos, this.camTransition.endPos, ease);
      this.controls.target.lerpVectors(this.camTransition.startTarget, this.camTransition.endTarget, ease);
      if (t >= 1) this.camTransition = null;
    }

    // Update shader uniforms (both foliage & fairy-light layers)
    for (const mat of [this.treeMat, this.treeLightsMat]) {
      mat.uniforms.uTime.value = this.elapsed;
      mat.uniforms.uMorph.value = this.morphCurrent;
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
    this.ribbonMat.uniforms.uAudioEnergy.value = energy;
    this.ribbonMat.uniforms.uShockwave.value = this.shockwave;

    this.skyMat.uniforms.uTime.value = this.elapsed;
    this.skyMat.uniforms.uAudioEnergy.value = energy;

    this.floorMat.uniforms.uTime.value = this.elapsed;
    this.floorMat.uniforms.uMorph.value = this.morphCurrent;
    this.floorMat.uniforms.uAudioEnergy.value = energy;
    this.floorMat.uniforms.uShockwave.value = this.shockwave;

    this.snowMat.uniforms.uTime.value = this.elapsed;

    // Animate 3D star topper
    this.starMesh.rotation.y = this.elapsed * 0.9;
    this.starRing1.rotation.x = this.elapsed * 0.65;
    this.starRing1.rotation.y = this.elapsed * 0.45;
    this.starRing2.rotation.y = -this.elapsed * 0.7;
    this.starRing2.rotation.z = this.elapsed * 0.5;
    const starScale = 1.0 + Math.sin(this.elapsed * 2.8) * 0.06 + energy * 0.25;
    this.starGroup.scale.setScalar(starScale);
    this.starGroup.position.y = THREE.MathUtils.lerp(TREE_HEIGHT + 0.78, 6.4, this.morphCurrent);
    this.starFlare.scale.setScalar(2.5 + energy * 0.9 + Math.sin(this.elapsed * 3.5) * 0.25);

    // Fade/scale gift boxes softly when morphing into galaxy
    const giftScale = Math.max(0.001, 1.0 - this.morphCurrent * 1.15);
    this.giftGroup.scale.setScalar(giftScale);
    this.giftGroup.visible = giftScale > 0.02;

    this._updateOrnaments(this.elapsed, this.morphCurrent);
    this._updateDynamicFX(dt);

    this.controls.update();
    this.composer.render();
  }
}
