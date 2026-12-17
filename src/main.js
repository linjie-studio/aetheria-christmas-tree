import { CelestialAudioEngine } from './audio.js?v=3';
import { CelestialChristmasTree } from './treeScene.js?v=3';

const container = document.getElementById('canvas-container');
const loader = document.getElementById('loader');

const audio = new CelestialAudioEngine();
const tree = new CelestialChristmasTree(container, audio);

// Dismiss loader smoothly once first frames render
requestAnimationFrame(() => {
  setTimeout(() => {
    loader.classList.add('fade-out');
  }, 450);
});

window.addEventListener('resize', () => tree.resize());

// Theme chips
const themeChips = document.querySelectorAll('.theme-chip');
function selectTheme(themeKey) {
  tree.setTheme(themeKey);
  themeChips.forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.theme === themeKey);
  });
}
themeChips.forEach((chip) => {
  chip.addEventListener('click', () => selectTheme(chip.dataset.theme));
});

// Camera presets
const camBtns = document.querySelectorAll('.cam-btn');
camBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    tree.setCameraPreset(btn.dataset.cam);
    camBtns.forEach((b) => b.classList.toggle('active', b === btn));
  });
});

// Morph button (Tree <-> Galaxy)
const btnMorph = document.getElementById('btn-morph');
const morphLabel = document.getElementById('morph-label');
function handleMorphToggle() {
  const isGalaxy = tree.toggleMorph();
  btnMorph.classList.toggle('active', isGalaxy);
  morphLabel.textContent = isGalaxy ? '重聚圣诞树' : '散落星河';
}
btnMorph.addEventListener('click', handleMorphToggle);

// Shockwave pulse button
const btnPulse = document.getElementById('btn-pulse');
btnPulse.addEventListener('click', () => {
  tree.triggerShockwave();
  audio.playChimeBurst();
});

// Music box toggle
const btnMusic = document.getElementById('btn-music');
function handleMusicToggle() {
  const playing = audio.toggle();
  btnMusic.classList.toggle('active', playing);
}
btnMusic.addEventListener('click', handleMusicToggle);

// Cinema / HUD hide mode
const btnCinema = document.getElementById('btn-cinema');
const btnExitCinema = document.getElementById('btn-exit-cinema');
function toggleCinemaMode(forceState) {
  const active = typeof forceState === 'boolean'
    ? forceState
    : !document.body.classList.contains('cinema-mode');
  document.body.classList.toggle('cinema-mode', active);
  btnExitCinema.classList.toggle('hidden', !active);
}
btnCinema.addEventListener('click', () => toggleCinemaMode(true));
btnExitCinema.addEventListener('click', () => toggleCinemaMode(false));

// 4K Snapshot export
const btnSnapshot = document.getElementById('btn-snapshot');
btnSnapshot.addEventListener('click', () => {
  const dataUrl = tree.captureSnapshot();
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `AETHERIA-Christmas-Tree-${Date.now()}.png`;
  a.click();
});

// Wish Lantern Modal & Banner
const wishModal = document.getElementById('wish-modal');
const btnWishOpen = document.getElementById('btn-wish-open');
const btnWishClose = document.getElementById('btn-wish-close');
const wishForm = document.getElementById('wish-form');
const wishInput = document.getElementById('wish-input');
const wishBanner = document.getElementById('wish-banner');
const wishBannerText = document.getElementById('wish-banner-text');
let bannerTimer = null;

function openWishModal() {
  wishModal.classList.remove('hidden');
  setTimeout(() => wishInput.focus(), 60);
}
function closeWishModal() {
  wishModal.classList.add('hidden');
}

function showWishBanner(text) {
  wishBannerText.textContent = text;
  wishBanner.classList.add('visible');
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => {
    wishBanner.classList.remove('visible');
  }, 6000);
}

btnWishOpen.addEventListener('click', openWishModal);
btnWishClose.addEventListener('click', closeWishModal);
wishModal.addEventListener('click', (e) => {
  if (e.target === wishModal) closeWishModal();
});

document.querySelectorAll('.wish-tag').forEach((tag) => {
  tag.addEventListener('click', () => {
    wishInput.value = tag.textContent.trim();
    wishInput.focus();
  });
});

wishForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = wishInput.value.trim() || 'Merry Christmas · 星河长明 ✦';
  closeWishModal();
  wishInput.value = '';
  tree.launchWishComet(() => {
    showWishBanner(text);
  });
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (!wishModal.classList.contains('hidden')) {
    if (e.key === 'Escape') closeWishModal();
    return;
  }
  if (e.code === 'Space') {
    e.preventDefault();
    handleMorphToggle();
  } else if (e.key === 'm' || e.key === 'M') {
    handleMusicToggle();
  } else if (e.key === 'h' || e.key === 'H') {
    toggleCinemaMode();
  } else if (e.key === 's' || e.key === 'S') {
    btnSnapshot.click();
  } else if (e.key === '1') {
    selectTheme('emerald');
  } else if (e.key === '2') {
    selectTheme('aurora');
  } else if (e.key === '3') {
    selectTheme('rosegold');
  } else if (e.key === '4') {
    selectTheme('cyber');
  }
});
