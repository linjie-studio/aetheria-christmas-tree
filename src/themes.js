import * as THREE from '../vendor/three/three.module.js';

export const THEMES = {
  frost: {
    name: '冰晶星纱',
    etherealMode: true,
    foliageDeep: new THREE.Color('#051937'),
    foliageBright: new THREE.Color('#2cb8e8'),
    goldPrimary: new THREE.Color('#ffd98a'),
    goldWarm: new THREE.Color('#f59e0b'),
    accentGem: new THREE.Color('#67e8f9'),
    starColor: new THREE.Color('#eef9ff'),
    auroraA: new THREE.Color('#14b8a6'),
    auroraB: new THREE.Color('#3b82f6'),
    skyTop: new THREE.Color('#020612'),
    skyHorizon: new THREE.Color('#071728'),
    ribbonColor: new THREE.Color('#8ce2ff'),
    bloomStrength: 0.34,
    ornamentColors: ['#7dd3fc', '#60a5fa', '#fde68a', '#38bdf8', '#e0f2fe']
  },
  emerald: {
    name: '鎏金翡翠',
    etherealMode: false,
    foliageDeep: new THREE.Color('#063726'),
    foliageBright: new THREE.Color('#1da369'),
    goldPrimary: new THREE.Color('#ffd97d'),
    goldWarm: new THREE.Color('#ff9d3b'),
    accentGem: new THREE.Color('#ff3b6b'),
    starColor: new THREE.Color('#fff1bd'),
    auroraA: new THREE.Color('#0c7b67'),
    auroraB: new THREE.Color('#ffd166'),
    skyTop: new THREE.Color('#020612'),
    skyHorizon: new THREE.Color('#091926'),
    ribbonColor: new THREE.Color('#ffe59e'),
    bloomStrength: 0.38,
    ornamentColors: ['#ffd97d', '#e63956', '#fff5d6', '#16b376', '#ffaa4c']
  },
  rosegold: {
    name: '玫瑰粉金',
    etherealMode: false,
    foliageDeep: new THREE.Color('#3b1227'),
    foliageBright: new THREE.Color('#ff7aa2'),
    goldPrimary: new THREE.Color('#ffe0c2'),
    goldWarm: new THREE.Color('#ff9ebb'),
    accentGem: new THREE.Color('#fff1f5'),
    starColor: new THREE.Color('#fff0e0'),
    auroraA: new THREE.Color('#d9468f'),
    auroraB: new THREE.Color('#fbcfe8'),
    skyTop: new THREE.Color('#0b0410'),
    skyHorizon: new THREE.Color('#261024'),
    ribbonColor: new THREE.Color('#ffe4d6'),
    bloomStrength: 0.42,
    ornamentColors: ['#ff8fb1', '#ffe2c6', '#fff5f8', '#f472b6', '#fcd34d']
  },
  cyber: {
    name: '赛博星云',
    etherealMode: false,
    foliageDeep: new THREE.Color('#130738'),
    foliageBright: new THREE.Color('#00f0ff'),
    goldPrimary: new THREE.Color('#ff2a85'),
    goldWarm: new THREE.Color('#ffe600'),
    accentGem: new THREE.Color('#7b2cbf'),
    starColor: new THREE.Color('#e0faff'),
    auroraA: new THREE.Color('#00f0ff'),
    auroraB: new THREE.Color('#ff2a85'),
    skyTop: new THREE.Color('#04020d'),
    skyHorizon: new THREE.Color('#180833'),
    ribbonColor: new THREE.Color('#80f8ff'),
    bloomStrength: 0.46,
    ornamentColors: ['#00f0ff', '#ff2a85', '#ffe600', '#a855f7', '#ffffff']
  }
};

export const CAMERA_PRESETS = {
  orbit: {
    position: new THREE.Vector3(0, 7.6, 26.5),
    target: new THREE.Vector3(0, 7.0, 0),
    autoRotateSpeed: 0.45
  },
  hero: {
    position: new THREE.Vector3(7.5, 2.0, 14.5),
    target: new THREE.Vector3(0, 8.0, 0),
    autoRotateSpeed: 0.32
  },
  macro: {
    position: new THREE.Vector3(4.8, 6.8, 8.6),
    target: new THREE.Vector3(0, 6.6, 0),
    autoRotateSpeed: 0.65
  },
  aerial: {
    position: new THREE.Vector3(0, 19.5, 20.5),
    target: new THREE.Vector3(0, 5.2, 0),
    autoRotateSpeed: 0.38
  }
};
