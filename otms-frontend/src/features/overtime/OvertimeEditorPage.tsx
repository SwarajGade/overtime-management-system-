import { useState, type FormEvent } from "react";
import { Alert, Button, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import PageHeader from "../../components/common/PageHeader";
import { apiClient } from "../../services/apiClient";
import { getErrorMessage } from "../../utils/errorUtils";
import { readApi, readPages, type AssignedEmployee, type OvertimeRequest } from "./overtimeApi";
import { getTodayDate } from "../../utils/dateUtils";

export default function OvertimeEditorPage() {
  const { id } = useParams();
  const draft = useQuery({
    queryKey: ["overtime", "detail", id], enabled: !!id,
    queryFn: ({ signal }) => readApi<OvertimeRequest>(`/overtime/${id}`, signal),
  });
  if (id && draft.isError) return <Alert severity="error">{getErrorMessage(draft.error)}</Alert>;
  if (id && !draft.data) return <Typography>Loading draft…</Typography>;
  if (id && draft.data?.status !== "DRAFT") return <Alert severity="warning">Only drafts can be edited.</Alert>;
  return <Editor key={id ?? "new"} draft={draft.data} />;
}

function Editor({ draft }: { draft?: OvertimeRequest }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const [departmentId, setDepartmentId] = useState(draft?.departmentId ?? 0);
  const [entries, setEntries] = useState(draft?.employees.map(({ employeeId }) => employeeId) ?? []);
  const employees = useQuery({
    queryKey: ["employees", "mine", "overtime-options"],
    queryFn: ({ signal }) => readPages<AssignedEmployee>("/employees/me", signal, { active: true }),
  });
  const options = employees.data ?? [];
  const departments = new Map(options.map((employee) => [employee.departmentId, employee.departmentName]));
  if (draft && !departments.has(draft.departmentId)) departments.set(draft.departmentId, draft.departmentName);
  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const body = {
        departmentId, workDate: String(form.get("workDate")),
        employees: entries.map((employeeId) => ({
          employeeId, otStartTime: form.get(`start-${employeeId}`), otEndTime: form.get(`end-${employeeId}`),
          reason: String(form.get(`reason-${employeeId}`) ?? "").trim(),
        })),
      };
      if (draft) await apiClient.put(`/overtime/${draft.id}`, body);
      else await apiClient.post("/overtime", body);
    },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["overtime"] }),
        client.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
      navigate("/overtime/requests");
    },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (departmentId && entries.length) save.mutate(new FormData(event.currentTarget));
  }
  const invalidEntries = entries.some((id) => !options.some((option) => option.id === id && option.departmentId === departmentId));

  return (
    <>
      <PageHeader title={draft ? "Edit OT Draft" : "Create Overtime"} />
      <Paper component="form" onSubmit={submit} variant="outlined" sx={{ p: 2 }}>
        <Stack spacing={2}>
          {employees.isError && <Alert severity="error">{getErrorMessage(employees.error)}</Alert>}
          {save.isError && <Alert severity="error">{getErrorMessage(save.error)}</Alert>}
          {employees.isSuccess && invalidEntries && <Alert severity="warning">Remove employees who are no longer eligible for this department.</Alert>}
          <TextField type="date" name="workDate" label="Work date" required defaultValue={draft?.workDate ?? getTodayDate()}
            slotProps={{ inputLabel: { shrink: true }, }}/>
          <TextField select label="Department" value={departmentId} onChange={(event) => {
            setDepartmentId(Number(event.target.value));
            setEntries([]);
          }}>
            <MenuItem value={0}>Select department</MenuItem>
            {[...departments].map(([id, name]) => <MenuItem key={id} value={id}>{name}</MenuItem>)}
          </TextField>
          <TextField select label="Add employee" value="" disabled={!departmentId || entries.length >= 100}
            onChange={(event) => setEntries((current) => [...current, Number(event.target.value)])}>
            <MenuItem value="" disabled>Select assigned employee</MenuItem>
            {options.filter((employee) => employee.departmentId === departmentId && !entries.includes(employee.id))
              .map((employee) => <MenuItem key={employee.id} value={employee.id}>{employee.fullName} ({employee.employeeCode})</MenuItem>)}
          </TextField>
          {entries.map((id) => {
            const original = draft?.employees.find((item) => item.employeeId === id);
            return <Paper key={id} variant="outlined" sx={{ p: 2 }}>
              <Stack spacing={2}>
                <Stack direction="row" sx={{ justifyContent: "space-between" }}>
                  <Typography>{options.find((employee) => employee.id === id)?.fullName ?? original?.employeeName}</Typography>
                  <Button onClick={() => setEntries((current) => current.filter((entry) => entry !== id))}>Remove</Button>
                </Stack>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                  <TextField label="Start time" type="time" name={`start-${id}`} required defaultValue={original?.otStartAt.slice(11, 16)}
                    slotProps={{ inputLabel: { shrink: true } }} />
                  <TextField label="End time" type="time" name={`end-${id}`} required defaultValue={original?.otEndAt.slice(11, 16)}
                    slotProps={{ inputLabel: { shrink: true } }} />
                </Stack>
                <TextField label="Reason" name={`reason-${id}`} required defaultValue={original?.reason}
                  slotProps={{ htmlInput: { maxLength: 500, pattern: ".*\\S.*" } }} />
              </Stack>
            </Paper>;
          })}
          <Stack direction="row" spacing={2}>
            <Button component={Link} to="/overtime/requests">Cancel</Button>
            <Button type="submit" variant="contained" disabled={!departmentId || !entries.length || invalidEntries || save.isPending}>Save Draft</Button>
          </Stack>
        </Stack>
      </Paper>
    </>
  );
}
