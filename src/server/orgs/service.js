import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { ApiError } from "../api-error.js";
import { ROLE_RANK } from "../../lib/constants/roles.js";

const MAX_OWNED_ORGS = 5;
const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const orgRef = (db, orgId) => db.collection("organizations").doc(orgId);
const memberRef = (db, orgId, uid) => orgRef(db, orgId).collection("members").doc(uid);
const membershipRef = (db, uid, orgId) =>
  db.collection("users").doc(uid).collection("memberships").doc(orgId);

const sha256 = (s) => createHash("sha256").update(s).digest("hex");
const forbidden = () => new ApiError(403, "FORBIDDEN", "You don't have permission to do that");
const notFound = () => new ApiError(404, "NOT_FOUND", "Organization not found");
const badInvite = () =>
  new ApiError(404, "INVALID_INVITE", "This invitation is invalid or has expired");

function slugify(name) {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "org"
  );
}

// ---------------------------------------------------------------- create
export async function createOrganization(db, actor, input) {
  const ref = db.collection("organizations").doc();
  const base = slugify(input.name);

  return db.runTransaction(async (tx) => {
    const owned = await tx.get(
      db.collection("users").doc(actor.uid).collection("memberships").where("role", "==", "owner")
    );
    if (owned.size >= MAX_OWNED_ORGS) {
      throw new ApiError(409, "ORG_LIMIT", `You can own at most ${MAX_OWNED_ORGS} organizations`);
    }

    // Slug uniqueness: reserve a document whose id is the slug.
    let slug = base;
    let slugSnap = await tx.get(db.collection("slugs").doc(slug));
    if (slugSnap.exists) {
      slug = `${base}-${randomBytes(2).toString("hex")}`;
      slugSnap = await tx.get(db.collection("slugs").doc(slug));
      if (slugSnap.exists) throw new ApiError(409, "SLUG_TAKEN", "Try a different name");
    }

    const displayName = actor.name || actor.email?.split("@")[0] || "Owner";
    const now = FieldValue.serverTimestamp();

    tx.set(ref, {
      name: input.name,
      slug,
      description: input.description ?? "",
      website: input.website ?? "",
      logoURL: null,
      ownerId: actor.uid,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    tx.set(db.collection("slugs").doc(slug), { orgId: ref.id });
    tx.set(memberRef(db, ref.id, actor.uid), {
      role: "owner",
      displayName,
      email: (actor.email ?? "").toLowerCase(),
      joinedAt: now,
    });
    tx.set(membershipRef(db, actor.uid, ref.id), {
      orgId: ref.id,
      orgName: input.name,
      orgSlug: slug,
      role: "owner",
      joinedAt: now,
    });

    return { orgId: ref.id, slug };
  });
}

// ------------------------------------------------------------ invitations
function assertValidInvite(snap, token) {
  if (!snap.exists) throw badInvite();
  const data = snap.data();
  const a = Buffer.from(sha256(token));
  const b = Buffer.from(String(data.tokenHash));
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw badInvite();
  if (data.status !== "pending" || data.expiresAt.toMillis() <= Date.now()) throw badInvite();
  return data;
}

export async function createInvitation(db, actor, orgId, { email, role }) {
  const inviteRef = db.collection("invitations").doc();
  const token = randomBytes(32).toString("base64url");
  const emailLc = email.trim().toLowerCase();
  const expiresAtMs = Date.now() + INVITE_TTL_MS;

  await db.runTransaction(async (tx) => {
    const meSnap = await tx.get(memberRef(db, orgId, actor.uid));
    if (!meSnap.exists) throw notFound();
    const me = meSnap.data();

    // Admin or above, and only roles strictly below your own.
    if (!(ROLE_RANK[me.role] >= 2 && ROLE_RANK[role] < ROLE_RANK[me.role])) throw forbidden();

    const [orgSnap, existingMember, pending] = await Promise.all([
      tx.get(orgRef(db, orgId)),
      tx.get(orgRef(db, orgId).collection("members").where("email", "==", emailLc).limit(1)),
      tx.get(
        db
          .collection("invitations")
          .where("orgId", "==", orgId)
          .where("email", "==", emailLc)
          .where("status", "==", "pending")
      ),
    ]);

    if (orgSnap.data()?.status !== "active") {
      throw new ApiError(403, "ORG_INACTIVE", "This organization is not active");
    }
    if (!existingMember.empty) throw new ApiError(409, "ALREADY_MEMBER", "Already a member");
    if (pending.docs.some((d) => d.data().expiresAt.toMillis() > Date.now())) {
      throw new ApiError(409, "ALREADY_INVITED", "An invitation is already pending for this email");
    }

    tx.set(inviteRef, {
      orgId,
      orgName: orgSnap.data().name,
      email: emailLc,
      role,
      tokenHash: sha256(token),
      invitedBy: actor.uid,
      status: "pending",
      createdAt: FieldValue.serverTimestamp(),
      expiresAt: Timestamp.fromMillis(expiresAtMs),
    });
  });

  return { inviteId: inviteRef.id, token, expiresAtMs };
}

export async function previewInvitation(db, inviteId, token) {
  const snap = await db.collection("invitations").doc(inviteId).get();
  const data = assertValidInvite(snap, token);
  return { orgName: data.orgName, role: data.role, email: data.email };
}

export async function acceptInvitation(db, actor, inviteId, token) {
  if (!actor.email || !actor.email_verified) {
    throw new ApiError(403, "EMAIL_NOT_VERIFIED", "Verify your email first");
  }
  const inviteRef = db.collection("invitations").doc(inviteId);

  return db.runTransaction(async (tx) => {
    const inviteSnap = await tx.get(inviteRef);
    const invite = assertValidInvite(inviteSnap, token);

    // The invite is bound to an email address, not to whoever holds the link.
    if (invite.email !== actor.email.toLowerCase()) {
      throw new ApiError(403, "EMAIL_MISMATCH", "This invitation was sent to a different email");
    }

    const [orgSnap, memSnap] = await Promise.all([
      tx.get(orgRef(db, invite.orgId)),
      tx.get(memberRef(db, invite.orgId, actor.uid)),
    ]);
    if (!orgSnap.exists || orgSnap.data().status !== "active") throw badInvite();
    if (memSnap.exists) throw new ApiError(409, "ALREADY_MEMBER", "Already a member");

    const now = FieldValue.serverTimestamp();
    tx.set(memberRef(db, invite.orgId, actor.uid), {
      role: invite.role,
      displayName: actor.name || actor.email.split("@")[0],
      email: actor.email.toLowerCase(),
      joinedAt: now,
    });
    tx.set(membershipRef(db, actor.uid, invite.orgId), {
      orgId: invite.orgId,
      orgName: orgSnap.data().name,
      orgSlug: orgSnap.data().slug,
      role: invite.role,
      joinedAt: now,
    });
    tx.update(inviteRef, { status: "accepted", acceptedBy: actor.uid, acceptedAt: now });

    return { orgId: invite.orgId, orgName: orgSnap.data().name, role: invite.role };
  });
}

export async function revokeInvitation(db, actor, orgId, inviteId) {
  const inviteRef = db.collection("invitations").doc(inviteId);
  await db.runTransaction(async (tx) => {
    const [meSnap, inviteSnap] = await Promise.all([
      tx.get(memberRef(db, orgId, actor.uid)),
      tx.get(inviteRef),
    ]);
    if (!meSnap.exists) throw notFound();
    if (ROLE_RANK[meSnap.data().role] < 2) throw forbidden();
    // Cross-tenant guard: the invitation must belong to THIS organization.
    if (!inviteSnap.exists || inviteSnap.data().orgId !== orgId) {
      throw new ApiError(404, "NOT_FOUND", "Invitation not found");
    }
    if (inviteSnap.data().status !== "pending") {
      throw new ApiError(409, "NOT_PENDING", "Invitation is no longer pending");
    }
    tx.update(inviteRef, {
      status: "revoked",
      revokedBy: actor.uid,
      revokedAt: FieldValue.serverTimestamp(),
    });
  });
}

// ---------------------------------------------------------------- members
export async function updateMemberRole(db, actor, orgId, targetUid, newRole) {
  await db.runTransaction(async (tx) => {
    const [meSnap, targetSnap] = await Promise.all([
      tx.get(memberRef(db, orgId, actor.uid)),
      tx.get(memberRef(db, orgId, targetUid)),
    ]);
    if (!meSnap.exists) throw notFound();
    if (!targetSnap.exists) throw new ApiError(404, "NOT_FOUND", "Member not found");

    const mine = ROLE_RANK[meSnap.data().role];
    const theirs = ROLE_RANK[targetSnap.data().role];
    const next = ROLE_RANK[newRole];

    // Never yourself; only people below you; only grant roles below yours.
    if (actor.uid === targetUid || !(mine >= 2 && mine > theirs && mine > next)) {
      throw forbidden();
    }
    tx.update(memberRef(db, orgId, targetUid), { role: newRole });
    tx.update(membershipRef(db, targetUid, orgId), { role: newRole });
  });
}

export async function removeMember(db, actor, orgId, targetUid) {
  const self = actor.uid === targetUid;
  await db.runTransaction(async (tx) => {
    const [meSnap, targetSnap] = await Promise.all([
      tx.get(memberRef(db, orgId, actor.uid)),
      tx.get(memberRef(db, orgId, targetUid)),
    ]);
    if (!meSnap.exists) throw notFound();
    if (!targetSnap.exists) throw new ApiError(404, "NOT_FOUND", "Member not found");

    if (self) {
      if (meSnap.data().role === "owner") {
        throw new ApiError(409, "OWNER_MUST_TRANSFER", "Transfer ownership before leaving");
      }
    } else {
      const mine = ROLE_RANK[meSnap.data().role];
      const theirs = ROLE_RANK[targetSnap.data().role];
      if (!(mine >= 2 && mine > theirs)) throw forbidden();
    }
    tx.delete(memberRef(db, orgId, targetUid));
    tx.delete(membershipRef(db, targetUid, orgId));
  });
}

export async function transferOwnership(db, actor, orgId, targetUid) {
  await db.runTransaction(async (tx) => {
    const [meSnap, targetSnap] = await Promise.all([
      tx.get(memberRef(db, orgId, actor.uid)),
      tx.get(memberRef(db, orgId, targetUid)),
    ]);
    if (!meSnap.exists) throw notFound();
    if (meSnap.data().role !== "owner") throw forbidden();
    if (actor.uid === targetUid) {
      throw new ApiError(409, "INVALID_TARGET", "You already own this organization");
    }
    if (!targetSnap.exists || targetSnap.data().role !== "admin") {
      throw new ApiError(409, "TARGET_MUST_BE_ADMIN", "Ownership can only go to an admin");
    }

    tx.update(memberRef(db, orgId, actor.uid), { role: "admin" });
    tx.update(memberRef(db, orgId, targetUid), { role: "owner" });
    tx.update(membershipRef(db, actor.uid, orgId), { role: "admin" });
    tx.update(membershipRef(db, targetUid, orgId), { role: "owner" });
    tx.update(orgRef(db, orgId), {
      ownerId: targetUid,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}