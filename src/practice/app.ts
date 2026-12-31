import { pick, topics, type Question, type Topic } from './questions';

type Mode = 'video' | 'audio' | 'none';
const find = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const steps = ['setup', 'ask', 'review'] as const;
const usedKey = 'gradmove-practice-used';

let stream: MediaStream | undefined;
let recorder: MediaRecorder | undefined;
let clip: string | undefined;
let ticking = 0;
let awake: { release(): Promise<void> } | undefined;
/** Goes up each time the visitor moves on, so a slow camera or recording can tell it's no longer wanted. */
let turn = 0;
let queue: Question[] = [];
let at = 0;
let mode: Mode = 'video';
let answerStarted = 0;
let speaking = 0;
/** Set while the browser is asking to use the camera. Calling it puts the buttons back. */
let stopWaiting: (() => void) | undefined;

// Pressing Enter in a box shouldn't reload the page.
find('.vp-form').addEventListener('submit', (e) => e.preventDefault());

const value = (name: string) => find<HTMLSelectElement>(`[data-set="${name}"]`).value;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const spoken = (s: number) => (s % 60 === 0 ? (s === 60 ? '1 minute' : `${s / 60} minutes`) : s > 60 ? `${Math.floor(s / 60)} minute ${s % 60} seconds` : s === 1 ? '1 second' : `${s} seconds`);

function announce(message: string) {
  const live = find('[data-announce]');
  clearTimeout(speaking);
  live.textContent = '';
  speaking = window.setTimeout(() => { live.textContent = message; }, 50);
}

function go(step: (typeof steps)[number]) {
  for (const s of steps) find(`[data-step="${s}"]`).hidden = s !== step;
  // Otherwise a screen reader could still find “Recording” here after it has stopped.
  clearTimeout(speaking);
  find('[data-announce]').textContent = '';
  find('[data-practice]').scrollIntoView({ block: 'start' });
}

// ---------- Camera ----------

function release() {
  clearInterval(ticking);
  if (recorder && recorder.state !== 'inactive') {
    recorder.ondataavailable = recorder.onstop = null;
    recorder.stop();
  }
  recorder = undefined;
  stream?.getTracks().forEach((t) => { t.onended = null; t.stop(); });
  stream = undefined;
  find<HTMLVideoElement>('[data-live]').srcObject = null;
  void awake?.release().catch(() => {});
  awake = undefined;
}
function dropClip() {
  const player = find<HTMLVideoElement>('[data-player]');
  player.pause();
  player.removeAttribute('src');
  player.load();
  if (clip) URL.revokeObjectURL(clip);
  clip = undefined;
}

const fileType = () => ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
const soundType = () => ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported(t));

function cameraProblem(e: unknown): string {
  const name = (e as Error)?.name;
  const what = mode === 'audio' ? 'microphone' : 'camera or microphone';
  if (name === 'NotAllowedError' || name === 'SecurityError') return `Your browser blocked the ${what}. To allow it, open the settings beside the web address, then start again. You can also practise without recording.`;
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return `We couldn’t find a ${what}. Connect one and start again, or choose another way to practise.`;
  if (name === 'NotReadableError' || name === 'AbortError') return `Another app may be using your ${what}. Close it and start again, or practise without recording.`;
  return `This browser can’t record here. If you opened this page inside another app, open it in Chrome or Safari. You can also practise without recording.`;
}

async function openCamera(mine: number): Promise<boolean> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') throw new Error('unsupported');
  const got = await navigator.mediaDevices.getUserMedia({ audio: true, video: mode === 'video' ? { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } : false });
  if (mine !== turn) { got.getTracks().forEach((t) => t.stop()); return false; }
  stream = got;
  return true;
}

// ---------- One question ----------

/** Says what went wrong, where the visitor can see it. */
function problem(message: string) {
  go('setup');
  const error = find('[data-error]');
  error.textContent = message;
  error.focus({ preventScroll: true });
  error.scrollIntoView({ block: 'center', behavior: 'instant' });
}

/** Counts down to a fixed moment, so a slow or hidden tab can't stretch the time. */
function countdown(seconds: number, warnings: number[], done: () => void) {
  clearInterval(ticking);
  const end = performance.now() + seconds * 1000;
  const time = find('[data-time]'), bar = find('[data-bar]');
  let last = seconds + 1;
  const tick = () => {
    const exact = Math.max(0, (end - performance.now()) / 1000);
    const left = Math.ceil(exact);
    bar.style.transform = `scaleX(${exact / seconds})`;
    if (left !== last) {
      time.textContent = clock(left);
      for (const w of warnings) if (left <= w && last > w && left > 0 && w < seconds) announce(`${spoken(w)} left.`);
      find('[data-clock]').classList.toggle('low', left <= 10);
      last = left;
    }
    if (exact <= 0) { clearInterval(ticking); done(); }
  };
  tick();
  ticking = window.setInterval(tick, 100);
}

async function start(next: Question[]) {
  release();
  dropClip();
  const mine = ++turn;
  queue = next;
  at = 0;
  await begin(mine);
}

async function begin(mine: number) {
  const error = find('[data-error]');
  error.textContent = '';
  mode = find<HTMLInputElement>('[name="mode"]:checked').value as Mode;
  if (mode !== 'none' && !stream) {
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-start], [data-again], [data-next], [data-new]')];
    const wait = find('[data-waiting]');
    const skip = find('[data-skip]');
    const done = () => {
      clearTimeout(hint);
      wait.textContent = '';
      skip.hidden = true;
      buttons.forEach((b) => { b.disabled = false; });
      stopWaiting = undefined;
    };
    // Someone may not notice the browser asking, so say what we're waiting for.
    const hint = window.setTimeout(() => { wait.textContent = `Your browser is asking to use your ${mode === 'audio' ? 'microphone' : 'camera and microphone'}. Choose “Allow” to carry on.`; skip.hidden = false; }, 1200);
    stopWaiting = done;
    buttons.forEach((b) => { b.disabled = true; });
    try {
      if (!(await openCamera(mine))) return;
    } catch (e) {
      if (mine !== turn) return;
      release();
      done();
      problem(cameraProblem(e));
      return;
    } finally {
      // The visitor may have moved on, and a newer wait may own the buttons now.
      if (stopWaiting === done) done();
    }
  }
  prepare(mine);
}

function prepare(mine: number) {
  const q = queue[at];
  const seconds = Number(value('prepare'));
  remember(q.text);
  go('ask');
  find('[data-place]').textContent = queue.length > 1 ? `Question ${at + 1} of ${queue.length}` : topics[q.topic];
  const title = find('[data-question]');
  title.textContent = q.text;
  find('[data-phase]').textContent = 'Think';
  find('[data-stage]').dataset.stage = 'think';
  find('[data-stage]').dataset.mode = mode;
  const live = find<HTMLVideoElement>('[data-live]');
  live.hidden = mode !== 'video';
  find('[data-nocam]').hidden = mode === 'video';
  find('[data-nocam]').textContent = mode === 'audio' ? 'Sound only. Speak towards your microphone.' : 'Nothing is being recorded. Answer out loud.';
  if (mode === 'video') { live.srcObject = stream!; void live.play().catch(() => {}); }
  stream?.getTracks().forEach((t) => {
    t.onended = () => {
      if (mine !== turn) return;
      ++turn;
      release();
      problem('The camera or microphone stopped. Check it’s still connected, then start again.');
    };
  });
  const lock = (navigator as unknown as { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock;
  if (!awake) void lock?.request('screen').then((w) => { if (mine === turn) awake = w; else void w.release(); }).catch(() => {});
  const move = find<HTMLButtonElement>('[data-move]');
  move.textContent = 'Start my answer now';
  find('[data-cancel]').hidden = false;
  move.onclick = () => answer(mine);
  title.focus({ preventScroll: true });
  announce(`You have ${spoken(seconds)} to think.`);
  countdown(seconds, [10], () => answer(mine));
}

function answer(mine: number) {
  if (mine !== turn) return;
  const seconds = Number(value('answer'));
  find('[data-phase]').textContent = mode === 'none' ? 'Speak' : 'Recording';
  find('[data-stage]').dataset.stage = 'answer';
  announce(mode === 'none' ? `Start speaking. You have ${spoken(seconds)}.` : `Recording. You have ${spoken(seconds)}.`);
  answerStarted = performance.now();
  if (stream) {
    const parts: Blob[] = [];
    const type = mode === 'video' ? fileType() : soundType();
    try {
      recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      recorder.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      recorder.onstop = () => { if (mine === turn) review(mine, new Blob(parts, { type: parts[0]?.type || type })); };
      recorder.start(1000);
    } catch (e) {
      console.error(e);
      ++turn;
      release();
      problem(cameraProblem(e));
      return;
    }
  }
  const move = find<HTMLButtonElement>('[data-move]');
  move.textContent = 'Finish my answer';
  // While someone is speaking there’s one way to end, and it keeps the recording.
  find('[data-cancel]').hidden = true;
  const finish = () => {
    if (mine !== turn) return;
    clearInterval(ticking);
    // Stops a second press or the clock from finishing twice.
    move.onclick = null;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    else review(mine);
  };
  // The same button started the answer, so a double press mustn’t end it.
  move.onclick = () => { if (performance.now() - answerStarted > 1000) finish(); };
  countdown(seconds, [30, 10], finish);
}

function review(mine: number, blob?: Blob) {
  if (mine !== turn) return;
  const q = queue[at];
  const took = Math.max(1, Math.round((performance.now() - answerStarted) / 1000));
  const allowed = Number(value('answer'));
  release();
  dropClip();
  go('review');
  find('[data-asked]').textContent = q.text;
  find('[data-tip]').textContent = q.tip;
  const used = took >= allowed ? `You used the full ${spoken(allowed)}.` : `You ${mode === 'none' ? 'used' : 'spoke for'} ${spoken(took)} of ${spoken(allowed)}.`;
  find('[data-took]').textContent = took < allowed / 2 ? `${used} There was room for an example.` : used;
  const player = find<HTMLVideoElement>('[data-player]');
  const saved = Boolean(blob?.size);
  find('[data-watch]').hidden = !saved;
  find('[data-unsaved]').hidden = saved || !blob;
  if (blob && saved) {
    clip = URL.createObjectURL(blob);
    player.src = clip;
    player.classList.toggle('sound', mode === 'audio');
    // Some browsers don't write the length into a recording. Jumping past the end makes them work it out.
    player.onloadedmetadata = () => {
      if (player.duration !== Infinity) return;
      player.ontimeupdate = () => { player.ontimeupdate = null; player.currentTime = 0; };
      player.currentTime = 1e7;
    };
    const link = find<HTMLAnchorElement>('[data-save]');
    link.href = clip;
    link.download = `practice-answer-${at + 1}.${blob.type.includes('mp4') ? (mode === 'audio' ? 'm4a' : 'mp4') : 'webm'}`;
  }
  find('[data-check-title]').textContent = mode === 'video' ? 'Watch it once, then tick what’s true' : mode === 'audio' ? 'Listen once, then tick what’s true' : 'Tick what’s true';
  document.querySelectorAll<HTMLElement>('[data-camera-only]').forEach((e) => { e.hidden = mode !== 'video'; });
  document.querySelectorAll<HTMLInputElement>('[data-check] input').forEach((i) => { i.checked = false; });
  const more = at + 1 < queue.length;
  const next = find<HTMLButtonElement>('[data-next]');
  next.hidden = !more;
  next.textContent = `Next question, ${at + 2} of ${queue.length}`;
  const fresh = find('[data-new]');
  fresh.className = more ? 'vp-quiet' : 'button';
  find('[data-review-title]').focus({ preventScroll: true });
}

// ---------- Choosing ----------

/** Remembers what's been asked on this device, so someone who comes back gets new questions. */
function recent(): string[] {
  try { const r = JSON.parse(localStorage.getItem(usedKey) ?? '[]'); return Array.isArray(r) ? r : []; } catch { return []; }
}
function remember(text: string) {
  try { localStorage.setItem(usedKey, JSON.stringify([text, ...recent().filter((t) => t !== text)].slice(0, 40))); } catch { /* storage blocked */ }
}
const draw = (count: number) => pick(count, value('topic') as Topic | 'any', recent());

find('[data-start]').addEventListener('click', () => { void start(draw(Number(value('count')))); });
find('[data-again]').addEventListener('click', () => { dropClip(); void begin(++turn); });
find('[data-next]').addEventListener('click', () => { dropClip(); at++; void begin(++turn); });
find('[data-new]').addEventListener('click', () => { void start(draw(1)); });
function stop() {
  ++turn;
  stopWaiting?.();
  release();
  dropClip();
  go('setup');
  find('[data-start]').focus({ preventScroll: true });
}
document.querySelectorAll('[data-stop]').forEach((b) => b.addEventListener('click', stop));
// Someone who changes their mind while the browser is asking gets their buttons back, and a late “Allow” is ignored.
try { localStorage.setItem('gm-check', '1'); localStorage.removeItem('gm-check'); } catch { find('[data-remembers]').textContent = 'This browser won’t remember which questions you’ve had, so one may come up again.'; }
document.querySelectorAll('[name="mode"]').forEach((r) => r.addEventListener('change', () => { if (stopWaiting) { ++turn; stopWaiting(); } }));
find('[data-skip]').addEventListener('click', () => {
  stopWaiting?.();
  find<HTMLInputElement>('[name="mode"][value="none"]').checked = true;
  void begin(++turn);
});
window.addEventListener('pagehide', () => { ++turn; release(); });
window.addEventListener('pageshow', (e) => { if (e.persisted) stop(); });
find<HTMLButtonElement>('[data-start]').disabled = false;
