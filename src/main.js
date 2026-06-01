// Constants
const TOTAL_FRAMES = 210;
const IMAGES_DIR = './public/frames/';
const FRAME_PREFIX = 'ezgif-frame-';
const FRAME_SUFFIX = '.jpg';

// State variables
const images = [];
let loadedCount = 0;
let targetFrame = 0;
let currentFrame = 0;
let currentZoom = 1.0;
let isPlaying = false;
let autoScrollProgress = 0;

// Cursor State
let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;
let cursorX = mouseX;
let cursorY = mouseY;

// Audio State
let audioCtx = null;
let osc1 = null;
let osc2 = null;
let filterNode = null;
let gainNode = null;
let isAudioActive = false;
let scrollSpeed = 0;
let lastScrollTop = 0;
let lastScrollTime = Date.now();

// FPS metrics
let lastFpsTime = Date.now();
let framesCount = 0;
let currentFps = 60;

// DOM Elements
const canvas = document.getElementById('animation-canvas');
const preloader = document.getElementById('preloader');
const preloaderProgress = document.getElementById('preloader-progress');
const preloaderStatus = document.getElementById('preloader-status');
const customCursor = document.getElementById('custom-cursor');
const customCursorDot = document.getElementById('custom-cursor-dot');
const scrollHelper = document.querySelector('.scroll-helper');

const hudFrameCount = document.getElementById('hud-frame-count');
const hudFpsValue = document.getElementById('hud-fps-value');
const hudScrubber = document.getElementById('hud-scrubber');
const hudPlayBtn = document.getElementById('hud-play-btn');
const hudZoomSlider = document.getElementById('hud-zoom-slider');
const audioToggle = document.getElementById('audio-toggle');
const filterButtons = document.querySelectorAll('.filter-btn');

// Initialize Web App
init();

function init() {
  setupCursorListeners();
  preloadImages();
}

// 1. Preload Animation Frames
function preloadImages() {
  for (let i = 1; i <= TOTAL_FRAMES; i++) {
    const img = new Image();
    const padIndex = String(i).padStart(3, '0');
    img.src = `${IMAGES_DIR}${FRAME_PREFIX}${padIndex}${FRAME_SUFFIX}`;
    
    img.onload = () => {
      loadedCount++;
      const pct = Math.round((loadedCount / TOTAL_FRAMES) * 100);
      preloaderProgress.style.width = `${pct}%`;
      preloaderStatus.textContent = `Chilling the butter... ${pct}%`;
      
      if (loadedCount === TOTAL_FRAMES) {
        setTimeout(onPreloadComplete, 500); // smooth entry
      }
    };
    
    img.onerror = () => {
      console.error(`Failed to load frame ${i} at ${img.src}`);
      // Continue loading others
      loadedCount++;
      if (loadedCount === TOTAL_FRAMES) {
        setTimeout(onPreloadComplete, 500);
      }
    };
    
    images.push(img);
  }
}

// 2. Preload Complete
function onPreloadComplete() {
  preloader.classList.add('fade-out');
  
  // Set up event listeners now that loading is done
  setupEventListeners();
  
  // Initial frame drawing
  if (images[0]) {
    drawImageToCanvas(images[0]);
  }
  
  // Start Main Loop
  requestAnimationFrame(mainLoop);
}

// 3. Setup Custom Cursor Trackers
function setupCursorListeners() {
  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });
  
  // Bind hover effect to interactive elements dynamically
  const attachHoverEffects = () => {
    const hoverables = document.querySelectorAll('button, input, a, .story-card');
    hoverables.forEach(el => {
      // Remove to prevent duplicate listeners
      el.removeEventListener('mouseenter', onMouseEnterHoverable);
      el.removeEventListener('mouseleave', onMouseLeaveHoverable);
      
      el.addEventListener('mouseenter', onMouseEnterHoverable);
      el.addEventListener('mouseleave', onMouseLeaveHoverable);
    });
  };
  
  // Re-run periodically or post-render to ensure new DOM nodes are captured
  attachHoverEffects();
  setInterval(attachHoverEffects, 2000);
}

function onMouseEnterHoverable() {
  customCursor.classList.add('hovering');
}

function onMouseLeaveHoverable() {
  customCursor.classList.remove('hovering');
}

// 4. Setup Main Interactive UI Event Listeners
function setupEventListeners() {
  // Window Scroll Listener
  window.addEventListener('scroll', () => {
    if (isPlaying) return; // Ignore scroll if in autoplay mode
    
    const scrollTop = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const scrollPercent = scrollTop / (maxScroll || 1);
    
    targetFrame = scrollPercent * (TOTAL_FRAMES - 1);
    
    // Hide scroll helper once the user begins scrolling
    if (scrollTop > 50) {
      scrollHelper.classList.add('fade-out');
    } else {
      scrollHelper.classList.remove('fade-out');
    }
    
    // Calculate scroll speed for audio response
    const now = Date.now();
    const timeDelta = now - lastScrollTime;
    if (timeDelta > 0) {
      const scrollDelta = Math.abs(scrollTop - lastScrollTop);
      scrollSpeed += (scrollDelta / timeDelta) * 5; // accumulate speed input
      lastScrollTop = scrollTop;
      lastScrollTime = now;
    }
  });

  // Window Resize Listener
  window.addEventListener('resize', () => {
    const activeFrameIndex = Math.min(TOTAL_FRAMES - 1, Math.max(0, Math.round(currentFrame)));
    if (images[activeFrameIndex]) {
      drawImageToCanvas(images[activeFrameIndex]);
    }
  });

  // HUD Manual Scrubber Timeline
  hudScrubber.addEventListener('input', (e) => {
    playClickSound();
    const targetVal = parseInt(e.target.value, 10) - 1;
    targetFrame = targetVal;
    
    // Sync window scroll with scrubber input
    if (!isPlaying) {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const targetScroll = (targetVal / (TOTAL_FRAMES - 1)) * maxScroll;
      window.scrollTo({
        top: targetScroll,
        behavior: 'auto'
      });
    }
  });

  // HUD Zoom Slider
  hudZoomSlider.addEventListener('input', (e) => {
    currentZoom = parseInt(e.target.value, 10) / 100;
    const activeIndex = Math.min(TOTAL_FRAMES - 1, Math.max(0, Math.round(currentFrame)));
    drawImageToCanvas(images[activeIndex]);
  });

  // Play / Pause Autoplay Toggle
  hudPlayBtn.addEventListener('click', () => {
    toggleAutoplay();
    playClickSound();
  });

  // Visual Effects Filters Toggle
  filterButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      filterButtons.forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      
      const filter = e.target.getAttribute('data-filter');
      canvas.className = ''; // remove current class list
      canvas.classList.add(`canvas-${filter}`);
      
      playClickSound();
    });
  });

  // Audio Toggle Button
  audioToggle.addEventListener('click', () => {
    toggleAudio();
  });
}

// 5. Draw Image to Canvas
function drawImageToCanvas(img) {
  if (!img) return;
  const ctx = canvas.getContext('2d');
  
  const canvasWidth = window.innerWidth;
  const canvasHeight = window.innerHeight;
  
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  
  const imgWidth = img.naturalWidth || img.width || 1920;
  const imgHeight = img.naturalHeight || img.height || 1080;
  
  // Object-fit: cover calculation
  const imgRatio = imgWidth / imgHeight;
  const canvasRatio = canvasWidth / canvasHeight;
  
  let drawWidth, drawHeight, drawX, drawY;
  
  if (canvasRatio > imgRatio) {
    drawWidth = canvasWidth;
    drawHeight = canvasWidth / imgRatio;
    drawX = 0;
    drawY = (canvasHeight - drawHeight) / 2;
  } else {
    drawWidth = canvasHeight * imgRatio;
    drawHeight = canvasHeight;
    drawX = (canvasWidth - drawWidth) / 2;
    drawY = 0;
  }
  
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  
  // Apply zoom factor centered
  ctx.save();
  if (currentZoom > 1.0) {
    ctx.translate(canvasWidth / 2, canvasHeight / 2);
    ctx.scale(currentZoom, currentZoom);
    ctx.translate(-canvasWidth / 2, -canvasHeight / 2);
  }
  
  ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
  ctx.restore();
}

// 6. Autoplay Loop
function toggleAutoplay() {
  isPlaying = !isPlaying;
  if (isPlaying) {
    hudPlayBtn.classList.add('active');
    hudPlayBtn.innerHTML = `
      <svg class="icon-pause" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
        <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
      </svg>
    `;
    autoScrollProgress = currentFrame;
  } else {
    hudPlayBtn.classList.remove('active');
    hudPlayBtn.innerHTML = `
      <svg class="icon-play" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
        <path d="M8 5v14l11-7z"/>
      </svg>
    `;
  }
}

// 7. Interactive Audio System
function toggleAudio() {
  if (!audioCtx) {
    initAudio();
  }
  
  isAudioActive = !isAudioActive;
  
  if (isAudioActive) {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    audioToggle.classList.add('active');
    audioToggle.querySelector('.btn-text').textContent = 'AMBIENT AUDIO ON';
    playClickSound();
  } else {
    audioToggle.classList.remove('active');
    audioToggle.querySelector('.btn-text').textContent = 'AMBIENT AUDIO OFF';
    // Mute synthesizer smoothly
    if (gainNode) {
      gainNode.gain.setTargetAtTime(0, audioCtx.currentTime, 0.05);
    }
  }
}

function initAudio() {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  
  // Low ambient drone oscillator
  osc1 = audioCtx.createOscillator();
  osc1.type = 'sawtooth';
  osc1.frequency.setValueAtTime(55, audioCtx.currentTime); // A1 note
  
  // Warm melody triangle oscillator
  osc2 = audioCtx.createOscillator();
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(110, audioCtx.currentTime); // A2 note
  
  // Lowpass filter to block harsh harmonics
  filterNode = audioCtx.createBiquadFilter();
  filterNode.type = 'lowpass';
  filterNode.Q.setValueAtTime(6, audioCtx.currentTime);
  filterNode.frequency.setValueAtTime(180, audioCtx.currentTime);
  
  // Master gain
  gainNode = audioCtx.createGain();
  gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
  
  osc1.connect(filterNode);
  osc2.connect(filterNode);
  filterNode.connect(gainNode);
  gainNode.connect(audioCtx.destination);
  
  osc1.start(0);
  osc2.start(0);
}

function updateAudioParams() {
  if (!audioCtx || !isAudioActive) return;
  
  // target properties scaled by scroll speeds
  const activeVolume = Math.min(0.18, 0.02 + scrollSpeed * 0.04);
  const filterFreq = Math.min(850, 160 + scrollSpeed * 70);
  const pitchBend = scrollSpeed * 1.5;
  
  // Smoothly adjust synthesizer settings
  gainNode.gain.setTargetAtTime(activeVolume, audioCtx.currentTime, 0.08);
  filterNode.frequency.setTargetAtTime(filterFreq, audioCtx.currentTime, 0.08);
  osc1.frequency.setTargetAtTime(55 + pitchBend, audioCtx.currentTime, 0.1);
  osc2.frequency.setTargetAtTime(110 + pitchBend * 2, audioCtx.currentTime, 0.1);
  
  // slowly decay speed back to zero if no scrolling action is happening
  scrollSpeed *= 0.94;
}

function playClickSound() {
  if (!audioCtx || !isAudioActive) return;
  
  const clickOsc = audioCtx.createOscillator();
  const clickGain = audioCtx.createGain();
  
  clickOsc.type = 'sine';
  clickOsc.frequency.setValueAtTime(700, audioCtx.currentTime);
  clickOsc.frequency.exponentialRampToValueAtTime(120, audioCtx.currentTime + 0.12);
  
  clickGain.gain.setValueAtTime(0.06, audioCtx.currentTime);
  clickGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.12);
  
  clickOsc.connect(clickGain);
  clickGain.connect(audioCtx.destination);
  
  clickOsc.start();
  clickOsc.stop(audioCtx.currentTime + 0.12);
}

// 8. FPS Counter
function calculateFPS() {
  framesCount++;
  const now = Date.now();
  if (now >= lastFpsTime + 1000) {
    currentFps = Math.round((framesCount * 1000) / (now - lastFpsTime));
    hudFpsValue.textContent = currentFps;
    framesCount = 0;
    lastFpsTime = now;
  }
}

// 9. Narrative story text triggers
function updateNarrativeTriggers() {
  const storyCards = document.querySelectorAll('.story-card');
  storyCards.forEach(card => {
    const target = parseInt(card.getAttribute('data-frame-target'), 10);
    const diff = Math.abs(currentFrame - target);
    
    // Cards trigger when current frame scrub position is near target index
    if (diff < 18) {
      card.classList.add('visible');
    } else {
      card.classList.remove('visible');
    }
  });
}

// 10. Main Animation Loop
function mainLoop() {
  // Autoplay progression
  if (isPlaying) {
    autoScrollProgress += 0.28; // playback frame speed
    if (autoScrollProgress >= TOTAL_FRAMES) {
      autoScrollProgress = 0;
    }
    targetFrame = autoScrollProgress;
    
    // Sync browser scroll position to match autoplay frame
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const targetScroll = (targetFrame / (TOTAL_FRAMES - 1)) * maxScroll;
    window.scrollTo(0, targetScroll);
  }
  
  // Lerp calculation for buttery frame scrolling
  const lerpFactor = 0.075;
  currentFrame += (targetFrame - currentFrame) * lerpFactor;
  
  // Render current frame
  const activeFrameIndex = Math.min(TOTAL_FRAMES - 1, Math.max(0, Math.round(currentFrame)));
  if (images[activeFrameIndex]) {
    drawImageToCanvas(images[activeFrameIndex]);
  }
  
  // Cursor smoothing
  cursorX += (mouseX - cursorX) * 0.11;
  cursorY += (mouseY - cursorY) * 0.11;
  customCursor.style.left = `${cursorX}px`;
  customCursor.style.top = `${cursorY}px`;
  customCursorDot.style.left = `${mouseX}px`;
  customCursorDot.style.top = `${mouseY}px`;
  
  // Update HUD Frame indices
  hudFrameCount.textContent = `${String(activeFrameIndex + 1).padStart(3, '0')} / ${TOTAL_FRAMES}`;
  hudScrubber.value = activeFrameIndex + 1;
  
  // Narrative transitions
  updateNarrativeTriggers();
  
  // Audio synthesizer changes
  updateAudioParams();
  
  // FPS updates
  calculateFPS();
  
  requestAnimationFrame(mainLoop);
}
