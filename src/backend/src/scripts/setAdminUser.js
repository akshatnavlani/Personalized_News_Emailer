const admin = require('firebase-admin');
const path = require('path');

/**
 * Script to set admin privileges for a user
 * 
 * Usage:
 * 1. Set environment variables in .env file
 * 2. Run: node src/backend/src/scripts/setAdminUser.js <USER_UID>
 * 
 * Or run with UID directly:
 * node src/backend/src/scripts/setAdminUser.js abc123xyz
 */

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

// Initialize Firebase Admin if not already initialized
if (!admin.apps.length) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
      })
    });
    console.log('✅ Firebase Admin initialized');
  } catch (error) {
    console.error('❌ Failed to initialize Firebase Admin:', error.message);
    process.exit(1);
  }
}

async function setAdminPrivileges(uid) {
  try {
    console.log(`\n🔄 Setting admin privileges for user: ${uid}`);

    // Verify user exists
    const userRecord = await admin.auth().getUser(uid);
    console.log(`✅ User found: ${userRecord.email}`);

    // Set custom claim
    await admin.auth().setCustomUserClaims(uid, { isAdmin: true });
    console.log('✅ Admin custom claim set');

    // Update Firestore document
    const db = admin.firestore();
    await db.collection('users').doc(uid).set(
      {
        isAdmin: true,
        role: 'admin',
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      },
      { merge: true }
    );
    console.log('✅ Firestore document updated');

    console.log('\n🎉 Successfully granted admin privileges!');
    console.log('⚠️  User must log out and log back in for changes to take effect.\n');

    return true;
  } catch (error) {
    console.error('❌ Error setting admin privileges:', error.message);
    throw error;
  }
}

async function removeAdminPrivileges(uid) {
  try {
    console.log(`\n🔄 Removing admin privileges for user: ${uid}`);

    // Verify user exists
    const userRecord = await admin.auth().getUser(uid);
    console.log(`✅ User found: ${userRecord.email}`);

    // Remove custom claim
    await admin.auth().setCustomUserClaims(uid, { isAdmin: false });
    console.log('✅ Admin custom claim removed');

    // Update Firestore document
    const db = admin.firestore();
    await db.collection('users').doc(uid).set(
      {
        isAdmin: false,
        role: 'user',
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      },
      { merge: true }
    );
    console.log('✅ Firestore document updated');

    console.log('\n🎉 Successfully removed admin privileges!\n');

    return true;
  } catch (error) {
    console.error('❌ Error removing admin privileges:', error.message);
    throw error;
  }
}

async function listAdmins() {
  try {
    console.log('\n🔍 Listing all admin users...\n');

    const db = admin.firestore();
    const adminsSnapshot = await db.collection('users')
      .where('isAdmin', '==', true)
      .get();

    if (adminsSnapshot.empty) {
      console.log('No admin users found.\n');
      return [];
    }

    const admins = [];
    for (const doc of adminsSnapshot.docs) {
      const data = doc.data();
      try {
        const userRecord = await admin.auth().getUser(doc.id);
        admins.push({
          uid: doc.id,
          email: userRecord.email,
          displayName: data.displayName || 'N/A',
          createdAt: data.createdAt || 'N/A'
        });
      } catch (error) {
        console.log(`⚠️  Skipping ${doc.id}: ${error.message}`);
      }
    }

    console.table(admins);
    console.log(`\nTotal admin users: ${admins.length}\n`);

    return admins;
  } catch (error) {
    console.error('❌ Error listing admins:', error.message);
    throw error;
  }
}

// Main execution
(async () => {
  try {
    const args = process.argv.slice(2);
    const command = args[0];

    if (!command) {
      console.log('\n📋 Admin User Management Script\n');
      console.log('Usage:');
      console.log('  node setAdminUser.js set <USER_UID>       - Grant admin privileges');
      console.log('  node setAdminUser.js remove <USER_UID>    - Remove admin privileges');
      console.log('  node setAdminUser.js list                 - List all admin users\n');
      process.exit(0);
    }

    if (command === 'list') {
      await listAdmins();
    } else if (command === 'set' && args[1]) {
      await setAdminPrivileges(args[1]);
    } else if (command === 'remove' && args[1]) {
      await removeAdminPrivileges(args[1]);
    } else {
      // Backward compatibility: assume first arg is UID to set as admin
      await setAdminPrivileges(command);
    }

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Script failed:', error.message);
    process.exit(1);
  }
})();
