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
  NUMBER_PREFIX_OPTIONS,
  OUTPASS_COLORS,
} from "../outpass.constants";

import type {
  CreateOutpassTypeRequest,
  MovementType,
  OutpassNumberPrefix,
  OutpassType,
  OutpassTypeFormValues,
} from "../outpass.types";

// =========================================================
// COMPONENT PROPS
// =========================================================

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

// =========================================================
// INITIALIZE CREATE / EDIT FORM
// =========================================================

function getInitialValues(
  passType: OutpassType | null,
): OutpassTypeFormValues {

  // Initialize default values for a new pass type.
  if (!passType) {
    return { ...INITIAL_OUTPASS_TYPE_FORM };
  }

  // Populate existing values when editing a pass type.
  return {
    code: passType.code,
    name: passType.name,
    description: passType.description ?? "",
    colorCode: passType.colorCode,
    movementType: passType.movementType,
    numberPrefix: passType.numberPrefix,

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

// =========================================================
// CONVERT DURATION INPUT TO NUMBER
// =========================================================

function parseDuration(value: string): number | null {
  return value.trim() === ""
    ? null
    : Number(value);
}

// =========================================================
// VALIDATE DURATION
// =========================================================

function isValidDuration(value: number | null): boolean {
  return (
    value === null ||
    (
      Number.isInteger(value) &&
      value > 0 &&
      value <= 2147483647
    )
  );
}

// =========================================================
// OUTPASS TYPE FORM COMPONENT
// =========================================================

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

  // =======================================================
  // UPDATE INDIVIDUAL FORM FIELD
  // =======================================================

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

  // =======================================================
  // VALIDATE FORM VALUES
  // =======================================================

  function validate(): boolean {

    const nextErrors: FormErrors = {};

    // Validate pass code.
    if (!/^[A-Z0-9_]{1,30}$/.test(values.code)) {
      nextErrors.code =
        "Use 1–30 letters, numbers or underscores";
    }

    // Validate pass name.
    if (
      !values.name.trim() ||
      values.name.trim().length > 100
    ) {
      nextErrors.name =
        "Enter a name containing 1–100 characters";
    }

    // Validate description.
    if (values.description.length > 500) {
      nextErrors.description =
        "Description cannot exceed 500 characters";
    }

    // Validate HEX colour.
    if (!/^#[0-9A-Fa-f]{6}$/.test(values.colorCode)) {
      nextErrors.colorCode =
        "Enter a valid HEX colour";
    }

    // Validate number prefix.
    if (
      values.numberPrefix !== "OP" &&
      values.numberPrefix !== "GP"
    ) {
      nextErrors.numberPrefix =
        "Select a valid number prefix";
    }

    // Parse configured durations.
    const defaultDuration =
      parseDuration(values.defaultDurationMinutes);

    const maxDuration =
      parseDuration(values.maxDurationMinutes);

    // Validate default duration.
    if (!isValidDuration(defaultDuration)) {
      nextErrors.defaultDurationMinutes =
        "Enter a positive whole number";
    }

    // Validate maximum duration.
    if (!isValidDuration(maxDuration)) {
      nextErrors.maxDurationMinutes =
        "Enter a positive whole number";
    }

    // Validate the relationship between durations.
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

  // =======================================================
  // SUBMIT CREATE / UPDATE REQUEST
  // =======================================================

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
      numberPrefix: values.numberPrefix,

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

  // =======================================================
  // PASS TYPE PREVIEW
  // =======================================================

  const previewColor =
    /^#[0-9A-Fa-f]{6}$/.test(values.colorCode)
      ? values.colorCode
      : "#64748B";

  // Display the format only.
  // Actual sequence numbers are generated by the backend.
  const passNumberFormat =
    `${values.numberPrefix}-YYYY-NNNNNN`;

  // =======================================================
  // RENDER FORM
  // =======================================================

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

            {/* Server error */}

            {error && (
              <Alert severity="error">
                {error}
              </Alert>
            )}

            {/* Pass type preview */}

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

              <Typography
                variant="body2"
                sx={{
                  mt: 1,
                  fontWeight: 600,
                  fontFamily: "monospace",
                  color: "text.primary",
                }}
              >
                {passNumberFormat}
              </Typography>

              <Typography
                variant="caption"
                color="text.secondary"
              >
                Pass number format
              </Typography>
            </Box>

            {/* Basic pass information */}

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

            {/* Description */}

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

            {/* Number prefix configuration */}

            <TextField
              select
              fullWidth
              required
              label="Number Prefix"
              value={values.numberPrefix}
              disabled={saving}
              error={Boolean(errors.numberPrefix)}
              helperText={
                errors.numberPrefix ||
                "Determines the independent pass numbering sequence"
              }
              onChange={(event) =>
                updateField(
                  "numberPrefix",
                  event.target.value as OutpassNumberPrefix,
                )
              }
            >
              {NUMBER_PREFIX_OPTIONS.map((option) => (
                <MenuItem
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </MenuItem>
              ))}
            </TextField>

            {/* Warn when changing an existing prefix */}

            {isEditing &&
              passType &&
              values.numberPrefix !== passType.numberPrefix && (
                <Alert severity="warning">
                  Changing the number prefix affects future
                  outpasses only. Previously issued pass
                  numbers will remain unchanged.
                </Alert>
              )}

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

            {/* Movement type configuration */}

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

            {/* Workflow configuration */}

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

        {/* Form actions */}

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