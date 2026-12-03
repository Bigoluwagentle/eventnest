"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth } from "@/lib/firebase/client";
import { apiFetch } from "@/lib/api";
import { authErrorMessage } from "@/lib/firebase/auth-errors";

export function GoogleButton() {
  const router = useRouter();
  const [error, setError] = useState("");

  async function handleClick() {
    setError("");
    try {
      const cred = await signInWithPopup(auth, new GoogleAuthProvider());
      await apiFetch("/api/users/init", {
        method: "POST",
        body: { displayName: cred.user.displayName || undefined },
      });
      router.push("/dashboard");
    } catch (err) {
      setError(authErrorMessage(err));
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleClick}
        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-medium hover:bg-gray-50"
      >
        Continue with Google
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}