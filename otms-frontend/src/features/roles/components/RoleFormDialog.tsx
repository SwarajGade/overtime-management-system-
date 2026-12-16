import {
    useState,
    type FormEvent,
} from "react";

import {
    Alert,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Stack,
    TextField,
} from "@mui/material";

import type {
    Role,
    CreateRoleRequest,
    UpdateRoleRequest,
} from "../types/role.types";

export type RoleFormSubmission =
    | {
        mode: "create";
        request: CreateRoleRequest;
    }
    | {
        mode: "edit";
        id: number;
        request: UpdateRoleRequest;
    };

interface Props {
    open: boolean;
    role: Role | null;
    submitting: boolean;
    error?: string;
    onClose: () => void;
    onSubmit: (submission: RoleFormSubmission) => void;
}

const ROLE_CODE_PATTERN = /^[A-Z][A-Z0-9_]*$/;

export default function RoleFormDialog({
    open,
    role,
    submitting,
    error,
    onClose,
    onSubmit,
}: Props) {

    const isEdit = role !== null;

    const [code, setCode] = useState(role?.code ?? "");
    const [name, setName] = useState(role?.name ?? "");

    const [description, setDescription] = useState(
        role?.description ?? ""
    );

    const [validationError, setValidationError] =
        useState("");

    const handleSubmit = (event: FormEvent) => {

        if (submitting) {
            return;
        }
        event.preventDefault();

        setValidationError("");

        const normalizedCode = code.trim().toUpperCase();
        const normalizedName = name.trim();
        const normalizedDescription = description.trim();

        if (
            !isEdit &&
            !ROLE_CODE_PATTERN.test(normalizedCode)
        ) {
            setValidationError(
                "Role code must start with a letter and contain " +
                "only uppercase letters, numbers and underscores."
            );
            return;
        }

        if (!normalizedName) {
            setValidationError("Role name is required.");
            return;
        }

        if (
            normalizedCode.length > 60 ||
            normalizedName.length > 100 ||
            normalizedDescription.length > 500
        ) {
            setValidationError(
                "One or more fields exceed the allowed length."
            );
            return;
        }

        if (role) {

            onSubmit({
                mode: "edit",
                id: role.id,
                request: {
                    name: normalizedName,
                    description: normalizedDescription,
                    version: role.version,
                },
            });

            return;
        }

        onSubmit({
            mode: "create",
            request: {
                code: normalizedCode,
                name: normalizedName,
                description: normalizedDescription,
            },
        });
    };

    return (
        <Dialog
            open={open}
            onClose={() => {
                if (!submitting) {
                    onClose();
                }
            }}
            fullWidth
            maxWidth="sm"
        >
            <form onSubmit={handleSubmit}>

                <DialogTitle>
                    {isEdit ? "Edit Role" : "Create Role"}
                </DialogTitle>

                <DialogContent dividers>
                    <Stack spacing={2.5}>

                        {(validationError || error) && (
                            <Alert severity="error">
                                {validationError || error}
                            </Alert>
                        )}

                        <TextField
                            label="Role Code"
                            value={code}
                            required
                            fullWidth
                            disabled={isEdit || submitting}
                            placeholder="SECURITY_OFFICER"
                            helperText={
                                isEdit
                                    ? "Role code cannot be modified."
                                    : "Example: SECURITY_OFFICER"
                            }
                            onChange={(event) =>
                                setCode(
                                    event.target.value
                                        .toUpperCase()
                                        .replace(/\s+/g, "_")
                                )
                            }
                            slotProps={{
                                htmlInput: { maxLength: 60 },
                            }}
                        />

                        <TextField
                            label="Role Name"
                            value={name}
                            required
                            fullWidth
                            disabled={submitting}
                            placeholder="Security Officer"
                            onChange={(event) =>
                                setName(event.target.value)
                            }
                            slotProps={{
                                htmlInput: { maxLength: 100 },
                            }}
                        />

                        <TextField
                            label="Description"
                            value={description}
                            multiline
                            minRows={3}
                            fullWidth
                            disabled={submitting}
                            onChange={(event) =>
                                setDescription(event.target.value)
                            }
                            helperText={`${description.length}/500`}
                            slotProps={{
                                htmlInput: { maxLength: 500 },
                            }}
                        />

                    </Stack>
                </DialogContent>

                <DialogActions sx={{ p: 2 }}>

                    <Button
                        onClick={onClose}
                        disabled={submitting}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        variant="contained"
                        disabled={submitting}
                        startIcon={
                            submitting
                                ? <CircularProgress size={18} color="inherit" />
                                : undefined
                        }
                    >
                        {submitting
                            ? "Saving..."
                            : isEdit
                                ? "Update Role"
                                : "Create Role"}
                    </Button>

                </DialogActions>

            </form>
        </Dialog>
    );
}