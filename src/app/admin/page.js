"use client";
import { useState } from "react";
import { apiFetch } from "@/lib/api";

export default function AdminPage() {
  const [result, setResult] = useState("");

  async function ping() {
    try {
      setResult(JSON.stringify(await apiFetch("/api/admin/ping")));
    } catch (err) {
      setResult(err.message);
    }
  }

  return (
    <main className="space-y-3 p-6">
      <h1 className="text-xl font-semibold">Platform admin</h1>
      <button onClick={ping} className="rounded-md border px-3 py-1 text-sm">
        Test admin API
      </button>
      {result && <pre className="text-sm">{result}</pre>}
    </main>
  );
}