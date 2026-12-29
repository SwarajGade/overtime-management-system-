import { Alert, Box, Button, Typography } from "@mui/material";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import { Link, useParams } from "react-router-dom";
import { useEmployeePerformanceRecord, useEvaluation } from "../hooks/useEmployeePerformance";
import { usePerformanceAccess } from "../hooks/usePerformanceAccess";
import EmployeePerformanceForm from "../components/employee/EmployeePerformanceForm";
import PerformanceQueryState from "../components/common/PerformanceQueryState";
import { errorStatus } from "../utils/performanceUtils";
export default function PerformanceReportPage() {
  const { id } = useParams<{ id: string }>();
  const recordId = id && /^\d+$/.test(id) ? Number(id) : NaN;
  const valid = Number.isSafeInteger(recordId) && recordId > 0;
  const access = usePerformanceAccess();
  const query = useEmployeePerformanceRecord(recordId, valid);
  const canEdit = query.data?.status === "DRAFT" || query.data?.status === "REJECTED";
  const editor = useEvaluation(recordId, valid && !!canEdit && !query.isError);
  const record = query.isError ? undefined : query.data;
  return <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
      <Button component={Link} to="/performance/employee" startIcon={<ArrowBackOutlinedIcon />} sx={{ "@media print": { display: "none" } }}>Employee Performance</Button>
      <Typography variant="h5" sx={{ fontWeight: 700 }}>Performance Report</Typography>
      <Button onClick={() => { void query.refetch(); if (canEdit && access.editor) void editor.refetch(); }} disabled={!valid || !access.employee || query.isFetching}>Refresh</Button>
    </Box>
    {!valid ? <Alert severity="warning">Invalid performance record ID.</Alert> : !access.employee ? <Alert severity="warning">Employee performance permission is required.</Alert> : <>
      <PerformanceQueryState loading={query.isPending} error={query.error} retry={() => void query.refetch()} />
      {record && <>
        {canEdit && access.editor && editor.isError && ![403,404].includes(errorStatus(editor.error) ?? 0) &&
          <PerformanceQueryState loading={false} error={editor.error} retry={() => void editor.refetch()} />}
        <EmployeePerformanceForm record={record} evaluation={!editor.isError && access.editor ? editor.data : undefined} refreshing={query.isFetching || editor.isFetching} />
      </>}
    </>}
  </Box>;
}
