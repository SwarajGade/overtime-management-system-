import {
  Alert,
  Button,
} from "@mui/material";

import { Navigate } from "react-router-dom";

import LoadingSpinner from "../../../components/common/LoadingSpinner";
import { useAccess } from "../../auth/hooks/useAccess";
import { getErrorMessage } from "../../../utils/errorUtils";

export default function OutpassLandingRoute() {
  const access = useAccess();

  if (access.isPending) {
    return (
      <LoadingSpinner message="Checking Outpass access..." />
    );
  }

  if (access.isError) {
    return (
      <Alert
        severity="error"
        action={
          <Button
            color="inherit"
            onClick={() => void access.refetch()}
          >
            Retry
          </Button>
        }
      >
        {getErrorMessage(access.error)}
      </Alert>
    );
  }

  const permissions = access.data?.permissions ?? [];

  // Choose the first page available to the user.
  if (permissions.includes("OUTPASS_REPORT_VIEW")) {
    return <Navigate to="/outpass/dashboard" replace />;
  }

  if (permissions.includes("OUTPASS_REQUEST_CREATE")) {
    return <Navigate to="/outpass/create" replace />;
  }

  if (permissions.includes("OUTPASS_REQUEST_VIEW")) {
    return <Navigate to="/outpass/requests" replace />;
  }

  if (permissions.includes("OUTPASS_APPROVE")) {
    return <Navigate to="/outpass/approvals" replace />;
  }

  if (permissions.includes("OUTPASS_VERIFY")) {
    return <Navigate to="/outpass/verification" replace />;
  }

  if (permissions.includes("OUTPASS_GATE")) {
    return <Navigate to="/outpass/gate" replace />;
  }

  if (
    permissions.includes("OUTPASS_CHECKPOINT_VIEW") ||
    permissions.includes("OUTPASS_CHECKPOINT_MANAGE")
  ) {
    return <Navigate to="/outpass/checkpoints" replace />;
  }

  if (permissions.includes("OUTPASS_REPORT_EXPORT")) {
    return <Navigate to="/outpass/reports" replace />;
  }

  if (permissions.includes("OUTPASS_PASS_TYPE_VIEW")) {
    return <Navigate to="/outpass/types" replace />;
  }

  return <Navigate to="/403" replace />;
}