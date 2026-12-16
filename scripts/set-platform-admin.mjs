import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const [email, flag] = process.argv.slice(2);
if (!email) {
  console.error("Usage: npm run admin:grant -- you@example.com [--revoke]");
  process.exit(1);
}

initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
  }),
});

const auth = getAuth();
const user = await auth.getUserByEmail(email);
const claims = { ...(user.customClaims ?? {}) };

if (flag === "--revoke") {
  delete claims.platformAdmin;
  await auth.setCustomUserClaims(user.uid, claims);
  await auth.revokeRefreshTokens(user.uid); // forces a fresh sign-in
  console.log(`Revoked platformAdmin from ${email}`);
} else {
  claims.platformAdmin = true;
  await auth.setCustomUserClaims(user.uid, claims);
  console.log(`Granted platformAdmin to ${email}. Refresh the app to pick it up.`);
}