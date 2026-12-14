// take — a vysu recording read back as data.
//
// `events` turns the raw step rows vysu appends while it records into the take's `events.json`: each
// step in clip seconds, with where it landed (version 1, documented in the visual-check skill).
//
//   take events --dir <take> --rows <rows.tsv> --clip ios.mp4 --kind mobile --platform ios \
//               --t-stop 1758480131.412 [--scale 3] [--viewport 1440x900]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { run } from '../core/proc.ts';
import { pyRound } from '../core/py.ts';
import { parseArgs, type ParserSpec } from './args.ts';
import { float, pyFixed, pyFloat, pyG, pyJson, pyRoundTo, pySigned, pySplit, pySplitlines, pyStrip, pyStrRepr, shlexSplit } from './fmt.ts';
import type { Io } from './tools.ts';

export class TakeError extends Error {}

export interface Probe {
  fps: number;
  duration: number;
  width: number;
  height: number;
}

// fps, duration and pixel size of the clip — everything the header cannot guess.
export async function probe(path: string): Promise<Probe> {
  const r = await run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate,width,height:format=duration', '-of', 'json', path]);
  if (r.code !== 0) {
    const last = pySplitlines(pyStrip(r.stderr)).slice(-1);
    throw new TakeError(`take: ffprobe failed on ${path}: ${last.length ? `[${last.map(pyStrRepr).join(', ')}]` : ''}`);
  }
  const d = (JSON.parse(r.stdout || '{}') || {}) as { streams?: Array<Record<string, unknown>>; format?: Record<string, unknown> };
  const stream = (d.streams ?? [{}])[0] ?? {};
  const rate = String(stream.r_frame_rate || '30/1');
  const slash = rate.indexOf('/');
  const [numer, den] = slash >= 0 ? [rate.slice(0, slash), rate.slice(slash + 1)] : [rate, ''];
  const fps = pyFloat(numer)! / pyFloat(den || '1')!;
  const duration = pyFloat(String((d.format ?? {}).duration || 0)) ?? 0;
  return { fps: Number(pyFixed(fps, 3)), duration: Number(pyFixed(duration, 3)), width: Math.trunc(Number(stream.width || 0)), height: Math.trunc(Number(stream.height || 0)) };
}

interface Step {
  verb: string;
  label: string;
  extra: Record<string, unknown>;
}

// One flow line → its normalized verb, and the label it acted on.
export function parseStep(line: string, kind: string, platform: string, override: string): Step {
  let words: string[];
  try {
    words = shlexSplit(line);
  } catch {
    words = pySplit(line);
  }
  const head = (words[0] ?? '').toLowerCase();
  const first = words[1] ?? '';
  const label = override || '';
  const extra: Record<string, unknown> = {};
  if (head === 'sleep') return { verb: 'sleep', label: '', extra };
  if (head === 'tap' || head === 'click' || head === 'longpress') return { verb: 'tap', label: label || first, extra };
  if (head === 'press') {
    // `press <key>` on the web is a keystroke; on a device it is a tap, by selector or by point.
    if (kind === 'web') return { verb: 'key', label: label || first, extra };
    return { verb: 'tap', label: label || (/^-?[\p{Nd}.]+$/u.test(first) ? '' : first), extra };
  }
  if (head === 'fill') return { verb: 'fill', label: label || first, extra };
  if (head === 'go') return { verb: 'go', label: first, extra };
  if (head === 'shot') {
    extra.file = `${kind === 'web' ? 'web' : platform}-${first}.png`;
    return { verb: 'shot', label: first, extra };
  }
  if (head === 'check' || head === 'viewport' || head === 'relaunch') return { verb: head, label: head === 'viewport' ? first : '', extra };
  return { verb: 'other', label, extra };
}

// « x y » from a device press, « x y w h » from a web box. Absent is an answer, not a failure.
function targetOf(raw: string): Record<string, number> | null {
  const nums: number[] = [];
  for (const p of pySplit(raw)) {
    const f = pyFloat(p);
    if (f === null || !Number.isFinite(f)) return null;
    nums.push(pyRound(f));
  }
  if (nums.length === 2) return { x: nums[0]!, y: nums[1]! };
  if (nums.length === 4) return { x: nums[0]!, y: nums[1]!, w: nums[2]!, h: nums[3]! };
  return null;
}

const pad = (n: number, w = 2): string => String(n).padStart(w, '0');

// datetime.fromtimestamp(t).astimezone().isoformat(timespec="milliseconds"): microseconds rounded
// half to even, then cut to milliseconds, with the local offset.
export function isoMillis(t: number): string {
  let sec = Math.trunc(t);
  let us = pyRound((t - sec) * 1e6);
  if (us >= 1e6) {
    us -= 1e6;
    sec += 1;
  } else if (us < 0) {
    us += 1e6;
    sec -= 1;
  }
  const d = new Date(sec * 1000);
  const off = -d.getTimezoneOffset();
  const a = Math.abs(off);
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}` +
    `.${pad(Math.floor(us / 1000), 3)}${off >= 0 ? '+' : '-'}${pad(Math.floor(a / 60))}:${pad(a % 60)}`
  );
}

// Seconds between sending a touch and the touch landing: agent-device's round trip to the device, the
// browser's to its page — by platform, then by kind. Measured against the screen's reactions: 0.15 s
// on an iOS simulator, 0.2 s on an Android emulator. (The bash engine measured 0.55 s on Android: its
// every call started agent-device's CLI between the stamp and the touch, where this one calls the
// library.)
const TOUCH_LATENCY: Record<string, number> = { ios: 0.15, android: 0.2, mobile: 0.15, web: 0.05 };

// A step's seconds in the clip, kept as numbers beside the step that prints them as floats.
export interface Timed {
  start: number;
  end: number;
  at?: number;
}
export interface Row {
  step: Record<string, unknown>;
  t: Timed;
}

// The raw rows a take appended, one step each: « i start end ok target label line at », tab-separated,
// in the clock the take ran on; `t0` is the clip's first frame in that clock.
export function readRows(text: string, t0: number, kind: string, platform: string): Row[] {
  const rows: Row[] = [];
  for (const raw of pySplitlines(text)) {
    if (!pyStrip(raw)) continue;
    const cells = raw.split('\t');
    while (cells.length < 8) cells.push('');
    const [i, start, end, ok, target, override, line, at] = cells as [string, string, string, string, string, string, string, string];
    const { verb, label, extra } = parseStep(line, kind, platform, override);
    const step: Record<string, unknown> = { i: Number(pyStrip(i)), line, verb };
    if (label) step.label = label;
    const t: Timed = { start: pyRoundTo(pyFloat(start)! - t0, 2), end: pyRoundTo(pyFloat(end)! - t0, 2) };
    step.start = float(t.start);
    step.end = float(t.end);
    // When the step touched the screen: the clock it sent its first press at, plus the driver's own
    // round trip before the touch lands. A tap reads the screen first, so its start is not it.
    if (at) {
      t.at = pyRoundTo(pyFloat(at)! - t0 + (TOUCH_LATENCY[platform] ?? TOUCH_LATENCY[kind] ?? 0), 2);
      step.at = float(t.at);
    }
    step.ok = ok !== 'false';
    Object.assign(step, extra);
    const box = targetOf(target);
    if (box) step.target = box;
    rows.push({ step, t });
  }
  return rows;
}

// The clip's clock is anchored on the instant the recorder was asked to stop, but a recorder keeps
// writing for a moment after that (simctl for up to ~2.5 s), so every step can land seconds late in
// the clip. The screen says where the truth is: a touch is followed by the screen reacting. The offset
// that puts a motion onset (motion.txt, the raw take's own timeline) shortly after the most touches is
// the clock's error; it is applied only when it is clear (most touches agree).
const REACTION: [number, number] = [0.02, 0.9];

// The offset, in hundredths of a second within ±4 s, for these touches against that motion report.
export function reactionOffset(motion: string, touches: number[]): number {
  const rate = /(\d+) frames @ ([\d.]+) fps/.exec(motion);
  if (!rate) return 0;
  const fps = pyFloat(rate[2]!) ?? NaN;
  const onsets = [...motion.matchAll(/^f(\d+)[–-]f\d+/gm)].map((m) => Number(m[1]) / fps);
  if (!onsets.length) return 0;
  const agreeing = (offset: number): number =>
    touches.filter((t) => onsets.some((o) => t + offset + REACTION[0] <= o && o <= t + offset + REACTION[1])).length;
  let best = 0;
  let score = agreeing(0);
  for (let k = -400; k <= 400; k++) {
    const candidate = k / 100;
    const s = agreeing(candidate);
    if (s > score || (s === score && Math.abs(candidate) < Math.abs(best))) {
      best = candidate;
      score = s;
    }
  }
  // Clear means: most touches agree, and clearly more than without any shift.
  if (score < Math.max(3, 0.6 * touches.length) || score - agreeing(0) < 2) return 0;
  return best;
}

export function anchorOnReactions(dir: string, rows: Row[]): number {
  const touches = rows.filter((r) => r.step.verb === 'tap' && r.t.at !== undefined).map((r) => r.t.at!);
  const path = join(dir, 'motion.txt');
  if (touches.length < 3 || !existsSync(path)) return 0;
  return reactionOffset(readFileSync(path, 'utf8'), touches);
}

// Every second of every step moved by the clock's error.
export function shiftRows(rows: Row[], offset: number): void {
  for (const r of rows) {
    for (const key of ['start', 'end', 'at'] as const) {
      const v = r.t[key];
      if (v === undefined) continue;
      r.t[key] = pyRoundTo(v + offset, 2);
      r.step[key] = float(r.t[key]!);
    }
  }
}

export interface EventsArgs {
  dir: string;
  rows: string;
  clip: string;
  kind: 'mobile' | 'web';
  platform: string;
  tStop: number;
  scale?: number;
  viewport?: string;
}

// events.json written, and the line that says so.
export async function takeEvents(a: EventsArgs): Promise<string> {
  const { fps, duration, width: pxW, height: pxH } = await probe(join(a.dir, a.clip));
  // The recorder starts asynchronously — simctl, screenrecord and the browser all take an unknown
  // moment to write their first frame — while its end is an instant we hold: the call that stops it
  // has returned. The take is therefore anchored on that end, t0 walking back by the clip's own
  // duration. Steps that ran before the first frame keep the negative seconds that says so.
  const t0 = a.tStop - duration;
  let w: number;
  let h: number;
  let unit: string;
  if (a.viewport) {
    const parts = a.viewport.toLowerCase().split('x').map((v) => {
      const n = /^\s*[+-]?\d+\s*$/.test(v) ? Number(v) : NaN;
      if (Number.isNaN(n)) throw new TakeError(`take: --viewport wants WxH, got ${a.viewport}`);
      return n;
    });
    if (parts.length !== 2) throw new TakeError(`take: --viewport wants WxH, got ${a.viewport}`);
    [w, h] = parts as [number, number];
    unit = 'px';
  } else {
    const scale = a.scale || 1;
    w = pyRound(pxW / scale);
    h = pyRound(pxH / scale);
    unit = 'pt';
  }

  const rows = readRows(readFileSync(a.rows, 'utf8'), t0, a.kind, a.platform);
  const steps = rows.map((r) => r.step);
  const offset = anchorOnReactions(a.dir, rows);
  let said = '';
  if (offset) {
    shiftRows(rows, offset);
    said = `events.json: re-anchored on the screen's own reactions, ${pySigned(offset, 2)} s\n`;
  }

  const events = {
    version: 1,
    kind: a.kind,
    platform: a.platform,
    clip: a.clip,
    fps: float(fps),
    duration: float(duration),
    size: { w, h, unit },
    t0: isoMillis(t0),
    steps,
  };
  writeFileSync(join(a.dir, 'events.json'), pyJson(events, { indent: 1, ascii: false }));
  return `${said}events.json: ${steps.length} step(s) · clip ${a.clip} · ${pyFixed(duration, 1)} s @ ${pyG(fps)} fps · ${w}×${h} ${unit}`;
}

const EVENTS: ParserSpec = {
  prog: 'take events',
  usage: `usage: take events [-h] --dir DIR --rows ROWS --clip CLIP --kind
                   {mobile,web} --platform PLATFORM --t-stop T_STOP
                   [--scale SCALE] [--viewport VIEWPORT]`,
  pos: [],
  opts: {
    '--dir': { kind: 'str', required: true },
    '--rows': { kind: 'str', required: true },
    '--clip': { kind: 'str', required: true },
    '--kind': { kind: 'str', required: true, choices: ['mobile', 'web'] },
    '--platform': { kind: 'str', required: true },
    '--t-stop': { kind: 'float', required: true },
    '--scale': { kind: 'float', def: 0 },
    '--viewport': { kind: 'str', def: '' },
  },
};

export async function main(argv: string[], io: Io): Promise<number> {
  const [command, ...rest] = argv;
  if (command !== 'events') {
    const usage = 'usage: take [-h] {events} ...';
    if (command === '-h' || command === '--help') {
      io.out(`${usage}\n`);
      return 0;
    }
    io.err(
      command === undefined
        ? `${usage}\ntake: error: the following arguments are required: command\n`
        : `${usage}\ntake: error: argument command: invalid choice: ${pyStrRepr(command)} (choose from 'events')\n`,
    );
    return 2;
  }
  const a = parseArgs(EVENTS, rest, io);
  if (typeof a === 'number') return a;
  try {
    io.out(
      `${await takeEvents({
        dir: a.dir as string,
        rows: a.rows as string,
        clip: a.clip as string,
        kind: a.kind as 'mobile' | 'web',
        platform: a.platform as string,
        tStop: a.t_stop as number,
        scale: a.scale as number,
        viewport: a.viewport as string,
      })}\n`,
    );
  } catch (e) {
    if (!(e instanceof TakeError)) throw e;
    io.err(`${e.message}\n`);
    return 1;
  }
  return 0;
}
