require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { admin } = require('../config/firebase');

/**
 * Script to promote a user to admin
 * Usage: node src/scripts/makeAdmin.js <email>
 */

async function makeAdmin(email) {
  try {
    console.log('🔧 Making user admin...');
    console.log('📧 Email:', email);

    // Get user by email
    const userRecord = await admin.auth().getUserByEmail(email);
    console.log('✅ User found:', userRecord.uid);

    // Set custom claims
    await admin.auth().setCustomUserClaims(userRecord.uid, {
      isAdmin: true
    });
    console.log('✅ Custom claims set');

    // Update Firestore
    const userRef = admin.firestore().collection('users').doc(userRecord.uid);
    await userRef.set({
      isAdmin: true,
      role: 'admin',
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      roleChangedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    console.log('✅ Firestore updated');

    console.log('\n✅ SUCCESS! User is now an admin.');
    console.log('📝 User must sign out and sign in again for changes to take effect.\n');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    process.exit(1);
  }
}

// Get email from command line
const email = process.argv[2];

if (!email) {
  console.error('❌ Usage: node src/scripts/makeAdmin.js <email>');
  console.error('Example: node src/scripts/makeAdmin.js user@example.com');
  process.exit(1);
}

makeAdmin(email);
