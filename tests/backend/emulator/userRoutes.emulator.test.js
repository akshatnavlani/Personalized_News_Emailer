/**
 * /api/user preference flow against the Firebase emulators: real ID tokens
 * through requireOwner, real reads/writes of
 * users/{uid}/preferences/settings in Firestore.
 */
const request = require('supertest');
const admin = require('firebase-admin');
const { assertEmulatorsUp, createUser, deleteUsers } = require('./helpers');

let app;
let alice;
let bob;

const auth = (user) => ({ Authorization: `Bearer ${user.idToken}` });
const prefsDoc = (uid) =>
  admin.firestore().collection('users').doc(uid).collection('preferences').doc('settings');

const validPrefs = {
  categories: ['technology', 'world'],
  frequency: 'daily',
  deliveryTime: '07:30',
  keywords: 'ai, chips',
  articleCount: 8
};

beforeAll(async () => {
  await assertEmulatorsUp();
  app = require('../../../src/backend/src/server');
  alice = await createUser('alice');
  bob = await createUser('bob');
});

afterAll(async () => {
  await Promise.all([alice, bob].filter(Boolean).map((u) => prefsDoc(u.uid).delete().catch(() => {})));
  await deleteUsers([alice?.uid, bob?.uid]);
});

describe('ownership (requireOwner with real tokens)', () => {
  test('401 without a token', async () => {
    const res = await request(app).get(`/api/user/preferences/${alice.uid}`);
    expect(res.status).toBe(401);
  });

  test('403 when Bob reads or writes Alice\'s preferences', async () => {
    const read = await request(app).get(`/api/user/preferences/${alice.uid}`).set(auth(bob));
    const write = await request(app).put(`/api/user/preferences/${alice.uid}`).set(auth(bob)).send(validPrefs);
    const patch = await request(app).patch(`/api/user/preferences/${alice.uid}`).set(auth(bob)).send({ frequency: 'weekly' });
    expect([read.status, write.status, patch.status]).toEqual([403, 403, 403]);
  });
});

describe('preferences lifecycle', () => {
  test('GET is 404 before anything is saved', async () => {
    const res = await request(app).get(`/api/user/preferences/${alice.uid}`).set(auth(alice));
    expect(res.status).toBe(404);
  });

  test('PATCH is 404 before anything is saved', async () => {
    const res = await request(app)
      .patch(`/api/user/preferences/${alice.uid}`)
      .set(auth(alice))
      .send({ frequency: 'weekly' });
    expect(res.status).toBe(404);
  });

  test.each([
    [{ ...validPrefs, categories: [] }, /At least one category/],
    [{ ...validPrefs, categories: ['not-a-category'] }, /Invalid/i],
    [{ ...validPrefs, frequency: 'hourly' }, /Frequency must be/],
    [{ ...validPrefs, deliveryTime: '25:00' }, /HH:MM/],
    [{ ...validPrefs, articleCount: 0 }, /between 1 and 50/]
  ])('rejects invalid preferences with 400 (%#)', async (prefs, message) => {
    const res = await request(app).put(`/api/user/preferences/${alice.uid}`).set(auth(alice)).send(prefs);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(message);
  });

  test('PUT saves to Firestore with keywords split and defaults applied', async () => {
    const res = await request(app).put(`/api/user/preferences/${alice.uid}`).set(auth(alice)).send(validPrefs);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      categories: ['technology', 'world'],
      keywords: ['ai', 'chips'],
      isSubscribed: true,
      timezone: 'Asia/Kolkata'
    });

    const stored = (await prefsDoc(alice.uid).get()).data();
    expect(stored.deliveryTime).toBe('07:30');
    expect(stored.articleCount).toBe(8);
    expect(stored.createdAt).toBeDefined();
  });

  test('GET returns what was saved', async () => {
    const res = await request(app).get(`/api/user/preferences/${alice.uid}`).set(auth(alice));
    expect(res.status).toBe(200);
    expect(res.body.data.categories).toEqual(['technology', 'world']);
  });

  test('PATCH updates one field', async () => {
    const res = await request(app)
      .patch(`/api/user/preferences/${alice.uid}`)
      .set(auth(alice))
      .send({ frequency: 'weekly' });
    expect(res.status).toBe(200);
    expect((await prefsDoc(alice.uid).get()).data().frequency).toBe('weekly');

    // GET must not serve the cached pre-update copy
    const read = await request(app).get(`/api/user/preferences/${alice.uid}`).set(auth(alice));
    expect(read.body.data.frequency).toBe('weekly');
  });

  test('pause, resume and subscribe flip isSubscribed', async () => {
    const pause = await request(app).post(`/api/user/preferences/${alice.uid}/pause`).set(auth(alice)).send({});
    expect(pause.body.data.isSubscribed).toBe(false);

    const resume = await request(app).post(`/api/user/preferences/${alice.uid}/resume`).set(auth(alice)).send({});
    expect(resume.body.data.isSubscribed).toBe(true);

    await prefsDoc(alice.uid).update({ isSubscribed: false });
    const sub = await request(app).post(`/api/user/subscribe/${alice.uid}`).set(auth(alice)).send({});
    expect(sub.body.data.isSubscribed).toBe(true);
  });

  test('one-click unsubscribe works without a token (email link)', async () => {
    const res = await request(app).delete(`/api/user/unsubscribe/${alice.uid}`);
    expect(res.status).toBe(200);
    expect((await prefsDoc(alice.uid).get()).data().isSubscribed).toBe(false);
  });

  test('DELETE removes the document', async () => {
    const res = await request(app).delete(`/api/user/preferences/${alice.uid}`).set(auth(alice));
    expect(res.status).toBe(200);
    expect((await prefsDoc(alice.uid).get()).exists).toBe(false);

    const after = await request(app).get(`/api/user/preferences/${alice.uid}`).set(auth(alice));
    expect(after.status).toBe(404);
  });
});
