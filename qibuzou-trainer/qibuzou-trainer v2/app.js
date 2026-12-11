(() => {
  'use strict';

  /* ==========================================================================
     Constants & Level Configuration (120 BPM Fixed)
     ========================================================================== */

  const BEAT_MS = 500;          // 120 BPM => 1 beat = 500ms
  const HALF_BEAT_MS = 250;     // 0.5 beat (1 grid column) = 250ms
  const TOTAL_COLS = 18;        // 9 beats = 18 half-beat columns
  const COUNT_IN_BEATS = 4;     // 4-beat count-in
  const COUNT_IN_MS = COUNT_IN_BEATS * BEAT_MS; // 2000ms
  const GRID_DURATION_MS = TOTAL_COLS * HALF_BEAT_MS; // 4500ms

  // Judgment windows (ms)
  const WINDOW_PERFECT = 60;
  const WINDOW_GOOD = 120;
  const WINDOW_POOR = 180;

  // Row 1 beat headers (odd columns 1,3,5,7,9,11,13,15,17; even columns blank)
  const HEADER_LABELS = [
    '1', '', '2', '', '3', '', '4', '',
    '2', '', '2', '', '3', '', '4', '',
    '3', ''
  ];

  // Fixed rhythm points for Persons 1-4 (0ms = Measure 1 Beat 1 / Column 1)
  const PERSON_NOTES = {
    1: [
      { text: '起', time: 0, col: 0 },
      { text: '步', time: 250, col: 1 },
      { text: '走', time: 1000, col: 4 }
    ],
    2: [
      { text: '起', time: 1000, col: 4 },
      { text: '步', time: 1250, col: 5 },
      { text: '走', time: 2000, col: 8 }
    ],
    3: [
      { text: '起', time: 2000, col: 8 },
      { text: '步', time: 2250, col: 9 },
      { text: '走', time: 3000, col: 12 }
    ],
    4: [
      { text: '起', time: 3000, col: 12 },
      { text: '步', time: 3250, col: 13 },
      { text: '走', time: 4000, col: 16 }
    ]
  };

  // Footwork mode cues & targets per level (3 taps per level: 右抬=右腳後拉, 右踩=右腳踩地, 左踏=左腳踩地)
  const FOOTWORK_NOTES = {
    1: [
      { text: '右抬', time: 1000, col: 4, color: 'red', expectedFoot: 'right-pull' },
      { text: '右踩', time: 1500, col: 6, color: 'black', expectedFoot: 'right-step' },
      { text: '左踏', time: 2000, col: 8, color: 'red', expectedFoot: 'left' }
    ],
    2: [
      { text: '右抬', time: 2000, col: 8, color: 'red', expectedFoot: 'right-pull' },
      { text: '右踩', time: 2500, col: 10, color: 'black', expectedFoot: 'right-step' },
      { text: '左踏', time: 3000, col: 12, color: 'red', expectedFoot: 'left' }
    ],
    3: [
      { text: '右抬', time: 3000, col: 12, color: 'red', expectedFoot: 'right-pull' },
      { text: '右踩', time: 3500, col: 14, color: 'black', expectedFoot: 'right-step' },
      { text: '左踏', time: 4000, col: 16, color: 'red', expectedFoot: 'left' }
    ]
  };

  const FOOT_ACTION_LABELS = {
    'right-pull': '右腳後拉',
    'right-step': '右腳踩地',
    left: '左腳踩地'
  };

  const LEVELS = {
    1: {
      id: 1,
      name: '第一關',
      audioPath: 'audio/level1.mp3',
      playerPerson: 2,
      cuePersons: [1],
      footCuePerson: 1
    },
    2: {
      id: 2,
      name: '第二關',
      audioPath: 'audio/level2.mp3',
      playerPerson: 3,
      cuePersons: [1, 2],
      footCuePerson: 2
    },
    3: {
      id: 3,
      name: '第三關',
      audioPath: 'audio/level3.mp3',
      playerPerson: 4,
      cuePersons: [1, 2, 3],
      footCuePerson: 3
    }
  };

  const OFFSET_STORAGE_KEY = 'qibuzou_audio_offset_ms';
  const PRACTICE_COUNT_STORAGE_KEY = 'qibuzou_practice_room_count';
  const OFFICIAL_COUNT_STORAGE_KEY = 'qibuzou_official_run_count';

  // Kaomoji & encouraging phrases for real-time judgment bubble
  const JUDGE_MESSAGES = {
    perfect: [
      'Perfect! 超準 (★ω★)',
      'Perfect! 神同步 ヽ(✿ﾟ▽ﾟ)ノ',
      'Perfect! 讚啦 (๑˃ᴗ˂)ﻭ'
    ],
    good: [
      'Good! 很棒喔 (´▽｀)',
      'Good! 差一點就滿分！'
    ],
    poor: [
      'Poor 差一點點！( •́ω•̩̥̀ )',
      '沒事穩住！(っ´ω`c)'
    ],
    miss: [
      'Miss 沒關係下次抓回來 (´・ω・`)ノ'
    ],
    wrongFoot: [
      '按錯腳啦！(つд⊂)'
    ]
  };

  /* ==========================================================================
     DOM References
     ========================================================================== */

  const dom = {
    confettiCanvas: document.getElementById('confettiCanvas'),

    offsetToggleBtn: document.getElementById('offsetToggleBtn'),
    offsetPanel: document.getElementById('offsetPanel'),
    offsetBadge: document.getElementById('offsetBadge'),
    audioOffsetInput: document.getElementById('audioOffsetInput'),
    quickNudgeBtns: document.querySelectorAll('.quick-nudge'),
    localAudioInputs: document.querySelectorAll('.local-audio-input'),
    localAudioStatuses: {
      1: document.getElementById('localAudioStatus1'),
      2: document.getElementById('localAudioStatus2'),
      3: document.getElementById('localAudioStatus3')
    },

    trainTypeBtns: document.querySelectorAll('.train-type-btn'),
    modeBtns: document.querySelectorAll('.mode-btn'),
    practiceLevelTabs: document.getElementById('practiceLevelTabs'),
    levelTabs: document.querySelectorAll('.level-tab'),
    officialStepper: document.getElementById('officialStepper'),
    stageSteps: document.querySelectorAll('.stage-step'),

    roleText: document.getElementById('roleText'),
    startBtn: document.getElementById('startBtn'),
    startBtnText: document.getElementById('startBtnText'),

    errorBanner: document.getElementById('errorBanner'),
    errorTitle: document.getElementById('errorTitle'),
    errorSub: document.getElementById('errorSub'),

    idleHint: document.getElementById('idleHint'),
    countInDisplay: document.getElementById('countInDisplay'),
    countInNums: document.querySelectorAll('.countin-num'),
    playingBanner: document.getElementById('playingBanner'),
    playingBannerText: document.getElementById('playingBannerText'),
    resultBanner: document.getElementById('resultBanner'),
    resultTitleTag: document.getElementById('resultTitleTag'),
    resultSubtitle: document.getElementById('resultSubtitle'),

    gridCard: document.getElementById('gridCard'),
    officialReviewTabs: document.getElementById('officialReviewTabs'),
    reviewTabBtns: document.querySelectorAll('.review-tab-btn'),
    gridHeaderRow: document.getElementById('gridHeaderRow'),
    personRows: {
      1: document.getElementById('personRow1'),
      2: document.getElementById('personRow2'),
      3: document.getElementById('personRow3'),
      4: document.getElementById('personRow4')
    },
    reviewLegend: document.getElementById('reviewLegend'),
    legendWrongFoot: document.getElementById('legendWrongFoot'),

    playArea: document.getElementById('playArea'),
    judgeBubble: document.getElementById('judgeBubble'),
    judgeBubbleText: document.getElementById('judgeBubbleText'),
    shoutBtn: document.getElementById('shoutBtn'),
    footBtnGroup: document.getElementById('footBtnGroup'),
    leftFootBtn: document.getElementById('leftFootBtn'),
    rightPullBtn: document.getElementById('rightPullBtn'),
    rightStepBtn: document.getElementById('rightStepBtn'),

    resultArea: document.getElementById('resultArea'),
    praiseCard: document.getElementById('praiseCard'),
    practiceCountText: document.getElementById('practiceCountText'),
    milestoneText: document.getElementById('milestoneText'),
    performanceComment: document.getElementById('performanceComment'),
    statsHeading: document.getElementById('statsHeading'),
    statPerfect: document.getElementById('statPerfect'),
    statGood: document.getElementById('statGood'),
    statPoor: document.getElementById('statPoor'),
    statMiss: document.getElementById('statMiss'),
    officialBreakdown: document.getElementById('officialBreakdown'),
    primaryResultBtn: document.getElementById('primaryResultBtn'),
    secondaryResultBtn: document.getElementById('secondaryResultBtn')
  };

  /* ==========================================================================
     Application State
     ========================================================================== */

  const state = {
    trainType: 'command', // 'command' (我要喊預令) | 'footwork' (我要練腳步)
    mode: 'practice',     // 'practice' | 'official'
    currentLevel: 1,
    phase: 'idle',        // 'idle' | 'loading' | 'playing' | 'results' | 'official-stage-result' | 'official-final-result'
    audioOffsetMs: 0,

    // Audio playback engine (Web Audio API primary; <audio> fallback on file://)
    audioCtx: null,
    audioBufferCache: new Map(),
    customAudioFiles: { 1: null, 2: null, 3: null }, // { url, name } from URL.createObjectURL
    activeSourceNode: null,
    activeAudioEl: null,
    useHtmlAudio: window.location.protocol === 'file:',
    playbackStartCtxTime: 0,
    playbackToken: 0,
    rafId: null,
    confettiRafId: null,

    // Active round tracking
    activeCol: -1,
    activeCountInBeat: 0,
    targets: [],      // [{ text, time, col, expectedFoot?, status: 'pending'|'hit'|'miss'|'wrong-foot', tapTime?, diff?, grade? }]
    tapRecords: [],   // [{ tapTime, diff, grade, direction: 'fast'|'slow'|'exact', isExtra, isWrongFoot, expectedFoot?, pressedFoot? }]
    stats: {
      perfect: 0,
      good: 0,
      poor: 0,
      miss: 0
    },

    // Official 3-stage run history (snapshots per stage 1, 2, 3)
    officialRunHistory: {
      1: null,
      2: null,
      3: null
    }
  };

  // Cached grid cell references for O(1) column highlight updates during rAF
  const gridCells = {
    header: [],
    persons: { 1: [], 2: [], 3: [], 4: [] }
  };

  /* ==========================================================================
     Grid Initialization & Rendering
     ========================================================================== */

  function buildGridSkeleton() {
    dom.gridHeaderRow.innerHTML = '';
    gridCells.header = [];

    for (let col = 0; col < TOTAL_COLS; col++) {
      const cell = document.createElement('div');
      cell.className = 'grid-cell';
      if (col % 2 === 0) cell.classList.add('is-half-beat-left');
      if (col === 8 || col === 16) cell.classList.add('is-measure-start');
      if (col === 0 || col === 8 || col === 16) cell.classList.add('is-measure-num');
      cell.textContent = HEADER_LABELS[col];
      dom.gridHeaderRow.appendChild(cell);
      gridCells.header.push(cell);
    }

    for (let p = 1; p <= 4; p++) {
      const row = dom.personRows[p];
      row.innerHTML = '';
      gridCells.persons[p] = [];

      for (let col = 0; col < TOTAL_COLS; col++) {
        const cell = document.createElement('div');
        cell.className = 'grid-cell';
        if (col % 2 === 0) cell.classList.add('is-half-beat-left');
        if (col === 8 || col === 16) cell.classList.add('is-measure-start');
        row.appendChild(cell);
        gridCells.persons[p].push(cell);
      }
    }
  }

  function renderGridForLevel(levelId, revealPlayerAnswer) {
    const level = LEVELS[levelId];
    clearActiveColumnHighlight();
    clearTimelineOverlays();

    for (let p = 1; p <= 4; p++) {
      const row = dom.personRows[p];
      const isPlayer = p === level.playerPerson;
      const isCue = level.cuePersons.includes(p);

      row.classList.toggle('is-player-row', isPlayer);

      for (let col = 0; col < TOTAL_COLS; col++) {
        const cell = gridCells.persons[p][col];
        cell.textContent = '';
        cell.classList.remove(
          'has-cue',
          'has-answer',
          'has-practice-guide',
          'has-foot-red',
          'has-foot-black'
        );
      }

      if (isCue) {
        for (const note of PERSON_NOTES[p]) {
          const cell = gridCells.persons[p][note.col];
          cell.textContent = note.text;
          cell.classList.add('has-cue');
        }
      } else if (isPlayer) {
        if (state.trainType === 'footwork') {
          // Footwork mode:
          // - Results screen: always reveal vertical red 右抬/左踏 and black 右踩
          // - Practice mode: pre-display vertical red 右抬/左踏 and black 右踩 with beat-lit guide
          // - Official mode (idle/playing): hide footwork row completely
          if (revealPlayerAnswer || state.mode === 'practice') {
            for (const note of FOOTWORK_NOTES[levelId]) {
              const cell = gridCells.persons[p][note.col];
              const vertWrap = document.createElement('span');
              vertWrap.className = 'foot-vert';
              for (const ch of Array.from(note.text)) {
                const chSpan = document.createElement('span');
                chSpan.textContent = ch;
                vertWrap.appendChild(chSpan);
              }
              cell.appendChild(vertWrap);
              cell.classList.add(note.color === 'red' ? 'has-foot-red' : 'has-foot-black');
              if (revealPlayerAnswer) {
                cell.classList.add('has-answer');
              } else if (note.expectedFoot) {
                cell.classList.add('has-practice-guide');
              }
            }
          }
        } else {
          // Command mode ("我要喊預令"): unchanged original behavior
          if (revealPlayerAnswer) {
            for (const note of PERSON_NOTES[p]) {
              const cell = gridCells.persons[p][note.col];
              const span = document.createElement('span');
              span.textContent = note.text;
              cell.appendChild(span);
              cell.classList.add('has-answer');
            }
          } else if (state.mode === 'practice') {
            for (const note of PERSON_NOTES[p]) {
              const cell = gridCells.persons[p][note.col];
              const span = document.createElement('span');
              span.textContent = note.text;
              cell.appendChild(span);
              cell.classList.add('has-practice-guide');
            }
          }
        }
      }
    }
  }

  function setActiveColumn(colIndex) {
    if (colIndex === state.activeCol) return;

    // Remove previous column highlight
    if (state.activeCol >= 0 && state.activeCol < TOTAL_COLS) {
      gridCells.header[state.activeCol].classList.remove('is-active-col');
      for (let p = 1; p <= 4; p++) {
        gridCells.persons[p][state.activeCol].classList.remove('is-active-col');
      }
    }

    state.activeCol = colIndex;

    // Apply new column highlight
    if (colIndex >= 0 && colIndex < TOTAL_COLS) {
      gridCells.header[colIndex].classList.add('is-active-col');
      for (let p = 1; p <= 4; p++) {
        gridCells.persons[p][colIndex].classList.add('is-active-col');
      }
    }
  }

  function clearActiveColumnHighlight() {
    setActiveColumn(-1);
  }

  function clearTimelineOverlays() {
    for (let p = 1; p <= 4; p++) {
      const existing = dom.personRows[p].querySelector('.timeline-overlay');
      if (existing) existing.remove();
    }
  }

  /* ==========================================================================
     Offset Calibration Persistence & UI
     ========================================================================== */

  function loadSavedOffset() {
    try {
      const saved = localStorage.getItem(OFFSET_STORAGE_KEY);
      if (saved !== null) {
        const parsed = parseInt(saved, 10);
        if (!Number.isNaN(parsed)) {
          setAudioOffset(parsed, false);
        }
      }
    } catch (_) {
      // Ignore storage access errors in restricted browsing contexts
    }
  }

  function setAudioOffset(ms, persist = true) {
    const clamped = Math.max(-5000, Math.min(5000, Math.round(ms) || 0));
    state.audioOffsetMs = clamped;
    dom.audioOffsetInput.value = String(clamped);

    if (clamped === 0) {
      dom.offsetBadge.classList.add('hidden');
      dom.offsetBadge.textContent = '0ms';
    } else {
      dom.offsetBadge.classList.remove('hidden');
      dom.offsetBadge.textContent = `${clamped > 0 ? '+' : ''}${clamped}ms`;
    }

    if (persist) {
      try {
        localStorage.setItem(OFFSET_STORAGE_KEY, String(clamped));
      } catch (_) {
        // Ignore storage write errors
      }
    }
  }

  /* ==========================================================================
     Encouragement, Shared Practice/Official Counters & Confetti Helpers
     ========================================================================== */

  function pickRandom(items) {
    return items[Math.floor(Math.random() * items.length)];
  }

  function getTargetsPerStage() {
    return 3;
  }

  function readStorageCount(key) {
    try {
      const raw = localStorage.getItem(key);
      const parsed = parseInt(raw, 10);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch (_) {
      return 0;
    }
  }

  function incrementStorageCount(key) {
    const nextCount = readStorageCount(key) + 1;
    try {
      localStorage.setItem(key, String(nextCount));
    } catch (_) {
      // Ignore storage write errors
    }
    return nextCount;
  }

  function getPracticeRoomCount() {
    return readStorageCount(PRACTICE_COUNT_STORAGE_KEY);
  }

  function incrementPracticeRoomCount() {
    return incrementStorageCount(PRACTICE_COUNT_STORAGE_KEY);
  }

  function getOfficialRunCount() {
    return readStorageCount(OFFICIAL_COUNT_STORAGE_KEY);
  }

  function incrementOfficialRunCount() {
    return incrementStorageCount(OFFICIAL_COUNT_STORAGE_KEY);
  }

  function getPracticeMilestoneMessage(count) {
    if (count === 5) {
      return '已經練滿 5 次啦！進步超快的小天才 (๑˃ᴗ˂)ﻭ';
    }
    if (count === 10) {
      return '已經練滿 10 次了根本節奏大師！✧*｡٩(ˊᗜˋ*)و✧*｡';
    }
    if (count === 20) {
      return '練滿 20 次也太有毅力了吧！！給你滿分愛心 (★ω★)';
    }
    if (count >= 30 && count % 10 === 0) {
      return `已經練滿 ${count} 次了！！根本毅力滿分的節奏王者 ✧*｡٩(ˊᗜˋ*)و✧*｡`;
    }
    return null;
  }

  function getOfficialMilestoneMessage(count) {
    if (count === 3) {
      return '已經完成 3 次正式回啦！越來越像正式賽常勝軍 (๑˃ᴗ˂)ﻭ';
    }
    if (count === 5) {
      return '正式回 5 次達成！！超有實力也超有毅力 (★ω★)';
    }
    if (count === 10) {
      return '已經完成 10 次正式回了根本節奏大師！✧*｡٩(ˊᗜˋ*)و✧*｡';
    }
    if (count === 20) {
      return '正式回 20 次里程碑！！傳說級節奏王者誕生 ヽ(●´∀`●)ﾉ';
    }
    if (count >= 30 && count % 10 === 0) {
      return `已經完成 ${count} 次正式回了！！無人能敵的節奏大師 ✧*｡٩(ˊᗜˋ*)و✧*｡`;
    }
    return null;
  }

  function evaluatePerformanceComment(statsObj, tapList, totalTargets, isOfficialFinal = false) {
    const { perfect, good, poor, miss } = statsObj;

    // 1. All Perfect (3/3 for single stage; 9/9 for official 3-stage run)
    if (perfect === totalTargets && good === 0 && poor === 0 && miss === 0) {
      return {
        isAllPerfect: true,
        text: isOfficialFinal
          ? '三關全滿分！！你根本人間節拍器！！'
          : '全滿分！！你根本人間節拍器！！',
        kaomoji: 'ヽ(●´∀`●)ﾉ'
      };
    }

    // 2. Any Miss (tailored gentle hint if wrong foot occurred in footwork mode)
    if (miss > 0) {
      const hasWrongFoot = tapList.some((rec) => rec.isWrongFoot);
      if (hasWrongFoot) {
        return {
          isAllPerfect: false,
          text: '小心不要按錯囉！順序是「右腳後拉 → 右腳踩地 → 左腳踩地」，再練一次就順了 ',
          kaomoji: '(つд⊂)'
        };
      }
      return {
        isAllPerfect: false,
        text: isOfficialFinal
          ? '沒關係！一口氣撐完三關已經超厲害，有練習就會越來越順 '
          : '沒關係！有練習就會越來越順，剛剛已經很棒了 ',
        kaomoji: '(´・ω・`)ノ'
      };
    }

    // 3. No Miss: check fast vs slow balance across non-perfect taps
    let fastCount = 0;
    let slowCount = 0;
    for (const rec of tapList) {
      if (rec.grade === 'perfect') continue;
      if (rec.direction === 'fast') fastCount += 1;
      else if (rec.direction === 'slow') slowCount += 1;
    }

    const majorityThreshold = Math.ceil(totalTargets * 0.65);
    const strongFastOrSlowBias =
      perfect === 0 && (fastCount >= majorityThreshold || slowCount >= majorityThreshold);

    if (perfect + good >= majorityThreshold && !strongFastOrSlowBias) {
      return {
        isAllPerfect: false,
        text: isOfficialFinal
          ? '三關都超穩的耶！再微調一下下就無敵了 '
          : '超穩的耶！再微調一下下就無敵了 ',
        kaomoji: '(๑˃ᴗ˂)ﻭ'
      };
    }

    if (fastCount > slowCount) {
      return {
        isAllPerfect: false,
        text: '有點太興奮搶拍啦～深呼吸慢慢來，你可以的！',
        kaomoji: '(っ´ω`c)'
      };
    }

    if (slowCount > fastCount) {
      return {
        isAllPerfect: false,
        text: '差半步就跟上了！下次提早一點點按就神準！',
        kaomoji: '(ง •̀_•́)ง'
      };
    }

    return {
      isAllPerfect: false,
      text: isOfficialFinal
        ? '三關都超穩的耶！再微調一下下就無敵了 '
        : '超穩的耶！再微調一下下就無敵了 ',
      kaomoji: '(๑˃ᴗ˂)ﻭ'
    };
  }

  function setCommentWithAtomicKaomoji(targetEl, text, kaomoji) {
    targetEl.textContent = '';
    targetEl.appendChild(document.createTextNode(text));
    if (kaomoji) {
      const span = document.createElement('span');
      span.className = 'kaomoji';
      span.textContent = kaomoji;
      targetEl.appendChild(span);
    }
  }

  function stopConfetti() {
    if (state.confettiRafId !== null) {
      cancelAnimationFrame(state.confettiRafId);
      state.confettiRafId = null;
    }
    if (dom.confettiCanvas) {
      const ctx = dom.confettiCanvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, dom.confettiCanvas.width, dom.confettiCanvas.height);
      }
      dom.confettiCanvas.classList.add('hidden');
    }
  }

  function launchConfetti() {
    stopConfetti();
    const canvas = dom.confettiCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    canvas.classList.remove('hidden');

    const colors = [
      '#2563eb', '#3b82f6', '#f97316', '#f59e0b',
      '#10b981', '#ec4899', '#8b5cf6', '#facc15'
    ];

    const particles = [];
    const count = 95;
    for (let i = 0; i < count; i++) {
      const fromLeft = i % 2 === 0;
      particles.push({
        x: width * (fromLeft ? 0.25 : 0.75) + (Math.random() - 0.5) * 140,
        y: height * 0.28 + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 9 + (fromLeft ? 1.4 : -1.4),
        vy: -Math.random() * 10 - 4,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        shape: i % 4 === 0 ? 'circle' : 'rect',
        alpha: 1
      });
    }

    const startTime = performance.now();
    const maxDurationMs = 3400;

    const animateConfetti = (now) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, width, height);

      let activeCount = 0;
      for (const p of particles) {
        p.vy += 0.24; // gravity
        p.vx *= 0.99; // air drag
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;

        if (elapsed > maxDurationMs - 700) {
          p.alpha = Math.max(0, (maxDurationMs - elapsed) / 700);
        }

        if (p.y < height + 30 && p.alpha > 0.01) {
          activeCount += 1;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          if (p.shape === 'circle') {
            ctx.beginPath();
            ctx.arc(0, 0, p.w * 0.42, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          }
          ctx.restore();
        }
      }

      if (activeCount > 0 && elapsed < maxDurationMs) {
        state.confettiRafId = requestAnimationFrame(animateConfetti);
      } else {
        stopConfetti();
      }
    };

    state.confettiRafId = requestAnimationFrame(animateConfetti);
  }

  /* ==========================================================================
     UI State Transitions, Mode Switching & Banners
     ========================================================================== */

  function showError(title, sub) {
    dom.errorTitle.textContent = title;
    dom.errorSub.textContent = sub;
    dom.errorBanner.classList.remove('hidden');
  }

  function clearError() {
    dom.errorBanner.classList.add('hidden');
    dom.errorTitle.textContent = '';
    dom.errorSub.textContent = '';
  }

  function resetJudgeBubble() {
    dom.judgeBubble.className = 'judge-bubble is-idle';
    dom.judgeBubbleText.textContent =
      state.trainType === 'footwork'
        ? '右抬→右踩→左踏 (๑•̀ㅂ•́)و✧'
        : '準備好囉 (๑•̀ㅂ•́)و✧';
  }

  function showJudgeBubble(grade, customMessage = null) {
    const cssGrade = grade === 'wrongFoot' ? 'miss' : grade;
    const pool = JUDGE_MESSAGES[grade];
    const message = customMessage || (pool ? pickRandom(pool) : '');

    dom.judgeBubble.className = `judge-bubble judge-${cssGrade}`;
    dom.judgeBubbleText.textContent = message;

    // Force reflow so rapid consecutive taps retrigger pop animation cleanly
    void dom.judgeBubble.offsetWidth;
    dom.judgeBubble.classList.add('pop-anim');
  }

  function updateCountInUI(beatNum) {
    if (beatNum === state.activeCountInBeat) return;
    state.activeCountInBeat = beatNum;

    dom.countInNums.forEach((el) => {
      const b = Number(el.dataset.beat);
      el.classList.toggle('is-active', b === beatNum);
      el.classList.toggle('is-passed', beatNum > 0 && b < beatNum);
    });
  }

  function setStatusView(mode) {
    dom.idleHint.classList.toggle('hidden', mode !== 'idle');
    dom.countInDisplay.classList.toggle('hidden', mode !== 'countin');
    dom.playingBanner.classList.toggle('hidden', mode !== 'playing');
    dom.resultBanner.classList.toggle('hidden', mode !== 'results');
  }

  function updateRolePillText(levelId) {
    const level = LEVELS[levelId];
    if (state.trainType === 'footwork') {
      dom.roleText.textContent = `腳步：配第 ${level.footCuePerson} 個人（右抬→右踩→左踏）`;
    } else {
      dom.roleText.textContent = `玩家：第 ${level.playerPerson} 個人`;
    }
  }

  function updateActionButtonsVisibility() {
    const isFootwork = state.trainType === 'footwork';
    dom.shoutBtn.classList.toggle('hidden', isFootwork);
    dom.footBtnGroup.classList.toggle('hidden', !isFootwork);
    dom.legendWrongFoot.classList.toggle('hidden', !isFootwork);
  }

  function updateOfficialStepperUI() {
    dom.stageSteps.forEach((stepEl) => {
      const stage = Number(stepEl.dataset.stage);
      const dotEl = stepEl.querySelector('.stage-dot');
      let isDone = false;
      let isCurrent = false;

      if (state.phase === 'official-final-result') {
        isDone = true;
      } else if (state.phase === 'official-stage-result') {
        isDone = stage <= state.currentLevel;
        isCurrent = stage === state.currentLevel + 1;
      } else {
        isDone = Boolean(state.officialRunHistory[stage]) && stage < state.currentLevel;
        isCurrent = stage === state.currentLevel;
      }

      stepEl.classList.toggle('is-done', isDone);
      stepEl.classList.toggle('is-current', isCurrent);
      if (dotEl) {
        dotEl.textContent = isDone ? '✓' : String(stage);
      }
    });
  }

  function updateIdleAndPlayingHints() {
    const isFootwork = state.trainType === 'footwork';

    dom.playingBannerText.textContent = isFootwork
      ? '依序按下：右腳後拉（右抬）→ 右腳踩地（右踩）→ 左腳踩地（左踏）ヽ(✿ﾟ▽ﾟ)ノ'
      : '抓準拍點！輪到你時大聲按下「喊！」ヽ(✿ﾟ▽ﾟ)ノ';

    if (state.mode === 'practice') {
      dom.idleHint.textContent = isFootwork
        ? '練腳步：依序按「右腳後拉（右抬）→ 右腳踩地（右踩）→ 左腳踩地（左踏）」(๑•̀ㅂ•́)و✧'
        : '練習室：任選關卡後按下「開始練習」，跟著 4 拍預備拍喊出「起步走」吧 (๑•̀ㅂ•́)و✧';
    } else if (state.currentLevel === 1) {
      dom.idleHint.textContent = isFootwork
        ? '正式回腳步挑戰：隱藏提示連闖三關！按下「開始正式回」出發吧 (ง •̀_•́)ง'
        : '正式回挑戰：一口氣連闖三關！按下「開始正式回」出發吧 (ง •̀_•́)ง';
    } else {
      dom.idleHint.textContent =
        `第 ${state.currentLevel} 關待命！確認音檔後按下「開始第 ${state.currentLevel} 關」繼續闖關 (ง •̀_•́)ง`;
    }
  }

  function updateStartButtonUI() {
    const hideStartInOfficialResults =
      state.mode === 'official' &&
      (state.phase === 'official-stage-result' || state.phase === 'official-final-result');

    dom.startBtn.classList.toggle('hidden', hideStartInOfficialResults);
    if (hideStartInOfficialResults) return;

    const isOfficial = state.mode === 'official';
    dom.startBtn.classList.toggle('is-official', isOfficial && state.phase !== 'playing');

    if (state.phase === 'loading') {
      dom.startBtn.disabled = true;
      dom.startBtn.classList.remove('is-stop');
      dom.startBtnText.textContent = '讀取中...';
    } else if (state.phase === 'playing') {
      dom.startBtn.disabled = false;
      dom.startBtn.classList.add('is-stop');
      dom.startBtnText.textContent = isOfficial ? '中止正式回' : '停止練習';
    } else {
      dom.startBtn.disabled = false;
      dom.startBtn.classList.remove('is-stop');
      if (isOfficial) {
        dom.startBtnText.textContent =
          state.currentLevel === 1 ? '開始正式回' : `開始第 ${state.currentLevel} 關`;
      } else {
        dom.startBtnText.textContent = '開始練習';
      }
    }
  }

  function resetOfficialHistory() {
    state.officialRunHistory = { 1: null, 2: null, 3: null };
  }

  function selectTrainType(trainType) {
    stopPlayback();
    clearError();

    state.trainType = trainType;
    state.phase = 'idle';
    resetOfficialHistory();

    dom.trainTypeBtns.forEach((btn) => {
      const isCurrent = btn.dataset.trainType === trainType;
      btn.classList.toggle('active', isCurrent);
      btn.setAttribute('aria-selected', String(isCurrent));
    });

    updateActionButtonsVisibility();
    prepareLevelView(state.mode === 'official' ? 1 : state.currentLevel);
  }

  function selectMode(mode) {
    stopPlayback();
    clearError();

    state.mode = mode;
    state.phase = 'idle';
    resetOfficialHistory();

    dom.modeBtns.forEach((btn) => {
      const isCurrent = btn.dataset.mode === mode;
      btn.classList.toggle('active', isCurrent);
      btn.setAttribute('aria-selected', String(isCurrent));
    });

    const isOfficial = mode === 'official';
    dom.practiceLevelTabs.classList.toggle('hidden', isOfficial);
    dom.officialStepper.classList.toggle('hidden', !isOfficial);

    if (isOfficial) {
      prepareLevelView(1);
    } else {
      prepareLevelView(state.currentLevel);
    }
  }

  function prepareLevelView(levelId) {
    state.currentLevel = levelId;
    state.phase = 'idle';

    dom.levelTabs.forEach((tab) => {
      const isCurrent = Number(tab.dataset.level) === levelId;
      tab.classList.toggle('active', isCurrent);
      tab.setAttribute('aria-selected', String(isCurrent));
    });

    updateRolePillText(levelId);
    updateActionButtonsVisibility();

    dom.gridCard.classList.remove('is-review-mode');
    dom.officialReviewTabs.classList.add('hidden');
    dom.reviewLegend.classList.add('hidden');
    dom.resultArea.classList.add('hidden');
    dom.playArea.classList.remove('hidden');

    renderGridForLevel(levelId, false);
    resetJudgeBubble();
    updateOfficialStepperUI();
    updateIdleAndPlayingHints();
    setStatusView('idle');
    updateStartButtonUI();
  }

  function selectPracticeLevel(levelId) {
    if (state.mode !== 'practice') return;
    stopPlayback();
    clearError();
    prepareLevelView(levelId);
  }

  /* ==========================================================================
     Audio Engine (Pure Audio File Playback — Zero Synthesized Sounds)
     ========================================================================== */

  function ensureAudioContext() {
    if (!state.audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        throw new Error('UNSUPPORTED_AUDIO');
      }
      state.audioCtx = new AudioCtx();
    }
    return state.audioCtx;
  }

  function getAudioSourceForLevel(level) {
    const custom = state.customAudioFiles[level.id];
    if (custom && custom.url) {
      return {
        url: custom.url,
        label: custom.name,
        isCustom: true
      };
    }
    return {
      url: level.audioPath,
      label: level.audioPath,
      isCustom: false
    };
  }

  function handleLocalAudioSelected(levelId, file) {
    if (!file) return;

    const prev = state.customAudioFiles[levelId];
    if (prev && prev.url) {
      URL.revokeObjectURL(prev.url);
      state.audioBufferCache.delete(prev.url);
    }

    const objectUrl = URL.createObjectURL(file);
    state.customAudioFiles[levelId] = {
      url: objectUrl,
      name: file.name
    };

    const statusEl = dom.localAudioStatuses[levelId];
    if (statusEl) {
      statusEl.textContent = `已載入：${file.name}`;
      statusEl.title = `已載入：${file.name}`;
      statusEl.classList.add('is-loaded');
    }

    if (levelId === state.currentLevel) {
      clearError();
    }
  }

  async function loadAudioBufferForLevel(level) {
    const sourceInfo = getAudioSourceForLevel(level);

    if (state.audioBufferCache.has(sourceInfo.url)) {
      return state.audioBufferCache.get(sourceInfo.url);
    }

    let response;
    try {
      response = await fetch(sourceInfo.url, { cache: 'no-cache' });
    } catch (_) {
      throw new Error('AUDIO_NOT_FOUND');
    }

    if (!response.ok) {
      throw new Error('AUDIO_NOT_FOUND');
    }

    const arrayBuffer = await response.arrayBuffer();
    const ctx = ensureAudioContext();

    try {
      const decoded = await ctx.decodeAudioData(arrayBuffer);
      state.audioBufferCache.set(sourceInfo.url, decoded);
      return decoded;
    } catch (_) {
      throw new Error('AUDIO_DECODE_ERROR');
    }
  }

  function loadHtmlAudioElement(audioPath) {
    return new Promise((resolve, reject) => {
      const audio = new Audio();
      audio.preload = 'auto';

      const onCanPlay = () => {
        cleanup();
        resolve(audio);
      };
      const onError = () => {
        cleanup();
        reject(new Error('AUDIO_NOT_FOUND'));
      };
      const cleanup = () => {
        audio.removeEventListener('canplaythrough', onCanPlay);
        audio.removeEventListener('loadeddata', onCanPlay);
        audio.removeEventListener('error', onError);
      };

      audio.addEventListener('canplaythrough', onCanPlay, { once: true });
      audio.addEventListener('loadeddata', onCanPlay, { once: true });
      audio.addEventListener('error', onError, { once: true });
      audio.src = audioPath;
      audio.load();
    });
  }

  function getCurrentAudioPlaybackMs() {
    if (state.useHtmlAudio) {
      return state.activeAudioEl ? state.activeAudioEl.currentTime * 1000 : 0;
    }
    if (!state.audioCtx) return 0;
    return (state.audioCtx.currentTime - state.playbackStartCtxTime) * 1000;
  }

  function getCurrentEffectiveTimeMs() {
    // 有效時間 = 音檔播放時間(ms) - 起始偏移(ms)
    return getCurrentAudioPlaybackMs() - state.audioOffsetMs;
  }

  function getCurrentRhythmTimeMs() {
    // 0ms = 第 1 小節第 1 拍（扣除 4 拍預備拍 2000ms）
    return getCurrentEffectiveTimeMs() - COUNT_IN_MS;
  }

  function stopPlayback() {
    state.playbackToken += 1;

    if (state.rafId !== null) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }

    if (state.activeSourceNode) {
      try {
        state.activeSourceNode.onended = null;
        state.activeSourceNode.stop();
        state.activeSourceNode.disconnect();
      } catch (_) {
        // Source may already be stopped
      }
      state.activeSourceNode = null;
    }

    if (state.activeAudioEl) {
      try {
        state.activeAudioEl.pause();
        state.activeAudioEl.currentTime = 0;
      } catch (_) {
        // Ignore
      }
      state.activeAudioEl = null;
    }

    clearActiveColumnHighlight();
    updateCountInUI(0);
    stopConfetti();
  }

  /* ==========================================================================
     Game Lifecycle: Start, rAF Loop, Tap Judgment, Finish
     ========================================================================== */

  function initRoundState(levelId) {
    const level = LEVELS[levelId];

    state.activeCol = -1;
    state.activeCountInBeat = 0;

    if (state.trainType === 'footwork') {
      // Only "右" (right) and "左" (left) are tappable targets; "併" is visual-only
      const footTargets = FOOTWORK_NOTES[levelId].filter((n) => n.expectedFoot !== null);
      state.targets = footTargets.map((n) => ({
        text: n.text,
        time: n.time,
        col: n.col,
        expectedFoot: n.expectedFoot,
        status: 'pending',
        tapTime: null,
        diff: null,
        grade: null
      }));
    } else {
      const notes = PERSON_NOTES[level.playerPerson];
      state.targets = notes.map((n) => ({
        text: n.text,
        time: n.time,
        col: n.col,
        expectedFoot: null,
        status: 'pending',
        tapTime: null,
        diff: null,
        grade: null
      }));
    }

    state.tapRecords = [];
    state.stats = {
      perfect: 0,
      good: 0,
      poor: 0,
      miss: 0
    };
  }

  async function startRound() {
    const level = LEVELS[state.currentLevel];
    const sourceInfo = getAudioSourceForLevel(level);
    stopPlayback();
    clearError();

    const myToken = state.playbackToken;
    state.phase = 'loading';
    updateRolePillText(state.currentLevel);
    updateOfficialStepperUI();
    updateStartButtonUI();

    // Show gameplay UI immediately
    dom.gridCard.classList.remove('is-review-mode');
    dom.officialReviewTabs.classList.add('hidden');
    dom.reviewLegend.classList.add('hidden');
    dom.resultArea.classList.add('hidden');
    dom.playArea.classList.remove('hidden');
    renderGridForLevel(state.currentLevel, false);
    resetJudgeBubble();
    initRoundState(state.currentLevel);

    try {
      if (state.useHtmlAudio) {
        const audioEl = await loadHtmlAudioElement(sourceInfo.url);
        if (myToken !== state.playbackToken) return;

        state.activeAudioEl = audioEl;
        audioEl.addEventListener(
          'ended',
          () => {
            if (myToken === state.playbackToken && state.phase === 'playing') {
              finishRound();
            }
          },
          { once: true }
        );

        await audioEl.play();
        if (myToken !== state.playbackToken) {
          audioEl.pause();
          return;
        }
      } else {
        const ctx = ensureAudioContext();
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }

        const audioBuffer = await loadAudioBufferForLevel(level);
        if (myToken !== state.playbackToken) return;

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);

        // Tiny lookahead ensures sample-accurate start with zero audio stutter
        const startAt = ctx.currentTime + 0.04;
        state.playbackStartCtxTime = startAt;
        state.activeSourceNode = source;

        source.onended = () => {
          if (myToken === state.playbackToken && state.phase === 'playing') {
            finishRound();
          }
        };

        source.start(startAt);
      }
    } catch (err) {
      if (myToken !== state.playbackToken) return;
      state.phase = 'idle';
      updateOfficialStepperUI();
      updateIdleAndPlayingHints();
      updateStartButtonUI();
      setStatusView('idle');

      if (err && err.message === 'AUDIO_DECODE_ERROR') {
        showError(
          `無法解碼 ${sourceInfo.label}`,
          '請確認該檔案為瀏覽器支援的有效音檔格式（例如 MP3 / WAV / M4A）。'
        );
      } else if (sourceInfo.isCustom) {
        showError(
          `無法讀取本機音檔 ${sourceInfo.label}`,
          '請重新從「微調 → 本機音檔載入」選取音檔再試一次。'
        );
      } else {
        showError(
          `找不到 ${level.audioPath}`,
          '請確認已將音檔放入 audio/ 資料夾，或點右上角「微調」直接載入本機音檔。'
        );
      }
      return;
    }

    state.phase = 'playing';
    updateOfficialStepperUI();
    updateStartButtonUI();
    setStatusView('countin');
    updateCountInUI(0);

    // Drive count-in, active blue column, and missed-target detection via rAF
    const tick = () => {
      if (myToken !== state.playbackToken || state.phase !== 'playing') return;

      const effectiveMs = getCurrentEffectiveTimeMs();
      const rhythmMs = effectiveMs - COUNT_IN_MS;

      if (effectiveMs < COUNT_IN_MS) {
        // Count-in phase (0ms ~ 2000ms => beats 1, 2, 3, 4)
        setStatusView('countin');
        if (effectiveMs >= 0) {
          const beatNum = Math.min(COUNT_IN_BEATS, Math.floor(effectiveMs / BEAT_MS) + 1);
          updateCountInUI(beatNum);
        } else {
          updateCountInUI(0);
        }
        clearActiveColumnHighlight();
      } else {
        // Main 18-column grid playback phase (rhythmMs >= 0)
        setStatusView('playing');

        if (rhythmMs < GRID_DURATION_MS) {
          const colIdx = Math.floor(rhythmMs / HALF_BEAT_MS);
          setActiveColumn(colIdx);
        } else {
          clearActiveColumnHighlight();
        }

        // Check for missed targets (> 180ms past target time without a tap)
        for (const target of state.targets) {
          if (target.status === 'pending' && rhythmMs > target.time + WINDOW_POOR) {
            target.status = 'miss';
            target.grade = 'miss';
            state.stats.miss += 1;
            showJudgeBubble('miss');
          }
        }

        // End round cleanly once the full 18-column grid finishes
        if (rhythmMs >= GRID_DURATION_MS) {
          finishRound();
          return;
        }
      }

      state.rafId = requestAnimationFrame(tick);
    };

    state.rafId = requestAnimationFrame(tick);
  }

  function handlePlayerTap(pressedFoot = null) {
    if (state.phase !== 'playing') return;

    const rhythmMs = getCurrentRhythmTimeMs();

    // Ignore accidental taps during the 4-beat count-in before the grid begins
    // (-125ms corresponds to 0% left edge of column 1 in the coordinate formula)
    if (rhythmMs < -HALF_BEAT_MS / 2) {
      return;
    }

    // First expire any targets that are already past +180ms at this exact instant
    for (const target of state.targets) {
      if (target.status === 'pending' && rhythmMs > target.time + WINDOW_POOR) {
        target.status = 'miss';
        target.grade = 'miss';
        state.stats.miss += 1;
      }
    }

    // Find the earliest pending target within the valid ±180ms window
    let matchedTarget = null;
    for (const target of state.targets) {
      if (target.status !== 'pending') continue;
      if (Math.abs(rhythmMs - target.time) <= WINDOW_POOR) {
        matchedTarget = target;
        break;
      }
    }

    if (matchedTarget) {
      const diff = rhythmMs - matchedTarget.time; // negative = 快, positive = 慢

      // Wrong-foot check in Footwork Mode
      if (
        state.trainType === 'footwork' &&
        matchedTarget.expectedFoot &&
        pressedFoot !== matchedTarget.expectedFoot
      ) {
        matchedTarget.status = 'wrong-foot';
        matchedTarget.tapTime = rhythmMs;
        matchedTarget.diff = diff;
        matchedTarget.grade = 'miss';
        state.stats.miss += 1;

        state.tapRecords.push({
          tapTime: rhythmMs,
          diff,
          grade: 'miss',
          direction: diff < 0 ? 'fast' : 'slow',
          isExtra: false,
          isWrongFoot: true,
          expectedFoot: matchedTarget.expectedFoot,
          pressedFoot
        });

        showJudgeBubble('wrongFoot');
        return;
      }

      const absDiff = Math.abs(diff);
      let grade;

      if (absDiff <= WINDOW_PERFECT) {
        grade = 'perfect';
        state.stats.perfect += 1;
      } else if (absDiff <= WINDOW_GOOD) {
        grade = 'good';
        state.stats.good += 1;
      } else {
        grade = 'poor';
        state.stats.poor += 1;
      }

      matchedTarget.status = 'hit';
      matchedTarget.tapTime = rhythmMs;
      matchedTarget.diff = diff;
      matchedTarget.grade = grade;

      state.tapRecords.push({
        tapTime: rhythmMs,
        diff,
        grade,
        direction: grade === 'perfect' ? 'exact' : diff < 0 ? 'fast' : 'slow',
        isExtra: false,
        isWrongFoot: false,
        expectedFoot: matchedTarget.expectedFoot,
        pressedFoot
      });

      showJudgeBubble(grade);
    } else {
      // Extra tap outside valid target windows => Miss
      let nearestTarget = state.targets[0];
      let minDist = Infinity;
      for (const target of state.targets) {
        const dist = Math.abs(rhythmMs - target.time);
        if (dist < minDist) {
          minDist = dist;
          nearestTarget = target;
        }
      }

      const diff = rhythmMs - nearestTarget.time;
      state.stats.miss += 1;
      state.tapRecords.push({
        tapTime: rhythmMs,
        diff,
        grade: 'miss',
        direction: diff < 0 ? 'fast' : 'slow',
        isExtra: true,
        isWrongFoot: false,
        pressedFoot
      });

      showJudgeBubble('miss');
    }
  }

  function finishRound() {
    // Mark any remaining pending targets as missed (e.g. if audio file ended early)
    for (const target of state.targets) {
      if (target.status === 'pending') {
        target.status = 'miss';
        target.grade = 'miss';
        state.stats.miss += 1;
      }
    }

    stopPlayback();

    if (state.mode === 'practice') {
      state.phase = 'results';
      updateStartButtonUI();
      const practiceCount = incrementPracticeRoomCount();
      renderPracticeResultsScreen(practiceCount);
    } else {
      // Official Mode: save snapshot for current stage
      state.officialRunHistory[state.currentLevel] = {
        levelId: state.currentLevel,
        stats: { ...state.stats },
        targets: state.targets.map((t) => ({ ...t })),
        tapRecords: state.tapRecords.map((r) => ({ ...r }))
      };

      if (state.currentLevel < 3) {
        state.phase = 'official-stage-result';
        updateOfficialStepperUI();
        updateStartButtonUI();
        renderOfficialStageResultScreen();
      } else {
        state.phase = 'official-final-result';
        updateOfficialStepperUI();
        updateStartButtonUI();
        const officialCount = incrementOfficialRunCount();
        renderOfficialFinalResultScreen(officialCount);
      }
    }
  }

  /* ==========================================================================
     Results Screens (Practice Single-Level, Official Stage 1-2, Official Final)
     ========================================================================== */

  function timeToPercent(tMs) {
    // Exact alignment formula: 0ms aligns with the center of Column 1
    return ((tMs / HALF_BEAT_MS + 0.5) / TOTAL_COLS) * 100;
  }

  function renderPracticeResultsScreen(practiceCount) {
    const level = LEVELS[state.currentLevel];
    const targetsPerStage = getTargetsPerStage();

    renderGridForLevel(state.currentLevel, true);
    dom.gridCard.classList.add('is-review-mode');
    dom.officialReviewTabs.classList.add('hidden');
    dom.reviewLegend.classList.remove('hidden');

    dom.resultTitleTag.textContent =
      state.trainType === 'footwork' ? '腳步復盤' : '練習室復盤';
    dom.resultSubtitle.textContent =
      state.trainType === 'footwork'
        ? `${level.name}・配第 ${level.footCuePerson} 個人腳步時間軸`
        : `${level.name}・第 ${level.playerPerson} 個人拍點時間軸`;
    setStatusView('results');

    renderTimelineOverlay(level.playerPerson, state.targets, state.tapRecords);

    // Shared Practice Room cumulative counter & readiness prompt
    setCommentWithAtomicKaomoji(
      dom.practiceCountText,
      `你已經練了第 ${practiceCount} 次，你超棒！！準備好要進到正式回了嗎！！！`,
      '(ﾉ>ω<)ﾉ'
    );

    const milestoneMsg = getPracticeMilestoneMessage(practiceCount);
    if (milestoneMsg) {
      dom.milestoneText.textContent = milestoneMsg;
      dom.milestoneText.classList.remove('hidden');
    } else {
      dom.milestoneText.textContent = '';
      dom.milestoneText.classList.add('hidden');
    }

    const comment = evaluatePerformanceComment(
      state.stats,
      state.tapRecords,
      targetsPerStage,
      false
    );
    setCommentWithAtomicKaomoji(dom.performanceComment, comment.text, comment.kaomoji);
    dom.praiseCard.classList.toggle('is-all-perfect', comment.isAllPerfect);

    if (comment.isAllPerfect) {
      launchConfetti();
    } else {
      stopConfetti();
    }

    dom.statsHeading.textContent = `${level.name}打擊統計`;
    dom.statPerfect.textContent = String(state.stats.perfect);
    dom.statGood.textContent = String(state.stats.good);
    dom.statPoor.textContent = String(state.stats.poor);
    dom.statMiss.textContent = String(state.stats.miss);
    dom.officialBreakdown.classList.add('hidden');

    dom.primaryResultBtn.className = 'btn-retry-big';
    dom.primaryResultBtn.textContent = '再練一次！(ง •̀_•́)ง';
    dom.secondaryResultBtn.classList.remove('hidden');
    dom.secondaryResultBtn.textContent = '前往正式回挑戰！ヽ(●´∀`●)ﾉ';

    dom.playArea.classList.add('hidden');
    dom.resultArea.classList.remove('hidden');
  }

  function renderOfficialStageResultScreen() {
    const level = LEVELS[state.currentLevel];
    const nextLevelNum = state.currentLevel + 1;
    const nextLevelName = LEVELS[nextLevelNum].name;
    const targetsPerStage = getTargetsPerStage();

    renderGridForLevel(state.currentLevel, true);
    dom.gridCard.classList.add('is-review-mode');
    dom.officialReviewTabs.classList.add('hidden');
    dom.reviewLegend.classList.remove('hidden');

    dom.resultTitleTag.textContent = `正式回 ${state.currentLevel} / 3`;
    dom.resultSubtitle.textContent =
      state.trainType === 'footwork'
        ? `${level.name}腳步成績與復盤`
        : `${level.name}成績與復盤`;
    setStatusView('results');

    renderTimelineOverlay(level.playerPerson, state.targets, state.tapRecords);

    // Stage completion cheer (official run count is NOT shown or incremented until all 3 levels finish!)
    setCommentWithAtomicKaomoji(
      dom.practiceCountText,
      `${level.name}完成！準備好迎接${nextLevelName}了嗎？`,
      '(ง •̀_•́)ง'
    );
    dom.milestoneText.textContent = '';
    dom.milestoneText.classList.add('hidden');

    const comment = evaluatePerformanceComment(
      state.stats,
      state.tapRecords,
      targetsPerStage,
      false
    );
    setCommentWithAtomicKaomoji(dom.performanceComment, comment.text, comment.kaomoji);
    dom.praiseCard.classList.toggle('is-all-perfect', comment.isAllPerfect);

    if (comment.isAllPerfect) {
      launchConfetti();
    } else {
      stopConfetti();
    }

    dom.statsHeading.textContent = `${level.name}打擊成績`;
    dom.statPerfect.textContent = String(state.stats.perfect);
    dom.statGood.textContent = String(state.stats.good);
    dom.statPoor.textContent = String(state.stats.poor);
    dom.statMiss.textContent = String(state.stats.miss);
    dom.officialBreakdown.classList.add('hidden');

    // ONLY allow advancing to the next level!
    dom.primaryResultBtn.className = 'btn-retry-big is-official-next';
    dom.primaryResultBtn.textContent = `前往${nextLevelName}！(ง •̀_•́)ง`;
    dom.secondaryResultBtn.classList.add('hidden');

    dom.playArea.classList.add('hidden');
    dom.resultArea.classList.remove('hidden');
  }

  function showOfficialReviewLevel(reviewLevelId) {
    const snapshot = state.officialRunHistory[reviewLevelId];
    if (!snapshot) return;

    const level = LEVELS[reviewLevelId];
    dom.reviewTabBtns.forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.reviewLevel) === reviewLevelId);
    });

    renderGridForLevel(reviewLevelId, true);
    renderTimelineOverlay(level.playerPerson, snapshot.targets, snapshot.tapRecords);
  }

  function renderOfficialFinalResultScreen(officialCount) {
    const totalTargets = getTargetsPerStage() * 3; // 9 for command, 6 for footwork

    // Aggregate 3-level cumulative totals
    const totalStats = { perfect: 0, good: 0, poor: 0, miss: 0 };
    const allTaps = [];
    dom.officialBreakdown.innerHTML = '';

    for (let lvl = 1; lvl <= 3; lvl++) {
      const snap = state.officialRunHistory[lvl];
      if (!snap) continue;

      totalStats.perfect += snap.stats.perfect;
      totalStats.good += snap.stats.good;
      totalStats.poor += snap.stats.poor;
      totalStats.miss += snap.stats.miss;
      allTaps.push(...snap.tapRecords);

      const row = document.createElement('div');
      row.className = 'breakdown-row';
      row.innerHTML = `
        <span class="breakdown-level">${LEVELS[lvl].name}</span>
        <span class="breakdown-metrics">
          <span class="bm-p">P ${snap.stats.perfect}</span>
          <span class="bm-g">G ${snap.stats.good}</span>
          <span class="bm-po">Poor ${snap.stats.poor}</span>
          <span class="bm-m">M ${snap.stats.miss}</span>
        </span>
      `;
      dom.officialBreakdown.appendChild(row);
    }

    dom.gridCard.classList.add('is-review-mode');
    dom.officialReviewTabs.classList.remove('hidden');
    dom.reviewLegend.classList.remove('hidden');

    dom.resultTitleTag.textContent = '正式回總結算';
    dom.resultSubtitle.textContent = '三關全部完成！可切換檢視各關復盤';
    setStatusView('results');

    // Default to Level 3 review timeline; user can click tabs to inspect Levels 1 & 2 too
    showOfficialReviewLevel(3);

    // Official run count & praise
    setCommentWithAtomicKaomoji(
      dom.practiceCountText,
      `你已經玩了第 ${officialCount} 次正式回，你超棒！！`,
      '(ﾉ>ω<)ﾉ'
    );

    const milestoneMsg = getOfficialMilestoneMessage(officialCount);
    if (milestoneMsg) {
      dom.milestoneText.textContent = milestoneMsg;
      dom.milestoneText.classList.remove('hidden');
    } else {
      dom.milestoneText.textContent = '';
      dom.milestoneText.classList.add('hidden');
    }

    const comment = evaluatePerformanceComment(totalStats, allTaps, totalTargets, true);
    setCommentWithAtomicKaomoji(dom.performanceComment, comment.text, comment.kaomoji);
    dom.praiseCard.classList.toggle('is-all-perfect', comment.isAllPerfect);

    if (comment.isAllPerfect) {
      launchConfetti();
    } else {
      stopConfetti();
    }

    dom.statsHeading.textContent = `正式回三關累計打擊統計（共 ${totalTargets} 拍）`;
    dom.statPerfect.textContent = String(totalStats.perfect);
    dom.statGood.textContent = String(totalStats.good);
    dom.statPoor.textContent = String(totalStats.poor);
    dom.statMiss.textContent = String(totalStats.miss);
    dom.officialBreakdown.classList.remove('hidden');

    dom.primaryResultBtn.className = 'btn-retry-big is-official-next';
    dom.primaryResultBtn.textContent = '再挑戰一次正式回！(ง •̀_•́)ง';
    dom.secondaryResultBtn.classList.remove('hidden');
    dom.secondaryResultBtn.textContent = '回到練習模式微調 (๑•̀ㅂ•́)و✧';

    dom.playArea.classList.add('hidden');
    dom.resultArea.classList.remove('hidden');
  }

  function renderTimelineOverlay(playerPerson, targets = state.targets, tapRecords = state.tapRecords) {
    const playerRow = dom.personRows[playerPerson];
    const overlay = document.createElement('div');
    overlay.className = 'timeline-overlay';
    overlay.setAttribute('aria-label', '玩家拍點時間軸疊加圖');

    // Blue horizontal baseline across the center of the player's row
    const baseline = document.createElement('div');
    baseline.className = 'timeline-baseline';
    overlay.appendChild(baseline);

    // 1. Missed target markers (gray hollow circle + "漏" label below baseline)
    // Note: wrong-foot targets are plotted below as crimson wrong-foot dots + "錯腳" bubble
    for (const target of targets) {
      if (target.status !== 'miss') continue;
      const xPct = timeToPercent(target.time);

      const marker = document.createElement('div');
      marker.className = 'tl-marker';
      marker.style.left = `${xPct}%`;
      marker.title = `「${target.text}」漏按`;

      const dot = document.createElement('span');
      dot.className = 'tl-dot is-miss';

      const missTag = document.createElement('span');
      missTag.className = 'tl-miss-tag';
      missTag.textContent = '漏';

      marker.appendChild(dot);
      marker.appendChild(missTag);
      overlay.appendChild(marker);
    }

    // 2. Recorded tap dots (blue = Perfect; red = Good/Poor/Extra; crimson = Wrong Foot)
    const bubblesToPlace = [];

    for (const rec of tapRecords) {
      const rawPct = timeToPercent(rec.tapTime);
      const clampedPct = Math.max(0.8, Math.min(99.2, rawPct));

      const marker = document.createElement('div');
      marker.className = 'tl-marker';
      marker.style.left = `${clampedPct}%`;

      const dot = document.createElement('span');
      if (rec.isWrongFoot) {
        dot.className = 'tl-dot is-wrong-foot';
        const expectedLabel = FOOT_ACTION_LABELS[rec.expectedFoot] || '';
        const pressedLabel = FOOT_ACTION_LABELS[rec.pressedFoot] || '';
        const detail = `按錯腳（應按${expectedLabel}，誤按${pressedLabel}）`;
        marker.title = detail;

        bubblesToPlace.push({
          xPct: clampedPct,
          label: '錯腳',
          detail,
          isWrongFoot: true
        });
      } else if (rec.grade === 'perfect') {
        dot.className = 'tl-dot is-perfect';
        marker.title = `Perfect (${rec.diff >= 0 ? '+' : ''}${Math.round(rec.diff)}ms)`;
      } else {
        dot.className = 'tl-dot is-deviated';
        const dirText = rec.direction === 'fast' ? '快' : '慢';
        const detail = `${dirText} ${Math.abs(Math.round(rec.diff))}ms`;
        marker.title = detail;

        bubblesToPlace.push({
          xPct: clampedPct,
          label: dirText,
          detail,
          isWrongFoot: false
        });
      }

      marker.appendChild(dot);
      overlay.appendChild(marker);
    }

    // 3. Speech bubbles ("快" / "慢" / "錯腳") with anti-overlap tier staggering
    bubblesToPlace.sort((a, b) => a.xPct - b.xPct);
    const MIN_BUBBLE_SPACING_PCT = 11.5;
    const lastXByTier = [-Infinity, -Infinity, -Infinity];

    for (const b of bubblesToPlace) {
      let chosenTier = 2;
      for (let t = 0; t < lastXByTier.length; t++) {
        if (b.xPct - lastXByTier[t] >= MIN_BUBBLE_SPACING_PCT) {
          chosenTier = t;
          break;
        }
      }
      lastXByTier[chosenTier] = b.xPct;

      const wrap = document.createElement('div');
      wrap.className = `tl-bubble-wrap tier-${chosenTier}${b.isWrongFoot ? ' is-wrong-foot' : ''}`;
      wrap.style.left = `${b.xPct}%`;
      wrap.title = b.detail;

      const stem = document.createElement('span');
      stem.className = 'tl-stem';

      const bubble = document.createElement('span');
      bubble.className = `tl-bubble${b.isWrongFoot ? ' is-wrong-foot' : ''}`;
      bubble.textContent = b.label;

      wrap.appendChild(stem);
      wrap.appendChild(bubble);
      overlay.appendChild(wrap);
    }

    playerRow.appendChild(overlay);
  }

  /* ==========================================================================
     Event Bindings
     ========================================================================== */

  function bindFootButton(btn, footKey) {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      btn.classList.add('is-pressed');
      if (state.trainType === 'footwork') {
        handlePlayerTap(footKey);
      }
    });

    const releaseVisual = () => {
      btn.classList.remove('is-pressed');
    };
    btn.addEventListener('pointerup', releaseVisual);
    btn.addEventListener('pointercancel', releaseVisual);
    btn.addEventListener('pointerleave', releaseVisual);
  }

  function bindEvents() {
    // Collapsible offset settings toggle
    dom.offsetToggleBtn.addEventListener('click', () => {
      const isHidden = dom.offsetPanel.classList.toggle('hidden');
      dom.offsetToggleBtn.setAttribute('aria-expanded', String(!isHidden));
    });

    // Offset number input
    dom.audioOffsetInput.addEventListener('change', () => {
      const val = parseInt(dom.audioOffsetInput.value, 10);
      setAudioOffset(Number.isNaN(val) ? 0 : val, true);
    });

    dom.audioOffsetInput.addEventListener('input', () => {
      const raw = dom.audioOffsetInput.value.trim();
      if (raw === '' || raw === '-') return;
      const val = parseInt(raw, 10);
      if (!Number.isNaN(val)) {
        setAudioOffset(val, true);
      }
    });

    // Quick nudge buttons (-50, -10, 歸零, +10, +50)
    dom.quickNudgeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.reset === 'true') {
          setAudioOffset(0, true);
        } else {
          const delta = parseInt(btn.dataset.delta, 10) || 0;
          setAudioOffset(state.audioOffsetMs + delta, true);
        }
      });
    });

    // Local audio file pickers (Level 1-3)
    dom.localAudioInputs.forEach((input) => {
      input.addEventListener('change', () => {
        const levelId = Number(input.dataset.level);
        const file = input.files && input.files[0];
        if (file) {
          handleLocalAudioSelected(levelId, file);
          input.value = '';
        }
      });
    });

    // Primary training type switcher (我要喊預令 vs 我要練腳步)
    dom.trainTypeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextType = btn.dataset.trainType;
        if (nextType === state.trainType && state.phase === 'idle') return;
        selectTrainType(nextType);
      });
    });

    // Secondary mode switcher (練習模式 vs 正式回模式)
    dom.modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.mode;
        if (nextMode === state.mode && state.phase === 'idle') return;
        selectMode(nextMode);
      });
    });

    // Practice Mode Level tabs
    dom.levelTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const levelId = Number(tab.dataset.level);
        selectPracticeLevel(levelId);
      });
    });

    // Official Final Summary: switchable 1/2/3 level timeline review tabs
    dom.reviewTabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const reviewLevelId = Number(btn.dataset.reviewLevel);
        showOfficialReviewLevel(reviewLevelId);
      });
    });

    // Start / Stop button
    dom.startBtn.addEventListener('click', () => {
      if (state.phase === 'playing') {
        stopPlayback();
        if (state.mode === 'official') {
          resetOfficialHistory();
          prepareLevelView(1);
        } else {
          state.phase = 'idle';
          setStatusView('idle');
          resetJudgeBubble();
          updateStartButtonUI();
        }
      } else {
        if (state.mode === 'official' && state.currentLevel === 1) {
          resetOfficialHistory();
        }
        startRound();
      }
    });

    // Low-latency "喊！" button via pointerdown (Command Mode)
    dom.shoutBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      dom.shoutBtn.classList.add('is-pressed');
      if (state.trainType === 'command') {
        handlePlayerTap(null);
      }
    });

    const releaseShoutVisual = () => {
      dom.shoutBtn.classList.remove('is-pressed');
    };
    dom.shoutBtn.addEventListener('pointerup', releaseShoutVisual);
    dom.shoutBtn.addEventListener('pointercancel', releaseShoutVisual);
    dom.shoutBtn.addEventListener('pointerleave', releaseShoutVisual);

    // Low-latency 3 Footwork Buttons via pointerdown (Footwork Mode)
    bindFootButton(dom.leftFootBtn, 'left');
    bindFootButton(dom.rightPullBtn, 'right-pull');
    bindFootButton(dom.rightStepBtn, 'right-step');

    // Optional keyboard shortcuts for desktop practice
    window.addEventListener('keydown', (e) => {
      if (e.repeat || state.phase !== 'playing') return;
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;

      if (state.trainType === 'command' && e.code === 'Space') {
        e.preventDefault();
        dom.shoutBtn.classList.add('is-pressed');
        handlePlayerTap(null);
      } else if (state.trainType === 'footwork') {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          e.preventDefault();
          dom.leftFootBtn.classList.add('is-pressed');
          handlePlayerTap('left');
        } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          dom.rightPullBtn.classList.add('is-pressed');
          handlePlayerTap('right-pull');
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          e.preventDefault();
          dom.rightStepBtn.classList.add('is-pressed');
          handlePlayerTap('right-step');
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') {
        dom.shoutBtn.classList.remove('is-pressed');
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        dom.leftFootBtn.classList.remove('is-pressed');
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        dom.rightPullBtn.classList.remove('is-pressed');
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        dom.rightStepBtn.classList.remove('is-pressed');
      }
    });

    // Results screen buttons (behavior tailored by mode & phase)
    dom.primaryResultBtn.addEventListener('click', () => {
      if (state.mode === 'practice') {
        startRound();
      } else if (state.phase === 'official-stage-result') {
        state.currentLevel += 1;
        startRound();
      } else if (state.phase === 'official-final-result') {
        resetOfficialHistory();
        state.currentLevel = 1;
        startRound();
      }
    });

    dom.secondaryResultBtn.addEventListener('click', () => {
      if (state.mode === 'practice') {
        selectMode('official');
      } else {
        selectMode('practice');
      }
    });
  }

  /* ==========================================================================
     Bootstrap
     ========================================================================== */

  buildGridSkeleton();
  loadSavedOffset();
  bindEvents();
  selectTrainType('command');
  selectMode('practice');

  // Expose minimal read-only debug/test hook if needed without polluting UI
  window.__qibuzou = {
    getState: () => ({
      trainType: state.trainType,
      mode: state.mode,
      currentLevel: state.currentLevel,
      phase: state.phase,
      audioOffsetMs: state.audioOffsetMs,
      practiceRoomCount: getPracticeRoomCount(),
      officialRunCount: getOfficialRunCount(),
      stats: { ...state.stats }
    })
  };
})();
