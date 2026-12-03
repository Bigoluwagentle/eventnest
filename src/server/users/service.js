import { FieldValue } from "firebase-admin/firestore";

export async function initUser(db, decoded, { displayName } = {}) {
  const ref = db.collection("users").doc(decoded.uid);

  const created = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (snap.exists) return false;

    tx.set(ref, {
      displayName:
        displayName || decoded.name || decoded.email?.split("@")[0] || "User",
      email: decoded.email ?? null,
      photoURL: decoded.picture ?? null,
      bio: "",
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return true;
  });

  return { created };
}