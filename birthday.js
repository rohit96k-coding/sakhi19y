(() => {
  "use strict";

  const cfg = window.BIRTHDAY_CONFIG || {};

  const SWEET_MSG =
    cfg.sweetMessage ||
    "Your smile is pure magic and your warmth turns every ordinary moment into a " +
      "cherished memory. May this special day wrap you in endless happiness, love, and " +
      "every beautiful dream your heart wishes for! 💕🌷✨";

  const FINAL_WISH =
    cfg.finalWish || "Wish you many many happy returns of the day, my dear Sakhi!";

  const LITTLE_NOTES =
    Array.isArray(cfg.littleNotes) && cfg.littleNotes.length
      ? cfg.littleNotes
      : ["Happy Birthday, Sakhi! May every moment of today feel magical. ✨"];

  // ---------- DOM Elements ----------
  const celebration = document.getElementById("celebration");
  const portraitBadge = document.getElementById("portrait-badge");
  const notesCard = document.getElementById("notes-card");
  const notesQuote = document.getElementById("notes-quote");

  const stageTimer = document.getElementById("stage-timer");
  const stageDoodle = document.getElementById("stage-doodle");
  const stageFinalCd = document.getElementById("stage-final-countdown");
  const stageFinalWish = document.getElementById("stage-final-wish");
  const stageExpired = document.getElementById("stage-expired");

  const liveDateEl = document.getElementById("live-date");
  const liveTimeEl = document.getElementById("live-time");
  const cdDays = document.getElementById("cd-days");
  const cdHours = document.getElementById("cd-hours");
  const cdMins = document.getElementById("cd-mins");
  const cdSecs = document.getElementById("cd-secs");
  const progressBar = document.getElementById("timer-progress-bar");
  const timerEyebrow = document.getElementById("timer-eyebrow");
  const timerTargetLabel = document.getElementById("timer-target-label");

  const ornateGiftStage = document.getElementById("ornate-gift-stage");
  const giftStatusLabel = document.getElementById("gift-status-label");
  const letterGreeting = document.getElementById("letter-greeting");
  const letterMessage = document.getElementById("letter-message");
  const letterSignoff = document.getElementById("letter-signoff");
  const bigCountNum = document.getElementById("big-count-num");
  const finalWishText = document.getElementById("final-wish-text");

  const musicPill = document.getElementById("music-pill");
  const musicPillText = document.getElementById("music-pill-text");

  letterGreeting.textContent = cfg.letterGreeting || "Dearest Cute Sakhi,";
  letterMessage.textContent = SWEET_MSG;
  letterSignoff.textContent = cfg.letterSignoff || "Always cheering for your smile ♡";
  finalWishText.textContent = FINAL_WISH;

  // ---------- Fireworks, Confetti & Stardust Particle Engine ----------
  const confCanvas = document.getElementById("confetti-canvas");
  const cctx = confCanvas.getContext("2d");
  const particles = [];
  const COLORS = ["#ff7eb6", "#ffd166", "#7bdff2", "#c77dff", "#ff9ebb", "#ffffff"];
  const SHAPES = ["rect", "circle", "heart", "star"];

  function resizeConfetti() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    confCanvas.width = window.innerWidth * dpr;
    confCanvas.height = window.innerHeight * dpr;
    cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeConfetti();
  window.addEventListener("resize", resizeConfetti);

  function burstConfetti(count = 85, originY = 0.45, originX = null, power = 1) {
    const W = window.innerWidth, H = window.innerHeight;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (2.4 + Math.random() * 8.2) * power;
      particles.push({
        x: originX !== null ? originX : W * (0.25 + Math.random() * 0.5),
        y: H * originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.0 * power,
        size: 5 + Math.random() * 7.5,
        rot: Math.random() * 6.28,
        vrot: (Math.random() - 0.5) * 0.22,
        color: COLORS[i % COLORS.length],
        shape: SHAPES[i % SHAPES.length],
        alpha: 1,
        gravity: 0.12 + Math.random() * 0.08,
      });
    }
  }

  function launchBoomFireworks() {
    const W = window.innerWidth;
    burstConfetti(130, 0.42, W * 0.5, 1.35);
    setTimeout(() => burstConfetti(80, 0.3, W * 0.25, 1.15), 350);
    setTimeout(() => burstConfetti(80, 0.3, W * 0.75, 1.15), 650);
    setTimeout(() => burstConfetti(100, 0.45, W * 0.5, 1.2), 1100);
  }

  window.addEventListener("ascii-ripple", (e) => {
    burstConfetti(16, e.detail.y / window.innerHeight, e.detail.x, 0.75);
  });

  function tickConfetti() {
    requestAnimationFrame(tickConfetti);
    if (!particles.length) {
      cctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      return;
    }
    cctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.99;
      p.rot += p.vrot;
      p.alpha -= 0.0095;
      if (p.alpha <= 0 || p.y > window.innerHeight + 35) {
        particles.splice(i, 1);
        continue;
      }
      cctx.save();
      cctx.translate(p.x, p.y);
      cctx.rotate(p.rot);
      cctx.globalAlpha = Math.max(0, p.alpha);
      cctx.fillStyle = p.color;
      if (p.shape === "circle") {
        cctx.beginPath();
        cctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
        cctx.fill();
      } else if (p.shape === "heart") {
        cctx.font = `${p.size * 1.4}px sans-serif`;
        cctx.fillText("♡", -p.size * 0.5, p.size * 0.4);
      } else if (p.shape === "star") {
        cctx.font = `${p.size * 1.4}px sans-serif`;
        cctx.fillText("✦", -p.size * 0.5, p.size * 0.4);
      } else {
        cctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
      }
      cctx.restore();
    }
  }
  tickConfetti();

  // ---------- Lush Offline Music Box Player ("Happy Birthday" Full Tune + Harmony) ----------
  let audioCtx = null;
  let musicMuted = false;
  let musicLoopTimer = null;
  let musicIsPlaying = false;

  function initAudioContext() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      return audioCtx.resume().then(() => true).catch(() => false);
    }
    return Promise.resolve(Boolean(audioCtx && audioCtx.state === "running"));
  }

  function updateMusicPill() {
    const active = !musicMuted && audioCtx && audioCtx.state === "running";
    musicPill.classList.toggle("playing", Boolean(active));
    if (musicMuted) {
      musicPillText.textContent = "Music Muted (Tap to Play) 🔇";
    } else if (active) {
      musicPillText.textContent = "Birthday Song Playing 🎵";
    } else {
      musicPillText.textContent = "Tap anywhere for Birthday Music 🎵";
    }
  }

  function playNote(freq, startOffset, dur = 0.38, vol = 0.06, type = "triangle") {
    if (musicMuted || !audioCtx || audioCtx.state !== "running") return;
    const now = audioCtx.currentTime + startOffset;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  function scheduleBirthdaySongLoop() {
    if (musicMuted || !audioCtx || audioCtx.state !== "running") {
      musicIsPlaying = false;
      updateMusicPill();
      return;
    }
    musicIsPlaying = true;
    updateMusicPill();

    const song = [
      [261.63, 0.00, 0.28, 130.81], [261.63, 0.30, 0.24, 0], [293.66, 0.56, 0.48, 174.61],
      [261.63, 1.08, 0.48, 130.81], [349.23, 1.60, 0.48, 174.61], [329.63, 2.12, 0.90, 130.81],
      [261.63, 3.15, 0.28, 130.81], [261.63, 3.45, 0.24, 0], [293.66, 3.71, 0.48, 196.00],
      [261.63, 4.23, 0.48, 130.81], [392.00, 4.75, 0.48, 196.00], [349.23, 5.27, 0.90, 174.61],
      [261.63, 6.30, 0.28, 130.81], [261.63, 6.60, 0.24, 0], [523.25, 6.86, 0.52, 261.63],
      [440.00, 7.42, 0.50, 174.61], [349.23, 7.96, 0.48, 174.61], [329.63, 8.48, 0.48, 130.81], [293.66, 9.00, 0.85, 196.00],
      [466.16, 10.00, 0.28, 174.61], [466.16, 10.30, 0.24, 0], [440.00, 10.56, 0.48, 174.61],
      [349.23, 11.08, 0.48, 130.81], [392.00, 11.60, 0.50, 196.00], [349.23, 12.14, 1.05, 174.61],
    ];

    song.forEach(([f, t, d, bass]) => {
      playNote(f, t, d, 0.06, "triangle");
      playNote(f * 2, t, d * 0.72, 0.018, "sine");
      if (bass) playNote(bass, t, d * 1.4, 0.032, "sine");
    });

    clearTimeout(musicLoopTimer);
    musicLoopTimer = setTimeout(() => {
      if (!musicMuted && activeStage !== "timer") scheduleBirthdaySongLoop();
    }, 13600);
  }

  function startMusicIfReady() {
    initAudioContext().then((running) => {
      updateMusicPill();
      if (running && !musicMuted && !musicIsPlaying && activeStage !== "timer") {
        scheduleBirthdaySongLoop();
      }
    });
  }

  function playSparkleChime() {
    if (musicMuted || !audioCtx || audioCtx.state !== "running") return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => playNote(f, idx * 0.07, 0.45, 0.045, "sine"));
  }

  function playBoomSound() {
    if (musicMuted || !audioCtx || audioCtx.state !== "running") return;
    playNote(130.81, 0, 0.45, 0.08, "sine");
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => playNote(f, 0.05 + idx * 0.06, 0.65, 0.05, "triangle"));
  }

  const unlockOnGesture = () => startMusicIfReady();
  window.addEventListener("pointerdown", unlockOnGesture, { passive: true });
  window.addEventListener("keydown", unlockOnGesture, { passive: true });

  musicPill.addEventListener("click", (e) => {
    e.stopPropagation();
    initAudioContext().then((running) => {
      if (!running) return;
      if (musicMuted) {
        musicMuted = false;
        scheduleBirthdaySongLoop();
      } else if (!musicIsPlaying) {
        scheduleBirthdaySongLoop();
      } else {
        musicMuted = true;
        musicIsPlaying = false;
        clearTimeout(musicLoopTimer);
      }
      updateMusicPill();
    });
  });

  // ---------- Stage State Machine (100% Automatic!) ----------
  let timerStartMs = Date.now();
  let timerTargetMs = Date.now();
  let timerFinished = false;
  let stageTimeouts = [];
  let countInterval = null;
  let noteInterval = null;
  let activeStage = "timer"; // "timer" | "doodle" | "countdown" | "wish" | "portrait"

  function clearAllTimers() {
    stageTimeouts.forEach((id) => clearTimeout(id));
    stageTimeouts = [];
    if (countInterval) { clearInterval(countInterval); countInterval = null; }
    if (noteInterval) { clearInterval(noteInterval); noteInterval = null; }
  }

  function later(fn, ms) {
    const id = setTimeout(fn, ms);
    stageTimeouts.push(id);
    return id;
  }

  function showOnlyStage(stageEl) {
    [stageTimer, stageDoodle, stageFinalCd, stageFinalWish, stageExpired].forEach((el) => {
      el.hidden = el !== stageEl;
    });
  }

  function enterExpiredStage() {
    clearAllTimers();
    activeStage = "expired";
    celebration.hidden = false;
    celebration.classList.remove("fade-out");
    portraitBadge.hidden = true;
    notesCard.hidden = true;
    musicPill.hidden = true;
    if (window.ASCII_PORTRAIT) window.ASCII_PORTRAIT.pause();
    showOnlyStage(stageExpired);
  }

  // Stage 1: Set Time & Countdown (strictly locked to 16 Dec 2026 12:00 AM .. 11:59:59 PM)
  function startTimerStage() {
    clearAllTimers();
    activeStage = "timer";
    timerFinished = false;
    celebration.hidden = false;
    celebration.classList.remove("fade-out");
    portraitBadge.hidden = true;
    notesCard.hidden = true;
    if (window.ASCII_PORTRAIT) window.ASCII_PORTRAIT.pause();

    const now = Date.now();
    const targetMs = new Date(cfg.targetDateTime || "2026-12-16T00:00:00").getTime();
    const endMs = new Date(cfg.endDateTime || "2026-12-17T00:00:00").getTime();

    if (!Number.isNaN(endMs) && now >= endMs) {
      enterExpiredStage();
      return;
    }
    if (now >= targetMs) {
      // Opened on 16 December 2026 -> skip countdown timer and open celebration directly!
      enterDoodleAndGiftStage();
      return;
    }

    musicPill.hidden = false;
    showOnlyStage(stageTimer);
    timerStartMs = now;
    timerTargetMs = targetMs;
    timerEyebrow.textContent = "✨ Unlocks on 16 December 2026 at 12:00 AM ✨";
    timerTargetLabel.textContent =
      "Live countdown — opens automatically on 16 Dec 2026 at 12:00 AM 💖";
    updateClockAndTimer();
  }

  // Stage 2: Doodle + Ornate Gift Box -> Auto Open -> Birthday Letter Opens
  function enterDoodleAndGiftStage() {
    clearAllTimers();
    activeStage = "doodle";
    timerFinished = true;
    showOnlyStage(stageDoodle);

    ornateGiftStage.classList.remove("is-open", "letter-out");
    giftStatusLabel.textContent = "🎁 A special birthday gift is opening for you, Sakhi... ✨";

    burstConfetti(90, 0.34);
    startMusicIfReady();

    later(() => {
      if (activeStage !== "doodle") return;
      ornateGiftStage.classList.add("is-open");
      giftStatusLabel.textContent = "💌 Look inside your birthday letter, Sakhi... 💖";
      burstConfetti(110, 0.56);
      playSparkleChime();
    }, 2200);

    later(() => {
      if (activeStage !== "doodle") return;
      ornateGiftStage.classList.add("letter-out");
    }, 2750);

    later(() => {
      if (activeStage === "doodle") startWishCountdownStage();
    }, 9500);
  }

  // Stage 3: Big "Close your eyes and make a wish" + 4, 3, 2, 1 Countdown
  function startWishCountdownStage() {
    clearAllTimers();
    activeStage = "countdown";
    showOnlyStage(stageFinalCd);

    let n = 4;
    const renderCount = (val) => {
      bigCountNum.textContent = String(val);
      bigCountNum.style.animation = "none";
      void bigCountNum.offsetWidth;
      bigCountNum.style.animation = "";
      playNote(val === 1 ? 659.25 : 440, 0, 0.25, 0.06, "sine");
      burstConfetti(24, 0.5);
    };

    renderCount(n);
    countInterval = setInterval(() => {
      n -= 1;
      if (n >= 1) {
        renderCount(n);
      } else {
        clearInterval(countInterval);
        countInterval = null;
        enterBoomWishStage();
      }
    }, 1050);
  }

  // Stage 4: BOOM + "Wish you many many happy returns of the day, my dear Sakhi!"
  function enterBoomWishStage() {
    clearAllTimers();
    activeStage = "wish";
    showOnlyStage(stageFinalWish);

    launchBoomFireworks();
    playBoomSound();

    later(() => {
      if (activeStage === "wish") enterSymbolPortraitReveal();
    }, 4200);
  }

  // Stage 5: Symbol-Based Animated ASCII Portrait Reveal + Poetic Notes + Song
  function enterSymbolPortraitReveal() {
    clearAllTimers();
    activeStage = "portrait";

    celebration.classList.add("fade-out");
    setTimeout(() => {
      if (activeStage === "portrait") celebration.hidden = true;
    }, 650);

    portraitBadge.hidden = false;
    notesCard.hidden = false;

    let noteIdx = 0;
    notesQuote.textContent = `"${LITTLE_NOTES[noteIdx]}"`;
    noteInterval = setInterval(() => {
      notesQuote.style.opacity = "0";
      setTimeout(() => {
        noteIdx = (noteIdx + 1) % LITTLE_NOTES.length;
        notesQuote.textContent = `"${LITTLE_NOTES[noteIdx]}"`;
        notesQuote.style.opacity = "1";
      }, 360);
    }, 6800);

    if (window.ASCII_PORTRAIT) window.ASCII_PORTRAIT.startReveal();
    startMusicIfReady();
  }

  // ---------- Live Date & Time + Countdown Ticker ----------
  const pad2 = (v) => String(Math.max(0, v)).padStart(2, "0");

  function updateClockAndTimer() {
    const now = new Date();
    liveDateEl.textContent = now.toLocaleDateString([], {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    liveTimeEl.textContent = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    if (activeStage === "timer" && !timerFinished) {
      const totalSpan = Math.max(1000, timerTargetMs - timerStartMs);
      const remaining = Math.max(0, timerTargetMs - now.getTime());
      const totalSec = Math.ceil(remaining / 1000);
      const days = Math.floor(totalSec / 86400);
      const hours = Math.floor((totalSec % 86400) / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;

      cdDays.textContent = pad2(days);
      cdHours.textContent = pad2(hours);
      cdMins.textContent = pad2(mins);
      cdSecs.textContent = pad2(secs);

      const pct = Math.min(100, Math.max(0, ((totalSpan - remaining) / totalSpan) * 100));
      progressBar.style.width = pct.toFixed(1) + "%";

      if (remaining <= 0) {
        timerFinished = true;
        setTimeout(() => {
          if (activeStage === "timer") enterDoodleAndGiftStage();
        }, 300);
      }
    }
  }
  setInterval(updateClockAndTimer, 250);

  // ---------- Start Automatically ----------
  updateMusicPill();
  startTimerStage();
})();
