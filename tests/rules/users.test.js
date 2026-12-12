import { readFileSync } from "node:fs";
import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";

let env;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-eventnest",
    firestore: { rules: readFileSync("firebase/firestore.rules", "utf8") },
  });
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  // Seed two users, bypassing rules (like the Admin SDK does in production).
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    for (const uid of ["alice", "bob"]) {
      await setDoc(doc(db, "users", uid), {
        displayName: uid,
        email: `${uid}@example.com`,
        bio: "",
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
    }
  });
});

const asUser = (uid) => env.authenticatedContext(uid).firestore();
const asAnon = () => env.unauthenticatedContext().firestore();

describe("users: reading", () => {
  it("lets a user read their own profile", async () => {
    await assertSucceeds(getDoc(doc(asUser("alice"), "users", "alice")));
  });

  it("blocks reading another user's profile", async () => {
    await assertFails(getDoc(doc(asUser("alice"), "users", "bob")));
  });

  it("blocks anonymous reads", async () => {
    await assertFails(getDoc(doc(asAnon(), "users", "alice")));
  });
});

describe("users: updating", () => {
  it("lets a user edit displayName and bio", async () => {
    await assertSucceeds(
      updateDoc(doc(asUser("alice"), "users", "alice"), {
        displayName: "Alice Johnson",
        bio: "Event lover",
        updatedAt: serverTimestamp(),
      })
    );
  });

  it("blocks changing email", async () => {
    await assertFails(
      updateDoc(doc(asUser("alice"), "users", "alice"), {
        email: "hacker@example.com",
        updatedAt: serverTimestamp(),
      })
    );
  });

  it("blocks adding a role field (privilege escalation)", async () => {
    await assertFails(
      updateDoc(doc(asUser("alice"), "users", "alice"), {
        role: "admin",
        updatedAt: serverTimestamp(),
      })
    );
  });

  it("blocks a bio over 500 characters", async () => {
    await assertFails(
      updateDoc(doc(asUser("alice"), "users", "alice"), {
        bio: "x".repeat(501),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it("blocks a one-character display name", async () => {
    await assertFails(
      updateDoc(doc(asUser("alice"), "users", "alice"), {
        displayName: "A",
        updatedAt: serverTimestamp(),
      })
    );
  });

  it("blocks a forged updatedAt timestamp", async () => {
    await assertFails(
      updateDoc(doc(asUser("alice"), "users", "alice"), {
        bio: "hi",
        updatedAt: Timestamp.fromDate(new Date("2000-01-01")),
      })
    );
  });

  it("blocks editing someone else's profile", async () => {
    await assertFails(
      updateDoc(doc(asUser("alice"), "users", "bob"), {
        bio: "pwned",
        updatedAt: serverTimestamp(),
      })
    );
  });
});

// describe("users: create and delete", () => {
//   it("blocks a client from creating a profile, even its own", async () => {
//     await assertFails(
//       setDoc(doc(asUser("charlie"), "users", "charlie"), {
//         displayName: "Charlie",
//         email: "charlie@example.com",
//         bio: "",
//       })
//     );
//   });

//   it("blocks deleting your own profile", async () => {
//     await assertFails(deleteDoc(doc(asUser("alice"), "users", "alice")));
//   });
// });

describe("default deny", () => {
  it("blocks reading or writing collections without a rule", async () => {
    await assertFails(getDoc(doc(asUser("alice"), "_health", "ping")));
    await assertFails(
      setDoc(doc(asUser("alice"), "events", "e1"), { title: "Free tickets" })
    );
  });
});