const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const run = (command, args, cwd) => {
  const isWin = process.platform === 'win32';
  const cmd = isWin && command === 'npx' ? 'npx.cmd' : command;
  const result = spawnSync(cmd, args, {
    cwd,
    stdio: 'inherit',
    shell: true,
    env: process.env,
  });

  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} failed with exit code ${result.status}`);
  }
};

const resolveSdkPath = () => {
  const envSdk = process.env.ANDROID_SDK_ROOT || process.env.ANDROID_HOME;
  if (envSdk) return envSdk;

  if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
    return path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk');
  }

  return null;
};

const ensureLocalProperties = (projectRoot) => {
  let androidDir = path.join(projectRoot, 'android');
  if (!fs.existsSync(androidDir)) {
    console.log('[prepare-android] android directory not found. Running expo prebuild...');
    run('npx', ['expo', 'prebuild', '--platform', 'android'], projectRoot);
    androidDir = path.join(projectRoot, 'android');
  }

  if (!fs.existsSync(androidDir)) {
    console.log('[prepare-android] android directory still missing after prebuild.');
    return false;
  }

  const sdkPath = resolveSdkPath();
  if (!sdkPath) {
    console.log('[prepare-android] Android SDK path not found (ANDROID_SDK_ROOT/ANDROID_HOME missing).');
    return false;
  }

  const localPropertiesPath = path.join(androidDir, 'local.properties');
  const escapedSdkPath = sdkPath.replace(/\\/g, '\\\\');
  const content = `sdk.dir=${escapedSdkPath}\n`;

  fs.writeFileSync(localPropertiesPath, content, 'utf8');
  console.log(`[prepare-android] Wrote ${localPropertiesPath}`);
  return true;
};

if (require.main === module) {
  const projectRoot = process.cwd();
  const ok = ensureLocalProperties(projectRoot);
  process.exit(ok ? 0 : 1);
}

module.exports = {
  ensureLocalProperties,
};
