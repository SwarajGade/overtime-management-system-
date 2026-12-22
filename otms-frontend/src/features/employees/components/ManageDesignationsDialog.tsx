import {
    Alert,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Stack,
    TextField,
    Typography,
} from "@mui/material";
import { getErrorMessage } from "../../../utils/errorUtils";
import type { EmployeeDesignation } from "../EmployeesPage";

interface Props {
  designationsOpen: boolean;
  setDesignationsOpen: (value: boolean) => void;
  designations: { isError: boolean; error: unknown };
  addDesignation: { isError: boolean; error: unknown; isPending: boolean; mutate: (name: string) => void };
  changeDesignationStatus: { isError: boolean; error: unknown; isPending: boolean; mutate: (item: EmployeeDesignation) => void };
  newDesignation: string;
  setNewDesignation: (value: string) => void;
  designationExists: boolean;
  matchingDesignations: EmployeeDesignation[];
}

export default function ManageDesignationsDialog({
  designationsOpen,
  setDesignationsOpen,
  designations,
  addDesignation,
  changeDesignationStatus,
  newDesignation,
  setNewDesignation,
  designationExists,
  matchingDesignations,
}: Props) {
  return (
    <Dialog open={designationsOpen} fullWidth maxWidth="sm" onClose={() => setDesignationsOpen(false)}>
      <DialogTitle>Manage Designations</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Inactive designations remain on existing employee records but cannot be selected for new employees.
          </Typography>
          {designations.isError && <Alert severity="error">{getErrorMessage(designations.error)}</Alert>}
          {addDesignation.isError && <Alert severity="error">{getErrorMessage(addDesignation.error)}</Alert>}
          {changeDesignationStatus.isError && <Alert severity="error">{getErrorMessage(changeDesignationStatus.error)}</Alert>}
          <Stack direction="row" spacing={1}>
            <TextField label="Designation" size="small" fullWidth value={newDesignation}
              onChange={(event) => setNewDesignation(event.target.value)}
              slotProps={{ htmlInput: { maxLength: 100 } }} />
            <Button variant="contained" disabled={!newDesignation.trim() || designationExists || addDesignation.isPending}
              onClick={() => addDesignation.mutate(newDesignation.trim())}>Add</Button>
          </Stack>
          {designationExists && <Typography variant="body2" color="text.secondary">Designation already exists.</Typography>}
          <Stack spacing={1} sx={{ maxHeight: 320, overflowY: "auto" }}>
            {matchingDesignations.map((item) => <Stack key={item.id} direction="row"
              sx={{ alignItems: "center", justifyContent: "space-between" }} spacing={1}>
              <Typography>{item.name}</Typography>
              <Button size="small" disabled={changeDesignationStatus.isPending}
                onClick={() => changeDesignationStatus.mutate(item)}>
                {item.active ? "Deactivate" : "Activate"}
              </Button>
            </Stack>)}
            {!matchingDesignations.length && <Typography variant="body2" color="text.secondary">
              No matching designation. Use Add to create it.
            </Typography>}
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions><Button onClick={() => setDesignationsOpen(false)}>Close</Button></DialogActions>
    </Dialog>
  );
}
