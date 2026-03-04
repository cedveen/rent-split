import { AuthProvider } from "@/context/AuthContext";
import AppLayout from "@/components/AppLayout";

export default function AppRootLayout({ children }) {
  return (
    <AuthProvider>
      <AppLayout>{children}</AppLayout>
    </AuthProvider>
  );
}
