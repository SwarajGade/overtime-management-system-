import { useEffect, useState, type FormEvent } from "react";

import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  TextField
} from "@mui/material";

import {
  DataGrid,
  type GridColDef,
} from "@mui/x-data-grid";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import ConfirmDialog from "../../components/common/ConfirmDialog";
import PageHeader from "../../components/common/PageHeader";
import { apiClient } from "../../services/apiClient";

import type {
  ApiResponse,
  PageResponse,
} from "../../types/api.types";

import FilterAltOffOutlinedIcon from "@mui/icons-material/FilterAltOffOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import { getErrorMessage } from "../../utils/errorUtils";
import { useAccess } from "../auth/hooks/useAccess";

interface Department {
  id: number;
  code: string;
  name: string;
  description: string | null;
  active: boolean;
  cell: boolean;
}

interface DepartmentForm {
  code: string;
  name: string;
  description: string;
  cell: boolean;
}

const endpoint = "/departments";

const queryKey = ["departments"];

export default function DepartmentsPage() {
  const access = useAccess();

  const permissions = new Set(
    access.data?.permissions ?? [],
  );

  const canCreate = permissions.has("DEPARTMENT_CREATE");

  const canUpdate = permissions.has("DEPARTMENT_UPDATE");

  const canStatus = permissions.has(
    "DEPARTMENT_STATUS_UPDATE",
  );

  const queryClient = useQueryClient();

  const [pagination, setPagination] = useState({
    page: 0,
    pageSize: 20,
  });

  const [status, setStatus] = useState("");

  const [typeFilter, setTypeFilter] = useState("");

  const [search, setSearch] = useState("");

  const [debouncedSearch, setDebouncedSearch] =
    useState("");
  const [editing, setEditing] = useState<
    Department | "new" | null
  >(null);

  const [statusTarget, setStatusTarget] =
    useState<Department | null>(null);

  const [message, setMessage] = useState("");

  const [cellType, setCellType] = useState("false");
  function clearFilters() {
    setSearch("");

    setDebouncedSearch("");

    setTypeFilter("");

    setStatus("");

    setPagination((model) => ({
      ...model,
      page: 0,
    }));
  }
  // ==========================
  // GET DEPARTMENTS
  // ==========================
  useEffect(() => {
    if (search.trim() === debouncedSearch) {
      return;
    }

    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());

      setPagination((model) => ({
        ...model,
        page: 0,
      }));
    }, 350);

    return () => window.clearTimeout(timer);
  }, [search, debouncedSearch]);
  const departments = useQuery({
    queryKey: [
      ...queryKey,
      pagination,
      status,
      typeFilter,
      debouncedSearch,
    ],

    queryFn: async ({ signal }) => {
      const response = await apiClient.get<
        ApiResponse<PageResponse<Department>>
      >(endpoint, {
        signal,

        params: {
          page: pagination.page,

          size: pagination.pageSize,

          sort: "id,desc",

          search: debouncedSearch || undefined,

          cell:
            typeFilter === ""
              ? undefined
              : typeFilter === "cell",

          active:
            status === ""
              ? undefined
              : status === "active",
        },
      });

      return response.data.data;
    },

    placeholderData: keepPreviousData,
  });

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey });

  // ==========================
  // CREATE / UPDATE
  // ==========================

  const save = useMutation({
    mutationFn: async (form: DepartmentForm) => {
      if (editing === "new") {
        return apiClient.post(endpoint, form);
      }

      if (!editing) {
        throw new Error("No department selected.");
      }

      return apiClient.put(
        `${endpoint}/${editing.id}`,
        {
          name: form.name,
          description: form.description,
          cell: form.cell,
        },
      );
    },

    onSuccess: async (_, form) => {
      const type = form.cell
        ? "Cell"
        : "Department";

      setMessage(
        editing === "new"
          ? `${type} created.`
          : `${type} updated.`,
      );

      setEditing(null);

      await refresh();
    },
  });

  // ==========================
  // UPDATE STATUS
  // ==========================

  const updateStatus = useMutation({
    mutationFn: (department: Department) =>
      apiClient.patch(
        `${endpoint}/${department.id}/status`,
        {
          active: !department.active,
        },
      ),

    onSuccess: async (_, department) => {
      const type = department.cell
        ? "Cell"
        : "Department";

      setMessage(
        department.active
          ? `${type} deactivated.`
          : `${type} activated.`,
      );

      setStatusTarget(null);

      setPagination((model) => ({
        ...model,
        page: 0,
      }));

      await refresh();
    },
  });

  // ==========================
  // OPEN EDITOR
  // ==========================

  function openEditor(
    department: Department | "new",
  ) {
    setMessage("");

    save.reset();

    setCellType(
      department === "new"
        ? "false"
        : String(department.cell ?? false),
    );

    setEditing(department);
  }

  // ==========================
  // FORM SUBMIT
  // ==========================

  function submit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const values = new FormData(
      event.currentTarget,
    );

    save.mutate({
      code: String(
        values.get("code") ?? "",
      ).trim(),

      name: String(
        values.get("name") ?? "",
      ).trim(),

      description: String(
        values.get("description") ?? "",
      ).trim(),

      cell: cellType === "true",
    });
  }

  // ==========================
  // TABLE COLUMNS
  // ==========================

  const columns: GridColDef<Department>[] = [
    {
      field: "code",
      headerName: "Code",
      width: 130,
    },
    {
      field: "name",
      headerName: "Name",
      flex: 1,
      minWidth: 160,
    },
    {
      field: "description",
      headerName: "Description",
      flex: 1,
      minWidth: 200,
    },
    {
      field: "cell",
      headerName: "Type",
      width: 140,

      renderCell: ({ row }) => (
        <Chip
          label={
            row.cell ? "Cell" : "Department"
          }
          color={
            row.cell ? "secondary" : "primary"
          }
          size="small"
          variant="outlined"
          sx={{
            fontWeight: 600,
          }}
        />
      ),
    },
    {
      field: "active",
      headerName: "Status",
      width: 110,

      renderCell: ({ row }) => (
        <Chip
          label={
            row.active ? "Active" : "Inactive"
          }
          color={
            row.active ? "success" : "default"
          }
          size="small"
          variant="outlined"
        />
      ),
    },
  ];

  if (canUpdate || canStatus) {
    columns.push({
      field: "actions",
      headerName: "Actions",
      width: 190,
      sortable: false,
      filterable: false,

      renderCell: ({ row }) => (
        <Stack
          direction="row"
          spacing={0.5}
          sx={{
            height: "100%",
            alignItems: "center",
          }}
        >
          {canUpdate && (
            <Button
              size="small"
              onClick={() => openEditor(row)}
            >
              Edit
            </Button>
          )}

          {canStatus && (
            <Button
              size="small"
              color={row.active ? "error" : "success"}
              onClick={() => {
                setMessage("");
                updateStatus.reset();
                setStatusTarget(row);
              }}
            >
              {row.active ? "Deactivate" : "Activate"}
            </Button>
          )}
        </Stack>
      ),
    });
  }

  const current =
    editing === "new" ? null : editing;

  const statusAction = statusTarget?.active
    ? "Deactivate"
    : "Activate";

  const statusTargetType = statusTarget?.cell
    ? "Cell"
    : "Department";

  // ==========================
  // PAGE
  // ==========================

  return (
    <>
      <PageHeader
        title="Departments & Cells"
        actions={
          canCreate && (
            <Button
              variant="contained"
              onClick={() => openEditor("new")}
            >
              Add Department / Cell
            </Button>
          )
        }
      />

      <Stack spacing={2}>
        {message && (
          <Alert
            severity="success"
            onClose={() => setMessage("")}
          >
            {message}
          </Alert>
        )}

        {departments.isError && (
          <Alert
            severity="error"
            action={
              <Button
                onClick={() =>
                  departments.refetch()
                }
              >
                Retry
              </Button>
            }
          >
            {getErrorMessage(departments.error)}
          </Alert>
        )}

        {updateStatus.isError && (
          <Alert severity="error">
            {getErrorMessage(updateStatus.error)}
          </Alert>
        )}

        <Paper
          variant="outlined"
          sx={{
            p: 2,
            minWidth: 0,
          }}
        >
          {/* FILTER TOOLBAR */}

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 1.5,
              mb: 2,
            }}
          >
            {/* SEARCH */}

            <TextField
              label="Search"
              placeholder="Search by name or code..."
              size="small"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
              }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchOutlinedIcon fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
              sx={{
                flex: {
                  xs: "1 1 100%",
                  sm: "1 1 260px",
                },
                minWidth: 180,
              }}
            />

            {/* TYPE FILTER */}

            <TextField
              select
              label="Type"
              size="small"
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value);

                setPagination((model) => ({
                  ...model,
                  page: 0,
                }));
              }}
              sx={{
                minWidth: 160,
              }}
            >
              <MenuItem value="">
                All Types
              </MenuItem>

              <MenuItem value="department">
                Department
              </MenuItem>

              <MenuItem value="cell">
                Cell
              </MenuItem>
            </TextField>

            {/* STATUS FILTER */}

            <TextField
              select
              label="Status"
              size="small"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);

                setPagination((model) => ({
                  ...model,
                  page: 0,
                }));
              }}
              sx={{
                minWidth: 150,
              }}
            >
              <MenuItem value="">
                All Statuses
              </MenuItem>

              <MenuItem value="active">
                Active
              </MenuItem>

              <MenuItem value="inactive">
                Inactive
              </MenuItem>
            </TextField>

            {/* CLEAR FILTERS */}

            <Button
              variant="outlined"
              color="inherit"
              startIcon={<FilterAltOffOutlinedIcon />}
              onClick={clearFilters}
              disabled={
                !search &&
                !typeFilter &&
                !status &&
                !debouncedSearch
              }
              sx={{
                height: 40,
                whiteSpace: "nowrap",
              }}
            >
              Clear
            </Button>
          </Box>

          {/* DEPARTMENTS AND CELLS TABLE */}

          <DataGrid
            rows={departments.data?.content ?? []}
            columns={columns}
            rowCount={
              departments.data?.totalElements ?? 0
            }
            loading={departments.isFetching}
            paginationMode="server"
            paginationModel={pagination}
            onPaginationModelChange={setPagination}
            pageSizeOptions={[10, 20, 50, 100]}
            disableRowSelectionOnClick
            disableColumnSorting
            disableColumnFilter
            disableColumnMenu
            sx={{
              height: 560,
            }}
          />
        </Paper>
      </Stack>

      {/* CREATE / EDIT DIALOG */}

      {editing && (
        <Dialog
          open
          fullWidth
          maxWidth="sm"
          onClose={() =>
            !save.isPending && setEditing(null)
          }
        >
          <form onSubmit={submit}>
            <DialogTitle>
              {current
                ? `Edit ${current.cell ? "Cell" : "Department"}`
                : "Add Department / Cell"}
            </DialogTitle>

            <DialogContent>
              <Stack
                spacing={2}
                sx={{ pt: 1 }}
              >
                {save.isError && (
                  <Alert severity="error">
                    {getErrorMessage(save.error)}
                  </Alert>
                )}

                <TextField
                  label="Code"
                  name="code"
                  defaultValue={current?.code ?? ""}
                  disabled={!!current}
                  required
                  slotProps={{
                    htmlInput: {
                      pattern:
                        "[A-Za-z0-9_\\-]{2,30}",
                      maxLength: 30,
                    },
                  }}
                />

                <TextField
                  label="Name"
                  name="name"
                  defaultValue={current?.name ?? ""}
                  required
                  slotProps={{
                    htmlInput: {
                      maxLength: 100,
                      pattern: ".*\\S.*",
                    },
                  }}
                />

                <TextField
                  select
                  label="Type"
                  name="cell"
                  value={cellType}
                  onChange={(event) =>
                    setCellType(event.target.value)
                  }
                  required
                >
                  <MenuItem value="false">
                    Department
                  </MenuItem>

                  <MenuItem value="true">
                    Cell
                  </MenuItem>
                </TextField>

                <TextField
                  label="Description"
                  name="description"
                  defaultValue={
                    current?.description ?? ""
                  }
                  multiline
                  minRows={3}
                  slotProps={{
                    htmlInput: {
                      maxLength: 500,
                    },
                  }}
                />
              </Stack>
            </DialogContent>

            <DialogActions>
              <Button
                disabled={save.isPending}
                onClick={() => setEditing(null)}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                variant="contained"
                disabled={save.isPending}
              >
                {save.isPending
                  ? "Saving..."
                  : "Save"}
              </Button>
            </DialogActions>
          </form>
        </Dialog>
      )}

      {/* STATUS CONFIRMATION */}

      <ConfirmDialog
        open={!!statusTarget}
        title={`${statusAction} ${statusTargetType}`}
        message={`${statusAction} ${statusTarget?.name ?? ""}?`}
        confirmLabel={statusAction}
        loading={updateStatus.isPending}
        onCancel={() => setStatusTarget(null)}
        onConfirm={() => {
          if (statusTarget) {
            updateStatus.mutate(statusTarget, {
              onError: () =>
                setStatusTarget(null),
            });
          }
        }}
      />
    </>
  );
}