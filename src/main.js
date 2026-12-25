import { CelestialAudioEngine } from './audio.js?v=12';
import { CelestialChristmasTree } from './treeScene.js?v=25';

const container = document.getElementById('canvas-container');
const loader = document.getElementById('loader');

const audio = new CelestialAudioEngine();
const tree = new CelestialChristmasTree(container, audio);

// Poetic Code Typewriter & Dedicated Letter
const poeticCodeEl = document.getElementById('poetic-code');
const poeticCodeLinesEl = document.getElementById('poetic-code-lines');
const poeticLetterEl = document.getElementById('poetic-letter');
const letterToEl = document.getElementById('letter-to');
const letterBodyEl = document.getElementById('letter-body');
const btnReplay = document.getElementById('btn-replay');
const btnPoetic = document.getElementById('btn-poetic');

const POETIC_CODE_SCRIPT = [
  '冬夜落雪，极光漫过冰原',
  '拾起一捧未眠的星尘',
  '顺着风声，编织成你的圣诞树',
  '点亮树顶星辰，烟火漫天',
  '愿这一程冬日，温柔且有光'
];

const urlParams = new URLSearchParams(window.location.search);
let currentRecipient = (urlParams.get('to') || '闪亮的你').trim();
let currentLetterMsg = (
  urlParams.get('msg') ||
  '圣诞快乐！但愿这个冬天，爱与星光同在，在无法预料的未来里，平安顺遂，万事胜意。'
).trim();

let typewriterTimers = [];
let poeticVisible = true;

function clearTypewriterTimers() {
  typewriterTimers.forEach((id) => clearTimeout(id));
  typewriterTimers = [];
}

function runPoeticIntroOverlays() {
  clearTypewriterTimers();
  if (poeticCodeLinesEl) poeticCodeLinesEl.textContent = '';
  if (poeticLetterEl) poeticLetterEl.classList.remove('visible');
  if (letterToEl) letterToEl.textContent = '';
  if (letterBodyEl) letterBodyEl.textContent = '';

  const fullCode = POETIC_CODE_SCRIPT.join('\n');
  let charIdx = 0;
  const codeDelayPerChar = 68;

  const typeNextCodeChar = () => {
    if (!poeticCodeLinesEl) return;
    charIdx++;
    poeticCodeLinesEl.textContent = fullCode.slice(0, charIdx);
    if (charIdx < fullCode.length) {
      typewriterTimers.push(setTimeout(typeNextCodeChar, codeDelayPerChar));
    }
  };
  typewriterTimers.push(setTimeout(typeNextCodeChar, 550));

  // Reveal dedicated letter smoothly right as the star topper ignites
  typewriterTimers.push(
    setTimeout(() => {
      if (!poeticLetterEl) return;
      letterToEl.textContent = `TO: ${currentRecipient}`;
      poeticLetterEl.classList.add('visible');

      let msgIdx = 0;
      const typeNextMsgChar = () => {
        msgIdx++;
        letterBodyEl.textContent = currentLetterMsg.slice(0, msgIdx);
        if (msgIdx < currentLetterMsg.length) {
          typewriterTimers.push(setTimeout(typeNextMsgChar, 58));
        }
      };
      typeNextMsgChar();
    }, 5100)
  );
}

function startFullIntro() {
  tree.playIntroSequence();
  runPoeticIntroOverlays();
}

// Dismiss loader smoothly and launch the 10-second cinematic opening choreography
requestAnimationFrame(() => {
  setTimeout(() => {
    loader.classList.add('fade-out');
    startFullIntro();
  }, 420);
});

window.addEventListener('resize', () => tree.resize());

// Replay intro button
if (btnReplay) {
  btnReplay.addEventListener('click', () => {
    startFullIntro();
    audio.playChimeBurst();
  });
}

// Toggle poetic overlays
function togglePoeticOverlay() {
  poeticVisible = !poeticVisible;
  btnPoetic.classList.toggle('active', poeticVisible);
  poeticCodeEl.classList.toggle('hidden-poetic', !poeticVisible);
  poeticLetterEl.classList.toggle('hidden-poetic', !poeticVisible);
}
if (btnPoetic) {
  btnPoetic.addEventListener('click', togglePoeticOverlay);
}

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

// Fireworks show button
const btnPulse = document.getElementById('btn-pulse');
btnPulse.addEventListener('click', () => {
  tree.launchFireworkShow();
});

// Music box toggle (default ON, with WeChat WeixinJSBridgeReady + first-gesture unlock)
const btnMusic = document.getElementById('btn-music');
let userMutedMusic = false;

function tryAutoStartMusic() {
  if (userMutedMusic) return;
  try {
    audio.start();
    btnMusic.classList.add('active');
    if (audio.ctx && audio.ctx.state === 'suspended') {
      audio.ctx.resume().catch(() => {});
    }
  } catch {
    // Will unlock on first user interaction
  }
}

function handleMusicToggle() {
  if (audio.isPlaying && (!audio.ctx || audio.ctx.state === 'running')) {
    audio.stop();
    userMutedMusic = true;
    btnMusic.classList.remove('active');
  } else {
    userMutedMusic = false;
    audio.start();
    if (audio.ctx && audio.ctx.state === 'suspended') {
      audio.ctx.resume().catch(() => {});
    }
    btnMusic.classList.add('active');
  }
}
btnMusic.addEventListener('click', (e) => {
  e.stopPropagation();
  handleMusicToggle();
});

// Attempt immediate playback on load, on WeChat bridge ready, and on first touch/click
tryAutoStartMusic();
document.addEventListener('WeixinJSBridgeReady', tryAutoStartMusic, { once: true });

const unlockOnFirstGesture = (e) => {
  if (userMutedMusic) return;
  if (e.target && btnMusic.contains(e.target)) return;
  tryAutoStartMusic();
};
window.addEventListener('pointerdown', unlockOnFirstGesture, { once: true, capture: true });
window.addEventListener('touchstart', unlockOnFirstGesture, { once: true, capture: true });
window.addEventListener('keydown', unlockOnFirstGesture, { once: true, capture: true });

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

// Wish Lantern Modal, Randomized Presets & Persistent Sky Stream
const wishModal = document.getElementById('wish-modal');
const btnWishOpen = document.getElementById('btn-wish-open');
const btnWishClose = document.getElementById('btn-wish-close');
const wishForm = document.getElementById('wish-form');
const wishToInput = document.getElementById('wish-to-input');
const wishInput = document.getElementById('wish-input');
const wishBanner = document.getElementById('wish-banner');
const wishBannerText = document.getElementById('wish-banner-text');
const wishSkyStream = document.getElementById('wish-sky-stream');
const wishPresetsContainer = document.querySelector('.wish-presets');
const btnCopyWishLink = document.getElementById('btn-copy-wish-link');
const btnClearWishes = document.getElementById('btn-clear-wishes');
const WISH_STORAGE_KEY = 'aetheria_wishes_v1';
let bannerTimer = null;
let skyLaneIndex = 0;

const WISH_POOL = [
  '愿岁岁常欢愉，万事皆胜意',
  '星河长明，所愿皆成',
  'Merry Christmas, Stay Golden ✦',
  '雪落成诗，所遇皆温柔',
  '愿你被世界温柔以待',
  '平安喜乐，得偿所愿',
  '愿今夜星辰照亮你所有期盼',
  '冬天很冷，但有人想你很暖',
  'May your days be merry & bright',
  '愿奔赴的每一程都繁花似锦',
  '把烦恼交给飞雪，把好运留给自己',
  '愿明年今日，仍有星光与你同行',
  '愿所爱之人，岁岁常安',
  '保持热爱，奔赴下一场山海',
  '圣诞夜的星光，全都偏心照向你',
  '愿日子清透，世事皆温柔',
  '健康顺遂，发财开心 ✨',
  '愿你的小世界，永远闪闪发光',
  '冬日限定浪漫，签收这份好运',
  '所求皆如愿，所行化坦途',
  '愿温柔与惊喜，总在不经意间降临',
  'Wish you magic, warmth & joy ✦',
  '好梦常在，顺遂无虞',
  '新岁自由且光芒万丈'
];

function refreshRandomWishPresets() {
  if (!wishPresetsContainer) return;
  const shuffled = [...WISH_POOL].sort(() => Math.random() - 0.5);
  const picks = shuffled.slice(0, 3);
  wishPresetsContainer.innerHTML = '';
  picks.forEach((text) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'wish-tag';
    btn.textContent = text;
    btn.addEventListener('click', () => {
      wishInput.value = text;
      wishInput.focus();
    });
    wishPresetsContainer.appendChild(btn);
  });
  wishInput.placeholder = `例如：${shuffled[3]} ✨`;
}

function loadSavedWishes() {
  try {
    const raw = localStorage.getItem(WISH_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(-12) : [];
  } catch {
    return [];
  }
}

function saveWishes(list) {
  try {
    localStorage.setItem(WISH_STORAGE_KEY, JSON.stringify(list.slice(-12)));
  } catch {
    // ignore storage quota errors
  }
}

let savedWishes = loadSavedWishes();

function openWishModal() {
  refreshRandomWishPresets();
  if (wishToInput && !wishToInput.value && currentRecipient !== '闪亮的你') {
    wishToInput.value = currentRecipient;
  }
  wishModal.classList.remove('hidden');
  setTimeout(() => wishInput.focus(), 60);
}
function closeWishModal() {
  wishModal.classList.add('hidden');
}

function addScrollingWish(text, staggerDelay = 0) {
  if (!wishSkyStream) return;
  const item = document.createElement('div');
  item.className = 'wish-sky-item';

  const lane = skyLaneIndex % 3;
  skyLaneIndex++;
  const topPx = 4 + lane * 28;
  const durationSec = (15.5 + Math.random() * 6.5).toFixed(1);

  item.style.top = `${topPx}px`;
  item.style.setProperty('--dur', `${durationSec}s`);
  if (staggerDelay !== 0) {
    item.style.animationDelay = `${staggerDelay.toFixed(1)}s`;
  }

  const starLeft = document.createElement('span');
  starLeft.className = 'wish-star';
  starLeft.textContent = '✦';

  const label = document.createElement('span');
  label.textContent = text;

  const starRight = document.createElement('span');
  starRight.className = 'wish-star';
  starRight.textContent = '✦';

  item.append(starLeft, label, starRight);
  wishSkyStream.appendChild(item);

  while (wishSkyStream.children.length > 12) {
    wishSkyStream.removeChild(wishSkyStream.firstChild);
  }
}

function persistWishNow(text) {
  savedWishes.push(text);
  if (savedWishes.length > 12) savedWishes = savedWishes.slice(-12);
  saveWishes(savedWishes);
}

function showWishBanner(text) {
  wishBannerText.textContent = text;
  wishBanner.classList.add('visible');
  addScrollingWish(text);
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => {
    wishBanner.classList.remove('visible');
  }, 3600);
}

(function restoreInitialWishes() {
  const urlWishes = urlParams.getAll('wish').map((w) => w.trim()).filter(Boolean);
  const combined = [...savedWishes];
  urlWishes.forEach((w) => {
    if (!combined.includes(w)) combined.push(w);
  });
  combined.slice(-12).forEach((text, idx) => {
    const delay = idx === 0 ? -2.8 : idx * 2.4 - 1.5;
    addScrollingWish(text, delay);
  });
})();

if (btnCopyWishLink) {
  btnCopyWishLink.addEventListener('click', async () => {
    const draft = wishInput.value.trim();
    const toName = (wishToInput ? wishToInput.value.trim() : '') || currentRecipient;
    const wishesToShare = draft
      ? [...savedWishes.slice(-4), draft]
      : savedWishes.slice(-5);
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set('v', '26');
    if (toName && toName !== '闪亮的你') {
      url.searchParams.set('to', toName);
    }
    if (draft) {
      url.searchParams.set('msg', draft);
    }
    (wishesToShare.length ? wishesToShare : ['Merry Christmas · 星河长明 ✦']).forEach((w) => {
      url.searchParams.append('wish', w);
    });
    const shareStr = url.toString();
    try {
      await navigator.clipboard.writeText(shareStr);
      const orig = btnCopyWishLink.textContent;
      btnCopyWishLink.textContent = '✓ 已复制！发给 TA 即可看到专属开场';
      setTimeout(() => {
        btnCopyWishLink.textContent = orig;
      }, 2600);
    } catch {
      window.prompt('复制下方链接发送给朋友：', shareStr);
    }
  });
}

if (btnClearWishes) {
  btnClearWishes.addEventListener('click', () => {
    savedWishes = [];
    saveWishes([]);
    if (wishSkyStream) wishSkyStream.innerHTML = '';
    const orig = btnClearWishes.textContent;
    btnClearWishes.textContent = '✓ 已清空';
    setTimeout(() => {
      btnClearWishes.textContent = orig;
    }, 1800);
  });
}

btnWishOpen.addEventListener('click', openWishModal);
btnWishClose.addEventListener('click', closeWishModal);
wishModal.addEventListener('click', (e) => {
  if (e.target === wishModal) closeWishModal();
});

refreshRandomWishPresets();

wishForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const toVal = wishToInput ? wishToInput.value.trim() : '';
  if (toVal) {
    currentRecipient = toVal;
    if (letterToEl) letterToEl.textContent = `TO: ${currentRecipient}`;
  }
  const rawText = wishInput.value.trim() || 'Merry Christmas · 星河长明 ✦';
  const displayText = toVal ? `TO ${toVal}：${rawText}` : rawText;
  closeWishModal();
  wishInput.value = '';
  persistWishNow(displayText);
  tree.launchWishComet(() => {
    showWishBanner(displayText);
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
  } else if (e.key === 'r' || e.key === 'R') {
    startFullIntro();
  } else if (e.key === 'p' || e.key === 'P') {
    togglePoeticOverlay();
  } else if (e.key === 'f' || e.key === 'F') {
    tree.launchFireworkShow();
  } else if (e.key === 's' || e.key === 'S') {
    btnSnapshot.click();
  } else if (e.key === '1') {
    selectTheme('frost');
  } else if (e.key === '2') {
    selectTheme('emerald');
  } else if (e.key === '3') {
    selectTheme('rosegold');
  } else if (e.key === '4') {
    selectTheme('cyber');
  }
});
