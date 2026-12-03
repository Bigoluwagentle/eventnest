"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase/client";
import { loginSchema } from "@/lib/schemas/auth";
import { apiFetch } from "@/lib/api";
import { authErrorMessage } from "@/lib/firebase/auth-errors";
import { Field } from "@/components/auth/field";
import { GoogleButton } from "@/components/auth/google-button";

export default function LoginPage() {
  const router = useRouter();
  const [formError, setFormError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema) });

  async function onSubmit({ email, password }) {
    setFormError("");
    try {
      await signInWithEmailAndPassword(auth, email, password);
      await apiFetch("/api/users/init", { method: "POST", body: {} }); // idempotent
      router.push("/dashboard");
    } catch (err) {
      setFormError(authErrorMessage(err));
    }
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Welcome back</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        <Field label="Email" type="email" error={errors.email?.message} {...register("email")} />
        <Field label="Password" type="password" error={errors.password?.message} {...register("password")} />
        {formError && <p className="text-sm text-red-600">{formError}</p>}
        <button
          disabled={isSubmitting}
          className="w-full rounded-md bg-black px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {isSubmitting ? "Signing in..." : "Log in"}
        </button>
      </form>
      <GoogleButton />
      <div className="flex justify-between text-sm">
        <Link href="/forgot-password" className="underline">Forgot password?</Link>
        <Link href="/signup" className="underline">Create account</Link>
      </div>
    </>
  );
}