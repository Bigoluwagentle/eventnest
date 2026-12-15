"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sendEmailVerification } from "firebase/auth";
import { useAuth } from "@/providers/auth-provider";
import Link from "next/link";

export default function DashboardPage() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading || !user) return <p className="p-6">Loading...</p>;

  async function resend() {
    await sendEmailVerification(user);
    setMsg("Verification email sent.");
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
      </p>
      {!user.emailVerified && (
        <button onClick={resend} className="rounded-md border px-3 py-1 text-sm">
          Resend verification email
        </button>
      )}
      {msg && <p className="text-sm text-green-700">{msg}</p>}
      <Link href="/settings/profile" className="block text-sm underline">Edit profile</Link>
      <button onClick={handleSignOut} className="rounded-md bg-black px-3 py-1 text-sm text-white">
        Sign out
      </button>
    </main>
  );
}