import { Navigate, Outlet } from "react-router"
import Cookies from "js-cookie";

export function ProtectedAdminRoute() {
  const isAdmin = Cookies.get("role") === "ADMIN";

  if (!isAdmin) {
    return <Navigate to="/dash-home" replace />;
  }

  return <Outlet />;
}
