import { Alert, Button } from "@mui/material";
import PerformanceLoadingState from "./PerformanceLoadingState";
import { performanceError } from "../../utils/performanceUtils";
export default function PerformanceQueryState({ loading, error, retry }: { loading: boolean; error: unknown; retry?: () => void }) {
  if (error) return <Alert severity="error" action={retry && <Button color="inherit" onClick={retry}>Retry</Button>}>{performanceError(error)}</Alert>;
  if (loading) return <PerformanceLoadingState />;
  return null;
}
