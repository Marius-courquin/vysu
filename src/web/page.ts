// The web verbs a flow is written in — go / click / fill / shot / check — and what a capture records
// about the page: which API it talked to, which language it is in.
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { config } from '../core/ctx.ts';
import { die, VysuError } from '../core/errors.ts';
import { i18nAim, langCheck } from '../core/i18n.ts';
import { lockTake, resourceOf } from '../core/hold.ts';
import { metaWrite, repoBranch, repoSha } from '../core/meta.ts';
import { ev, evTouch, typingHuman } from '../core/rec.ts';
import { sleep } from '../core/text.ts';
import { js as paceJs } from '../img/pace.ts';
import { tool } from '../img/tools.ts';
import { ab, bboxes, bcmd, brun, evalValue, lastLine, sessionOf } from './ab.ts';
import { boxOfJs, chromeJs, EXPAND_JS, idleJs, langReadJs, RESTORE_JS, WARM_JS } from './js.ts';
import { CLICK_MARK, clickWords, exactRef, markTextJs, nearNames, refsOf } from './match.ts';
import { shellWords, StepSyntax } from './words.ts';

// Which API the page actually talked to. The state file only knows about a dev server vysu started
// itself, and one launched by hand outside vysu makes it lie: the session's own requests do not.
// The last request, not the first: with --baseline-url the baseline origin is captured first, and
// the page under test — the one the meta is about — is always the one captured last.
export async function webApi(persona: string): Promise<string> {
  const pattern = config().get('API_PATTERN');
  const r = await ab(persona, ['network', 'requests'], { stderr: 'drop' });
  let host = '';
  const re = new RegExp(`https?://([^/ ]+)${pattern}`, 'g');
  for (const m of r.stdout.matchAll(re)) host = m[1]!;
  if (!host) {
    try {
      return readFileSync(join(config().state, 'web.api'), 'utf8').replace(/\n+$/, '');
    } catch {
      return 'unknown';
    }
  }
  // `host=label` pairs: what a report calls that API, rather than the host an agent has to decode.
  for (const pair of config().get('API_HOSTS').split(/\s+/).filter(Boolean)) {
    const eq = pair.indexOf('=');
    if ((eq < 0 ? pair : pair.slice(0, eq)) === host) return eq < 0 ? pair : pair.slice(eq + 1);
  }
  return host;
}

// Read once per flow: only `click t:<key>` needs it.
let webLang = '';
export async function webLangInit(persona: string): Promise<void> {
  if (webLang) return;
  const js = langReadJs();
  if (js) webLang = evalValue((await ab(persona, ['eval', js], { stderr: 'drop' })).stdout);
  webLang ||= config().get('LANG');
}

// What a page needs before it can be captured, spent on a navigation only: a viewport change starts
// none, it just has to be given time to repaint (bsettle). The cap on networkidle is what makes it
// usable at all — a page that never goes quiet (an open stream, a poll) would otherwise hold the
// batch for 60 s, and agent-browser calls the wait a success either way, so --bail stays safe.
export const bsettle = (): void => bcmd('wait', '300');
// What the page under review must not show. Queued once per page: a hidden badge and an injected
// stylesheet survive a viewport change, only a navigation wipes them — so also queued for a scheme
// that opens nothing, which is the `vysu shots` of a page already on screen.
export const bchrome = (freeze: boolean): void => bcmd('eval', chromeJs(freeze));
// Around a --full capture, and around that one only: the boxes of an --ignore selector are measured
// after the expansion (the page they are cut out of is the expanded one) and the restore is queued
// right after the screenshot, so a viewport change never starts from a layout vysu itself stretched.
export function bexpand(): void {
  bcmd('eval', EXPAND_JS);
  bsettle();
}
export const bunexpand = (): void => bcmd('eval', RESTORE_JS);
// After the expansion — the document the warm-up walks is the one about to be captured — and before
// the --ignore boxes, which are then measured from the top the capture starts at.
export function bwarm(): void {
  bcmd('eval', WARM_JS);
  bsettle();
}
// Everything a fresh page needs before it can be captured.
export function bopen(url: string, lang: string, freeze: boolean): void {
  bcmd('open', url);
  // The language key is read at boot only: the page has to come back for the language to apply.
  const key = config().get('LANG_STORAGE_KEY');
  if (lang && key) {
    bcmd('eval', `localStorage.setItem('${key}', '${lang}')`);
    bcmd('reload');
  }
  bcmd('wait', '--load', 'networkidle', '--timeout', '2500');
  bsettle();
  bchrome(freeze);
}

// A batch whose failure is a step that failed, not the end of vysu: what agent-browser said is
// printed, and the step says so.
async function brunStep(persona: string): Promise<boolean> {
  const json = await brun(persona);
  try {
    bboxes(json);
    return true;
  } catch (e) {
    if (!(e instanceof VysuError)) throw e;
    process.stderr.write(`vysu: ${e.message}\n`);
    return false;
  }
}

// A navigation settled the way a capture needs it, devtools badges hidden. --reload: the page loaded
// again once there, for a single-page app that reads its route at boot only — a url that differs by
// its #hash alone is a navigation inside the same document, which such an app never notices.
export async function webGo(persona: string, url: string, reload = false): Promise<boolean> {
  bcmd('open', url);
  if (reload) bcmd('reload');
  bcmd('wait', '--load', 'networkidle', '--timeout', '2500');
  bsettle();
  bchrome(false);
  return brunStep(persona);
}

// Only when a recording is in flight, and never fatal: a box that cannot be found costs the step its
// target in events.json, not the step.
export async function webBoxOf(persona: string, label: string, field: boolean): Promise<string> {
  const r = await ab(persona, ['eval', boxOfJs(label, field)], { stderr: 'drop' });
  return evalValue(r.stdout);
}

// By button name, then by link name, then by the name of any other control — a switch, a checkbox,
// a radio, a tab, a menu item, an option — then by visible text, each matched whole (web/match.ts): the same label is a button on one
// screen and a link on the next, and a flow names what it sees rather than how it is marked up. The
// controls come before the text because a toggle's text is often a sibling of it (Vuestic, Vuetify,
// most design systems): clicking the words toggles nothing, while the control found by the name
// the words give it does, even when the input itself is drawn invisible under a styled track.
// A lookup is one snapshot of the page's controls (and one eval for the text tier). A step that finds nothing says why and hands its failure back, rather than
// ending the command itself: the runner is then the one that names the step number, and a recording
// is stopped instead of left running.
export const CLICK_ROLES = ['button', 'link', 'switch', 'checkbox', 'radio', 'tab', 'menuitem', 'option'];

// `click "css:<selector>"` and `click @e12`: the element itself, for a control whose name is not the
// text beside it. Anything else is a label.
export function clickTarget(label: string): string {
  if (label.startsWith('css:')) return label.slice(4).trim();
  return /^@e[0-9]+$/.test(label) ? label : '';
}

export async function webClick(persona: string, label: string, partial = false): Promise<boolean> {
  const direct = clickTarget(label);
  if (direct) {
    evTouch();
    const r = await ab(persona, ['click', direct], { stderr: 'capture' });
    if (r.code !== 0) {
      process.stderr.write(`vysu: no element « ${direct} » to click in ${sessionOf(persona)}${r.stderr ? `: ${lastLine(r.stderr)}` : ''}\n`);
      return false;
    }
    return (await ab(persona, ['wait', '300'])).code === 0;
  }
  if (partial) return webClickPartial(persona, label);
  // The page's own accessible names, read once: a control is then clicked by its ref, and a miss can
  // say what the page does call its controls.
  const refs = refsOf((await ab(persona, ['snapshot', '-i', '--json'], { stderr: 'drop' })).stdout);
  const hit = exactRef(refs, label, CLICK_ROLES);
  let target = hit ? `@${hit.ref}` : '';
  if (!target && Number(evalValue((await ab(persona, ['eval', markTextJs(label)], { stderr: 'drop' })).stdout)) > 0) target = `[${CLICK_MARK}]`;
  if (!target) {
    const near = nearNames(refs, label, CLICK_ROLES);
    const hint = near.length ? `did you mean ${near.map((n) => `« ${n} »`).join(', ')}? ` : '';
    process.stderr.write(
      `vysu: nothing named exactly « ${label} » in ${sessionOf(persona)}, nothing clicked (${hint}vysu ${persona} snapshot -i -c; a part of a name: click "${label}" --partial; a control named otherwise: click "css:<selector>" or click @e<N>)\n`,
    );
    return false;
  }
  if (ev.rows) ev.target = await boxOf(persona, target);
  evTouch();
  const r = await ab(persona, ['click', target], { stderr: 'capture' });
  if (r.code !== 0) {
    process.stderr.write(`vysu: « ${label} » found but not clicked in ${sessionOf(persona)}${r.stderr ? `: ${lastLine(r.stderr)}` : ''}\n`);
    return false;
  }
  return (await ab(persona, ['wait', '300'])).code === 0;
}

// Where a click is about to land, « x y w h » in CSS pixels, or '' (a target lost, not a step).
async function boxOf(persona: string, target: string): Promise<string> {
  try {
    const d = (JSON.parse(lastLine((await ab(persona, ['get', 'box', target, '--json'], { stderr: 'drop' })).stdout)) as { data?: Record<string, number> }).data ?? {};
    const b = [d.x, d.y, d.width, d.height];
    return b.every((n) => typeof n === 'number') ? b.map((n) => Math.round(n!)).join(' ') : '';
  } catch {
    return '';
  }
}

// `--partial`: the first control whose name holds the label, by role, then the first text that does —
// agent-browser's own reading (a case-insensitive substring), and what every click was until 0.9.3.
async function webClickPartial(persona: string, label: string): Promise<boolean> {
  if (ev.rows) ev.target = await webBoxOf(persona, label, false);
  evTouch();
  const tries = [...CLICK_ROLES.map((role) => ['find', 'role', role, 'click', '--name', label]), ['find', 'text', label, 'click']];
  let done = false;
  for (const t of tries) {
    if ((await ab(persona, t, { stderr: 'drop' })).code === 0) {
      done = true;
      break;
    }
  }
  if (!done) {
    process.stderr.write(
      `vysu: nothing labelled « ${label} » in ${sessionOf(persona)} (vysu ${persona} snapshot -i -c; a control named otherwise: click "css:<selector>" or click @e<N>)\n`,
    );
    return false;
  }
  return (await ab(persona, ['wait', '300'])).code === 0;
}

// `wait idle [<s>]`: see idleJs. The same step as on mobile, and the same verdict: past its cap it
// fails, saying what it saw.
export async function webWaitIdle(persona: string, s: string, print: (s: string) => void): Promise<boolean> {
  const cap = Number(s);
  if (!(cap > 0)) {
    process.stderr.write(`vysu: wait idle takes seconds, not « ${s} »\n`);
    return false;
  }
  const r = await ab(persona, ['eval', idleJs(cap)], { stderr: 'capture' });
  const [state = '', secs = '?', n = '?'] = evalValue(r.stdout).split(' ');
  if (state === 'idle') {
    print(`idle after ${secs}s (${n} request(s))\n`);
    return true;
  }
  process.stderr.write(`vysu: ${state === 'busy' ? `still loading after ${secs}s (${n} request(s))` : `wait idle: ${lastLine(r.stderr) || 'no answer'}`}\n`);
  return false;
}

// By <label>, then by placeholder (a search box carries no label).
export async function webFill(persona: string, label: string, value: string): Promise<boolean> {
  if (ev.rows) ev.target = await webBoxOf(persona, label, true);
  // While a take records, the field is emptied (which focuses it), then typed into from the page
  // itself at a person's pace: one input event a key, as a keyboard would send them (img/pace.ts).
  evTouch();
  if (value && typingHuman()) {
    const script = Buffer.from(`${paceJs(value)}\n`).toString('base64');
    const emptied =
      (await ab(persona, ['find', 'label', label, 'fill', ''], { stderr: 'drop' })).code === 0 ||
      (await ab(persona, ['find', 'placeholder', label, 'fill', ''], { stderr: 'drop' })).code === 0;
    if (emptied && (await ab(persona, ['eval', '-b', script], { stderr: 'drop' })).stdout.includes('typed')) return true;
  }
  for (const how of ['label', 'placeholder']) {
    if ((await ab(persona, ['find', how, label, 'fill', value], { stderr: 'drop' })).code === 0) return true;
  }
  process.stderr.write(`vysu: no field labelled « ${label} » (vysu ${persona} snapshot -i -c)\n`);
  return false;
}

// The page as it stands, into the shots folder: « <label> [--full] [--no-expand] | --selector <css|@ref> ».
// '' when the step failed (said on stderr): an element that is not there fails a step, not the flow.
export async function webShot(persona: string, shots: string, rest: string): Promise<string> {
  if (!shots) die(`vysu: « shot ${rest} » needs --shots <name> (or a recording name)`);
  const parts = words(rest.trim());
  if (parts === null) return '';
  const label = parts[0] ?? '';
  if (!label) die('vysu: « shot » needs a label');
  let full = false;
  let expand = true;
  let selector = '';
  for (let i = 1; i < parts.length; i++) {
    const word = parts[i]!;
    if (word === '--full') full = true;
    else if (word === '--no-expand') expand = false;
    else if (word === '--selector' && parts[i + 1]) selector = parts[++i]!;
    else die(`vysu: « shot ${label} » takes --full / --no-expand / --selector <css|@ref>, not ${word}`);
  }
  if (selector && full) die(`vysu: « shot ${label} »: --selector is one element, --full the whole page — not both`);
  if (!full) expand = false;
  const dir = join(config().shots, shots);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `web-${label}.png`);
  if (selector) return (await webShotElement(persona, selector, file)) ? file : '';
  // Same three beats as a --full capture in `vysu shots`, one call each: a flow runs outside the batch.
  if (expand) {
    await ab(persona, ['eval', EXPAND_JS]);
    await ab(persona, ['wait', '300']);
  }
  await ab(persona, ['screenshot', ...(full ? ['--full'] : []), file]);
  if (expand) await ab(persona, ['eval', RESTORE_JS]);
  return file;
}

// One element, whatever scrolls it. agent-browser's own `screenshot <selector>` clips the page at the
// element's box without scrolling the container that holds it: an element below the fold of an inner
// scroller (an app shell whose document never scrolls) came out as a blank rectangle of the right
// size. Here it is scrolled into view through every scrolling ancestor, measured in the viewport,
// and cut out of a viewport capture: the clip and the picture are read in the same place.
async function webShotElement(persona: string, selector: string, file: string): Promise<boolean> {
  const scrolled = await ab(persona, ['scrollintoview', selector], { stderr: 'capture' });
  if (scrolled.code !== 0) {
    process.stderr.write(`vysu: no element « ${selector} » in ${sessionOf(persona)}${scrolled.stderr ? `: ${lastLine(scrolled.stderr)}` : ''}\n`);
    return false;
  }
  await ab(persona, ['wait', '300']);
  let b: Record<string, number> = {};
  try {
    b = (JSON.parse(lastLine((await ab(persona, ['get', 'box', selector, '--json'], { stderr: 'drop' })).stdout)) as { data?: Record<string, number> }).data ?? {};
  } catch {
    b = {};
  }
  if (!(b.width! > 0 && b.height! > 0)) {
    process.stderr.write(`vysu: « ${selector} » has no box on screen (hidden, or empty)\n`);
    return false;
  }
  // A capture is in device pixels, a box in CSS pixels.
  const dpr = Number(evalValue((await ab(persona, ['eval', 'devicePixelRatio'], { stderr: 'drop' })).stdout)) || 1;
  if ((await ab(persona, ['screenshot', file])).code !== 0) return false;
  const px = (n: number): number => Math.round(n * dpr);
  const cut = await tool('mark', [file, '--out', file, '--crop', `${px(b.x!)},${px(b.y!)},${px(b.width!)},${px(b.height!)}`, '--pad', '0']);
  if (cut.code !== 0) {
    process.stderr.write(cut.stderr || `vysu: could not crop ${file}\n`);
    return false;
  }
  return true;
}

// A variable a step names (`fill "E-mail" "$VYSU_X"`), from what a flow has always seen: the
// config, the files it sources, the environment.
const stepVar = (name: string): string => config().values.get(name) ?? config().fileVars.get(name) ?? process.env[name] ?? '';

function words(step: string): string[] | null {
  try {
    return shellWords(step, stepVar);
  } catch (e) {
    if (!(e instanceof StepSyntax)) throw e;
    process.stderr.write(`vysu: « ${step} »: ${e.message}\n`);
    return null;
  }
}

// One line of a web flow / a recording: vysu's own verbs, then anything agent-browser accepts.
//   go <url> [--reload] · click "<label>" [--partial] · click t:<i18n.key> · click "css:<selector>" · click @e<N>
//   · fill "<label>" "<value>" · press <key> · wait idle [<s>] · sleep <s> · shot <label> [--full]
//   · check · viewport WxH   (`tap` reads as `click`, as on mobile)
// True when the step held; what failed has been said on stderr.
export async function webStep(persona: string, shots: string, step: string, print: (s: string) => void): Promise<boolean> {
  const after = (prefix: string): string => step.slice(prefix.length);
  if (step === '' || step.startsWith('#')) return true;
  if (step.startsWith('sleep ')) {
    const s = Number(after('sleep '));
    if (!(s >= 0)) {
      process.stderr.write(`vysu: sleep takes seconds, not « ${after('sleep ')} »\n`);
      return false;
    }
    await sleep(s * 1000);
    return true;
  }
  if (step.startsWith('go ')) {
    const w = after('go ').trim().split(/\s+/);
    const reload = w.at(-1) === '--reload';
    if (reload) w.pop();
    if (w.length !== 1) {
      process.stderr.write(`vysu: go takes one url, and --reload (got « ${after('go ')} »)\n`);
      return false;
    }
    return webGo(persona, w[0]!, reload);
  }
  if (step === 'wait idle' || step.startsWith('wait idle ')) return webWaitIdle(persona, step.slice('wait idle'.length).trim() || '10', print);
  // agent-browser's `wait <n>` counts milliseconds and reads anything else as a selector to wait
  // for: « wait 0.5 » and « wait 2.5 », meant as seconds, each sat out its 25 s timeout, ten steps and
  // 274 s for a flow that takes 32 s.
  const bare = /^wait (\S+)$/.exec(step)?.[1] ?? '';
  if (bare && Number.isFinite(Number(bare)) && (!Number.isInteger(Number(bare)) || Number(bare) < 50)) {
    process.stderr.write(`vysu: « ${step} »: wait counts milliseconds — sleep ${bare} for seconds, wait idle for a page that has gone quiet\n`);
    return false;
  }
  if (step.startsWith('viewport ')) {
    const wh = after('viewport ');
    const x = wh.lastIndexOf('x');
    const w = x < 0 ? wh : wh.slice(0, x);
    const h = wh.indexOf('x') < 0 ? wh : wh.slice(wh.indexOf('x') + 1);
    return (await ab(persona, ['set', 'viewport', w, h])).code === 0;
  }
  // By i18n key: the flow survives a wording change, and reads the same in every language.
  if (/^(click|tap) ["']?t:/.test(step)) {
    let key = step.slice(step.indexOf(' ') + 1);
    const partial = / --partial$/.test(key);
    key = key.replace(/ --partial$/, '').replace(/^["']/, '').replace(/["']$/, '').replace(/^t:/, '');
    await webLangInit(persona);
    const aim = i18nAim(webLang, key);
    ev.label = aim.label;
    return webClick(persona, ev.label, partial || aim.partial);
  }
  if (step.startsWith('click ') || step.startsWith('tap ')) {
    const w = words(step.slice(step.indexOf(' ') + 1));
    if (w === null) return false;
    const { label, partial } = clickWords(w);
    return webClick(persona, label, partial);
  }
  if (step.startsWith('fill ')) {
    const w = words(after('fill '));
    return w !== null && webFill(persona, w[0] ?? '', w[1] ?? '');
  }
  if (step.startsWith('press ')) return (await ab(persona, ['press', after('press ')])).code === 0;
  if (step.startsWith('shot ')) {
    const file = await webShot(persona, shots, after('shot '));
    if (file) print(`${file}\n`);
    return file !== '';
  }
  if (step === 'check') {
    if (!shots) die('vysu: « check » needs --shots <name> (or a recording name)');
    const dir = join(config().shots, shots);
    mkdirSync(dir, { recursive: true });
    const out = await check(persona, '');
    print(out);
    appendFileSync(join(dir, 'check.txt'), out);
    return true;
  }
  const w = words(step);
  if (w === null) return false;
  const r = await ab(persona, w);
  if (r.stdout) print(`${lastLine(r.stdout)}\n`);
  return r.code === 0;
}

// What a web flow or a recording was taken against, in the file `vysu report` already reads.
export async function webMeta(dir: string, persona: string, extra: Record<string, string>): Promise<void> {
  const repo = config().webRepo;
  await metaWrite(dir, {
    kind: 'web',
    persona,
    lang: webLang || config().get('LANG'),
    web_sha: repoSha(repo),
    web_branch: repoBranch(repo),
    api: await webApi(persona),
    ...extra,
  });
}

// JS errors and failed API requests of the session, one block of text (what `vysu check` prints and
// check.txt holds), then both lists cleared: each check covers what happened since the previous one.
export async function check(persona: string, save: string): Promise<string> {
  await lockTake(resourceOf(persona));
  const pattern = new RegExp(config().get('API_PATTERN'));
  const lines = ['## JS errors'];
  // The same error is thrown once per render: --json carries the message the plain output drops,
  // and one line per distinct message is all an agent can act on.
  const errs = await ab(persona, ['errors', '--json'], { stderr: 'drop' });
  const seen = new Map<string, number>();
  try {
    const d = JSON.parse(errs.stdout) as { data?: { errors?: Array<{ text?: string }> } };
    for (const e of d?.data?.errors ?? []) {
      const text = (e.text ?? '').trim() || '(empty)';
      seen.set(text, (seen.get(text) ?? 0) + 1);
    }
  } catch {
    // no answer: no error to list
  }
  for (const [text, n] of seen) lines.push(n === 1 ? text : `${text} (x${n})`);
  if (!seen.size) lines.push('(none)');
  lines.push('## failed API requests');
  const reqs = await ab(persona, ['network', 'requests'], { stderr: 'drop' });
  const failed = reqs.stdout
    .split('\n')
    .filter((l) => pattern.test(l) && !/ (2[0-9]{2}|304)$/.test(l) && !/^\[[0-9A-F]{32}\] OPTIONS/.test(l));
  lines.push(...(failed.length ? failed : ['(none)']));
  const out = `${lines.join('\n').replace(/\n+$/, '')}\n`;
  // --save: the shots folder keeps it, so `vysu report` can say « clean » without a second call.
  if (save) {
    const dir = join(config().shots, save);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'check.txt'), out);
  }
  await ab(persona, ['network', 'requests', '--clear'], { stderr: 'drop' });
  await ab(persona, ['console', '--clear'], { stderr: 'drop' });
  return out;
}

// The web app's language, set where the app reads it, and the page brought back for it to apply.
export async function setLang(persona: string, lang: string): Promise<void> {
  const key = config().get('LANG_STORAGE_KEY');
  if (!key) die('vysu lang: this project stores no language (VYSU_LANG_STORAGE_KEY is empty)');
  langCheck(lang);
  bcmd('eval', `localStorage.setItem('${key}', '${lang}')`);
  bcmd('reload');
  bcmd('wait', '--load', 'networkidle', '--timeout', '2500');
  bboxes(await brun(persona));
}
