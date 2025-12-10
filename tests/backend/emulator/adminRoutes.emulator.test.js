/**
 * /api/admin integration tests against the Firebase emulators.
 *
 * Real ID tokens from the Auth emulator go through verifyAdmin, and the real
 * services (user management, roles, audit log, news sources) read and write
 * the Firestore emulator. Nothing is mocked.
 */
const request = require('supertest');
const admin = require('firebase-admin');
const { RUN_ID, assertEmulatorsUp, createUser, deleteUsers, deleteWhere } = require('./helpers');

let app;
let adminUser;
let fsAdminUser; // admin via Firestore document only (no custom claim)
let reader;
let target;
const createdSourceIds = [];

const auth = (user) => ({ Authorization: `Bearer ${user.idToken}` });

beforeAll(async () => {
  await assertEmulatorsUp();
  app = require('../../../src/backend/src/server');

  adminUser = await createUser('admin', { isAdmin: true });
  reader = await createUser('reader');
  target = await createUser('target');

  fsAdminUser = await createUser('fsadmin');
  await admin.firestore().collection('users').doc(fsAdminUser.uid).set({ isAdmin: true }, { merge: true });
});

afterAll(async () => {
  const db = admin.firestore();
  await Promise.all(createdSourceIds.map((id) => db.collection('newsSources').doc(id).delete()));
  await deleteWhere('adminAuditLogs', 'adminUid', [adminUser?.uid].filter(Boolean));
  await deleteUsers([adminUser?.uid, reader?.uid, target?.uid, fsAdminUser?.uid]);
});

describe('verifyAdmin middleware', () => {
  test('401 without a bearer token', async () => {
    const res = await request(app).get('/api/admin/users');
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/No token/);
  });

  test('401 for a token the emulator did not issue', async () => {
    const res = await request(app).get('/api/admin/users').set('Authorization', 'Bearer not-a-jwt');
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/Invalid or expired/);
  });

  test('403 for a signed-in non-admin', async () => {
    const res = await request(app).get('/api/admin/users').set(auth(reader));
    expect(res.status).toBe(403);
  });

  test('allows an admin via custom claim', async () => {
    const res = await request(app).get('/api/admin/roles/admins').set(auth(adminUser));
    expect(res.status).toBe(200);
  });

  test('an admin response is not served from cache to an anonymous caller', async () => {
    const authed = await request(app).get('/api/admin/roles/admins').set(auth(adminUser));
    expect(authed.status).toBe(200);
    expect(authed.headers['cache-control']).toBe('private, no-store');

    const anon = await request(app).get('/api/admin/roles/admins');
    expect(anon.status).toBe(401);
  });

  test('allows an admin via the Firestore isAdmin fallback', async () => {
    const res = await request(app).get('/api/admin/roles/admins').set(auth(fsAdminUser));
    expect(res.status).toBe(200);
  });
});

describe('user management', () => {
  test('lists users including the ones we created', async () => {
    const res = await request(app).get('/api/admin/users').set(auth(adminUser));
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const uids = res.body.data.map((u) => u.uid);
    expect(uids).toEqual(expect.arrayContaining([reader.uid, target.uid]));
  });

  test('returns user statistics', async () => {
    const res = await request(app).get('/api/admin/users/statistics').set(auth(adminUser));
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.statistics.totalUsers).toBeGreaterThanOrEqual(4);
  });

  test('search requires q and finds by email', async () => {
    const missing = await request(app).get('/api/admin/users/search').set(auth(adminUser));
    expect(missing.status).toBe(400);

    const res = await request(app)
      .get('/api/admin/users/search')
      .query({ q: `target.${RUN_ID}` })
      .set(auth(adminUser));
    expect(res.status).toBe(200);
    expect(res.body.users.map((u) => u.uid)).toContain(target.uid);
  });

  test('gets one user, 404 for an unknown uid', async () => {
    const ok = await request(app).get(`/api/admin/users/${target.uid}`).set(auth(adminUser));
    expect(ok.status).toBe(200);
    expect(ok.body.user.email).toBe(target.email);

    const missing = await request(app).get('/api/admin/users/no-such-user').set(auth(adminUser));
    expect(missing.status).toBe(404);
  });

  test('status update validates input and blocks self-disable', async () => {
    const bad = await request(app)
      .patch(`/api/admin/users/${target.uid}/status`)
      .set(auth(adminUser))
      .send({ disabled: 'yes' });
    expect(bad.status).toBe(400);

    const self = await request(app)
      .patch(`/api/admin/users/${adminUser.uid}/status`)
      .set(auth(adminUser))
      .send({ disabled: true });
    expect(self.status).toBe(400);
    expect(self.body.message).toMatch(/your own account/);
  });

  test('disables and re-enables a user in Firebase Auth, with audit entries', async () => {
    const off = await request(app)
      .patch(`/api/admin/users/${target.uid}/status`)
      .set(auth(adminUser))
      .send({ disabled: true });
    expect(off.status).toBe(200);
    expect((await admin.auth().getUser(target.uid)).disabled).toBe(true);

    const on = await request(app)
      .patch(`/api/admin/users/${target.uid}/status`)
      .set(auth(adminUser))
      .send({ disabled: false });
    expect(on.status).toBe(200);
    expect((await admin.auth().getUser(target.uid)).disabled).toBe(false);

    const history = await request(app)
      .get(`/api/admin/audit/target/user/${target.uid}`)
      .set(auth(adminUser));
    expect(history.status).toBe(200);
    expect(history.body.count).toBeGreaterThanOrEqual(2);
  });

  test('blocks self-delete', async () => {
    const res = await request(app).delete(`/api/admin/users/${adminUser.uid}`).set(auth(adminUser));
    expect(res.status).toBe(400);
  });
});

describe('role management', () => {
  test('promotes a user (claim + Firestore) and refuses to do it twice', async () => {
    const res = await request(app).post(`/api/admin/users/${target.uid}/promote`).set(auth(adminUser)).send({});
    expect(res.status).toBe(200);
    expect(res.body.data.isAdmin).toBe(true);

    const record = await admin.auth().getUser(target.uid);
    expect(record.customClaims.isAdmin).toBe(true);

    const role = await request(app).get(`/api/admin/users/${target.uid}/role`).set(auth(adminUser));
    expect(role.body.data).toMatchObject({ authIsAdmin: true, firestoreIsAdmin: true, consistent: true });

    const again = await request(app).post(`/api/admin/users/${target.uid}/promote`).set(auth(adminUser)).send({});
    expect(again.status).toBe(400);
    expect(again.body.message).toMatch(/already an admin/);
  });

  test('lists the promoted user among admins', async () => {
    const res = await request(app).get('/api/admin/roles/admins').set(auth(adminUser));
    expect(res.body.data.map((a) => a.uid)).toContain(target.uid);
  });

  test('demotes the user again', async () => {
    const res = await request(app).post(`/api/admin/users/${target.uid}/demote`).set(auth(adminUser)).send({});
    expect(res.status).toBe(200);
    const record = await admin.auth().getUser(target.uid);
    expect(record.customClaims?.isAdmin).not.toBe(true);
  });

  test('refuses self-promotion and self-demotion', async () => {
    const p = await request(app).post(`/api/admin/users/${adminUser.uid}/promote`).set(auth(adminUser)).send({});
    const d = await request(app).post(`/api/admin/users/${adminUser.uid}/demote`).set(auth(adminUser)).send({});
    expect(p.status).toBe(400);
    expect(d.status).toBe(400);
  });

  test('promoting an unknown user fails and is audited as a failure', async () => {
    const res = await request(app).post('/api/admin/users/ghost-user/promote').set(auth(adminUser)).send({});
    expect(res.status).toBe(400);

    const logs = await request(app)
      .get('/api/admin/audit/logs')
      .query({ adminUid: adminUser.uid, targetId: 'ghost-user' })
      .set(auth(adminUser));
    expect(logs.status).toBe(200);
    expect(logs.body.logs.some((l) => l.status === 'failure')).toBe(true);
  });
});

describe('audit log', () => {
  test('my-actions returns this admin\'s actions', async () => {
    const res = await request(app).get('/api/admin/audit/my-actions').set(auth(adminUser));
    expect(res.status).toBe(200);
    expect(res.body.count).toBeGreaterThan(0);
    expect(res.body.data.every((a) => a.adminUid === adminUser.uid)).toBe(true);
  });

  test('statistics aggregates actions', async () => {
    const res = await request(app).get('/api/admin/audit/statistics').set(auth(adminUser));
    expect(res.status).toBe(200);
    expect(res.body.data.totalActions).toBeGreaterThan(0);
  });
});

describe('news sources', () => {
  const url = `https://example.test/${RUN_ID}/rss.xml`;

  test('validates required fields and URL format', async () => {
    const missing = await request(app).post('/api/admin/sources').set(auth(adminUser)).send({ name: 'x' });
    expect(missing.status).toBe(400);

    const badUrl = await request(app)
      .post('/api/admin/sources')
      .set(auth(adminUser))
      .send({ name: 'x', url: 'not a url', category: 'world', source: 'Test' });
    expect(badUrl.status).toBe(400);
  });

  test('create, read, update, toggle and delete a source', async () => {
    const created = await request(app)
      .post('/api/admin/sources')
      .set(auth(adminUser))
      .send({ name: `Test feed ${RUN_ID}`, url, category: 'world', source: 'Test' });
    expect(created.status).toBe(201);
    const id = created.body.data.id;
    createdSourceIds.push(id);

    const dup = await request(app)
      .post('/api/admin/sources')
      .set(auth(adminUser))
      .send({ name: 'dup', url, category: 'world', source: 'Test' });
    expect(dup.status).toBe(409);

    const got = await request(app).get(`/api/admin/sources/${id}`).set(auth(adminUser));
    expect(got.body.data.url).toBe(url);

    const listed = await request(app).get('/api/admin/sources').query({ category: 'world' }).set(auth(adminUser));
    expect(listed.body.data.map((s) => s.id)).toContain(id);

    const updated = await request(app)
      .put(`/api/admin/sources/${id}`)
      .set(auth(adminUser))
      .send({ name: 'Renamed feed' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.name).toBe('Renamed feed');

    const toggled = await request(app).patch(`/api/admin/sources/${id}/toggle`).set(auth(adminUser)).send({});
    expect(toggled.body.data.enabled).toBe(false);

    const enabled = await request(app).patch(`/api/admin/sources/${id}/enable`).set(auth(adminUser)).send({});
    expect(enabled.body.data.enabled).toBe(true);

    const disabled = await request(app).patch(`/api/admin/sources/${id}/disable`).set(auth(adminUser)).send({});
    expect(disabled.body.data.enabled).toBe(false);

    const stats = await request(app).get('/api/admin/sources/statistics').set(auth(adminUser));
    expect(stats.status).toBe(200);

    const cats = await request(app).get('/api/admin/sources/categories?enabledOnly=false').set(auth(adminUser));
    expect(cats.body.data).toContain('world');

    const del = await request(app).delete(`/api/admin/sources/${id}`).set(auth(adminUser));
    expect(del.status).toBe(200);
    createdSourceIds.pop();

    const gone = await request(app).get(`/api/admin/sources/${id}`).set(auth(adminUser));
    expect(gone.status).toBe(404);
  });

  test('404s for update, toggle, delete, enable and disable of a missing source', async () => {
    const id = `missing-${RUN_ID}`;
    const results = await Promise.all([
      request(app).put(`/api/admin/sources/${id}`).set(auth(adminUser)).send({ name: 'x' }),
      request(app).patch(`/api/admin/sources/${id}/toggle`).set(auth(adminUser)).send({}),
      request(app).delete(`/api/admin/sources/${id}`).set(auth(adminUser)),
      request(app).patch(`/api/admin/sources/${id}/enable`).set(auth(adminUser)).send({}),
      request(app).patch(`/api/admin/sources/${id}/disable`).set(auth(adminUser)).send({})
    ]);
    results.forEach((r) => expect(r.status).toBe(404));
  });

  test('manual category sync reports the current categories', async () => {
    const res = await request(app)
      .post('/api/admin/sync/categories')
      .set(auth(adminUser))
      .send({ notifyUsers: false });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.currentCategories)).toBe(true);
  });
});
