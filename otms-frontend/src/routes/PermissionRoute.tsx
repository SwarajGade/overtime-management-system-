import { Navigate, Outlet } from "react-router-dom";
import { Alert, Button } from "@mui/material";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { useAccess } from "../features/auth/hooks/useAccess";
import { getErrorMessage } from "../utils/errorUtils";

export default function PermissionRoute({ permission, anyOf }: { permission?: string; anyOf?: string[] }) {
  const access = useAccess();
  if (access.isPending) return <LoadingSpinner message="Checking access..." />;
  if (access.isError) return <Alert severity="error" action={<Button onClick={() => void access.refetch()}>Retry</Button>}>{getErrorMessage(access.error)}</Alert>;
  const granted = access.data?.permissions ?? [];
  return (permission ? granted.includes(permission) : anyOf?.some(code => granted.includes(code)))
    ? <Outlet /> : <Navigate to="/403" replace />;
}
