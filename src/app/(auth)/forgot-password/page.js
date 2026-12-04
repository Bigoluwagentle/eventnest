"use client";
import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase/client";
import { forgotSchema } from "@/lib/schemas/auth";
import { Field } from "@/components/auth/field";

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(forgotSchema) });

  async function onSubmit({ email }) {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch {
      // Deliberately ignored: the same message is shown whether or not
      // the account exists, so attackers can't discover registered emails.
    }
    setSent(true);
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Reset your password</h1>
      {sent ? (
        <p className="text-sm">If an account exists for that email, a reset link is on its way.</p>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <Field label="Email" type="email" error={errors.email?.message} {...register("email")} />
          <button
            disabled={isSubmitting}
            className="w-full rounded-md bg-black px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Send reset link
          </button>
        </form>
      )}
      <Link href="/login" className="text-sm underline">Back to login</Link>
    </>
  );
}