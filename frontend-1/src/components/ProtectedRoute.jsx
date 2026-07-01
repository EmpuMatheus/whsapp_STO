import { Navigate } from "react-router-dom";

export default function ProtectedRoute({ children, adminOnly = false, superAdminOnly = false }) {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "null");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (superAdminOnly && user?.role !== "SUPER_ADMIN") {
    return <Navigate to="/" replace />;
  }

  if (adminOnly && user?.role !== "SUPER_ADMIN" && user?.role !== "ADMIN") {
    return <Navigate to="/" replace />;
  }

  return children;
}
