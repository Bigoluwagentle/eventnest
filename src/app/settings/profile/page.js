"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { updateProfile } from "firebase/auth";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/providers/auth-provider";
import { profileSchema } from "@/lib/schemas/profile";
import { Field } from "@/components/auth/field";

export default function ProfileSettingsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [status, setStatus] = useState({ type: "", message: "" });
  const [ready, setReady] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { displayName: "", bio: "" },
  });

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  // One read on load. No live listener, to save on the free read quota.
  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, "users", user.uid))
      .then((snap) => {
        const data = snap.data();
        reset({ displayName: data?.displayName ?? "", bio: data?.bio ?? "" });
      })
      .catch(() => setStatus({ type: "error", message: "Could not load your profile." }))
      .finally(() => setReady(true));
  }, [user, reset]);

  async function onSubmit(values) {
    setStatus({ type: "", message: "" });
    try {
      await updateDoc(doc(db, "users", user.uid), {
        displayName: values.displayName,
        bio: values.bio,
        updatedAt: serverTimestamp(), // the rule requires the server's time
      });
      await updateProfile(user, { displayName: values.displayName });
      reset(values); // clears the "dirty" state
      setStatus({ type: "success", message: "Profile saved." });
    } catch (err) {
      setStatus({
        type: "error",
        message:
          err?.code === "permission-denied"
            ? "You're not allowed to make that change."
            : "Could not save. Try again.",
      });
    }
  }

  if (loading || !user || !ready) return <p className="p-6">Loading...</p>;

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <Link href="/dashboard" className="text-sm underline">Back to dashboard</Link>
      <h1 className="text-2xl font-semibold">Profile</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        <div className="space-y-1">
          <label className="text-sm font-medium">Email</label>
          <p className="rounded-md bg-gray-100 px-3 py-2 text-sm text-gray-600">{user.email}</p>
        </div>

        <Field label="Display name" error={errors.displayName?.message} {...register("displayName")} />

        <div className="space-y-1">
          <label className="text-sm font-medium">Bio</label>
          <textarea
            rows={4}
            {...register("bio")}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
          />
          {errors.bio && <p className="text-xs text-red-600">{errors.bio.message}</p>}
        </div>

        {status.message && (
          <p className={`text-sm ${status.type === "success" ? "text-green-700" : "text-red-600"}`}>
            {status.message}
          </p>
        )}

        <button
          disabled={isSubmitting || !isDirty}
          className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {isSubmitting ? "Saving..." : "Save changes"}
        </button>
      </form>
    </main>
  );
}