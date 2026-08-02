"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    setLoading(false);
    if (res.ok) {
      router.push("/admin");
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data?.error || "Sign-in failed");
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-white border rounded-xl2 shadow-lg p-8">
        <h1 className="text-xl font-semibold mb-1">Host admin</h1>
        <p className="text-sm text-brand-subtle mb-2">Sign in to manage this site.</p>
        <p className="text-xs text-brand-subtle mb-6">
          First run: email can be left blank if no allowlist is set yet. Then go to Admin Access and add allowed emails.
        </p>
        <input
          type="email"
          autoFocus
          placeholder="Admin email (optional on first run)"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border rounded-lg px-3 py-2 mb-3 focus:outline-none focus:ring-2 focus:ring-brand"
        />
        <input
          type="password"
          required
          placeholder="Admin password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border rounded-lg px-3 py-2 mb-3 focus:outline-none focus:ring-2 focus:ring-brand"
        />
        {error && <p className="text-sm text-red-600 mb-3">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-brand hover:bg-brand-dark text-white font-medium rounded-lg py-2.5 transition disabled:opacity-60"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
        <a href="/" className="block text-center text-sm text-brand-subtle mt-4 hover:underline">
          ← Back to site
        </a>
      </form>
    </main>
  );
}
