import {
  useState,
  type FormEvent,
} from "react";

import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import CheckIcon from "@mui/icons-material/Check";

import {
  INITIAL_OUTPASS_TYPE_FORM,
  MOVEMENT_TYPE_OPTIONS,
  OUTPASS_COLORS,
} from "../outpass.constants";

import type {
  OutpassType,
  OutpassTypeFormValues,
  CreateOutpassTypeRequest,
  MovementType,
} from "../outpass.types";

interface OutpassTypeFormProps {
  passType: OutpassType | null;
  saving: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: (
    request: CreateOutpassTypeRequest,
  ) => Promise<void>;
}

type FormErrors = Partial<
  Record<keyof OutpassTypeFormValues, string>
>;

function getInitialValues(
  passType: OutpassType | null,
): OutpassTypeFormValues {

  if (!passType) {
    return { ...INITIAL_OUTPASS_TYPE_FORM };
  }

  return {
    code: passType.code,
    name: passType.name,
    description: passType.description ?? "",
    colorCode: passType.colorCode,
    movementType: passType.movementType,

    defaultDurationMinutes:
      passType.defaultDurationMinutes?.toString() ?? "",

    maxDurationMinutes:
      passType.maxDurationMinutes?.toString() ?? "",

    approvalRequired: passType.approvalRequired,
    verificationRequired: passType.verificationRequired,
    returnRequired: passType.returnRequired,
    reasonRequired: passType.reasonRequired,
  };
}

function parseDuration(value: string): number | null {
  return value.trim() === ""
    ? null
    : Number(value);
}

function isValidDuration(value: number | null) {
  return (
    value === null ||
    (
      Number.isInteger(value) &&
      value > 0 &&
      value <= 2147483647
    )
  );
}

export default function OutpassTypeForm({
  passType,
  saving,
  error,
  onClose,
  onSubmit,
}: OutpassTypeFormProps) {

  const [values, setValues] = useState(
    () => getInitialValues(passType),
  );

  const [errors, setErrors] =
    useState<FormErrors>({});

  const isEditing = passType !== null;

  function updateField<
    K extends keyof OutpassTypeFormValues
  >(
    field: K,
    value: OutpassTypeFormValues[K],
  ) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
    }));
  }

  function validate(): boolean {

    const nextErrors: FormErrors = {};

    if (!/^[A-Z0-9_]{1,30}$/.test(values.code)) {
      nextErrors.code =
        "Use 1–30 letters, numbers or underscores";
    }

    if (
      !values.name.trim() ||
      values.name.trim().length > 100
    ) {
      nextErrors.name =
        "Enter a name containing 1–100 characters";
    }

    if (values.description.length > 500) {
      nextErrors.description =
        "Description cannot exceed 500 characters";
    }

    if (!/^#[0-9A-Fa-f]{6}$/.test(values.colorCode)) {
      nextErrors.colorCode =
        "Enter a valid HEX colour";
    }

    const defaultDuration =
      parseDuration(values.defaultDurationMinutes);

    const maxDuration =
      parseDuration(values.maxDurationMinutes);

    if (!isValidDuration(defaultDuration)) {
      nextErrors.defaultDurationMinutes =
        "Enter a positive whole number";
    }

    if (!isValidDuration(maxDuration)) {
      nextErrors.maxDurationMinutes =
        "Enter a positive whole number";
    }

    if (
      defaultDuration !== null &&
      maxDuration !== null &&
      defaultDuration > maxDuration
    ) {
      nextErrors.maxDurationMinutes =
        "Maximum duration cannot be less than default duration";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (saving || !validate()) {
      return;
    }

    await onSubmit({
      code: values.code.trim().toUpperCase(),
      name: values.name.trim(),
      description: values.description.trim() || null,
      colorCode: values.colorCode.toUpperCase(),
      movementType: values.movementType,

      defaultDurationMinutes:
        parseDuration(values.defaultDurationMinutes),

      maxDurationMinutes:
        parseDuration(values.maxDurationMinutes),

      approvalRequired: values.approvalRequired,
      verificationRequired: values.verificationRequired,
      returnRequired: values.returnRequired,
      reasonRequired: values.reasonRequired,
    });
  }

  const previewColor =
    /^#[0-9A-Fa-f]{6}$/.test(values.colorCode)
      ? values.colorCode
      : "#64748B";

  return (
    <Dialog
      open
      fullWidth
      maxWidth="sm"
      onClose={() => {
        if (!saving) {
          onClose();
        }
      }}
    >
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit}
      >
        <DialogTitle>
          {isEditing
            ? "Edit Pass Type"
            : "Create Pass Type"}
        </DialogTitle>

        <DialogContent dividers>
          <Stack spacing={3}>

            {error && (
              <Alert severity="error">
                {error}
              </Alert>
            )}

            {/* Colour preview */}

            <Box
              sx={{
                p: 2,
                borderRadius: 2,
                bgcolor: `${previewColor}18`,
                borderLeft: `5px solid ${previewColor}`,
              }}
            >
              <Typography
                variant="h6"
                sx={{ fontWeight: 700 }}
              >
                {values.name || "Pass Type Preview"}
              </Typography>

              <Typography
                variant="caption"
                color="text.secondary"
              >
                {values.code || "PASS_CODE"}
              </Typography>
            </Box>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(2, 1fr)",
                },
                gap: 2,
              }}
            >
              <TextField
                label="Pass Name"
                value={values.name}
                required
                disabled={saving}
                error={Boolean(errors.name)}
                helperText={errors.name}
                onChange={(event) =>
                  updateField("name", event.target.value)
                }
              />

              <TextField
                label="Pass Code"
                value={values.code}
                required
                disabled={isEditing || saving}
                error={Boolean(errors.code)}
                helperText={
                  errors.code ||
                  "Cannot be changed after creation"
                }
                onChange={(event) =>
                  updateField(
                    "code",
                    event.target.value.toUpperCase(),
                  )
                }
              />
            </Box>

            <TextField
              label="Description"
              multiline
              minRows={2}
              disabled={saving}
              value={values.description}
              error={Boolean(errors.description)}
              helperText={errors.description}
              onChange={(event) =>
                updateField(
                  "description",
                  event.target.value,
                )
              }
            />

            {/* Colour selection */}

            <Stack spacing={1.5}>
              <Typography variant="subtitle2">
                Pass Colour
              </Typography>

              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 1,
                }}
              >
                {OUTPASS_COLORS.map((color) => (
                  <Box
                    key={color}
                    component="button"
                    type="button"
                    disabled={saving}
                    aria-label={`Select colour ${color}`}
                    aria-pressed={
                      values.colorCode.toUpperCase() === color
                    }
                    onClick={() =>
                      updateField("colorCode", color)
                    }
                    sx={{
                      width: 34,
                      height: 34,
                      bgcolor: color,
                      borderRadius: "50%",
                      border: "2px solid transparent",
                      cursor: saving ? "default" : "pointer",
                      display: "grid",
                      placeItems: "center",
                      color: "#FFFFFF",
                    }}
                  >
                    {values.colorCode.toUpperCase() === color && (
                      <CheckIcon fontSize="small" />
                    )}
                  </Box>
                ))}
              </Box>

              <TextField
                size="small"
                label="HEX Colour"
                value={values.colorCode}
                disabled={saving}
                error={Boolean(errors.colorCode)}
                helperText={errors.colorCode}
                onChange={(event) =>
                  updateField(
                    "colorCode",
                    event.target.value,
                  )
                }
              />
            </Stack>

            <TextField
              select
              label="Movement Type"
              value={values.movementType}
              disabled={saving}
              onChange={(event) =>
                updateField(
                  "movementType",
                  event.target.value as MovementType,
                )
              }
            >
              {MOVEMENT_TYPE_OPTIONS.map((option) => (
                <MenuItem
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </MenuItem>
              ))}
            </TextField>

            {/* Duration configuration */}

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(2, 1fr)",
                },
                gap: 2,
              }}
            >
              <TextField
                type="number"
                label="Default Duration (min)"
                value={values.defaultDurationMinutes}
                disabled={saving}
                error={Boolean(errors.defaultDurationMinutes)}
                helperText={
                  errors.defaultDurationMinutes ||
                  "Leave empty if not fixed"
                }
                onChange={(event) =>
                  updateField(
                    "defaultDurationMinutes",
                    event.target.value,
                  )
                }
              />

              <TextField
                type="number"
                label="Maximum Duration (min)"
                value={values.maxDurationMinutes}
                disabled={saving}
                error={Boolean(errors.maxDurationMinutes)}
                helperText={
                  errors.maxDurationMinutes ||
                  "Leave empty if not fixed"
                }
                onChange={(event) =>
                  updateField(
                    "maxDurationMinutes",
                    event.target.value,
                  )
                }
              />
            </Box>

            <Divider />

            <Typography
              variant="subtitle1"
              sx={{ fontWeight: 600 }}
            >
              Workflow Configuration
            </Typography>

            <Stack spacing={0.5}>
              <FormControlLabel
                label="Approval required"
                control={
                  <Checkbox
                    checked={values.approvalRequired}
                    disabled={saving}
                    onChange={(_, checked) =>
                      updateField(
                        "approvalRequired",
                        checked,
                      )
                    }
                  />
                }
              />

              <FormControlLabel
                label="Checking centre verification required"
                control={
                  <Checkbox
                    checked={values.verificationRequired}
                    disabled={saving}
                    onChange={(_, checked) =>
                      updateField(
                        "verificationRequired",
                        checked,
                      )
                    }
                  />
                }
              />

              <FormControlLabel
                label="Return entry required"
                control={
                  <Checkbox
                    checked={values.returnRequired}
                    disabled={saving}
                    onChange={(_, checked) =>
                      updateField(
                        "returnRequired",
                        checked,
                      )
                    }
                  />
                }
              />

              <FormControlLabel
                label="Reason required"
                control={
                  <Checkbox
                    checked={values.reasonRequired}
                    disabled={saving}
                    onChange={(_, checked) =>
                      updateField(
                        "reasonRequired",
                        checked,
                      )
                    }
                  />
                }
              />
            </Stack>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            disabled={saving}
            onClick={onClose}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            variant="contained"
            disabled={saving}
          >
            {saving
              ? "Saving..."
              : isEditing
                ? "Update Pass Type"
                : "Create Pass Type"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}