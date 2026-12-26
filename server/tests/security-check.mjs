const API = 'http://localhost:5000/api/v1';
const stamp = Date.now();

async function call(method, url, token, body) {
  const form = body instanceof FormData;
  const res = await fetch(API + url, {
    method,
    headers: { ...(token && { Authorization: 'Bearer ' + token }), ...(!form && { 'Content-Type': 'application/json' }) },
    body: body && (form ? body : JSON.stringify(body)),
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text).data; } catch {}
  return { status: res.status, data };
}
const user = async (name) => {
  const r = await call('POST', '/auth/register', null, { name, username: name + stamp, email: name + stamp + '@test.local', password: 'TestPass123!' });
  if (r.status !== 201) throw new Error('Could not register: ' + r.status);
  return r.data;
};
let failed = 0;
function check(label, ok, status) {
  if (!ok) failed++;
  console.log((ok ? 'PASS ' : 'FAIL ') + label + ' [' + status + ']');
}
const refused = (label, r) => check(label, [401, 403, 404].includes(r.status), r.status);
const allowed = (label, r) => check(label, r.status < 300, r.status);

const owner = await user('owner');
const other = await user('other');
const a = owner.accessToken, b = other.accessToken;

const form = new FormData();
form.append('file', new Blob(['secret'], { type: 'text/plain' }), 'secret.txt');
const up = await call('POST', '/files/upload', a, form);
allowed('Owner can upload', up);
const id = up.data.id ?? up.data.file.id;

refused('No login is refused', await call('GET', '/files', null));
refused('Stranger cannot download', await call('GET', `/files/${id}/download`, b));
refused('Stranger cannot rename', await call('PATCH', `/files/${id}`, b, { name: 'x.txt' }));
refused('Stranger cannot delete', await call('DELETE', `/files/${id}`, b));
refused('Stranger cannot zip it', await call('POST', '/zip/files', b, { fileIds: [id] }));
refused('Stranger cannot share it', await call('POST', '/shares/direct', b, { fileId: id, targetUserId: owner.user.id, role: 'VIEWER' }));
refused('Normal user is not admin', await call('GET', '/admin/users', b));
refused('No free subscription', await call('POST', '/subscriptions', b, { planId: id }));

allowed('Owner can share as Viewer', await call('POST', '/shares/direct', a, { fileId: id, targetUserId: other.user.id, role: 'VIEWER' }));
allowed('Viewer can download', await call('GET', `/files/${id}/download`, b));
refused('Viewer cannot rename', await call('PATCH', `/files/${id}`, b, { name: 'x.txt' }));
refused('Viewer cannot delete', await call('DELETE', `/files/${id}`, b));

const mine = (await call('GET', '/shares/my', a)).data;
const share = (Array.isArray(mine) ? mine : mine.shares).find((s) => s.fileId === id);
allowed('Owner can remove access', await call('DELETE', `/shares/${share.id}`, a));
refused('Access really removed', await call('GET', `/files/${id}/download`, b));

await call('DELETE', `/files/${id}`, a);
console.log(failed ? failed + ' CHECK(S) FAILED' : 'ALL SECURITY CHECKS PASSED');
