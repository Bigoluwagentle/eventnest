"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { useAuth } from "@/providers/auth-provider";
import { ROLE_LABELS } from "@/lib/constants/roles";

export function MyOrganizations() {
  const { user } = useAuth();
  const [items, setItems] = useState(null);

  useEffect(() => {
    getDocs(collection(db, "users", user.uid, "memberships"))
      .then((snap) => setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() }))))
      .catch(() => setItems([]));
  }, [user.uid]);

  if (items === null) return <p className="text-sm text-gray-500">Loading organizations...</p>;

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="font-medium">Your organizations</h2>
        <Link href="/orgs/new" className="text-sm underline">Create organization</Link>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-gray-500">
          You aren't part of any organization yet. Create one, or open an invitation link.
        </p>
      ) : (
        <ul className="divide-y rounded-md border">
          {items.map((o) => (
            <li key={o.id}>
              <Link href={`/orgs/${o.orgId}`} className="flex justify-between p-3 text-sm hover:bg-gray-50">
                <span className="font-medium">{o.orgName}</span>
                <span className="text-gray-500">{ROLE_LABELS[o.role]}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}