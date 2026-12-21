"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";

export function RequireAuth({ children, verified = false, admin = false }) {
  const { user, claims, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading || !user) return <p className="p-6">Loading...</p>;

  if (admin && claims.platformAdmin !== true) {
    return <p className="p-6">You don't have access to this page.</p>;
  }
  if (verified && !user.emailVerified) {
    return <p className="p-6">Verify your email to continue.</p>;
  }
  return children;
}