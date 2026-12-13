import Link from "next/link";
import {
  signUp,
  resendSignupConfirmation,
} from "@/app/actions";

export default async function Register({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const p = await searchParams;

  return (
    <main
      id="main"
      className="mx-auto min-h-[65vh] w-full max-w-md px-5 py-16"
    >
      <h1 className="font-display text-4xl">Join the conversation.</h1>

      <p className="mt-2 text-sm text-ink-muted">
        Create an account and become an InkSpace contributor.
      </p>

      {p.error && (
        <p className="mt-4 rounded-lg bg-red-100 p-3 text-sm text-red-800">
          {p.error}
        </p>
      )}

      {p.message && (
        <p className="mt-4 rounded-lg bg-green-100 p-3 text-sm text-green-800">
          {p.message}
        </p>
      )}

      <form action={signUp} className="mt-8 space-y-4">
        <label className="block text-sm">
          Display name
          <input
            name="name"
            required
            className="mt-2 w-full rounded-xl border border-rule bg-paper-raised p-3"
          />
        </label>

        <label className="block text-sm">
          Email
          <input
            name="email"
            type="email"
            required
            className="mt-2 w-full rounded-xl border border-rule bg-paper-raised p-3"
          />
        </label>

        <label className="block text-sm">
          Password (at least 8 characters)
          <input
            name="password"
            type="password"
            minLength={8}
            required
            className="mt-2 w-full rounded-xl border border-rule bg-paper-raised p-3"
          />
        </label>

        <button className="w-full rounded-full bg-accent p-3 font-semibold text-accent-ink">
          Create account
        </button>
      </form>

      <div className="my-8 border-t border-rule" />

      <h2 className="font-semibold">Already registered?</h2>
      <p className="mt-1 text-sm text-ink-muted">
        If you haven&apos;t verified your email, you can request another confirmation email.
      </p>

      <form action={resendSignupConfirmation} className="mt-4 space-y-3">
        <label className="block text-sm">
          Email address
          <input
            name="email"
            type="email"
            required
            className="mt-2 w-full rounded-xl border border-rule bg-paper-raised p-3"
            placeholder="Enter your registered email"
          />
        </label>

        <button
          type="submit"
          className="w-full rounded-full border border-rule p-3 font-semibold"
        >
          Resend verification email
        </button>
      </form>

      <p className="mt-6 text-sm text-ink-muted">
        Already verified?{" "}
        <Link className="text-accent" href="/login">
          Sign in
        </Link>
      </p>
    </main>
  );
}
