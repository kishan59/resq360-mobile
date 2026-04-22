const { spawnSync, execSync } = require('child_process');
const { ensureLocalProperties } = require('./prepare-android');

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

const setupShortPath = (projectRoot) => {
  if (process.platform !== 'win32') return { cwd: projectRoot, cleanup: null };
  if (projectRoot.length < 70) return { cwd: projectRoot, cleanup: null };

  const drive = 'R:';
  try {
    execSync(`subst ${drive} /d`, { stdio: 'ignore' });
  } catch {
    // ignore when drive is not currently mapped
  }

  execSync(`subst ${drive} "${projectRoot}"`, { stdio: 'inherit' });
  const mappedCwd = `${drive}\\`;

  const cleanup = () => {
    try {
      execSync(`subst ${drive} /d`, { stdio: 'inherit' });
    } catch {
      // no-op
    }
  };

  return { cwd: mappedCwd, cleanup };
};

const main = () => {
  const projectRoot = process.cwd();
  const { cwd, cleanup } = setupShortPath(projectRoot);

  try {
    console.log(`[android:dev] Using project path: ${cwd}`);
    run('npx', ['expo', 'prebuild', '--platform', 'android'], cwd);
    ensureLocalProperties(cwd);
    run('npx', ['expo', 'run:android'], cwd);
  } finally {
    if (cleanup) cleanup();
  }
};

main();
