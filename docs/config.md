# `.vysu/config` — every key

A project's `.vysu/config` is a list of `KEY='value'` lines, which vysu reads like a shell file with
its own reader: the three kinds of quoting, `$VAR`, `${VAR:-default}`, `export`, several assignments
on a line. Anything past that (a command substitution, a condition) goes to bash on macOS and Linux,
and is an error naming the line on Windows; a config needs none of it. An environment variable of
the same name **wins over the file**, and unknown keys are ignored. `vysu doctor` prints the values
in force and where each one came from (`env`, `config`, `machine.env`, `devices.env`, `default`).
`~/.vysu/machine.env` is what `vysu setup` writes about this machine — its simulators, its AVDs, its
browser — and sits below the project config: a machine says what it has, a project says what it
wants. It was called `devices.env` until 0.4.0, and a file of that name is still read, just below
it. A `.vysu.env` in a folder between the working directory and the project (a worktree, say) sits
above the project config, the closest one winning: what that folder needs to differ, most often the
`VYSU_ORIGIN` its own app is served at. None is read outside the project, and it is not versioned.

Every key is optional except `VYSU_PROJECT`, whose default is the project folder's name. A value an
app has to decide — an origin, a bundle id, a locales folder — has no sensible default and stays
empty; the command that needs one says which key is missing.

> This page and [`templates/config.example`](../templates/config.example) are kept in sync **by
> hand**. The template is what `vysu init` writes, comments and all; this page is the same list
> with the defaults spelled out. Change one, change the other.

## Identity

| Key | Meaning | Default | Example |
|---|---|---|---|
| `VYSU_PROJECT` | session prefix and state folder name. Browser sessions are `<project>-<persona>`, device sessions `<project>-<platform>-<device>` | the project folder's name | `my-project` |
| `VYSU_STATE` | where captures, logs, personas, locks and device state live | `~/.vysu/<project>` | `$HOME/.vysu/my-project` |
| `VYSU_MIN_VERSION` | the engine version this project needs; `doctor` and every command warn below it | empty (no check) | `0.1.0` |

## The web app

| Key | Meaning | Default | Example |
|---|---|---|---|
| `VYSU_ORIGIN` | default web origin: what `vysu login` opens, where `claim` looks for a login, and what a path is read against (`--url /path`, `open /path`, a flow's `go /path`) | empty | `http://localhost:3000` |
| `VYSU_LOGIN_PATH` | the path the web login starts at, appended to the origin | `/login` | `/auth/login` |
| `VYSU_BASELINE_ORIGIN` | what `--baseline-url @` means: the same path on the deployed main | empty | `https://main.example.com` |
| `VYSU_SIZES` | the viewports `vysu shots` captures | `360x800,768x1024,1280x800,1440x900` | `390x844,1440x900` |
| `VYSU_LANGS` | the languages the app offers; `--lang` accepts nothing else | empty (no check) | `fr,en` |
| `VYSU_LANG` | the default language | empty | `en` |
| `VYSU_LANG_STORAGE_KEY` | the `localStorage` key holding the language; empty means `vysu lang` is unsupported | empty | `myapp.language` |
| `VYSU_LOCALES` | folder holding `<lang>.json`, relative to the project: what `click t:<key>` resolves a label through | empty | `packages/i18n/locales` |
| `VYSU_WEB_REPO` | the git checkout whose sha and branch go into `meta.json` | the project itself | `apps/web` |
| `VYSU_API_PATTERN` | the request path prefix that identifies the API in the network log | `/api/` | `/api/v1/` |
| `VYSU_API_HOSTS` | `host=label` pairs: what a report calls that API instead of its host | empty | `localhost:8080=local api.example.com=prod` |
| `VYSU_BROWSER_PATH` | the Chromium-based browser every web session runs in. Empty is the Chrome for Testing agent-browser downloads, headless — the same rendering on every machine, no personal profile, no extension. Also read from `~/.vysu/machine.env`, where `vysu setup --browser` writes it | empty | `/Applications/Brave Browser.app/Contents/MacOS/Brave Browser` |
| `VYSU_BROWSER_ARGS` | launch flags handed to that browser, comma-separated (an owner with an isolated web service gets one more, see Services). Headless is not software rendering: on macOS, Chrome for Testing and Brave headless draw canvas, compositing, rasterization and WebGL on the GPU (Metal); the `--enable-unsafe-swiftshader` agent-browser adds only allows SwiftShader as a fallback. What a machine does: `vysu - open chrome://gpu && vysu - snapshot \| grep -i accelerated` | empty | `--disable-blink-features=AutomationControlled` |
| `VYSU_WEB_HIDE` | CSS selectors hidden (`display: none !important`) on every page of every web session: the overlays a dev build floats over the UI (a devtools button in a corner) that take clicks and show up in captures. A stylesheet registered as an agent-browser init script, so it holds across navigations, reloads and new tabs, and a selector that matches nothing changes nothing; each selector is a rule of its own, so one typo does not void the others. A session already running reopens its browser once on the first command that brings a new list (login and storage restored, the page back on `about:blank`); one started with a list keeps it until `vysu <persona> close` | empty | `.tsqd-parent-container, .TanStackRouterDevtools` |

## Auth

| Key | Meaning | Default | Example |
|---|---|---|---|
| `VYSU_AUTH` | a built-in connector (`auth0` · `form` · `token` · `none`), `custom` for `.vysu/auth.mjs` / `.js` / `.ts` / `.sh`, or a path | empty (and `custom` when one of those exists) | `auth0` |

Options of the `auth0` connector, all optional; the defaults live in
[`src/connectors/auth/auth0.ts`](../src/connectors/auth/auth0.ts) and the contract in
[`connectors/auth/README.md`](../connectors/auth/README.md).

| Key | Meaning | Example |
|---|---|---|
| `VYSU_AUTH0_DOMAIN` | the tenant domain (default: any `*.auth0.com`) | `my-tenant.eu.auth0.com` |
| `VYSU_AUTH0_SIGNIN_LABELS` | names of the sign-in button, comma-separated | `Se connecter,Sign in` |
| `VYSU_AUTH0_SIGNIN_WAIT` | web: seconds the door's sign-in button is waited for, looked for every half second (a page drawn behind a loader shows it late). A click that lands on another door rather than on Auth0 is followed, three doors at most (`Commencer` → `/auth/login` → `Se connecter`); a session already signed in as the persona is left as it is | `15` |
| `VYSU_AUTH0_CONTINUE_LABELS` | names of the continue button of the identifier-first step | `Continuer,Continue` |
| `VYSU_AUTH0_DOOR_TEXT` | the text of the mobile door screen | `Sign in` |
| `VYSU_AUTH0_DOOR_WAIT` | seconds `mlogin` waits for the door, or for someone signed in (`VYSU_AUTH0_MENU_LABEL`), after the relaunch; it moves on as soon as either shows (default 30) | `45` |
| `VYSU_AUTH0_HOME_TEXT` | the mobile text that proves the login went through | `Welcome` |
| `VYSU_AUTH0_PASSWORD_TEXT` | the text that identifies the password step | `password` |
| `VYSU_AUTH0_MENU_LABEL` / `VYSU_AUTH0_LOGOUT_LABEL` | the two labels of the mobile sign-out: the control that opens the menu, and the logout in it (or on a screen with no menu) | `Menu` / `Sign out` |
| `VYSU_AUTH0_LOGOUT_CONFIRM_LABELS` | the button of a dialog that confirms the logout, when the app asks | the logout label |
| `VYSU_AUTH0_AFTER_LOGIN_LABELS` | buttons pressed if they show up after the login | `Continue,Back home` |

Options of the `form` connector — a plain e-mail + password page — all optional; the defaults live
in [`src/connectors/auth/form.ts`](../src/connectors/auth/form.ts).

| Key | Meaning | Example |
|---|---|---|
| `VYSU_FORM_EMAIL_LABELS` | names of the e-mail field, comma-separated | `E-mail,Email,Identifiant` |
| `VYSU_FORM_PASSWORD_LABELS` | names of the password field | `Mot de passe,Password` |
| `VYSU_FORM_SUBMIT_LABELS` | names of the submit button | `Se connecter,Sign in` |
| `VYSU_FORM_TOKEN_JS` | an expression evaluated in the page whose value is the API token | `localStorage.getItem("access_token")` |
| `VYSU_FORM_HOME_TEXT` | mobile: the text that proves the login went through | `Welcome` |

Options of the `token` connector — no login page: the persona holds a token (`vysu persona add
<name> --token`, or `vysu persona set <name> TOKEN`, both asked for and never echoed) and the
connector puts it where the app reads it at boot. For a door vysu must not walk through: a Google
or Microsoft sign-in, a passkey, a second factor. A JWT past its `exp` is refused before it is used.
Web only. The defaults live in [`src/connectors/auth/token.ts`](../src/connectors/auth/token.ts).

| Key | Meaning | Example |
|---|---|---|
| `VYSU_TOKEN_STORE` | where the app keeps it: `localStorage:<key>` or `cookie:<name>` (default `localStorage:token`) | `localStorage:accessToken` |
| `VYSU_TOKEN_WRITE_JS` | instead of the store, statements run in the page with `token` in scope, for a token kept in a shape of the app's own | `localStorage.setItem('auth', JSON.stringify({ token }))` |
| `VYSU_TOKEN_READ_JS` | with it, an expression whose value is the token as the app holds it | `JSON.parse(localStorage.getItem('auth') \|\| '{}').token` |

## The mobile app

| Key | Meaning | Default | Example |
|---|---|---|---|
| `VYSU_MOBILE_KIND` | `expo` (a dev-client served by Metro) or `native` (Swift, Kotlin, Flutter, .NET — already built, no bundler) | `expo` when `VYSU_MOBILE_DIR` is set, else `native` | `native` |
| `VYSU_MOBILE_HEADLESS` | `1`: the devices vysu starts show no window (Simulator.app is not opened, the emulator runs with `-no-window`); captures, taps, logs and recordings work the same. Only the start differs: a device started with a window keeps it. `open -a Simulator` shows the booted simulators; **quitting** Simulator.app shuts every booted simulator down, so close its windows instead. A headless emulator has no window to show: `vysu adb emu kill` stops it | `0` | `1` |
| `VYSU_MOBILE_BUNDLE` | the app id on both platforms | empty | `com.example.app` |
| `VYSU_IOS_APP` | the app's name on the iOS simulator (what `simctl` / agent-device open by) | empty | `My App` |
| `VYSU_MOBILE_DIR` | the Expo app folder, relative to the project | empty | `apps/mobile` |
| `VYSU_IOS_APP_PATH` | native: a `.app` built for `iphonesimulator`, installed by `up ios` when the bundle is not on the device (or `up ios --reinstall`) | empty | `build/Build/Products/Debug-iphonesimulator/App.app` |
| `VYSU_ANDROID_APK` | native: the same for Android, installed by `up android` | empty | `app/build/outputs/apk/debug/app-debug.apk` |
| `VYSU_MOBILE_BUILD_IOS` | what `up ios --build` runs, in `VYSU_MOBILE_DIR` (the project root when it is unset), in the background, logged to `logs/ios-build.log` | `npx expo run:ios --device "<device>" --no-bundler` in expo mode, empty in native mode | `xcodebuild -scheme App -sdk iphonesimulator -configuration Debug -derivedDataPath build` |
| `VYSU_MOBILE_BUILD_ANDROID` | the same for `up android --build` | `npx expo run:android --device "<avd>" --no-bundler` in expo mode, empty in native mode | `./gradlew assembleDebug` |
| `VYSU_MOBILE_ENV` | environment exported to Metro and to the native build, space-separated `k=v` | empty | `APP_ENV=staging` |
| `VYSU_MOBILE_SCHEME` | the dev-client scheme handed to Metro's URL; empty skips the dev-launcher hand-off | empty | `exp+myapp` |
| `VYSU_MOBILE_DEEPLINK` | what `vysu mopen <route>` appends a route to (a leading `/` of the route is dropped); an argument holding `://` is opened as it is, and without this key only full urls are | empty | `myapp:///` |
| `VYSU_MOBILE_READY_TEXT` | texts that prove the app has booted, comma-separated: what `mrelaunch` waits for instead of a delay | empty (a fixed delay) | `Sign in,Welcome` |
| `VYSU_MOBILE_DISMISS_LABELS` | expo: the buttons that close Expo's dev menu and its first-run intro, comma-separated, in the simulator's language; `mrelaunch` presses them only while the menu's own texts are on screen | `Continue,Close` | `Continuer,Continue,Fermer,Close` |
| `VYSU_METRO_PORT` | expo: the port of the Metro every session shares. An owner with an isolated Metro (`vysu up <platform> --isolated`) uses its own port instead, unless this key is exported in the environment, which wins over both | `8081` | `8081` |
| `VYSU_METRO_LOG` | expo: the log of the shared Metro when something else than vysu runs it (a dev workspace serving its own on `VYSU_METRO_PORT`): what `mlog` reads and what a relaunch watches for its bundle | empty (vysu's own log, under the state folder) | `/home/me/ws/topic/metro.log` |
| `VYSU_MLOG_IGNORE` | lines `vysu mlog` drops, as extended regexes separated by `\|` (one ERE); the reading ends with how many were dropped | empty | `\[boot \|i18next is made possible` |
| `VYSU_IOS_DEVICE` | the recent simulator: what an owner's commands drive until it chooses another one. A choice (`vysu claim ios --device` / `--any`, `vysu up ios --device`) is remembered per owner and wins over this key; the environment wins over both | the machine's last remembered choice, else `iPhone 17 Pro` | `iPhone 17 Pro` |
| `VYSU_IOS_OLD_DEVICE` | the old simulator, created by `vysu setup` | `vysu iPhone SE (iOS 18)` | `my iPhone SE (iOS 18)` |
| `VYSU_IOS_DEVICES` | the iOS pool `vysu claim ios --any` picks from, comma-separated; the clones vysu makes of them (`<name> (vysu N)`) join it | `VYSU_IOS_DEVICE`, `VYSU_IOS_OLD_DEVICE` | `iPhone 17 Pro,my iPhone SE (iOS 18),iPhone 17 Pro B` |
| `VYSU_IOS_MAX_CLONES` | how many clones `claim ios --any` may make when no pool device is free. A clone is a whole simulator (1-2 GB of RAM once booted); `vysu devices --prune-clones` deletes the ones nobody claims | `1` | `0` |
| `VYSU_ANDROID_AVD` | the default AVD, chosen the same way as `VYSU_IOS_DEVICE` (`vysu claim android --avd` / `--any`, `vysu up android --avd`) | the machine's last remembered choice, else `vysu_pixel8_api36` | `vysu_pixel8_api36` |
| `VYSU_ANDROID_AVDS` | the specs `vysu setup` creates: `name:api:device:extra key=value`, `;` apart. Their names are the Android pool of `vysu claim android --any` | the three specs below | see below |
| `VYSU_ANDROID_MAX_RUNNING` | the emulators running (in the pool or not) past which no other one is started: `claim android --any` waits for a free one, `up android` waits VYSU_LOCK_WAIT for one to stop, idle ones (`vysu down idle`) stopped first | `2` | `1` |
| `VYSU_IOS_MAX_BOOTED` | the same for the simulators of the pool (VYSU_IOS_DEVICES and the clones): past it, `claim ios --any` boots and clones none, `up ios` waits for one to shut down. A booted simulator is 2-4 GB | `2` | `1` |
| `VYSU_IOS_SLIM` | the simulators of the pool (VYSU_IOS_DEVICES and the clones) slimmed by [simslim](https://github.com/MobAI-App/simslim) before they boot: the daemons a simulator does not need turned off, persistently, once per simulator. `default`: simslim's own profile, which turns off `apsd` (push); a path: a simslim profile file (`{"except": […], "keep": ["com.apple.apsd"]}`), relative to the project. simslim not on the PATH: stock, said once. Measured on a Mac mini (15 cores) running a login and a flow: three stock clones at a load of 495, six slim ones at 44. Best set per machine, in `~/.vysu/machine.env` | empty (stock) | `.vysu/simslim.json` |
| `VYSU_ANDROID_MEMORY` | the RAM, in MB, an emulator is started with (`-memory`), whatever its AVD says | `3072` | `4096` |
| `VYSU_ANDROID_CORES` | the CPU cores an emulator is started with (`-cores`) | `2` | `4` |
| `VYSU_ANDROID_QUICKBOOT` | `1`: an emulator loads its quickboot snapshot and saves it again when it stops; `0`: a cold boot that saves nothing (`-no-snapshot`). Measured on an API 36 AVD on 12/10, 3 GB / 2 cores: cold boot 12 s and 2 s to stop; quickboot 4 s to boot but 11 s to stop (a 2.7 GB RAM image written each time, 2.8 GB on disk per AVD), and the app process restored as the snapshot left it | `0` | `1` |
| `VYSU_ANDROID_PORT` | the first console port of this account's emulators (`-port`, even): each one takes the first free pair (console, adb) among the 16 from there. A machine setting for a computer several accounts share: one adb server otherwise serves the whole machine and finds every account's emulators on 5554-5585, so one account's vysu claims another's. Set it in each extra account's `~/.vysu/machine.env` with `ANDROID_ADB_SERVER_PORT` (its own adb server) and `ADB_EMU=0` (that server scans no ports, the emulators register with it); the account left on the defaults keeps 5554 and 5037. A shared read-only SDK goes in the same file (`ANDROID_HOME`) | empty (the emulator picks from 5554) | `5600` |
| `VYSU_ANDROID_GPU` | the emulator's `-gpu` mode. `host` draws on the Mac's GPU; an account with no graphical session (an agent account a LaunchDaemon runs) cannot reach it, and the boot never completes: `swiftshader_indirect` draws in software and booted an API 36 AVD in 25 s on a Mac mini | `host` | `swiftshader_indirect` |
| `VYSU_MEMORY_MIN_FREE` | the share of memory free, in %, under which no device boots (macOS: `kern.memorystatus_level`, and the kernel's own pressure at critical, warn being only reported; Linux: MemAvailable; Windows: no floor). A boot under it stops idle devices first, then waits VYSU_LOCK_WAIT, then fails naming what runs. `0`: no floor | `20` | `30` |
| `VYSU_IDLE_MINUTES` | minutes after which a simulator or emulator of the pool, an isolated Metro or the shared Metro vysu started is stopped when nobody claims, locks or uses it (`vysu down idle`, and on the way by `claim`, `up`, `devices` and any boot; a boot that has no room counts a device of its own platform unused for 2 minutes as idle, and stops the longest idle first, no more than it needs). A device is only ever stopped when vysu booted it itself, in the boot running now (a marker each boot writes, matched against the device's start); its use is read from every state folder under `~/.vysu` (claims, locks, records of use) and from every agent-device journal of that device, whatever project opened it. An isolated Metro whose owner is gone is stopped whatever its age; one recorded by vysu 0.9.2, which kept no owner, is left alone. `0`: never | `15` | `30` |
| `VYSU_ANDROID_LOCALE` | the locale forced on the emulator at boot; empty leaves it untouched | empty | `fr-FR` |

The default AVD specs:

```
vysu_pixel8_api36:36:pixel_8:;vysu_pixel10pro_api36:36:pixel_8_pro:hw.lcd.width=1280 hw.lcd.height=2856 hw.lcd.density=480;vysu_pixel4a_api30:30:pixel_4a:
```

In **native mode** `vysu up ios|android` boots the device, applies the locale and the status bar,
installs the app when it is missing and starts a tail of its log into `logs/<platform>-app.log`
(iOS: `simctl spawn … log stream` on the app's process; Android: `logcat --uid` of the package — or,
on an image older than API 31, where `--uid` does not exist, the same uid grepped out of `-v uid` —
so the filter survives a relaunch). There is no Metro, no `adb reverse` and no bundle wait:
`vysu mrelaunch` terminates, applies text size / appearance / language, launches, and waits for
`VYSU_MOBILE_READY_TEXT` — or five seconds when the project names nothing. `vysu mlog` reads that
app log instead of `metro.log`, and `vysu down applog [ios|android]` stops the tails.

In **expo mode** Metro's log is `logs/metro.log` for port 8081 and `logs/metro-<port>.log` for any
other. `vysu mrelaunch` starts the dev-client straight into the Metro of its owner (iOS: the
`--initialUrl` launch argument; Android: the dev-client deep link), sets Expo's dev-menu
preferences so its first-run intro never opens, and starts a tail of that device's JS console
(`logs/<platform>-js-<device>.log`, read by `vysu mlog <platform> --device`). Several sessions share
one Metro by default; `vysu up <platform> --isolated [--port <n>] [--dir <folder>]` starts one for
the calling owner from its own checkout (`logs/metro-<port>.log`, remembered in
`$VYSU_STATE/metro-port.<owner>`), and `vysu down metro` stops it again.

`vysu setup` also writes `~/.vysu/devices.env` with `VYSU_IOS_DEVICE`, `VYSU_IOS_OLD_DEVICE` and
`VYSU_ANDROID_AVDS`: a machine says which devices it has, and a project config still wins over it.

## Services

| Key | Meaning | Default | Example |
|---|---|---|---|
| `VYSU_SERVICES` | the services `vysu up` / `vysu down` know, in start order; `vysu up all` runs them all | empty | `web api db` |

One service, key by key (`<name>` is a name from `VYSU_SERVICES`):

| Key | Meaning | Default |
|---|---|---|
| `VYSU_SERVICE_<name>_CMD` | the command, run through the platform's shell (`sh -c`, `cmd.exe /c` on Windows) in `_DIR`, in the background, logged to `logs/<name>.log`. `{port}` in it is replaced by `_PORT` (or the isolated port) | required |
| `VYSU_SERVICE_<name>_DIR` | where to run it, relative to the project | the project root |
| `VYSU_SERVICE_<name>_PORT` | the port it listens on: what `down` kills, and what `HEALTH=port` waits for | none |
| `VYSU_SERVICE_<name>_HEALTH` | a url to poll, the literal `port` for a TCP listen check, or a command to succeed | `port` when `_PORT` is set, else no wait |
| `VYSU_SERVICE_<name>_ENV` | `k=v` pairs exported to it (`vysu up <name> --env K=V` adds to, and overrides, these) | empty |
| `VYSU_SERVICE_<name>_TIMEOUT` | seconds to wait for `HEALTH` | `30` |
| `VYSU_SERVICE_<name>_STOP` | how to stop it | kill whatever listens on `_PORT` |
| `VYSU_SERVICE_<name>_ISOLATED_PORTS` | the ports `vysu up <name> --isolated` may serve this owner's copy on: a range, a list, or both (`8101-8105`, `8101,8103`) | empty: `--isolated` refused |
| `VYSU_SERVICE_<name>_REFUSE` | why the shared one must not start on this machine, and what to do instead: `vysu up <name>` stops with this text, before even looking at whether something already listens on `_PORT` (it would be someone else's), and `vysu up all` skips it. `--isolated` still runs. A machine setting: set it in `~/.vysu/machine.env` of a computer several people work on, each with their own server | empty |

```bash
VYSU_SERVICE_web_CMD='pnpm --filter web exec vite --port 8100 --strictPort'
VYSU_SERVICE_web_PORT=8100
VYSU_SERVICE_web_HEALTH='http://localhost:8100/'
VYSU_SERVICE_web_ISOLATED_PORTS='8101-8105'
VYSU_SERVICE_db_CMD='make -s dev-up'
VYSU_SERVICE_db_HEALTH='docker exec my-db pg_isready -q'
VYSU_SERVICE_db_STOP='make -s dev-down'
```

An isolated service (`vysu up <name> --isolated [--dir <folder>]`) runs the same `_CMD` from the
checkout the command is run in (the worktree of the repository holding `_DIR`, at the same relative
folder; `--dir` names another), on the first port of `_ISOLATED_PORTS` that nothing listens on and no
other live owner holds, with `PORT` exported, logged to `logs/<name>-<port>.log`. The port reaches the
command through `{port}` in `_CMD`, else by rewriting `_PORT` where `_CMD` and `_HEALTH` spell it
(`vite --port 8100` becomes `vite --port 8101`). The page keeps its address: this owner's browser
sessions launch with `--host-resolver-rules=MAP localhost:<_PORT> localhost:<port>`, so urls, cookies,
storage, an identity provider's callbacks and an API's CORS all still see `http://localhost:<_PORT>`,
while every other owner keeps the shared server. A persona's browser opened for another view (the
shared one, or another owner's) is closed and reopened, its login kept, by the next command that
needs the other view; the page it showed is not reopened, and the command says which page that was
and whose view it served. Two owners working on one persona, one isolated and one not, therefore
close each other's browser at every turn: give each its own persona or slot (`alice@2`). vysu 0.9.2
knows nothing of these rules: a 0.9.2 command drives the browser as it was launched, the isolated
worktree included. `vysu down <name>` stops this owner's isolated copy first; a second one stops
the shared one. `vysu doctor` lists the isolated copies and their owners.

## Push

| Key | Meaning | Default | Example |
|---|---|---|---|
| `VYSU_PUSH` | the drivers enabled, comma-separated: `apns-sim` (iOS simulator) · `webhook` · `fcm` | empty | `apns-sim,webhook` |
| `VYSU_PUSH_WEBHOOK_URL` | the endpoint the `webhook` driver posts to | empty | `https://internal.example.com/api/dev/push` |
| `VYSU_FCM_SA` | a service account file under the state folder, for the `fcm` driver | empty | `fcm-service-account.json` |
| `VYSU_FCM_SCOPE` | the OAuth scope the `fcm` driver asks for | the Firebase messaging scope | `https://www.googleapis.com/auth/firebase.messaging` |
| `VYSU_FCM_ENDPOINT` | where a send goes instead of the real FCM endpoint — tests only | the real endpoint | `http://localhost:8099/v1/projects/demo/messages:send` |

Presets are files `.vysu/push/<preset>.json`, with `{{field}}` placeholders filled by
`--field k=v` and then by the persona's own variables.

## Video

| Key | Meaning | Default | Example |
|---|---|---|---|
| `VYSU_THEME` | the theme `vysu cut --draft` writes into the new `cut.json`: `themes/<name>/theme.json` beside the config first, then the engine's own. A render reads the theme from `cut.json`, never from this key | `default` | `my-brand` |

## Keys that live in the environment only

These are not written to `.vysu/config`; they are exported for one command or one shell.

| Key | Meaning | Default |
|---|---|---|
| `VYSU_CONFIG` | a config file to use, so one can be tried from outside its project | discovered by walking up from `$PWD` |
| `VYSU_PROJECT_DIR` | the project root, instead of discovering it | discovered |
| `VYSU_DIR` | read-only, exported by the engine: the folder the loaded config sits in, where its themes, connectors, push presets and commands are looked up. `$VYSU_PROJECT_DIR/.vysu` unless `VYSU_CONFIG` names a config elsewhere | resolved from the config |
| `VYSU_PERSONAS` | the personas file, so one can be tried without moving the state folder | `$VYSU_STATE/personas.env` |
| `VYSU_SHOTS` | the shots folder | `$VYSU_STATE/shots` |
| `VYSU_LOCK_WAIT` | seconds a command waits for a busy device or session before giving up, and `claim --any` for a free device | `90` |
| `VYSU_MOBILE_TIMEOUT` | seconds a mobile command may run once it holds a device; `up`, `claim`, `release`, `mlogin` and `mrelaunch` get twice that. `mdo`, `mflow` and `mrec` get that much per step (each step starts the count again, a `relaunch` step and each run of an `mdo` matrix twice that), so a long script that keeps moving is never cut. A stream has no ceiling: `vysu adb logcat` (without `-d`, `-c`, `-t`), `vysu simctl … log stream`, `vysu simctl io … recordVideo`. Past it, the processes the command waits on are killed (adb, xcrun, agent-device; never the emulator, the simulator or Metro), its locks are given back, a claim it was making goes, and it exits 124 with « vysu: <cmd> stopped after Ns (VYSU_MOBILE_TIMEOUT) while <what> » (a step runner: « stopped: one step ran Ns »). `0`: no ceiling | `300` |
| `VYSU_WEB_TIMEOUT` | seconds one agent-browser call may take before vysu stops it (a batch gets 30 s more per command it holds); past it, the session's browser is stopped too, since a page script that never settles holds every later call of that session, and the next command reopens it with the login it had saved. `0`: no ceiling | `60` |
| `VYSU_WEB_SLOTS` | browser sessions per persona that `claim <persona> --any` picks from (`<persona>`, `<persona>@2`…), each a headless browser of its own | `4` |
| `VYSU_CHECKER_MODELS` | the model a visual-checker sub-agent runs on, per agent tool, as `family=model` pairs (`claude=sonnet,codex=gpt-5.6-luna`); the family is the caller's name as vysu detects it (`claude:41234` → `claude`). `vysu checker` answers for the caller, `vysu init` writes the Claude Code definition with it | empty: inherit the caller's model |
| `VYSU_OWNER` | who a lock, a claim and a device choice are attributed to. A detected owner is `<name>:<pid>`: once that process is gone, its claims are dropped. The sub-agents of one session run under that same process, so they are one owner: while it holds two devices of a platform, a command that does not name its device (`VYSU_IOS_DEVICE` / `VYSU_ANDROID_AVD`) is refused | the agent or terminal above the command |
| `VYSU_ENGINE` | the engine directory, exported to project commands and to the render script | resolved from `bin/vysu` |
| `VYSU_UI_GLOBS` | read by the Stop hook only (`templates/hooks/stop-reminder.sh`, or `stop-reminder.mjs` where there is no bash): which changed files count as UI | `**/*.tsx,**/*.vue,**/*.svelte,**/*.css` |
| `VYSU_RUNTIME` | what `bin/vysu` and `bin\vysu.cmd` run the engine on: `node`, or `bun` | `node` |
| `VYSU_AGENT_DEVICE` | `cli` makes every device call a run of the `agent-device` command instead of a call to its library (loaded from the package that command runs, when it is at least `AGENT_DEVICE_MIN` of `tools.env`): the same requests, one Node start-up each | empty: the library |
| `VYSU_DEBUG` | `mobile` prints, on stderr, when a relaunch handed the bundle over, what each look at Metro's log and at the screen found, and when it decided the app was on the launcher | empty |

Personas themselves are not config: they live in `personas.env` under the state folder, mode 600,
written by `vysu persona add|set|import` and read as `VYSU_PERSONA_<NAME>_<KEY>`.
A name may hold `_`, and so may a key (`FCM_TOKEN_IOS`): a persona is declared by its `_EMAIL`
key, every other key belongs to the longest declared name it starts with, and an `import` leaves
behind, and names, the keys that belong to no persona (a fixture id kept next to the credentials
belongs in `.vysu/config`). One reader does this for `persona list`, `import` and `doctor`:
`src/core/personas.ts`.
