/*
 * Tower of Hanoi — solver + animated board.
 *
 * State model
 *   pegs: [[sizes...], [sizes...], [sizes...]]  bottom → top, disk sizes 1..n
 *   solution: [{ disk, from, to }]              computed from the current board
 *   cursor: number of solution moves currently applied
 */
(() => {
  'use strict';

  const PEG_NAMES = ['A', 'B', 'C'];
  const DISK_COLORS = [
    '#f87171', '#fb923c', '#fbbf24', '#a3e635', '#34d399',
    '#22d3ee', '#60a5fa', '#a78bfa', '#f472b6', '#e879f9',
  ];

  // ---------- Solver ----------

  /**
   * Optimal solution from an arbitrary legal configuration to `target`.
   * Works top-down from the largest disk: if it is already on the target,
   * ignore it; otherwise clear everything smaller onto the spare peg, move
   * it, then bring the smaller disks over. This is the standard extension
   * of the classic recursion and is provably minimal.
   */
  function solveFrom(pegs, target) {
    const pos = [];
    pegs.forEach((stack, p) => stack.forEach((size) => { pos[size] = p; }));
    const n = pos.length - 1;
    const moves = [];

    function rec(k, dest) {
      if (k === 0) return;
      const here = pos[k];
      if (here === dest) { rec(k - 1, dest); return; }
      const spare = 3 - here - dest;
      rec(k - 1, spare);
      moves.push({ disk: k, from: here, to: dest });
      pos[k] = dest;
      rec(k - 1, dest);
    }

    rec(n, target);
    return moves;
  }

  // ---------- DOM ----------

  const $ = (id) => document.getElementById(id);
  const board = $('board');
  const disksLayer = $('disks');
  const pegZones = Array.from(document.querySelectorAll('.peg-zone'));
  const els = {
    movesMade: $('movesMade'),
    solutionLength: $('solutionLength'),
    minMoves: $('minMoves'),
    message: $('message'),
    progress: $('progress'),
    progressText: $('progressText'),
    diskCount: $('diskCount'),
    diskCountLabel: $('diskCountLabel'),
    speed: $('speed'),
    speedLabel: $('speedLabel'),
    targetPeg: $('targetPeg'),
    solveBtn: $('solveBtn'),
    resetBtn: $('resetBtn'),
    toStartBtn: $('toStartBtn'),
    stepBackBtn: $('stepBackBtn'),
    playBtn: $('playBtn'),
    stepFwdBtn: $('stepFwdBtn'),
    toEndBtn: $('toEndBtn'),
    moveList: $('moveList'),
    movesCount: $('movesCount'),
  };

  // ---------- State ----------

  const state = {
    n: 3,
    pegs: [[], [], []],
    diskEls: [],        // index = disk size
    solution: [],
    cursor: 0,
    movesMade: 0,
    playing: false,
    busy: false,        // an animation is in flight
    selectedPeg: null,  // manual play: peg whose top disk is lifted
  };

  // ---------- Geometry ----------

  const DISK_H = 22;
  const BASE_TOP = 42;     // px from board bottom to the top of the base slab
  const LIFT_MARGIN = 14;  // px above the tallest peg when carrying a disk

  function geometry() {
    const w = board.clientWidth;
    const colW = w / 3;
    const maxW = colW * 0.86;
    const minW = Math.max(36, colW * 0.18);
    const stepW = state.n > 1 ? (maxW - minW) / (state.n - 1) : 0;
    return {
      colW,
      diskWidth: (size) => minW + stepW * (size - 1),
      pegCenter: (peg) => colW * peg + colW / 2,
      diskBottom: (index) => BASE_TOP + index * DISK_H,
      liftBottom: BASE_TOP + state.n * DISK_H + LIFT_MARGIN + DISK_H,
    };
  }

  function placeDisk(size, peg, index) {
    const g = geometry();
    const el = state.diskEls[size];
    const w = g.diskWidth(size);
    el.style.width = `${w}px`;
    el.style.left = `${g.pegCenter(peg) - w / 2}px`;
    el.style.bottom = `${g.diskBottom(index)}px`;
    el.style.transform = '';
  }

  function layoutAll() {
    state.pegs.forEach((stack, p) => stack.forEach((size, i) => placeDisk(size, p, i)));
    if (state.selectedPeg !== null) liftTopDisk(state.selectedPeg, true);
  }

  // ---------- Board building ----------

  function buildBoard(n) {
    state.n = n;
    state.pegs = [[], [], []];
    disksLayer.innerHTML = '';
    state.diskEls = [];
    for (let size = n; size >= 1; size--) {
      const el = document.createElement('div');
      el.className = 'disk';
      el.dataset.size = String(size);
      el.style.background = DISK_COLORS[(size - 1) % DISK_COLORS.length];
      el.textContent = String(size);
      disksLayer.appendChild(el);
      state.diskEls[size] = el;
      state.pegs[0].push(size);
    }
    layoutAll();
  }

  // ---------- Animation ----------

  function moveDuration() {
    return 700 / parseFloat(els.speed.value);
  }

  function topDisk(peg) {
    const stack = state.pegs[peg];
    return stack.length ? stack[stack.length - 1] : null;
  }

  function isLegal(from, to) {
    if (from === to) return false;
    const d = topDisk(from);
    if (d === null) return false;
    const t = topDisk(to);
    return t === null || t > d;
  }

  /** Animate the top disk of `from` onto `to`, then commit to state. */
  async function animateMove(from, to, { reverseOf = null } = {}) {
    const size = topDisk(from);
    if (size === null) return;
    const el = state.diskEls[size];
    const g = geometry();
    const w = g.diskWidth(size);
    const startLeft = g.pegCenter(from) - w / 2;
    const endLeft = g.pegCenter(to) - w / 2;
    const startBottom = g.diskBottom(state.pegs[from].length - 1);
    const endBottom = g.diskBottom(state.pegs[to].length);
    const lift = g.liftBottom;

    // The disk may already be hovering (manual selection) — start from where it is.
    const hovering = el.classList.contains('lifted');
    const dx = endLeft - startLeft;
    const upFromStart = -(lift - startBottom);
    const downToEnd = -(endBottom - startBottom);

    const keyframes = hovering
      ? [
          { transform: `translate(0px, ${upFromStart}px)`, offset: 0 },
          { transform: `translate(${dx}px, ${upFromStart}px)`, offset: 0.6 },
          { transform: `translate(${dx}px, ${downToEnd}px)`, offset: 1 },
        ]
      : [
          { transform: 'translate(0px, 0px)', offset: 0 },
          { transform: `translate(0px, ${upFromStart}px)`, offset: 0.3 },
          { transform: `translate(${dx}px, ${upFromStart}px)`, offset: 0.7 },
          { transform: `translate(${dx}px, ${downToEnd}px)`, offset: 1 },
        ];

    el.classList.add('lifted');
    el.style.zIndex = '10';
    const anim = el.animate(keyframes, {
      duration: moveDuration(),
      easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      fill: 'forwards',
    });
    try { await anim.finished; } catch (_) { /* cancelled */ }
    anim.cancel();

    state.pegs[from].pop();
    state.pegs[to].push(size);
    placeDisk(size, to, state.pegs[to].length - 1);
    el.classList.remove('lifted');
    el.style.zIndex = '';
    void reverseOf;
  }

  /** Instantly apply/undo solution moves so that `cursor` becomes `k`. */
  function jumpTo(k) {
    k = Math.max(0, Math.min(state.solution.length, k));
    while (state.cursor < k) {
      const m = state.solution[state.cursor++];
      state.pegs[m.from].pop();
      state.pegs[m.to].push(m.disk);
      state.movesMade++;
    }
    while (state.cursor > k) {
      const m = state.solution[--state.cursor];
      state.pegs[m.to].pop();
      state.pegs[m.from].push(m.disk);
      state.movesMade = Math.max(0, state.movesMade - 1);
    }
    layoutAll();
    render();
  }

  // ---------- Playback ----------

  async function stepForward() {
    if (state.busy || state.cursor >= state.solution.length) return false;
    const m = state.solution[state.cursor];
    state.busy = true;
    clearSelection();
    state.cursor++;
    state.movesMade++;
    render();
    await animateMove(m.from, m.to);
    state.busy = false;
    render();
    return true;
  }

  async function stepBack() {
    if (state.busy || state.cursor === 0) return false;
    const m = state.solution[state.cursor - 1];
    state.busy = true;
    clearSelection();
    state.cursor--;
    state.movesMade = Math.max(0, state.movesMade - 1);
    render();
    await animateMove(m.to, m.from);
    state.busy = false;
    render();
    return true;
  }

  async function play() {
    if (state.playing) return;
    if (state.cursor >= state.solution.length) return;
    state.playing = true;
    render();
    while (state.playing) {
      const moved = await stepForward();
      if (!moved) break;
    }
    state.playing = false;
    render();
  }

  function pause() {
    state.playing = false;
    render();
  }

  // ---------- Manual play ----------

  function liftTopDisk(peg, instant = false) {
    const size = topDisk(peg);
    if (size === null) return;
    const el = state.diskEls[size];
    const g = geometry();
    const startBottom = g.diskBottom(state.pegs[peg].length - 1);
    const up = -(g.liftBottom - startBottom);
    el.classList.add('lifted');
    el.style.zIndex = '10';
    if (instant) {
      el.style.transform = `translate(0px, ${up}px)`;
      return;
    }
    el.style.transition = 'transform 180ms ease-out';
    el.style.transform = `translate(0px, ${up}px)`;
    el.addEventListener('transitionend', () => { el.style.transition = ''; }, { once: true });
  }

  function clearSelection() {
    if (state.selectedPeg === null) return;
    const peg = state.selectedPeg;
    state.selectedPeg = null;
    pegZones[peg].classList.remove('selected');
    const size = topDisk(peg);
    if (size !== null) {
      const el = state.diskEls[size];
      el.style.transition = 'transform 160ms ease-in';
      el.style.transform = '';
      el.addEventListener('transitionend', () => {
        el.style.transition = '';
        el.classList.remove('lifted');
        el.style.zIndex = '';
      }, { once: true });
    }
  }

  function flashInvalid(peg) {
    const z = pegZones[peg];
    z.classList.remove('invalid');
    void z.offsetWidth; // restart animation
    z.classList.add('invalid');
    z.addEventListener('animationend', () => z.classList.remove('invalid'), { once: true });
  }

  async function handlePegClick(peg) {
    if (state.busy || state.playing) return;

    if (state.selectedPeg === null) {
      if (topDisk(peg) === null) { flashInvalid(peg); setMessage('That peg is empty.'); return; }
      state.selectedPeg = peg;
      pegZones[peg].classList.add('selected');
      liftTopDisk(peg);
      setMessage(`Holding disk ${topDisk(peg)}. Choose a peg to drop it on.`);
      return;
    }

    const from = state.selectedPeg;
    if (from === peg) { clearSelection(); setMessage('Put back.'); return; }

    if (!isLegal(from, peg)) {
      flashInvalid(peg);
      setMessage(`Disk ${topDisk(from)} can't sit on disk ${topDisk(peg)}.`);
      return;
    }

    // A manual move invalidates the computed solution.
    state.selectedPeg = null;
    pegZones[from].classList.remove('selected');
    state.solution = [];
    state.cursor = 0;
    state.busy = true;
    state.movesMade++;
    render();
    await animateMove(from, peg);
    state.busy = false;
    setMessage(isSolved() ? 'Solved by hand — nice!' : 'Keep going, or press Solve to finish optimally.');
    render();
  }

  // ---------- Rendering ----------

  function isSolved() {
    const target = parseInt(els.targetPeg.value, 10);
    return state.pegs[target].length === state.n;
  }

  function setMessage(text, solved = false) {
    els.message.textContent = text;
    els.message.classList.toggle('solved', solved);
  }

  function renderMoveList() {
    const frag = document.createDocumentFragment();
    state.solution.forEach((m, i) => {
      const li = document.createElement('li');
      li.dataset.index = String(i);
      const idx = document.createElement('span');
      idx.className = 'idx';
      idx.textContent = String(i + 1);
      const txt = document.createElement('span');
      txt.textContent = `Disk ${m.disk}: ${PEG_NAMES[m.from]} → ${PEG_NAMES[m.to]}`;
      li.append(idx, txt);
      frag.appendChild(li);
    });
    els.moveList.replaceChildren(frag);
    els.movesCount.textContent = state.solution.length ? `${state.solution.length} moves` : '';
  }

  function render() {
    const total = state.solution.length;
    const has = total > 0;
    const atEnd = state.cursor >= total;
    const atStart = state.cursor === 0;
    const lock = state.busy || state.playing;

    els.movesMade.textContent = String(state.movesMade);
    els.solutionLength.textContent = has ? String(total) : '–';
    els.minMoves.textContent = String(2 ** state.n - 1);

    els.progress.disabled = !has || lock;
    els.progress.max = String(total);
    els.progress.value = String(state.cursor);
    els.progressText.textContent = `${state.cursor} / ${total}`;

    els.playBtn.textContent = state.playing ? '❚❚ Pause' : '▶ Play';
    els.playBtn.disabled = !has || (atEnd && !state.playing);
    els.stepFwdBtn.disabled = !has || atEnd || lock;
    els.toEndBtn.disabled = !has || atEnd || lock;
    els.stepBackBtn.disabled = !has || atStart || lock;
    els.toStartBtn.disabled = !has || atStart || lock;
    els.solveBtn.disabled = lock;
    els.resetBtn.disabled = lock;
    els.diskCount.disabled = lock;
    els.targetPeg.disabled = lock;

    // Highlight in the move list.
    const items = els.moveList.children;
    for (let i = 0; i < items.length; i++) {
      items[i].classList.toggle('done', i < state.cursor - 1 || (i === state.cursor - 1 && !lock));
      items[i].classList.toggle('current', i === state.cursor - 1 && lock);
    }
    const focusIdx = Math.min(state.cursor, items.length - 1);
    if (focusIdx >= 0) {
      const target = items[state.cursor - 1] || items[focusIdx];
      target.scrollIntoView({ block: 'nearest' });
    }

    if (has && atEnd && !state.busy && isSolved()) {
      setMessage(`Solved in ${state.movesMade} move${state.movesMade === 1 ? '' : 's'}!`, true);
    } else if (has && lock && state.cursor > 0) {
      const m = state.solution[state.cursor - 1];
      setMessage(`Move ${state.cursor}: disk ${m.disk} ${PEG_NAMES[m.from]} → ${PEG_NAMES[m.to]}`);
    } else if (has && !atEnd && state.cursor > 0) {
      const left = total - state.cursor;
      setMessage(`${left} move${left === 1 ? '' : 's'} to go.`);
    }
  }

  // ---------- Actions ----------

  function solve() {
    if (state.busy || state.playing) return;
    clearSelection();
    const target = parseInt(els.targetPeg.value, 10);
    state.solution = solveFrom(state.pegs, target);
    state.cursor = 0;
    renderMoveList();
    if (state.solution.length === 0) {
      setMessage('Already solved for that target peg.', true);
    } else {
      setMessage(`${state.solution.length} move${state.solution.length === 1 ? '' : 's'} to go. Press Play.`);
    }
    render();
  }

  function reset() {
    if (state.busy) return;
    state.playing = false;
    clearSelection();
    state.solution = [];
    state.cursor = 0;
    state.movesMade = 0;
    buildBoard(parseInt(els.diskCount.value, 10));
    renderMoveList();
    setMessage('Click a peg to pick up its top disk, or press Solve.');
    render();
  }

  // ---------- Wiring ----------

  els.diskCount.addEventListener('input', () => {
    els.diskCountLabel.textContent = els.diskCount.value;
    reset();
  });
  els.speed.addEventListener('input', () => {
    els.speedLabel.textContent = `${parseFloat(els.speed.value).toFixed(2).replace(/\.?0+$/, '')}×`;
  });
  els.targetPeg.addEventListener('change', () => {
    if (state.solution.length) solve();
  });

  els.solveBtn.addEventListener('click', solve);
  els.resetBtn.addEventListener('click', reset);
  els.playBtn.addEventListener('click', () => (state.playing ? pause() : play()));
  els.stepFwdBtn.addEventListener('click', stepForward);
  els.stepBackBtn.addEventListener('click', stepBack);
  els.toStartBtn.addEventListener('click', () => jumpTo(0));
  els.toEndBtn.addEventListener('click', () => jumpTo(state.solution.length));
  els.progress.addEventListener('input', () => jumpTo(parseInt(els.progress.value, 10)));

  els.moveList.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (!li || state.busy || state.playing) return;
    jumpTo(parseInt(li.dataset.index, 10) + 1);
  });

  pegZones.forEach((z) => {
    const peg = parseInt(z.dataset.peg, 10);
    z.addEventListener('click', () => handlePegClick(peg));
    z.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handlePegClick(peg); }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, select, textarea')) return;
    switch (e.key) {
      case ' ': e.preventDefault(); state.playing ? pause() : play(); break;
      case 'ArrowRight': e.preventDefault(); stepForward(); break;
      case 'ArrowLeft': e.preventDefault(); stepBack(); break;
      case 'Home': e.preventDefault(); if (!state.busy && !state.playing) jumpTo(0); break;
      case 'End': e.preventDefault(); if (!state.busy && !state.playing) jumpTo(state.solution.length); break;
      default: return;
    }
  });

  window.addEventListener('resize', () => { if (!state.busy) layoutAll(); });

  // Expose the pure solver for tests / console tinkering.
  window.HanoiSolver = { solveFrom };

  // ---------- Boot ----------
  buildBoard(parseInt(els.diskCount.value, 10));
  render();
})();
