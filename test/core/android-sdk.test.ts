// Where the Android SDK is, and the Android environment handed to adb, the emulator and agent-device:
// a settings file first (as a sourced file set it), then the environment. Each case runs in a process
// of its own whose HOME is empty: the machine's own ~/.vysu/machine.env (where a shared computer sets
// ANDROID_HOME) must not decide the answer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { TS_FLAGS } from '../node-ts.ts';

const configTs = pathToFileURL(join(import.meta.dirname, '..', '..', 'src', 'core', 'config.ts')).href;

function load(proj: string, home: string, env: Record<string, string>): { sdk: string; android: Record<string, string> } {
  const probe = join(proj, 'probe.ts');
  writeFileSync(
    probe,
    `import { Config } from ${JSON.stringify(configTs)};\n` +
      `const c = Config.load(process.env, process.cwd());\n` +
      `process.stdout.write(JSON.stringify({ sdk: c.androidSdk, android: c.androidEnv }));\n`,
  );
  const clean = Object.fromEntries(
    Object.entries(process.env).filter(([k]) => !['ANDROID_HOME', 'ANDROID_SDK_ROOT', 'ANDROID_ADB_SERVER_PORT', 'ADB_EMU'].includes(k)),
  );
  const r = spawnSync(process.execPath, [...TS_FLAGS, probe], {
    cwd: proj,
    env: { ...clean, HOME: home, USERPROFILE: home, VYSU_PROJECT_DIR: proj, ...env },
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

function project(): { proj: string; home: string } {
  const proj = mkdtempSync(join(tmpdir(), 'vysu-sdk-'));
  const home = mkdtempSync(join(tmpdir(), 'vysu-sdk-home-'));
  mkdirSync(join(proj, '.vysu'));
  mkdirSync(join(home, '.vysu'));
  return { proj, home };
}

test('ANDROID_HOME from the config wins over the environment, which wins over the default', () => {
  const { proj, home } = project();
  writeFileSync(join(proj, '.vysu', 'config'), 'ANDROID_HOME=/from/config\n');
  assert.equal(load(proj, home, { ANDROID_HOME: '/from/env' }).sdk, '/from/config');
  writeFileSync(join(proj, '.vysu', 'config'), 'ANDROID_SDK_ROOT=/root/from/config\n');
  assert.equal(load(proj, home, { ANDROID_HOME: '/from/env' }).sdk, '/from/env');
  assert.equal(load(proj, home, {}).sdk, '/root/from/config');
});

test('the Android environment machine.env sets, handed to adb, the emulator and agent-device', () => {
  const { proj, home } = project();
  writeFileSync(
    join(home, '.vysu', 'machine.env'),
    'ANDROID_HOME=/opt/android-sdk\nANDROID_ADB_SERVER_PORT=5039\nADB_EMU=0\nVYSU_ANDROID_PORT=5600\n',
  );
  const r = load(proj, home, {});
  assert.equal(r.sdk, '/opt/android-sdk');
  assert.deepEqual(r.android, { ANDROID_HOME: '/opt/android-sdk', ANDROID_ADB_SERVER_PORT: '5039', ADB_EMU: '0' });
});
