"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
} from "firebase/auth";
import { auth } from "@/lib/firebase/client";
import { signupSchema } from "@/lib/schemas/auth";
import { apiFetch } from "@/lib/api";
import { authErrorMessage } from "@/lib/firebase/auth-errors";
import { Field } from "@/components/auth/field";
import { GoogleButton } from "@/components/auth/google-button";

export default function SignupPage() {
  const router = useRouter();
  const [formError, setFormError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(signupSchema) });

  async function onSubmit({ displayName, email, password }) {
    setFormError("");
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName });
      await sendEmailVerification(cred.user);
      await apiFetch("/api/users/init", { method: "POST", body: { displayName } });
      router.push("/dashboard");
    } catch (err) {
      setFormError(authErrorMessage(err));
    }
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Create your account</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        <Field label="Full name" error={errors.displayName?.message} {...register("displayName")} />
        <Field label="Email" type="email" error={errors.email?.message} {...register("email")} />
        <Field label="Password" type="password" error={errors.password?.message} {...register("password")} />
        {formError && <p className="text-sm text-red-600">{formError}</p>}
        <button
          disabled={isSubmitting}
          className="w-full rounded-md bg-black px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {isSubmitting ? "Creating..." : "Sign up"}
        </button>
      </form>
      <GoogleButton />
      <p className="text-sm">
        Already have an account? <Link href="/login" className="underline">Log in</Link>
      </p>
    </>
  );
}