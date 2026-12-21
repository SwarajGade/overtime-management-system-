import { useState } from "react";

import {
    Alert,
    Autocomplete,
    Button,
    List,
    ListItem,
    ListItemText,
    Paper,
    Stack,
    TextField,
    Typography,
} from "@mui/material";

import {
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";

import ConfirmDialog from "../../components/common/ConfirmDialog";
import { apiClient } from "../../services/apiClient";

import type { ApiResponse } from "../../types/api.types";

import { getErrorMessage } from "../../utils/errorUtils";

import { useAccess } from "../auth/hooks/useAccess";
import { useAuth } from "../auth/hooks/useAuth";

interface DepartmentOption {
    id: number;
    code: string;
    name: string;
}

interface UserOption {
    id: number;
    username: string;
    fullName: string;
}

interface ReportingAssignment {
    id: number;
    managerUserId: number;
    managerName: string;
    subordinateUserId: number;
    subordinateName: string;
    departmentId: number;
    departmentName: string;
    active: boolean;
}

const BASE_URL = "/assignments/hierarchy";

export default function ReportingHierarchyPanel() {

    const queryClient = useQueryClient();

    const access = useAccess();

    const { user: currentUser } = useAuth();

    const permissions = access.data?.permissions ?? [];

    const canManage =
        permissions.includes("EMPLOYEE_ASSIGN") &&
        permissions.includes("WORKFORCE_SCOPE_ALL");

    const canRead =
        permissions.includes("EMPLOYEE_ASSIGN") ||
        permissions.includes("ASSIGNMENT_SCOPE_ALL_READ");

    const [department, setDepartment] =
        useState<DepartmentOption | null>(null);

    const [manager, setManager] =
        useState<UserOption | null>(null);

    const [subordinate, setSubordinate] =
        useState<UserOption | null>(null);

    const [remove, setRemove] =
        useState<ReportingAssignment | null>(null);

    const [notice, setNotice] = useState("");

    const queryKey = [
        "assignments",
        "hierarchy",
        currentUser?.id,
    ] as const;

    const departments = useQuery({
        queryKey: [...queryKey, "departments"],

        enabled: canRead,

        queryFn: async ({ signal }) => {
            const response = await apiClient.get<
                ApiResponse<DepartmentOption[]>
            >(`${BASE_URL}/departments`, { signal });

            return response.data.data;
        },
    });

    const users = useQuery({
        queryKey: [
            ...queryKey,
            "users",
            department?.id,
        ],

        enabled: canManage && !!department,

        queryFn: async ({ signal }) => {
            const response = await apiClient.get<
                ApiResponse<UserOption[]>
            >(`${BASE_URL}/users`, {
                signal,
                params: {
                    departmentId: department?.id,
                },
            });

            return response.data.data;
        },
    });

    const assignments = useQuery({
        queryKey: [
            ...queryKey,
            "relationships",
            department?.id,
        ],

        enabled: canRead && !!department,

        queryFn: async ({ signal }) => {
            const response = await apiClient.get<
                ApiResponse<ReportingAssignment[]>
            >(BASE_URL, {
                signal,
                params: {
                    departmentId: department?.id,
                },
            });

            return response.data.data;
        },
    });

    const refreshAssignments = async () => {
        await queryClient.invalidateQueries({
            queryKey: ["assignments"],
        });
    };

    const createAssignment = useMutation({

        mutationFn: async () => {

            if (!department || !manager || !subordinate) {
                throw new Error("Complete all required selections.");
            }

            if (!canManage || manager.id === subordinate.id) {
                throw new Error("Invalid reporting assignment.");
            }

            await apiClient.post(BASE_URL, {
                managerUserId: manager.id,
                subordinateUserId: subordinate.id,
                departmentId: department.id,
            });
        },

        onSuccess: async () => {
            setNotice("Reporting relationship assigned");
            setManager(null);
            setSubordinate(null);

            await refreshAssignments();
        },
    });

    const removeAssignment = useMutation({

        mutationFn: async (id: number) => {
            if (!canManage) {
                throw new Error("You cannot remove assignments.");
            }

            await apiClient.delete(`${BASE_URL}/${id}`);
        },

        onSuccess: async () => {
            setNotice("Reporting relationship removed");
            setRemove(null);

            await refreshAssignments();
        },
    });

    const eligibleUsers = (users.data ?? []).filter(
        (user) => user.id !== currentUser?.id
    );

    const assignedSubordinateIds = new Set(
        (assignments.data ?? []).map(
            (item) => item.subordinateUserId
        )
    );

    const subordinateOptions = eligibleUsers.filter(
        (user) =>
            user.id !== manager?.id &&
            !assignedSubordinateIds.has(user.id)
    );

    const loading =
        createAssignment.isPending ||
        removeAssignment.isPending;

    const error =
        createAssignment.error ??
        removeAssignment.error ??
        departments.error ??
        users.error ??
        assignments.error;

    if (!canRead) {
        return (
            <Alert severity="info">
                You do not have access to reporting assignments.
            </Alert>
        );
    }

    return (
        <Paper variant="outlined" sx={{ p: 3 }}>

            <Stack spacing={3}>

                <Typography variant="h6">
                    Reporting Hierarchy
                </Typography>

                {error && (
                    <Alert severity="error">
                        {getErrorMessage(error)}
                    </Alert>
                )}

                {notice && (
                    <Alert
                        severity="success"
                        onClose={() => setNotice("")}
                    >
                        {notice}
                    </Alert>
                )}

                <Autocomplete
                    options={departments.data ?? []}
                    value={department}
                    loading={departments.isFetching}
                    disabled={loading}
                    isOptionEqualToValue={(a, b) => a.id === b.id}
                    getOptionLabel={(item) =>
                        `${item.name} (${item.code})`
                    }
                    onChange={(_, value) => {
                        setDepartment(value);
                        setManager(null);
                        setSubordinate(null);
                        setNotice("");
                    }}
                    renderInput={(params) => (
                        <TextField {...params} label="Department" />
                    )}
                />

                {canManage && department && (

                    <Stack spacing={2}>

                        <Autocomplete
                            options={eligibleUsers}
                            value={manager}
                            loading={users.isFetching}
                            disabled={loading}
                            isOptionEqualToValue={(a, b) => a.id === b.id}
                            getOptionLabel={(item) =>
                                `${item.fullName} (${item.username})`
                            }
                            onChange={(_, value) => {
                                setManager(value);
                                setSubordinate(null);
                            }}
                            renderInput={(params) => (
                                <TextField
                                    {...params}
                                    label="Reporting Manager"
                                />
                            )}
                        />

                        <Autocomplete
                            options={subordinateOptions}
                            value={subordinate}
                            disabled={loading || !manager}
                            isOptionEqualToValue={(a, b) => a.id === b.id}
                            getOptionLabel={(item) =>
                                `${item.fullName} (${item.username})`
                            }
                            onChange={(_, value) => {
                                setSubordinate(value);
                            }}
                            renderInput={(params) => (
                                <TextField
                                    {...params}
                                    label="Reporting User"
                                />
                            )}
                        />

                        <Button
                            variant="contained"
                            disabled={
                                !department ||
                                !manager ||
                                !subordinate ||
                                !assignments.isSuccess ||
                                assignments.isFetching ||
                                loading
                            }
                            onClick={() => createAssignment.mutate()}
                        >
                            {createAssignment.isPending
                                ? "Assigning..."
                                : "Assign Reporting Relationship"}
                        </Button>

                    </Stack>

                )}

                {department && (

                    <>
                        <Typography variant="h4" sx={{ fontWeight: 700 }}>
                            Existing Reporting Relationships
                        </Typography>

                        <List disablePadding>

                            {(assignments.data ?? []).map((item) => (

                                <ListItem
                                    key={item.id}
                                    divider
                                    secondaryAction={
                                        canManage ? (
                                            <Button
                                                color="error"
                                                disabled={loading}
                                                onClick={() => setRemove(item)}
                                            >
                                                Remove
                                            </Button>
                                        ) : undefined
                                    }
                                >

                                    <ListItemText
                                        primary={item.managerName}
                                        secondary={
                                            `Manages ${item.subordinateName}`
                                        }
                                    />

                                </ListItem>

                            ))}

                            {assignments.isSuccess &&
                                !assignments.data.length && (

                                    <ListItem>
                                        <ListItemText
                                            primary="No reporting relationships found"
                                        />
                                    </ListItem>

                                )}

                        </List>

                    </>

                )}

            </Stack>

            <ConfirmDialog
                open={!!remove}
                title="Remove Reporting Relationship"
                message={
                    `Remove ${remove?.subordinateName ?? ""} ` +
                    `from ${remove?.managerName ?? ""}?`
                }
                confirmLabel="Remove"
                loading={removeAssignment.isPending}
                onCancel={() => setRemove(null)}
                onConfirm={() => {
                    if (remove) {
                        removeAssignment.mutate(remove.id);
                    }
                }}
            />

        </Paper>
    );
}