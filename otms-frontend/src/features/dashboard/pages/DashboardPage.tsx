import { useState } from "react";
import { Alert, Box, Card, CardContent, Stack, TextField, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import PageHeader from "../../../components/common/PageHeader";
import { readApi } from "../../overtime/overtimeApi";
import { getErrorMessage } from "../../../utils/errorUtils";
import { getTodayDate } from "../../../utils/dateUtils";


const metrics = [
  ["totalRequests", "Total requests"], ["draftRequests", "Drafts"],
  ["pendingProductionRequests", "Pending production approval"],
  ["pendingGeneralManagerRequests", "Pending general manager approval"],
  ["pendingManagementRequests", "Pending final approval"],
  ["approvedRequests", "Approved requests"],
  ["productionRejectedRequests", "Rejected by production"],
  ["generalManagerRejectedRequests", "Rejected by general manager"],
  ["managementRejectedRequests", "Rejected by management"],
  ["approvedEmployeeCount", "Employees with approved OT"],
  ["approvedOvertimeMinutes", "Approved OT hours"],
  ["pendingOvertimeMinutes", "Pending OT hours"],
] as const;

export default function DashboardPage() {
  const [fromDate, setFromDate] = useState(getTodayDate());
  const [toDate, setToDate] = useState(getTodayDate());
  const invalidRange = !!fromDate && !!toDate && fromDate > toDate;
  const dashboard = useQuery({
    queryKey: ["dashboard", fromDate, toDate],
    enabled: !invalidRange,
    queryFn: ({ signal }) => readApi<Record<(typeof metrics)[number][0], number>>("/dashboard", signal, {
      fromDate: fromDate || undefined, toDate: toDate || undefined,
    }),
  });
  return (
    <>
      <PageHeader title="Dashboard" />
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
        <TextField type="date" label="From" value={fromDate} onChange={(event) => setFromDate(event.target.value)}
          slotProps={{ inputLabel: { shrink: true } }} />
        <TextField type="date" label="To" value={toDate} onChange={(event) => setToDate(event.target.value)}
          slotProps={{ inputLabel: { shrink: true } }} />
      </Stack>
      {invalidRange && <Alert severity="error">The end date must follow the start date.</Alert>}
      {dashboard.isError && <Alert severity="error">{getErrorMessage(dashboard.error)}</Alert>}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(4, 1fr)" }, gap: 2 }}>
        {metrics.map(([key, label]) => {
          const value = dashboard.data?.[key];
          return <Card key={key}><CardContent>
            <Typography color="text.secondary">{label}</Typography>
            <Typography variant="h4" sx={{ mt: 1 }}>
              {value === undefined ? "—" : key.endsWith("Minutes") ? (value / 60).toFixed(2) : value}
            </Typography>
          </CardContent></Card>;
        })}
      </Box>
    </>
  );
}
