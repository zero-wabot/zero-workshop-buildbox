// صندوق بناء صغير على Wispbyte: بيقول إصدار Node، وبيشغّل npm install + build لمشروع في مجلد work.
// مفيش أي أسرار جوه الملف: التوكن بييجي من متغيّر بيئة BOT_BUILD_TOKEN في لوحة Wispbyte.
const http = require('http');
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.SERVER_PORT || process.env.PORT || 3000);
const WORK = path.join(__dirname, 'work');
const TOKEN = String(process.env.BOT_BUILD_TOKEN || '');
const started = Date.now();

function run(cmd, args, cwd) {
  return new Promise(function (resolve) {
    execFile(cmd, args, { cwd: cwd, timeout: 600000, maxBuffer: 4 * 1024 * 1024 }, function (err, stdout, stderr) {
      resolve({ ok: !err, code: err && typeof err.code === 'number' ? err.code : (err ? 1 : 0), stdout: String(stdout || '').slice(-4000), stderr: String(stderr || '').slice(-2000) });
    });
  });
}

const server = http.createServer(function (req, res) {
  const send = function (code, obj) { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };
  if (req.method === 'GET' && (req.url === '/health' || req.url === '/')) {
    return send(200, { ok: true, service: 'zero-build-box', node: process.version, uptime_s: Math.round((Date.now() - started) / 1000), work_dir: fs.existsSync(WORK) });
  }
  if (req.method === 'POST' && req.url === '/build') {
    if (!TOKEN || req.headers['x-build-token'] !== TOKEN) return send(401, { ok: false, error: 'unauthorized' });
    if (!fs.existsSync(path.join(WORK, 'package.json'))) return send(400, { ok: false, error: 'no_package_json_in_work' });
    (async function () {
      const t0 = Date.now();
      const install = await run('npm', ['install', '--no-audit', '--no-fund'], WORK);
      if (!install.ok) return send(500, { ok: false, stage: 'install', ms: Date.now() - t0, out: install.stdout, err: install.stderr });
      const build = await run('npm', ['run', 'build', '--if-present'], WORK);
      return send(build.ok ? 200 : 500, { ok: build.ok, stage: 'build', ms: Date.now() - t0, install_ms: install.code, out: build.stdout, err: build.stderr });
    })();
    return;
  }
  return send(404, { ok: false, error: 'not_found' });
});

server.listen(PORT, function () { console.log('zero-build-box listening on ' + PORT + ' · node ' + process.version); });
