/**
 * Launcher Script SIMOBILE (UAS)
 * Menjalankan REST API Backend (http://localhost:3000) dan Ionic Angular Dev Server (http://localhost:4200) sekaligus.
 */
const { spawn } = require('child_process');
const path = require('path');

const apiProcess = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
  stdio: 'inherit'
});

const ngProcess = spawn(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['-y', 'node@24', './node_modules/@angular/cli/bin/ng.js', 'serve', '--open'],
  {
    cwd: path.join(__dirname, '..'),
    stdio: 'inherit',
    shell: true
  }
);

process.on('SIGINT', () => {
  apiProcess.kill();
  ngProcess.kill();
  process.exit(0);
});
