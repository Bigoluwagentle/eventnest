import { RequireAuth } from "@/components/auth/require-auth";

export default function Layout({ children }) {
  return <RequireAuth>{children}</RequireAuth>;
}