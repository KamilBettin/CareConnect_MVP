import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";

interface User {
  role: "Admin" | "Client" | "Caregiver" | string;
  token?: string;
  [key: string]: any;
}

interface PrivateRouteProps {
  user: User | null;
  role?: string | string[];
  children: ReactNode;
}

export default function PrivateRoute({ user, role, children }: PrivateRouteProps) {
  // Debug log: inspect user and required role every time this route renders
  console.log("PrivateRoute invoked:", {
    user,
    requiredRole: role,
  });

  if (!user) {
    console.log("PrivateRoute: No user found, redirecting to /login");
    return <Navigate to="/login" replace />;
  }

  if (role) {
    if (Array.isArray(role)) {
      if (!role.includes(user.role)) {
        console.log("PrivateRoute: Role mismatch", { actual: user.role, required: role });
        return <Navigate to="/" replace />;
      }
    } else if (user.role !== role) {
      console.log("PrivateRoute: Role mismatch", { actual: user.role, required: role });
      return <Navigate to="/" replace />;
    }
  }

  console.log("PrivateRoute: Access granted", { user });
  return <>{children}</>;
}
