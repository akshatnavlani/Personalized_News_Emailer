/**
 * Helpers for emulator-backed tests: create real Auth users, sign them in
 * against the Auth emulator to get genuine ID tokens, and clean up.
 */
const admin = require('firebase-admin');

const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const FIRESTORE_HOST = process.env.FIRESTORE_EMULATOR_HOST;

// Unique per run so tests never collide with data you created by hand
const RUN_ID = `t${Date.now().toString(36)}`;

async function assertEmulatorsUp() {
  const checks = [
    [`http://${AUTH_HOST}/`, 'Auth'],
    [`http://${FIRESTORE_HOST}/`, 'Firestore']
  ];
  for (const [url, name] of checks) {
    try {
      await fetch(url);
    } catch {
      throw new Error(
        `${name} emulator is not reachable at ${url}. Start it with: cd tests && npm run emulators`
      );
    }
  }
}

/**
 * Create a user in the Auth emulator (plus a Firestore profile) and return
 * a real ID token for it.
 */
async function createUser(name, { isAdmin = false, disabled = false } = {}) {
  const email = `${name}.${RUN_ID}@example.test`;
  const password = `Pw-${RUN_ID}-${name}`;
  const user = await admin.auth().createUser({ email, password, displayName: name });

  if (isAdmin) {
    await admin.auth().setCustomUserClaims(user.uid, { isAdmin: true });
  }

  await admin.firestore().collection('users').doc(user.uid).set({
    email,
    displayName: name,
    isAdmin,
    role: isAdmin ? 'admin' : 'user',
    markedForDeletion: false,
    createdAt: new Date().toISOString()
  });

  let idToken = null;
  if (!disabled) {
    idToken = await signIn(email, password);
  } else {
    await admin.auth().updateUser(user.uid, { disabled: true });
  }

  return { uid: user.uid, email, password, idToken };
}

async function signIn(email, password) {
  const res = await fetch(
    `http://${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=emulator`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true })
    }
  );
  const body = await res.json();
  if (!body.idToken) {
    throw new Error(`Emulator sign-in failed: ${JSON.stringify(body)}`);
  }
  return body.idToken;
}

async function deleteUsers(uids) {
  const db = admin.firestore();
  await Promise.all(
    uids.filter(Boolean).map(async (uid) => {
      await db.collection('users').doc(uid).delete().catch(() => {});
      await admin.auth().deleteUser(uid).catch(() => {});
    })
  );
}

async function deleteWhere(collection, field, values) {
  const db = admin.firestore();
  for (const value of values) {
    const snap = await db.collection(collection).where(field, '==', value).get();
    await Promise.all(snap.docs.map((d) => d.ref.delete()));
  }
}

module.exports = { RUN_ID, assertEmulatorsUp, createUser, signIn, deleteUsers, deleteWhere };
