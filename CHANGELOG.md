# Changelog

## Unreleased

- The montage is gone: `vysu cut`, `vysu video`, the Remotion toolkit (`remotion/`) and the
  `demo-video` skill, unused since September. `rec` and `mrec` record as before: the clip,
  `motion.txt`, `frames/`, the contact sheet and `events.json`, which `vysu report` still reads.
  `VYSU_THEME` means nothing any more and `vysu init` no longer creates `.vysu/themes/`; a config that
  still sets it works as before. `vysu doctor` and `vysu update` name a skill copy the engine stamped
  and no longer ships (a project's `demo-video`), with the command that removes it.

## 0.17.0 — 2026-12-01

- `VYSU_ANDROID_PORT`: a computer several accounts share gives each one its own range of emulator
  ports, in its `~/.vysu/machine.env`, with `ANDROID_ADB_SERVER_PORT` and `ADB_EMU=0`. One adb server
  served the whole machine and found every account's emulators on 5554-5585: on a shared Mac mini, an
  agent account's vysu saw and aimed at a person's emulator, which its locks knew nothing about. The
  emulator now starts on the first free console port of the range (`-port`); nothing changes without it.
  The Android keys of a settings file (`ANDROID_HOME`, `ANDROID_SDK_ROOT`, `ANDROID_ADB_SERVER_PORT`,
  `ADB_EMU`) now reach adb, the emulator and agent-device: only the commands started through the
  project's environment saw them, so an SDK named in `machine.env` was found but its adb was not.
- `VYSU_ANDROID_GPU`: the emulator's `-gpu` mode, `host` as before. An account with no graphical session
  cannot reach the GPU and its emulator never finished booting; `swiftshader_indirect` boots in 25 s.

## 0.16.0 — 2026-11-26

- `VYSU_METRO_LOG`: the log of a shared Metro vysu did not start, for a workspace that runs its own and
  hands it over through `VYSU_METRO_PORT` (in its `.vysu.env`). vysu read its own log, which that
  Metro never writes: `mlog` found nothing and `mrelaunch` waited three minutes for a bundle built in 8 s.

## 0.15.0 — 2026-11-26

- `.vysu.env`: a folder's own values for whatever runs under it, between the working directory and the
  project, above the project config and below the environment. A worktree whose app is served at an
  address of its own writes `VYSU_ORIGIN` there, and every check started in it goes to that address,
  with no variable to remember. `vysu doctor` names the files read and where the origin comes from.
- A path opens on `VYSU_ORIGIN`: `--url /path` (walk, shots), `open /path` on the passthrough and a
  flow's `go /path`. agent-browser read it against the page the session showed, which in a session last
  used on another address was that address, or nothing once it was gone.
- `vysu claim <persona> --any` looks for the login on `VYSU_ORIGIN`: a session last used on another
  address passed for logged in with that address's login, and one left on a blank page stopped the
  claim (« Access is denied for this document ») instead of logging in.

## 0.14.0 — 2026-11-25

- `VYSU_SERVICE_<name>_REFUSE`: a computer several people share says, in its `~/.vysu/machine.env`,
  that the shared service must not start there and what to do instead. `vysu up <name>` stops with
  that text before looking at its port, where it used to call someone else's server « already
  listening » and hand it to the session; `vysu up all` skips it; `--isolated` still runs.

## 0.13.0 — 2026-11-23

- `VYSU_IOS_SLIM`: the simulators of the pool are slimmed by simslim before they boot (`default`, or a
  simslim profile file), once per simulator: on a Mac mini, six slim clones running a login and a flow
  loaded 15 cores to 44, where three stock ones reached 495. Off by default; simslim missing, stock.
- `vysu setup` keeps the settings of `~/.vysu/machine.env` it does not ask about (`VYSU_IOS_SLIM`,
  `VYSU_IOS_MAX_BOOTED`…): it rewrote the whole file, and a machine's other settings went with every run.

## 0.12.3 — 2026-11-23

- A `simctl clone` no longer runs its apps out of the simulator it was cloned from. The clone kept
  its source's LaunchServices store, so every app's bundle and data container still resolved to the
  source's folders: all the clones of a device shared one app data folder, one login, and the
  Firestore LevelDB that the second app to open it aborted on. Before a shut-down simulator boots
  (`claim`, `up`), a store that points into another simulator is removed, and iOS rebuilds it from
  the clone's own containers. The clones `claim --any` made before are repaired at their next boot.
- `mlogin` fails when the login never reaches the app, instead of printing « logged in » and
  recording the persona on the device: the answer of the wait for the welcome or the menu was not
  read.
- Mobile logins on one machine take turns (lock `login-mobile`, waited up to ten minutes): when two
  overlapped, Auth0 sent the second one's e-mail page to the web app's own door, every time, and
  never when they did not.

## 0.12.2 — 2026-11-16

- A typed mobile login no longer waits out two timeouts: 42 to 47 s instead of 94 on a Pixel 8
  emulator, 59 to 71 s instead of 97 on an iPhone 17 Pro simulator (auth0 connector). The welcome
  text was waited for 30 s on an account that had already seen the welcome, where the app's menu
  shows instead; and the form was looked for by role for 20 s before its id got a turn, in a Custom
  Tab where only the id answers. Both are now looked for in turns.
- The session link of 0.12.0 is gone (`VYSU_AUTH0_MOBILE_SESSION_LINK` and its keys, `mobileOpenUrl`,
  `fetch`, `mobile_open_url`): it only worked with a route the app had to carry for its test
  tooling, which is not what vysu asks of an app. `mlogin` types the login, as before.

## 0.12.1 — 2026-11-16

- `mlogin` with a session link opens the device's agent-device session before the link
  (`mobileOpenUrl` does): on a device that had none, the wait for the app's answer failed at once and
  the login was typed after all (97 s instead of 20).

## 0.12.0 — 2026-11-16

- `mlogin` with the auth0 connector hands the app a session instead of typing into Auth0's sheet when
  the project names a link for it (`VYSU_AUTH0_MOBILE_SESSION_LINK`, a route of the app's development
  builds): the refresh token is minted over HTTP as the app's own client (1.7 s), the link stores it,
  the app is started again on it. A step that does not hold says which and the login is typed as
  before. Connectors get two primitives for it: `mobileOpenUrl` (a link opened and never printed) and
  `fetch`.
- agent-device is held at 0.21.37 instead of 0.21.8: its presses work again under iOS 26 glass
  (checked on iOS 26.2 and Android API 36), and a step costs 12 % less on iOS. A machine on 0.21.8
  keeps working; `npm i -g agent-device@0.21.37` moves it. agent-browser 0.43.0 was checked against
  0.39.4 on the same flows: same captures to the byte, same timings, nothing to change.

## 0.11.0 — 2026-11-16

From the transcripts of 145 agent sessions on two Macs (9 October to 13 November): where the time
and the tokens of a visual check went.

- `vysu ready ios|android [<persona>] [--isolated]`: claim, up and mlogin in one call, each step
  skipped when it is already done. A checker spent a median of 17 tool calls before its first capture.
- The two drivers are found where `setup`, `doctor` or `update` last saw them when the shell's PATH
  no longer shows them (a sub-agent's shell without the node version manager): no more
  « agent-device is not installed » or `export PATH=…` in front of every command.
- A boot is no longer refused at the kernel's memory pressure « warn »: under
  `VYSU_MEMORY_MIN_FREE` and at « critical » only. Warn stays on the `budget:` line.
- `up ios|android --isolated` on an app already running on this owner's isolated Metro leaves it
  running instead of relaunching it.
- `doctor --brief` keeps the `project:` and `skills:` lines.
- Web flow: `wait 0.5`, `wait 2` are refused with what was meant (`sleep`, `wait idle`) instead of
  waiting out agent-browser's timeout on a selector named « 0.5 ».
- `mlogin` on Android and iOS: a login form still on its e-mail page after the submit gets the
  e-mail typed once more, key by key, then fails saying so, instead of agent-device's « wait timed
  out for text: mot de passe » that 62 logins were retried on.
- The visual-checker agent definition carries a command card: no skill file and no `vysu help` to
  read before the first command.

## 0.10.1 — 2026-10-12

From a real acceptance pass of 0.10.0 on an iPhone 17 Pro simulator, a Pixel 10 Pro emulator and
the Nidz web app.

- `--baseline-url` on a persona signed out of the page under test logs it in there first: the page
  compared with the baseline was the app's door, read as a page the baseline « does not have ».
- A baseline is no longer taken as fine because the page under test lands on the same door.
- `up <service> --isolated`: the browser switched to the worktree's server is closed from the app's
  own origin, so the app's login is what its saved state holds.
- `doctor --brief` keeps the `isolated:` lines (who serves what).
- A ceiling stop names what the command waited on, not the `ps` that looked.
- `report`: a baseline picture of a size that changed is not listed as « identical, do not read ».

## 0.10.0 — 2026-10-12

An audit of the 16 403 vysu calls agents made from 25/09 to 12/10 (355 transcripts, 316 checker
reports): a quarter of the reports ended partial because of the tooling, 38 % of the time went to
getting a device ready, and the machine they shared ran out of memory (swap full, load 22 on 11
cores, emulators losing `system_server`). This release answers the blockers in that order.

**The machine**
- **`vysu down idle [--minutes N] [--dry-run]`**, and the same pass on the way into `claim`, `up`
  and `devices`: a simulator, an emulator or a Metro that vysu booted in its current boot and that
  nobody claimed, locked or drove for `VYSU_IDLE_MINUTES` (15) is stopped. Use is read from every
  vysu state folder of the machine (`~/.vysu/states` lists those kept elsewhere) and from
  agent-device's own journals; a device vysu did not boot
  is never touched, a Metro whose owner cannot be told is kept.
- **Room before a boot**: `VYSU_IOS_MAX_BOOTED` (2) next to `VYSU_ANDROID_MAX_RUNNING`, and
  `VYSU_MEMORY_MIN_FREE` (20 %, macOS's own « warn » pressure blocks too). Without room, the boot
  stops idle devices of its platform, oldest first, then waits `VYSU_LOCK_WAIT`, then fails naming
  what runs and who holds it. `vysu devices` ends on a `budget:` line.
- **Lighter emulators**: 3 GB (`VYSU_ANDROID_MEMORY`), 2 cores (`VYSU_ANDROID_CORES`), no audio, and
  a cold boot that saves no RAM image (it wrote 2-3 GB at every shutdown that nothing read back);
  quickboot is opt-in (`VYSU_ANDROID_QUICKBOOT=1`: 4 s instead of 12 s, 11 s to stop, 2.8 GB per AVD).
- **`VYSU_MOBILE_TIMEOUT`** (300 s, 600 for boot and login, per step under `mdo`/`mflow`/`mrec`):
  past it the command stops what it waits on, gives its locks and claim back and exits 124. A hung
  `mshot` held a device 45 minutes; agents typed `timeout 300 vysu …` 83 times, on a macOS without
  `timeout`. Streams (`adb logcat`, `simctl … log stream`, `io recordVideo`) have none.
- A claim is renewed while a long command holds its device; `release` of a claim that ran out says so.

**Logging in**
- **Web `login`** (auth0) waits for the door's button by its label (`VYSU_AUTH0_SIGNIN_WAIT`, 15 s)
  instead of the first button of the page (a dev build's devtools), and follows a door to the next
  one, three at most (« Commencer » → « Se connecter »): 237 « no sign-in button » in the audit. A
  persona already signed in (a door-less page, a live token) is left as it is; a failure names the
  page and its buttons.
- **`mlogin` Android** (two failures in three): an ANR dialog is answered « Attendre », a Custom Tab
  left open is closed, the door is waited for up to `VYSU_AUTH0_DOOR_WAIT` (30 s), fields missing
  from the accessibility tree are read from the picture, a fill that does not take is pressed, filled
  again, read back, then typed. With no logout in reach on an app showing its own screens, its data
  is cleared and the notification permission granted back.
- **`mlogin` iOS**: a field that did not take the focus is pressed again before typing; a runner build
  failure says why (« iOS 26.5 is not installed ») and one with no known cause is retried once.

**Taps and clicks**
- `tap` / `mtap` (mobile) and `flow` / `rec` `click` (web) match the **whole** label, whatever the case
  and spacing; a miss presses nothing and names the labels holding the text or the nearest ones.
  `--partial` restores the old matching (a checker's `click "Passer"` had moved a real ticket to
  « Passer en cours »). An `t:` key whose value interpolates still matches in part.
- A mobile press lands on the node carrying the text, not the centre of the card around it (a loan
  card's centre opened its photo); on iOS a coordinate press that fails falls back to the label.
- An iOS press failing with `point.x != INFINITY` says what it is (#11): agent-device 0.21.9 and later
  anchor it on an app frame XCTest reads as null under iOS 26 glass. `tools.env` gets
  `AGENT_DEVICE_MAX=0.21.8`: setup and update install that one instead of `@latest`, doctor warns
  above it. `AGENT_BROWSER_MIN=0.38.2` (Chrome's stderr drained: a full pipe froze the browser).
- `mdo`: a look-only step failed under an ANR dialog runs again once the dialog is answered;
  `swipe … <ms>` becomes `gesture pan`; iOS `key dismiss` taps a plain text when the keyboard has no
  dismiss key.

**Web**
- **`VYSU_WEB_HIDE`**: CSS selectors hidden on every page of every session (a dev build's devtools
  covering buttons and captures), through an agent-browser init script.
- **`vysu up <service> --isolated [--dir]`**: this worktree's server on a port of
  `VYSU_SERVICE_<name>_ISOLATED_PORTS`, reached at the SAME origin through Chromium host-resolver
  rules, so the API's CORS and the identity provider's callbacks need nothing new; `down` stops it.
  walk/shots record the sha of the checkout actually served.
- `--baseline-url`: a baseline landing on a login logs the persona in there, or is refused; a page the
  baseline does not have yet is captured as it is, with a `baseline: … has no such page` line.

**The command line**
- `vysu <command> --help` / `vysu help <command>` print that command's entries; a usage error points
  to them (588 help calls in the audit). The passthrough reads `viewport`/`resize`/`go`/`nav`.
- `vysu doctor --brief`: the problems and one summary line.
- `sheet` takes several folders and folders of folders; `report --md` writes `report.md` (`--out`);
  `prune --older`, `--force`, and folders touched in the last 6 h, or by another live owner in the
  last 24 h, are kept; `simctl` / `adb` drop the owner's own device named again.
- Skills: no `timeout` prefix (the shell tool's own parameter), `doctor --brief`, `up --isolated`,
  `--partial`, `VYSU_WEB_HIDE`.

## 0.9.2 — 2026-09-25

The issues Charles opened on the repo (#1 to #10), read against 0.9.1 and reproduced where they still
held, in Chrome for Testing and in Brave headless.

- **`shot <label> --selector <css|@ref>`** (#10): one element, scrolled into view through every
  scrolling container, cut out of a viewport capture. agent-browser's `screenshot <selector>` clips
  the page at the element's box without scrolling the container holding it: below the fold of an
  inner scroller it came out as a blank rectangle, in both browsers; `--selector` gives the element.
- **`flow --no-sheet`** (#3): a batch of 180 captures ended on 13 s of contact sheet, thirty pages
  whose paths were printed back to the agent.
- **A frozen tab is named as one** (#6): a call stopped at `VYSU_WEB_TIMEOUT` says « its tab's renderer
  at 99 % CPU: a frozen tab » when the session's renderer burns a core. Checked on a page in a
  two-minute loop: stopped at 8 s, back on the logged-in page on the next command.
- **A persona saved under another project is pointed to** (#7): a new session, or any session with
  no `.vysu/config` above, lists the projects that hold a saved session of that persona and the
  `VYSU_PROJECT=<name>` that reaches it.
- Docs (#9): headless is not software rendering. On macOS, Chrome for Testing and Brave headless
  report canvas, compositing, rasterization and WebGL hardware accelerated (Metal, M3 Pro); the
  `--enable-unsafe-swiftshader` flag agent-browser adds is a fallback permission. `docs/config.md`
  gives the one-line check.

## 0.9.1 — 2026-09-25

- `wait idle` waits for the images on screen only. A lazy image below the fold never loads until it is
  scrolled to, and 0.9.0 waited for it: on the Nidz incident list every `wait idle` ran to its cap
  (« still loading after 10.0s »). Now idle after 0.6 s there, and the map tiles of a page are still
  waited for (six of six loaded).

## 0.9.0 — 2026-09-25

What the first user outside Nidz ran into on a Vue app behind a Google sign-in, with a map.

- **`VYSU_AUTH=token`: a login with no login page.** The persona holds a token (`vysu persona add
  <name> --token`, or `vysu persona set <name> TOKEN`, both asked for, never echoed, a pipe answers
  too) and the connector puts it where the app reads it at boot: `VYSU_TOKEN_STORE=localStorage:<key>`
  or `cookie:<name>`, or `VYSU_TOKEN_WRITE_JS` / `VYSU_TOKEN_READ_JS` for a token kept in a shape of
  the app's own. For a Google or Microsoft sign-in, a passkey, a second factor: nothing an agent
  should click through. A JWT past its `exp` is refused before a browser is touched, a token the app
  drops on boot is named as refused, and `vysu auth test` says how long it has left. `claim <persona>
  --any` hands every slot the same token in its own browser: safe here, since nothing rotates. Web
  only. `persona set <name> <KEY>` with no value now asks for a secret key rather than writing it
  empty.
- **`click` toggles a toggle.** After a button and a link, a switch, checkbox, radio, tab, menu item
  or option is looked for by name, before the visible text: a Vuestic switch was clicked on the words
  beside it and never toggled. `click "css:<selector>"` and `click @e<N>` click that element itself.
  Checked on a switch drawn over an invisible input: by its name, by the words beside it, by `css:`.
- **`wait idle [<s>]` on the web**, the step mobile had: after an action, until no request has
  completed for half a second and no image is still loading (a map's tiles), at most `<s>` (10), then
  the step fails. Replaces the fixed `sleep` a click that fetches needed: six tiles of 0.4 to 0.7 s,
  idle after 0.9 s, all six loaded.
- **`go <url> --reload`**: a url that differs by its `#hash` alone is a navigation inside the same
  document, and an app reading its route at boot never saw it (measured: booted once, route stale;
  with `--reload`, booted again on the new route).
- **`flow --keep-going`**, as `mdo`: a failed step is a `✗` line, the list comes at the end, exit 1. A
  flow is the batch mode (many `go` / `shot` lines, one call, one browser, one sheet), now documented
  as such, and one window that did not open no longer costs the rest of the batch.
- **A call that never answers is stopped** after `VYSU_WEB_TIMEOUT` seconds (60; a batch 30 more per
  command, a `wait` what it asks for, a recording none), and so is the session's browser: an `eval`
  awaiting a promise that never settles held the session's daemon for good (100 s and counting, a
  `close` queued behind it). The next command reopens it with the saved login: 5.2 s to give up,
  3.5 s to be back on the logged-in page. Only a pid that still runs agent-browser is stopped.
- **A command says which session it lands in.** A persona session that neither runs nor has anything
  to restore is said to be new on its first command, with the project and its config; with no
  `.vysu/config` above the working directory, that the session falls into project « default ». A
  script started from another folder captured a login page without a word. A failed flow step and a
  label not found name the session.
- `box --page` measures an element of an inner scroller with the panes unfolded, as a `--full`
  capture draws it: 50,1560 (the element) where 0.8.1 answered 50,160 (grey).

## 0.8.1 — 2026-09-25

- **Android: a session another AVD left on this emulator's port no longer blocks it.** Emulators take
  the first free port, so AVDs taking turns on one machine all come up as `emulator-5554`, and each one
  left its agent-device session bound to it: the next AVD's first call was refused (« Device is already
  in use by session nidz-android-<another AVD> »). 0.8.0 only handled it once a snapshot failed on a
  session already open, which is not where it happens: the open itself failed, and a relaunch gave up
  with « no agent-device session » before any repair. Now every command drops, before its first call,
  the sessions of this project named after another AVD and bound to this serial (vysu binds a session
  only to its own AVD's serial). Checked on a headless Pixel 10 Pro with a leftover session planted on
  its port: 0.8.0 refused the device, 0.8.1 dropped the leftover, said so on stderr, and opened;
  through agent-device's library and through its CLI (`VYSU_AGENT_DEVICE=cli`), which report the serial
  in two different places.

## 0.8.0 — 2026-09-25

- **Devices with no window: `VYSU_MOBILE_HEADLESS=1`.** For a machine with no screen, or a person who
  does not want simulators and emulators opening over their work. iOS: the simulator boots without
  Simulator.app being opened; Android: the emulator starts with `-no-window` (the host GPU still
  renders). Only the start differs, so a device started with a window keeps it. Checked on both
  platforms with no window anywhere (Simulator.app not running, `-no-window` on the emulator's command
  line): `claim --any` booting the device, the `screen:` line, taps, typing with the software keyboard
  in the capture, `mshot`, and an `mrec` whose motion report caught the gesture. `vysu doctor` shows
  the value. Beware: quitting Simulator.app shuts down every booted simulator (it did on this machine,
  Xcode 26): to look at a headless simulator, `open -a Simulator`, then close its windows rather than
  quit it.
- Android: a session left over by each AVD that ran on a port is dropped, not only the first. Three
  AVDs taking turns on `emulator-5554` left two agent-device sessions bound to it, and the second
  still refused the device (`DEVICE_IN_USE`) after the first was dropped.

## 0.7.1 — 2026-09-25

- **The anonymous session has slots too.** 0.7.0 left `-` out, so two agents checking a public page
  (a marketing site, a Storybook) still shared one browser. `vysu claim - --any` hands out `-`, `-@2`,
  `-@3`… the same way, with no login attempted; the sessions keep the names they had (`<project>--`
  for `-`, `web--` its lock). Measured on nidz.fr: two walks side by side, each browser left on its own
  URL. `vysu claim` no longer suggests `vysu login -@2` for an anonymous session that is not open yet.

## 0.7.0 — 2026-09-25

Asked by the first user outside the project: « in the browser, several tabs so you parallelise? ».
Checkers as different personas already ran side by side, each in its own browser; two checkers as the
same persona took turns on one, and the sub-agents of one session (one owner, whose own claims let
them through) interleaved their commands in it, each moving the other's page.

- **A persona has as many browser sessions as the agents that need it.** `alice@2` is alice's
  credentials in a session of its own — its own browser, login, page, size and language — accepted
  wherever a persona goes (`walk`, `shots`, `flow`, `rec`, `check`, `login`, `claim`, `release`,
  `vysu alice@2 <agent-browser args>`). `vysu claim alice --any` hands out the first one nobody uses —
  `alice`, then `alice@2`, `@3`… up to `VYSU_WEB_SLOTS` (4) — claimed by nobody, this owner included,
  so each sibling checker gets its own, and prints the name to use on a `name it:` line; none free, it
  waits `VYSU_LOCK_WAIT` listing who holds each (`--no-wait`: exit 1). Measured on the Nidz web app, two
  walks as the same persona: 12 s one after the other on one session, 8 s side by side on two.
  Tabs were the question and are not the answer: every command of an agent-browser session goes to its
  one active tab, and two agents switching it under each other capture each other's page.
- **A session logs in by itself, never with a copy.** A slot that holds no login (no saved state, or a
  saved state with no token in it) logs in on the claim that picks it, with the persona's credentials,
  and keeps that login from then on; a login that fails leaves nothing saved behind. Copying the
  persona's state would have been instant and wrong: Auth0 rotates refresh tokens, a token used twice
  is refused and revokes its whole family (checked on a real tenant: 403 « Unknown or invalid refresh
  token » on reuse), so the first refresh of either session would have logged both out.
- **auth0: the first login of a new browser no longer times out.** On a profile that never saw the
  Universal Login page, its first « Continue » click is dropped while the page sets itself up: no request
  leaves and the password field never comes (every `vysu auth test`, and every first login of a new
  persona, failed after 25 s on 0.6.1). The click is repeated, up to three times, until the password
  field shows.
- `vysu claim <persona>` says « browser closed, its login kept » for a session that is not running but
  has its state saved, instead of asking for a login it does not need.

## 0.6.1 — 2026-09-24

From a second audit of the agent sessions (23-24/09, vysu 0.5.x): the device work had moved to
checker sub-agents and `mdo`, and what was left to cost was guessing — labels written from memory,
and logins asked for again.

- **A missed label says where it is, or what reads like it.** 34 of the 49 failed `mdo` steps of one
  evening were taps on a label that was not on screen, most of them a label from memory (« Ampoule
  grillée dans le hall B » for the « Ampoule grillée hall d'entrée » on screen), and half the
  `scroll-to`s failed the same way. A `tap`, a `wait` or a `scroll-to` that misses now says whether the
  label is on screen but under a bar or a sheet, laid out off the screen (`scroll-to` it), or absent,
  with up to three labels that read like it — accents, case, a cut label (« Ma resi… ») and word stems
  forgiven — else what the screen holds. A `scroll-to` gathers what resembled it on every screen it
  went through, and names a row that stays under a bar at the end of the list: nothing scrolls it out
  from under the floating tab bar, a finding about the app. Under `mdo` and `mwait`, which print the
  screen line themselves, an absent label with nothing alike adds nothing to it. `screen near` is the
  helper's new verb.
- **`mlogin` leaves a device that already holds the persona.** A login is one to three minutes of the
  identity provider's pages typed into a system web view; checkers asked again and again for the
  persona their device held, and thirteen calls ran past their shell's two-minute timeout. When vysu's
  record names that persona and the connector sees someone signed in on the screen as it stands, `mlogin`
  answers « already logged in » in under a second; `--force` logs in anyway. The record alone is not
  trusted: after a logout by hand, the same `mlogin` logs in (verified on the iOS 18 simulator: 70 s,
  then 0.3 s for the next call). The device is locked before the record is read, so a login another
  agent ran behind the lock is not mistaken for this one. Connectors get an optional
  `mobileSignedIn(v, platform)` (bash: `auth_mobile_signed_in`); auth0 looks for the menu that holds the
  logout. A connector without it logs in as before.
- `mlogin` refuses a platform other than ios or android, and a persona that starts with `-`
  (`mlogin android --help` looked for a persona called `--help`).
- The visual-check skill, its brief and the visual-checker agent: labels are copied from a screen
  line or from a missed step's closest labels, and `mlogin`, `up` and `mrelaunch` get a 5-minute
  timeout.

## 0.6.0 — 2026-09-24

The engine is TypeScript now, run as it is by Node: it runs on Windows as well as macOS and Linux,
and it stopped paying a bash fork per helper, a Python start-up per image and a Node start-up per
device call. Every command was compared with 0.5.1 on real shots folders, pages and devices; the
lock, claim, device-choice and state files are unchanged, so both versions can run side by side.

- **macOS, Linux and Windows.** Node ≥ 22.6 and `npm ci --omit=dev` in the engine folder (for
  `sharp`), nothing to build: Node strips the types (from 22.18 by itself; below, `bin/vysu.mjs` runs
  the engine with the flag that asks for it, so a project pinned to Node 22.12 keeps its vysu). No bash, Python, numpy, Pillow, perl, openssl,
  sqlite3, lsof or curl on the engine's paths any more. `install.ps1` installs on Windows (PowerShell
  5.1, `bin\vysu.cmd`); `install.sh` checks Node and installs the dependencies; `vysu update` re-runs
  `npm ci` when the lock file changed. Android works on the three systems, iOS on macOS (one line
  says so elsewhere). CI runs the engine on the three systems with Node 22 and 24.
  `VYSU_RUNTIME=bun` runs it on Bun instead. The first thing Node runs is `bin/vysu.mjs`: on a Node
  older than 22.6 it says so in one line, and on a checkout without its dependencies — a machine
  whose 0.5.1 updater just pulled this version — the first command installs them, once, while the
  others wait. `vysu update` installs beside the live `node_modules` and swaps it in, so the agents
  running vysu meanwhile keep theirs.
- **Faster.** agent-browser is called by its native binary (8 ms a call instead of ~80), agent-device
  through its library (2–6 ms instead of ~150; `VYSU_AGENT_DEVICE=cli` forces the CLI), every image
  helper in process. Medians against 0.5.1 on a loaded machine: `report` 251 → 90 ms, `check`
  529 → 166 ms, `walk` 9.2 → 4.1 s, `shots` (2 sizes) 5.6 → 3.0 s, `sheet` (8 pages) 1.0 → 0.56 s,
  `doctor` 3.1 → 0.76 s, `devices` 1.18 → 0.28 s, `claim` 1.0 → 0.48 s, `mshot` 0.93 → 0.6 s, `mdo`
  (4 steps) 5.3 → 3.9 s, `diff` 284 → 36 ms, `fields` 206 → 6 ms.
- **Auth connectors and push drivers in JavaScript.** `.vysu/auth.mjs` (or `.js`, `.ts`) exports
  `describe`, `webLogin`, `webToken`, `mobileLogin` and optionally `mobileLogout`, each given the
  primitives; `connectors/auth/example.mjs` is the template `vysu init` copies for a custom one. A
  project push driver is `.vysu/push-drivers/<name>.mjs`. Both run on every system; the bash forms
  (`.vysu/auth.sh`, `<name>.sh`) keep working on macOS and Linux through a bridge. The FCM driver
  signs with Node's own crypto.
- **The same picture on every machine.** Contact sheets, marks, compare pages and frames draw their
  text from Inter, shipped with the engine, instead of the system font. Captures that get diffed are
  resampled exactly as Pillow did.
- **Fixed on the way.**
  - `shots` stops with exit 1 when a step of its batch fails; it used to carry on to exit 0 with a
    capture of the error page.
  - A label list is searched as whole labels: « Se connecter » was searched as « Se » and « connecter ».
  - `vysu claim <persona>` prints the page's url: the script that read it had a syntax error.
  - A `t:<key>` that does not resolve ends the flow instead of clicking an empty label; flow steps
    are no longer shell-expanded (`$VAR`, globs).
  - `rec` stops its recorder when vysu dies mid-take.
  - An unreachable push webhook says so, a failing iOS text size or appearance says why, and
    `vysu push <persona>` uses any project driver `VYSU_PUSH` lists.
  - `init` copies the connector template when « custom » is answered, and quotes an answer holding
    a `'`; `up` names a service folder that does not exist instead of timing out.
  - `persona add|set` write quoted values: a password holding a `$` or a quote reads back as typed.
  - `/usr/bin/time`, `nice`, `caffeinate` and the like in front of vysu are no longer taken for its
    owner (the command drove the config's device instead of the one just claimed); on Linux a Node
    process is named by its command, not « MainThread ».
  - `vysu adb shell` is interactive; `cache clear` skips a directory instead of dying on it; a
    missing option value is named instead of « unbound variable »; `vysu doctor | head` ends quietly;
    a helper that fails prints one line instead of a Python traceback.
  - Wrong in 0.5.1 too: `mrec --crop` of an odd size in pixels (on a 3x iPhone) read a still screen
    as moving; an `--ignore` selector whose box starts left of the page ended `shots` on « expected
    one argument »; a diff that failed half way was recorded by `mshot` as « unchanged » (`diff`,
    `screen` and `fields` now exit 2 on such a failure); two `mshot`s into one folder lost a
    verdict; `sheet` ended on a trace for an empty or cut capture, which it now leaves out with one
    line on stderr.
- **Expo's floating tools button is hidden** on the devices vysu launches, with the dev menu's intro
  and its opening at launch: it sat in every capture over the app's top-right corner and took the
  taps meant for what lay under it (`tap Notifications` opened the dev menu). A shake still opens
  the menu.
- **Safer with several agents on one machine.** Two commands started a few milliseconds apart could
  both take the same lock (12 to 20 times in 20 at 2–8 ms apart, in 0.5.1 too): the lock is now
  published with its owner already written, and a lock with no pid yet counts as alive. Two named
  claims of one device, two `up --isolated` picking one port, a `release --force --reset` that
  waited on the claim it was releasing, a `meta.json` rewritten by two captures at once: each now
  goes through its own lock. `mburst` stops capturing the moment a step dies, and `mdo` puts a
  device's text size back whichever way it ends. No agent-device call waits for ever any more (a
  minute past the wait it announces, two at least), and vysu exits as soon as its command is done.
- **Secrets stay out of the process list.** A bash auth connector's primitives used to receive every
  `VYSU_` value, persona passwords included, in their command line; they read them from a mode-600
  file now. A webhook url's credentials go in an Authorization header and print as `***`. A
  permission name reaches `adb shell` only when it is a permission name.
- `persona add` reads its two answers from a pipe as well as from a terminal; a signal sent to vysu
  reaches the project command it runs; a `STOP` command that leaves a process behind no longer
  holds `vysu down` open.
- `VYSU_DEBUG=mobile` traces what a relaunch waited for.
- **`mreload` knows within seconds whether the reload landed.** The page's acknowledgement proved
  nothing (the device answers before it reloads), so an app that never fetched its bundle cost the
  whole 60 s before anything happened. The reload now watches its own device's JS context through
  the inspector: a reload the app does not start within 5 s, that fetches no bundle within 10 s of
  starting, or whose app leaves Metro half way (killed, crashed) becomes a relaunch at once, with a
  line that says which, instead of ending on « Metro never served the … bundle in 60s ». On Android
  it puts `adb reverse` back first: an adbd restart since the launch had sent the reload to the
  dev-launcher's « Unable to load script » page (18 s with the hand-off, 5 s now). A reload that
  goes well takes what it took: 3-4 s on the iOS 18 simulator, 5-6 s on the API 30 emulator.
- **Every start of the app lands on its bundle.** agent-device's `open` starts a dev-client without
  the Metro URL, on Expo's launcher, which Android never leaves by itself. `up` now starts the app
  straight onto this owner's Metro (and leaves it alone when it already runs there) instead of
  printing `→ vysu <platform> open …`; `mdo` does the same when it has to open a session on an app
  that is not up (it used to wait out its step on « Fetch development servers »: 62 s and a failed
  step on the API 30 emulator, 11 s to the app now); the auth connectors start a login with the new
  primitive `mobileRelaunch` (`mobile_relaunch` in bash) instead of `open --relaunch` and a hand-off
  (the bundle 1.5 s sooner, one launch instead of two). A launch the system refuses (the app not
  installed) ends the relaunch at once with the reason, where it used to wait three minutes for
  Metro.
- **`mlogin` switches persona again** (auth0). It pressed « Close,Fermer » and « Continue,Continuer »
  blind to clear Expo's dev menu; « Fermer » is also the accessible name of the full-screen backdrop
  of the app's closed drawer, pressed at its centre: a post's image viewer opened over the tab bar,
  and the logout died on « not on the door screen and no way to log out from here » (iOS 18 and
  API 30). The relaunch clears the dev menu under its own guard now. The logout opens the menu,
  presses its row once it shows (on Android the rows sit in the tree while the drawer is closed),
  confirms a dialog by its new button (`VYSU_AUTH0_LOGOUT_CONFIRM_LABELS`, the logout label by
  default), and when the way out is not on the screen the app was left on, tries once more from a
  cold start. Verified both ways on both platforms, from a pushed screen and from Nidz's pending
  access request with its confirmation dialog.

## 0.5.1 — 2026-09-23

Two checker sub-agents of one session, one on a Pixel 4a and one on a Pixel 8: the 4a's commands
landed on the Pixel 8, a restart and an ANR dialog included, and the other checker nearly took them
for a regression.

- **One owner, two devices of a platform: every command names its device.** The owner is the agent
  process, and a session's sub-agents run under that same process, with the same environment:
  nothing tells them apart. Each claim became the owner's remembered device, so the last one any of
  them made was everybody's, and a claim, transparent to its own owner, kept no sibling out. While
  an owner holds two claims on a platform, a command that names no device (`VYSU_IOS_DEVICE` /
  `VYSU_ANDROID_AVD`, `--device` / `--avd`, `claim --any`, `mdo --devices`) is now refused, with
  the devices held and the prefix to add, instead of being sent to whichever was claimed last.
  `release` and `claim` without a name are refused the same way: they would have handed back or
  renewed a sibling's device.
- The claim of the second device says it on a `name it:` line, and its release hint carries the
  prefix. A claim records its device by name (`device=`), which is what a refusal lists.
- A project command (`vysu <name>`) passes on only the devices its call named: one resolved from
  memory used to travel in the environment as if named, and past the check.
- `visual-check` (SKILL, `references/mobile.md`, `references/delegate.md`) and the `visual-checker`
  agent say so: parallel checkers each get their own device in the brief and name it.

## 0.5.0 — 2026-09-23

From an audit of 62 agent sessions on one project (21-23/09): a third of their requests went to
driving devices, one press, one sleep, one snapshot at a time, inside contexts of 300-900k tokens;
agents wrote 63 helper scripts for what the engine lacked, ran 300 raw `adb` / `simctl` commands
outside its locks, and four of them at once fought over the same devices and the same Metro.

- **Delegate first.** The `visual-check` skill becomes the entry point of every look at the app,
  web or mobile, and starts with delegation to a short-context checker sub-agent:
  `references/delegate.md` holds the brief template and the report contract. `vysu checker` names
  the model to spawn it on for the agent tool that asks (`VYSU_CHECKER_MODELS='claude=…,codex=…'`,
  keyed by the caller vysu detects), and `vysu init [--agents-dir]` installs a Claude Code
  `visual-checker` definition built from it.
- **`vysu mdo`**: a screen driven in one call, one ✓ / ✗ line per step and the screen after it
  (labels, node delta, keyboard, focus). New steps, also in `mflow` and `mrec`: `wait`, `wait gone`,
  `wait idle`, `tap … --wait`, `fill`, `type`, `key`, `scroll-to`, `expect [no]`, `screen`, `open`,
  `net`, `perm`. `--devices` × `--textsize` runs the matrix and makes one sheet. `vysu mwait` and
  `vysu mtap --wait` replace sleeps.
- **A device pool.** `vysu claim ios|android --any` takes a free device (booted, then shut down,
  then an iOS clone), `--device` / `--avd` a named one; either becomes the owner's device, above the
  config. Claims last 20 minutes, are renewed by every use and dropped when their agent's process
  is gone. `vysu devices` lists who holds what; `vysu adb` / `vysu simctl` run the raw tools on your
  device under its lock; `release ios --delete-clone`, `devices --prune-clones`.
- **State as verbs.** `vysu mopen` (deep links, cold apps launched first, the open-in alert handled),
  `vysu mnet android offline|online`, `vysu mperm` (grant / deny / reset, iOS notifications
  included), `vysu mburst` (a transition as distinct 1x frames and a strip).
- **Relaunch, reload, logs.** `vysu mreload` reloads one device's JS in place; `mrelaunch` reopens a
  lost session, clears Expo's dev menu and intro, prints its time, and stops in seconds on a bundle
  that fails to build. `vysu mlog --errors` collapses repeats, `--device` reads this device's JS log,
  `VYSU_MLOG_IGNORE` drops known noise, and a bundling failure since the mark is printed first.
- **One Metro, or your own.** `VYSU_METRO_PORT` replaces every hard-coded 8081; `vysu up <platform>
  --isolated` gives an owner its own Metro from its own worktree; `vysu down metro` stops only the
  owner's.
- **Captures.** A capture under the same label is diffed against the one it replaces
  (`vs previous: unchanged` / zones changed); Android captures show the keyboard and system dialogs
  at 1x; `vysu report` reads mobile folders; `vysu sheet` is drawn with Pillow (no blank page),
  with `--only` and `--strip`.
- `bin/vysu` is parsed in one go: an engine edited while a command runs no longer runs a stray
  fragment (the old `r: unbound variable`).
- New keys: `VYSU_CHECKER_MODELS`, `VYSU_IOS_DEVICES`, `VYSU_IOS_MAX_CLONES`,
  `VYSU_ANDROID_MAX_RUNNING`, `VYSU_MOBILE_DEEPLINK`, `VYSU_METRO_PORT`,
  `VYSU_MOBILE_DISMISS_LABELS`, `VYSU_MLOG_IGNORE`.

## 0.4.1 — 2026-09-23

- **A persona name may hold `_`.** `vysu persona add tb_non_verifie` always wrote
  `VYSU_PERSONA_TB_NON_VERIFIE_*` and the login always found it, but `persona list`, `doctor` and
  `import` split names on the first `_`: twenty personas read back as one called `tb`. One reader
  now serves all three (`py/personas.py`): a persona is declared by its `_EMAIL` key, every other
  key belongs to the longest declared name it starts with, and an `_EMAIL` field under a declared
  name without a `_PASSWORD` of its own (`RESIDENT_BACKUP_EMAIL`) stays that persona's field.
- **`persona import` leaves behind what is nobody's.** A key that belongs to no persona (a fixture
  id kept next to the credentials, such as `E2E_RESIDENCE_ID`) used to become a persona `residence`;
  it is now skipped and named, never its value. The converted file is created mode 600 rather than
  chmod-ed after the write, and the command prints the personas it read.
- `persona add|set` refuse a name a variable cannot hold (`tb-x`): the line would not source.
- `vysu init` says, for each question, what the answer is for.

## 0.4.0 — 2026-09-22

From a first external user's first hour on a fresh Mac: they could not tell, from the output of
`vysu setup`, what was fine, what was blocking and what to run.

- **Every report line says one of three things, and shows it.** `lib/ui.sh`: `✓` fine, with the
  version · `!` missing and optional, with what it unlocks and the command · `✗` missing and
  required, with the command — green, yellow, red on a terminal, plain everywhere else
  (`NO_COLOR`, `--no-color`, a pipe). `vysu setup` ends on `ready: N · optional missing: M ·
  required missing: K`, then each command to run once, then the two next steps, and **exits 1 when
  something required is missing** (node, `agent-browser`, `agent-device`, python3 with numpy and
  Pillow). `vysu doctor` keeps its content and gets the markers; `install.sh` speaks the same
  grammar. `die` takes a second argument — the command to run next — printed on its own line.
- **A browser of your own.** `VYSU_BROWSER_PATH` (config key, environment, or `~/.vysu/machine.env`)
  drives an installed Chromium-based browser instead of the downloaded Chrome for Testing;
  `VYSU_BROWSER_ARGS` adds launch flags. `vysu setup` lists what `/Applications` holds (Brave,
  Chrome, Edge, Chromium) and offers one, `--browser <path|default>` is the scripted form, and
  `vysu doctor` names the browser in force. The default does not move: Chrome for Testing,
  headless, the same rendering on every machine and no personal profile touched — the README says
  why, and warns that a personal browser may not match a baseline captured elsewhere and that
  Brave's shields alter pages.
- **`~/.vysu/devices.env` is now `~/.vysu/machine.env`** — it holds a browser as well as devices.
  The old name is still read, just below it, so nothing breaks on an update.
- **The update path.** `tools.env` in the engine root names the `agent-browser` and `agent-device`
  versions this engine was checked against: `vysu setup` and `vysu update` install `<tool>@latest`
  when the machine is below one, `vysu doctor` warns, and `vysu version` prints both versions
  against their minimums. `vysu update` now reads: the pull, the CHANGELOG since, the tools, and a
  reminder when this project's skills are older than the engine. It also moves an engine pinned at
  a tag onto the remote's default branch instead of failing on a detached HEAD.
- **Skills carry their version.** `vysu init` stamps every `SKILL.md` it installs with
  `<!-- vysu-skill <version> -->` after the frontmatter; `vysu doctor` prints
  `skills: installed 0.3.0 · engine 0.4.0 → vysu init --refresh-skills` when they differ, and
  `vysu init --refresh-skills [--skills-dir <dir>]` re-copies them without touching `.vysu/config`.

## 0.3.0 — 2026-09-22

The validated release: every command exercised on a real Expo app, on a native release APK, on
Apple's Settings app, and a full film rendered with a project theme and the shipped soundtrack.

- Fixed: a project whose `.vysu/` does not sit inside `VYSU_PROJECT_DIR` — a config kept in a
  worktree while the project dir stays the checkout its relative paths point into — lost its theme,
  its `auth.sh`, its push drivers and presets and its `commands/`. The engine now exports
  `VYSU_DIR`, the folder the loaded config sits in, and everything of the project is looked up
  there; `render.ts` tries it before `$VYSU_PROJECT_DIR/.vysu`.
- Fixed: `vysu setup` with no terminal to answer its one question installed and created anyway —
  npm globals, a browser, an iOS simulator, a system image and an AVD per spec. With no tty it now
  reports and creates nothing; `--yes` asks for the installing run, `--dry-run` for a report.
- Fixed: `vysu doctor` ended on its `cache:` line, exit 1, whenever the state folder held no cache
  file — `grep` finding nothing is not a failure, and a fresh project is where doctor has most
  to say.
- Fixed: `vysu prune` left the toolkit's copy of every rendered take behind in
  `remotion/public/takes/`, which nothing else ever reclaimed — a whole clip per take.
- `vysu up <platform> --build` ends its log with `vysu: <platform> build exited <rc>`, so a `tail`
  answers « did it build? » without reading the build tool's own wording.
- Fixed: the AVD line of `vysu setup` printed the whole spec tail where the API level belongs.
- Docs: the `form` connector options, `VYSU_FCM_SCOPE` / `VYSU_FCM_ENDPOINT` and `VYSU_DIR` are in
  `docs/config.md`, `VYSU_UI_GLOBS` in `templates/config.example`, and `VYSU_THEME` is described
  where it acts — `vysu cut --draft` writes it into `cut.json`, a render reads it from there.

## 0.2.1 — 2026-09-22

- First Android run of the native mode, on an API 30 image: the app-log tail falls back to `-v uid`
  where `logcat --uid` does not exist, `up` waits for the system services after the locale change,
  and `VYSU_MOBILE_READY_TEXT` with several screens now matches (it never did, in expo mode too).
- A bare `--lang en` maps to `en-US` on Android and iOS, no longer `en-EN`.
- Known: Android honours one locale change per emulator; the second `mrelaunch --lang` is ignored.

## 0.2.0 — 2026-09-22

- **A soundtrack ships with the engine.** `digital-clouds.mp3` (Mixkit licence, see
  `remotion/public/music/LICENSE.md`) plays in every film whose cut names no `music`; `"music": null`
  keeps a film silent; another track needs its licence line first.
- **Native mobile apps.** `VYSU_MOBILE_KIND` is `expo` (a dev-client served by Metro) or `native`
  (Swift, Kotlin, Flutter, .NET — already built); the default is `expo` when `VYSU_MOBILE_DIR` is
  set and `native` otherwise, and `vysu doctor` prints it. Everything above agent-device — `mshot`,
  `mtap`, `mflow`, `mrec`, `textsize`, `appearance`, `push ios`, the auth connectors — already
  worked on any app and is untouched.
  - In native mode `vysu up ios|android` boots the device as before (locale, frozen status bar, GPU
    flags, the same locks), installs the app from `VYSU_IOS_APP_PATH` / `VYSU_ANDROID_APK` when the
    bundle is not on it (`--reinstall` forces it), starts a tail of the app's own log and ends on
    `→ vysu ios open "<app>" --foreground`: no Metro, no `adb reverse`.
  - `VYSU_MOBILE_BUILD_IOS` / `_ANDROID` are what `up <platform> --build` runs, in
    `VYSU_MOBILE_DIR` (the project root when it is unset), in the background, logged to
    `logs/<platform>-build.log`; in expo mode they default to the `npx expo run:` commands, so the
    two kinds share one code path.
  - `vysu mrelaunch` in native mode terminates, applies text size / appearance / language (iOS
    still takes `-AppleLanguages` per launch), launches and waits for `VYSU_MOBILE_READY_TEXT`, or
    five seconds when the project names none. It writes no `metro` field, and the `claim` /
    `doctor` state lines leave it out.
  - `vysu mlog [ios|android] [mark | --tail N]` reads `logs/<platform>-app.log` in native mode and
    `logs/metro.log` in expo mode: on iOS `simctl spawn … log stream` matched on the app's
    executable path, on Android `logcat --uid` of the package — both survive a relaunch, where a
    pid filter would not. `vysu down applog [ios|android]` stops the tails; `down metro` stays.
  - `vysu init` asks "mobile app: none / expo (Metro dev-client) / native" and writes the matching
    keys; `init_ask` now also accepts answers piped in, instead of silently taking every default
    when stdin is not a TTY.
- Fixed: `up ios|android` read "the app is not installed" from its own pipeline — `grep -q` leaves
  on the first match, `simctl listapps` dies of SIGPIPE and `pipefail` turned that into a missing
  app. The check is `simctl get_app_container` (which answers for a system app too) and a captured
  `pm list packages`.
- Fixed: `mrelaunch` no longer spends its fifteen snapshot tries waiting for a screen when no
  agent-device session is open on the device — there is nothing to read until `vysu <platform> open`.

## 0.1.0 — 2026-09-22

First release: the engine extracted from the Nidz monorepo's `tools/visual/nv`, project-agnostic.

- Design note and repository skeleton.
- **Lot 1 — the engine.** `bin/vysu` and `lib/*.sh` carry every `nv` command with the same
  arguments, output and semantics; `py/` holds the seven capture helpers and `remotion/` the
  explainer toolkit with a neutral `default` theme.
  - A project is a `.vysu/config` found by walking up from the cwd, with `VYSU_PROJECT_DIR` and an
    env-only `VYSU_CONFIG` override. An environment variable wins over the file; `vysu doctor`
    prints the values in force and where each came from. `templates/config.example` documents
    every key.
  - State lives under `VYSU_STATE` (default `~/.vysu/<project>`); browser sessions are
    `<project>-<persona>`, device sessions `<project>-<platform>-<device>`.
  - Personas replace the vault: `vysu persona add | set | list [--json] | import <file>
    [--prefix P] [--to file]`, mode 600, never printed.
  - Services are declarative (`VYSU_SERVICE_<name>_CMD/_DIR/_PORT/_HEALTH/_ENV/_TIMEOUT/_STOP`);
    `vysu up ios|android` stays in the engine.
  - Auth is a connector (`auth0` built in) and push is a set of drivers (`apns-sim`, `webhook`).
  - `vysu setup` asks before creating devices and writes `~/.vysu/devices.env`; `vysu init` writes
    a project config and installs the skills; `vysu update` / `vysu version`.
  - Renamed, with the old spelling still accepted and a deprecation line: `ipush` → `push ios`,
    `apush` → `push <persona>`, `token` → `auth token`. `seed` is not an engine command: an
    executable `.vysu/commands/<name>` is what `vysu <name>` runs, before the persona passthrough.
- **Lot 2 — the connectors.**
  - Auth connectors `none` (the engine default: the url is opened as it is, no token) and `form`
    (a same-origin login form — fields by label, then placeholder, then input type; submit by role
    and name; done when the page has left the login url — with `VYSU_FORM_EMAIL_LABELS`,
    `_PASSWORD_LABELS`, `_SUBMIT_LABELS`, `_TOKEN_JS`, and the same by accessibility label on
    mobile). `vysu doctor` says `auth: none (default)` when nobody chose one.
  - `vysu auth test <persona> [ios|android]` runs the connector once and prints each step that
    held; the web test uses a throwaway session (`<project>-authtest`, its own profile, no
    cookies) closed even on failure, the mobile one the real device — one install is one session.
  - `connectors/auth/README.md` is the connector contract and `example.sh` the commented template
    a project copies to `.vysu/auth.sh`; `connectors/push/README.md` the drivers' contract.
  - `py/fields.py` reads the text fields off a capture (boxes in points, top to bottom) and
    `mob_fields <platform>` is the device primitive around it: the `auth0` connector uses the
    accessibility path first and those boxes second, never the constants it used to tap at on the
    iOS 18 sign-in sheet.
  - Push driver `fcm`: FCM HTTP v1 with a service account (`VYSU_FCM_SA`), an RS256 assertion
    signed with `openssl` and no pip package, one send per platform the persona holds a token for
    (`VYSU_PERSONA_<NAME>_FCM_TOKEN_IOS` / `_ANDROID`), the preset being the FCM `message` body.
  - `vysu cut --draft` no longer writes the `milestones` key the strict montage schema rejects,
    and the engine's own defaults are neutral: the outro's call to action comes from the theme
    (optional `cta`, "Learn more" in `themes/default`) and a film's language from the take, then
    `VYSU_LANG`, then English.
  - A project may ship its own push driver in `.vysu/push-drivers/<name>.sh`; the `form`
    connector's mobile login takes `VYSU_FORM_HOME_TEXT` before `VYSU_MOBILE_READY_TEXT`.
