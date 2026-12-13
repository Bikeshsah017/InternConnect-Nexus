const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const path = require('node:path');
const { applicant } = require('./fixture');

async function startServer() {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, PORT: '0' },
    windowsHide: true,
  });
  const [data] = await once(child.stdout, 'data');
  const origin = String(data).match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  return {
    get: (url) => fetch(origin + url),
    post: (fields) => {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(fields))
        for (const item of [].concat(value)) params.append(key, item);
      return fetch(origin + '/submit', {
        method: 'POST',
        body: params,
        redirect: 'manual',
      });
    },
    origin,
    stop: async () => {
      const stopped = once(child, 'exit');
      child.kill();
      await stopped;
    },
  };
}
test('registration HTTP lifecycle and process restart', async (t) => {
  let server = await startServer();
  t.after(() => server.stop());
  let location;
  await t.test('empty dashboard and server-rendered HTML form', async () => {
    assert.match(
      await (await server.get('/registrations')).text(),
      /No registrations yet/,
    );
    assert.match(
      await (await server.get('/')).text(),
      /method="post" action="\/submit"/,
    );
  });
  await t.test(
    'direct invalid submissions return 400 and preserve safe values',
    async () => {
      const result = await server.post({ ...applicant, email: 'invalid' });
      assert.equal(result.status, 400);
      const html = await result.text();
      assert.match(html, /value="Alex Morgan"/);
      assert.match(html, /Enter a valid email/);
      assert.equal((await server.post({})).status, 400);
      assert.equal(
        (await server.post({ ...applicant, motivation: 'a'.repeat(17000) }))
          .status,
        400,
      );
      assert.equal(
        (
          await fetch(server.origin + '/submit', {
            method: 'POST',
            body: 'malformed',
          })
        ).status,
        400,
      );
      assert.match(
        await (await server.get('/registrations')).text(),
        /No registrations yet/,
      );
    },
  );
  await t.test(
    'valid HTML form POST stores record then redirects to UUID receipt',
    async () => {
      const result = await server.post({
        ...applicant,
        motivation: 'Learning <b>accessible forms</b> in this local demo.',
      });
      assert.equal(result.status, 303);
      location = result.headers.get('location');
      assert.match(location, /^\/success\/[a-f0-9-]{36}$/);
    },
  );
  await t.test(
    'refresh renders escaped summary and adds no records',
    async () => {
      for (let i = 0; i < 2; i++) {
        const response = await server.get(location);
        assert.equal(response.status, 200);
        const html = await response.text();
        assert.match(html, /Learning &lt;b&gt;accessible forms&lt;\/b&gt;/);
        assert.match(html, /HTML, CSS/);
        assert.ok(!html.includes('<b>accessible forms'));
      }
    },
  );
  await t.test(
    'duplicate email returns 409, dashboard contains only one fictional record',
    async () => {
      const duplicate = await server.post({
        ...applicant,
        email: ' ALEX@example.com ',
      });
      assert.equal(duplicate.status, 409);
      assert.match(await duplicate.text(), /already registered/);
      const html = await (await server.get('/registrations')).text();
      assert.equal(html.split('IC-00001').length, 2);
      assert.ok(!html.includes(location.split('/').pop()));
      assert.match(html, /Frontend Development/);
      assert.match(html, /Total registrations<\/small><strong>1/);
      assert.ok(!html.includes(applicant.email));
    },
  );
  await t.test('unknown routes and missing IDs return 404', async () => {
    for (const url of ['/missing', '/success/unknown'])
      assert.equal((await server.get(url)).status, 404);
  });
  await t.test('restarting the actual server clears the record', async () => {
    await server.stop();
    server = await startServer();
    assert.equal((await server.get(location)).status, 404);
    assert.match(
      await (await server.get('/registrations')).text(),
      /No registrations yet/,
    );
  });
});
