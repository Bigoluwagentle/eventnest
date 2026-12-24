"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sendEmailVerification } from "firebase/auth";
import { useAuth } from "@/providers/auth-provider";
import { apiFetch } from "@/lib/api";

export default function DashboardPage() {
  const { user, claims, signOut, refresh } = useAuth();
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [adminTest, setAdminTest] = useState("");

  async function resend() {
    await sendEmailVerification(user);
    setMsg("Verification email sent.");
  }

  async function handleRefresh() {
    await refresh();
    setMsg("Account refreshed.");
  }

  async function testAdmin() {
    try {
      await apiFetch("/api/admin/ping");
      setAdminTest("Allowed (you are a platform admin)");
    } catch (err) {
      setAdminTest(`Blocked: ${err.message}`);
    }
  }

  async function handleSignOut() {
    await signOut();
    router.replace("/login");
  }

  return (
    <main className="space-y-3 p-6">
      <h1 className="text-xl font-semibold">Hello, {user.displayName}</h1>
      <p className="text-sm">{user.email}</p>
      <p className="text-sm">
        Email verified: <strong>{user.emailVerified ? "yes" : "no"}</strong>
        {" · "}
        Platform admin: <strong>{claims.platformAdmin ? "yes" : "no"}</strong>
      </p>

      <div className="flex flex-wrap gap-2">
        {!user.emailVerified && (
          <button onClick={resend} className="rounded-md border px-3 py-1 text-sm">
            Resend verification email
          </button>
        )}
        <button onClick={handleRefresh} className="rounded-md border px-3 py-1 text-sm">
          Refresh my account
        </button>
        <button onClick={testAdmin} className="rounded-md border px-3 py-1 text-sm">
          Test admin API
        </button>
      </div>

      {msg && <p className="text-sm text-green-700">{msg}</p>}
      {adminTest && <p className="text-sm">{adminTest}</p>}

      <div className="space-x-4 text-sm">
        <Link href="/settings/profile" className="underline">Edit profile</Link>
        {claims.platformAdmin && <Link href="/admin" className="underline">Admin</Link>}
      </div>

      <button onClick={handleSignOut} className="rounded-md bg-black px-3 py-1 text-sm text-white">
        Sign out
      </button>
    </main>
  );
}