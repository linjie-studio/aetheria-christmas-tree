import * as THREE from 'three';

export const THEMES = {
  emerald: {
    name: '鎏金翡翠',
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
    bloomStrength: 0.38,
    ornamentColors: ['#ffd97d', '#e63956', '#fff5d6', '#16b376', '#ffaa4c']
  },
  aurora: {
    name: '极光星钻',
    foliageDeep: new THREE.Color('#08203e'),
    foliageBright: new THREE.Color('#27d7e8'),
    goldPrimary: new THREE.Color('#c8f7ff'),
    goldWarm: new THREE.Color('#8b5cf6'),
    accentGem: new THREE.Color('#00f5d4'),
    starColor: new THREE.Color('#e0fbff'),
    auroraA: new THREE.Color('#00f5d4'),
    auroraB: new THREE.Color('#7c3aed'),
    skyTop: new THREE.Color('#020510'),
    skyHorizon: new THREE.Color('#0b1636'),
    bloomStrength: 0.44,
    ornamentColors: ['#9bf6ff', '#a855f7', '#ffffff', '#00f5d4', '#60a5fa']
  },
  rosegold: {
    name: '玫瑰粉金',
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
    bloomStrength: 0.42,
    ornamentColors: ['#ff8fb1', '#ffe2c6', '#fff5f8', '#f472b6', '#fcd34d']
  },
  cyber: {
    name: '赛博星云',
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
    bloomStrength: 0.46,
    ornamentColors: ['#00f0ff', '#ff2a85', '#ffe600', '#a855f7', '#ffffff']
  }
};

export const CAMERA_PRESETS = {
  orbit: {
    position: new THREE.Vector3(0, 7.2, 23.5),
    target: new THREE.Vector3(0, 6.2, 0),
    autoRotateSpeed: 0.55
  },
  hero: {
    position: new THREE.Vector3(7.5, 1.8, 13.8),
    target: new THREE.Vector3(0, 8.2, 0),
    autoRotateSpeed: 0.35
  },
  macro: {
    position: new THREE.Vector3(4.8, 6.8, 8.2),
    target: new THREE.Vector3(0, 6.6, 0),
    autoRotateSpeed: 0.72
  },
  aerial: {
    position: new THREE.Vector3(0, 20.5, 17.5),
    target: new THREE.Vector3(0, 5.0, 0),
    autoRotateSpeed: 0.45
  }
};
