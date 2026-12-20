"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut as fbSignOut } from "firebase/auth";
import { auth } from "@/lib/firebase/client";

const AuthContext = createContext({
  user: null,
  claims: {},
  loading: true,
  signOut: async () => {},
  refresh: async () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [claims, setClaims] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      try {
        setClaims(u ? (await u.getIdTokenResult()).claims : {});
      } catch {
        setClaims({});
      }
      setLoading(false);
    });
  }, []);

  // Re-reads the account (emailVerified) and forces a new token (claims).
  async function refresh() {
    const u = auth.currentUser;
    if (!u) return;
    await u.reload();
    const result = await u.getIdTokenResult(true);
    setClaims(result.claims);
    setUser(auth.currentUser);
  }

  return (
    <AuthContext.Provider
      value={{ user, claims, loading, signOut: () => fbSignOut(auth), refresh }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// export const useAuth = () => useContext(AuthContext);