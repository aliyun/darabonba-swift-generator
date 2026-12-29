'use strict';

// Run the generated product against a real Core. No cloud account is needed.
const assert = require('assert');
const http = require('http');
const { spawn } = require('child_process');
const args = process.argv.slice(2);
assert(args.length, 'Expected the SDK probe command');
const mode = process.env.ECS_TEST_MODE || 'provided';
assert(['provided', 'local', 'disabled', 'legacy'].includes(mode));
const calls = [];
const server = http.createServer((request, response) => {
  calls.push(request.headers['user-agent']);
  request.resume();
  response.writeHead(200, { 'Content-Type': 'application/json' });
  response.end('{"RequestId":"local-ecs-test"}');
});
server.listen(0, '127.0.0.1', () => {
  const child = spawn(args[0], args.slice(1), {
    stdio: 'inherit',
    env: { ...process.env, ECS_TEST_ENDPOINT: '127.0.0.1:' + server.address().port }
  });
  const timeout = setTimeout(() => child.kill(), 60000);
  child.on('error', error => {
    clearTimeout(timeout);
    server.close();
    throw error;
  });
  child.on('close', code => {
    clearTimeout(timeout);
    server.close();
    assert.strictEqual(code, 0, 'DescribeRegions failed');
    assert.strictEqual(calls.length, 1);
    assert(calls[0], 'missing User-Agent');
    const ua = calls[0];
    if (mode === 'disabled') {
      assert(!ua.includes('acua/'));
      assert(!ua.includes('acuc/'));
    } else {
      assert(ua.includes(' acuc/0.1 (example/1.0)'));
      if (mode === 'legacy') {
        assert(/acua\/0\.5\.0\b/.test(ua));
      } else {
        assert.strictEqual(ua.split(' acua/').length, 2);
        assert(ua.includes(' acua/1.0.0 ('));
        const version = /[(;]pv=([^;)]+)/.exec(ua);
        assert(version);
        assert.strictEqual(version[1], process.env.ECS_EXPECTED_PV || 'u');
        assert((mode === 'local' ? /[(;]ep=l[;)]/ : /[(;]ep=p[;)]/).test(ua));
      }
    }
    if (mode === 'disabled' || mode === 'legacy') {
      assert(!/[(;](ep|pv)=/.test(ua));
    }
    assert(ua.includes('example/1.0'));
    console.log(calls[0]);
  });
});
