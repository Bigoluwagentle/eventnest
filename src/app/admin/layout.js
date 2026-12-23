import { RequireAuth } from "@/components/auth/require-auth";

export default function AdminLayout({ children }) {
  return (
    <RequireAuth verified admin>
      {children}
    </RequireAuth>
  );
}