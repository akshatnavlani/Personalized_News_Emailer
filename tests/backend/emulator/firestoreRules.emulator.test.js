/**
 * Firestore security rules, enforced by the emulator (it loads
 * firestore.rules via firebase.json). Requests go through the Firestore REST
 * API with a user's ID token, exactly like the browser SDK would; the admin
 * SDK bypasses rules, so it is only used for setup.
 */
const admin = require('firebase-admin');
const { assertEmulatorsUp, createUser, deleteUsers } = require('./helpers');

const PROJECT = process.env.GCLOUD_PROJECT;
const BASE = `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${PROJECT}/databases/(default)/documents`;

let alice;
let bob;

const toFields = (obj) =>
  Object.fromEntries(
    Object.entries(obj).map(([k, v]) => [
      k,
      typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) }
    ])
  );

/** PATCH (create or update) fields of a document as `user`. */
function patchDoc(user, path, data) {
  const mask = Object.keys(data).map((f) => `updateMask.fieldPaths=${f}`).join('&');
  return fetch(`${BASE}/${path}?${mask}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${user.idToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: toFields(data) })
  });
}

function getDoc(user, path) {
  return fetch(`${BASE}/${path}`, { headers: { Authorization: `Bearer ${user.idToken}` } });
}

beforeAll(async () => {
  await assertEmulatorsUp();
  alice = await createUser('rules-alice');
  bob = await createUser('rules-bob');
});

afterAll(async () => {
  await deleteUsers([alice?.uid, bob?.uid]);
});

describe('users/{uid}', () => {
  test('owner can read their profile; others cannot', async () => {
    expect((await getDoc(alice, `users/${alice.uid}`)).status).toBe(200);
    expect((await getDoc(bob, `users/${alice.uid}`)).status).toBe(403);
  });

  test('owner can change their display name', async () => {
    const res = await patchDoc(alice, `users/${alice.uid}`, { displayName: 'Alice A.' });
    expect(res.status).toBe(200);
  });

  test('owner cannot make themselves admin (privilege escalation)', async () => {
    const res = await patchDoc(alice, `users/${alice.uid}`, { isAdmin: true });
    expect(res.status).toBe(403);
    const stored = (await admin.firestore().collection('users').doc(alice.uid).get()).data();
    expect(stored.isAdmin).toBe(false);
  });

  test.each(['role', 'disabled', 'markedForDeletion', 'email'])('owner cannot change %s', async (field) => {
    const value = field === 'role' ? 'admin' : field === 'email' ? 'x@example.test' : true;
    const res = await patchDoc(alice, `users/${alice.uid}`, { [field]: value });
    expect(res.status).toBe(403);
  });

  test('a new profile cannot be created with isAdmin', async () => {
    await admin.firestore().collection('users').doc(bob.uid).delete();
    const res = await patchDoc(bob, `users/${bob.uid}`, {
      email: bob.email,
      createdAt: new Date().toISOString(),
      isAdmin: true
    });
    expect(res.status).toBe(403);
  });

  test('a normal profile can be created by its owner', async () => {
    await admin.firestore().collection('users').doc(bob.uid).delete();
    const res = await patchDoc(bob, `users/${bob.uid}`, {
      email: bob.email,
      createdAt: new Date().toISOString(),
      displayName: 'Bob'
    });
    expect(res.status).toBe(200);
  });

  test('nobody can write another user\'s profile', async () => {
    const res = await patchDoc(bob, `users/${alice.uid}`, { displayName: 'hacked' });
    expect(res.status).toBe(403);
  });
});

describe('preferences and admin-only collections', () => {
  test('owner can write their preferences; others cannot', async () => {
    const own = await patchDoc(alice, `users/${alice.uid}/preferences/settings`, { frequency: 'daily' });
    const other = await patchDoc(bob, `users/${alice.uid}/preferences/settings`, { frequency: 'weekly' });
    expect(own.status).toBe(200);
    expect(other.status).toBe(403);
    await admin.firestore().doc(`users/${alice.uid}/preferences/settings`).delete();
  });

  test('users cannot write audit logs or read security logs', async () => {
    expect((await patchDoc(alice, 'adminAuditLogs/forged', { action: 'x' })).status).toBe(403);
    expect((await getDoc(alice, 'securityAuditLogs/any')).status).toBe(403);
  });

  test('anything not listed is denied', async () => {
    expect((await patchDoc(alice, 'randomCollection/doc', { a: 'b' })).status).toBe(403);
  });
});
