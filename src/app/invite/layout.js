import { AuthProvider } from "@/context/AuthContext";

export default function InviteLayout({ children }) {
  return <AuthProvider>{children}</AuthProvider>;
}
