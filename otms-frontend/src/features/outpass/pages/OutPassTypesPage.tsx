import {
  useMemo,
  useState,
} from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Snackbar,
  Stack,
  Typography,
} from "@mui/material";

import AddOutlinedIcon from
  "@mui/icons-material/AddOutlined";

import RefreshOutlinedIcon from
  "@mui/icons-material/RefreshOutlined";

import ConfirmationNumberOutlinedIcon from
  "@mui/icons-material/ConfirmationNumberOutlined";

import { useAuth } from "../../auth/hooks/useAuth";
import { useAccess } from "../../auth/hooks/useAccess";

import { getErrorMessage } from
  "../../../utils/errorUtils";

import OutPassTypeCard from
  "../components/OutPassTypeCard";

import OutpassTypeForm from
  "../components/OutPassTypeForm";

import OutpassTypeFilters from
  "../components/OutPassTypeFilters";

import OutpassTypeStats from
  "../components/OutPassTypeStats";

import {
  useAllOutpassTypes,
  useCreateOutpassType,
  useUpdateOutpassType,
  useUpdateOutpassTypeStatus,
} from "../hooks/useOutPassTypes";

import type {
  OutpassType,
  PassTypeStatusFilter,
  CreateOutpassTypeRequest,
  UpdateOutpassTypeRequest,
} from "../outpass.types";

export default function OutpassTypesPage() {

  const { user } = useAuth();

  const access = useAccess();
  const has = (permission: string) => user?.role === "ADMIN" || !!access.data?.permissions.includes(permission);
  const canCreate = has("OUTPASS_PASS_TYPE_CREATE");
  const canEdit = has("OUTPASS_PASS_TYPE_UPDATE");
  const canChangeStatus = has("OUTPASS_PASS_TYPE_STATUS_UPDATE");

  const [search, setSearch] = useState("");

  const [status, setStatus] =
    useState<PassTypeStatusFilter>("ALL");

  const [formOpen, setFormOpen] = useState(false);

  const [editingType, setEditingType] =
    useState<OutpassType | null>(null);

  const [selectedType, setSelectedType] =
    useState<OutpassType | null>(null);

  const [formError, setFormError] = useState("");

  const [statusError, setStatusError] = useState("");

  const [successMessage, setSuccessMessage] =
    useState("");

  const typesQuery = useAllOutpassTypes();

  const createMutation = useCreateOutpassType();

  const updateMutation = useUpdateOutpassType();

  const statusMutation =
    useUpdateOutpassTypeStatus();

  const saving =
    createMutation.isPending ||
    updateMutation.isPending;

  const allTypes = typesQuery.data ?? [];

  const activeCount = allTypes.filter(
    (type) => type.active,
  ).length;

  const inactiveCount =
    allTypes.length - activeCount;

  const filteredTypes = useMemo(() => {

    const keyword = search.trim().toLowerCase();

    return (typesQuery.data ?? []).filter((type) => {

      const matchesSearch =
        !keyword ||
        type.name.toLowerCase().includes(keyword) ||
        type.code.toLowerCase().includes(keyword);

      const matchesStatus =
        status === "ALL" ||
        (status === "ACTIVE" && type.active) ||
        (status === "INACTIVE" && !type.active);

      return matchesSearch && matchesStatus;
    });

  }, [typesQuery.data, search, status]);


  function openCreateForm() {

    setEditingType(null);

    setFormError("");

    setFormOpen(true);
  }


  function openEditForm(passType: OutpassType) {

    setEditingType(passType);

    setFormError("");

    setFormOpen(true);
  }


  function closeForm() {

    if (saving) {
      return;
    }

    setFormOpen(false);

    setEditingType(null);

    setFormError("");
  }


  async function handleSave(
    request: CreateOutpassTypeRequest,
  ) {

    if (editingType ? !canEdit : !canCreate) {
      return;
    }

    setFormError("");

    try {

      if (editingType) {

        const { code: _code, ...fields } = request;

        const updateRequest:
          UpdateOutpassTypeRequest = { ...fields, version: editingType.version };

        await updateMutation.mutateAsync({
          id: editingType.id,
          request: updateRequest,
        });

        setSuccessMessage(
          "Pass type updated successfully",
        );

      } else {

        await createMutation.mutateAsync(request);

        setSuccessMessage(
          "Pass type created successfully",
        );
      }

      setFormOpen(false);

      setEditingType(null);

    } catch (error) {

      setFormError(getErrorMessage(error));
    }
  }


  function openStatusDialog(passType: OutpassType) {

    setSelectedType(passType);

    setStatusError("");
  }


  async function handleStatusChange() {

    if (!selectedType || !canChangeStatus) {
      return;
    }

    setStatusError("");

    const nextStatus = !selectedType.active;

    try {

      await statusMutation.mutateAsync({
        id: selectedType.id,
        active: nextStatus,
        version: selectedType.version,
      });

      setSuccessMessage(
        nextStatus
          ? "Pass type activated successfully"
          : "Pass type deactivated successfully",
      );

      setSelectedType(null);

    } catch (error) {

      setStatusError(getErrorMessage(error));
    }
  }


  return (
    <Stack spacing={3}>

      {/* Page heading */}

      <Stack
        direction={{
          xs: "column",
          sm: "row",
        }}
        spacing={2}
        sx={{
          justifyContent: "space-between",
          alignItems: {
            xs: "stretch",
            sm: "center",
          },
        }}
      >
        <Box>
          <Typography
            variant="h4"
            sx={{ fontWeight: 700 }}
          >
            Pass Type Management
          </Typography>

          <Typography color="text.secondary">
            Configure outpass categories,
            durations and workflow policies.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1}>

          <Button
            variant="outlined"
            startIcon={<RefreshOutlinedIcon />}
            disabled={typesQuery.isFetching}
            onClick={() => {
              void typesQuery.refetch();
            }}
          >
            Refresh
          </Button>

          {canCreate && (
            <Button
              variant="contained"
              startIcon={<AddOutlinedIcon />}
              onClick={openCreateForm}
            >
              Add Pass Type
            </Button>
          )}
        </Stack>
      </Stack>

      {/* Summary statistics */}

      <OutpassTypeStats
        total={
          typesQuery.data
            ? allTypes.length
            : "—"
        }
        active={
          typesQuery.data
            ? activeCount
            : "—"
        }
        inactive={
          typesQuery.data
            ? inactiveCount
            : "—"
        }
      />

      {/* Search and filter */}

      <OutpassTypeFilters
        search={search}
        status={status}
        onSearchChange={setSearch}
        onStatusChange={setStatus}
      />

      {/* Loading state */}

      {typesQuery.isPending && (
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            py: 8,
          }}
        >
          <CircularProgress />
        </Box>
      )}

      {/* Error state */}

      {typesQuery.isError && (
        <Alert severity="error">
          {getErrorMessage(typesQuery.error)}
        </Alert>
      )}

      {/* Empty state */}

      {typesQuery.isSuccess &&
        filteredTypes.length === 0 && (

        <Box
          sx={{
            py: 8,
            textAlign: "center",
            border: 1,
            borderColor: "divider",
            borderRadius: 2,
          }}
        >
          <ConfirmationNumberOutlinedIcon
            sx={{
              fontSize: 48,
              color: "text.disabled",
              mb: 2,
            }}
          />

          <Typography variant="h6">
            {allTypes.length === 0
              ? "No pass types available"
              : "No matching pass types"}
          </Typography>

          <Typography color="text.secondary">
            {allTypes.length === 0
              ? canCreate
                ? "Create your first outpass category."
                : "No outpass categories have been configured."
              : "Try changing your search or status filter."}
          </Typography>

          {canCreate && allTypes.length === 0 && (
            <Button
              variant="contained"
              startIcon={<AddOutlinedIcon />}
              sx={{ mt: 2 }}
              onClick={openCreateForm}
            >
              Create Pass Type
            </Button>
          )}
        </Box>
      )}

      {/* Pass type cards */}

      {filteredTypes.length > 0 && (
        <>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Showing {filteredTypes.length} of{" "}
            {allTypes.length} pass types
          </Typography>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "repeat(2, 1fr)",
                xl: "repeat(3, 1fr)",
              },
              gap: 2,
            }}
          >
            {filteredTypes.map((passType) => (
              <OutPassTypeCard
                key={passType.id}
                passType={passType}
                canEdit={canEdit}
                canChangeStatus={canChangeStatus}
                disabled={
                  saving || statusMutation.isPending
                }
                onEdit={openEditForm}
                onToggleStatus={openStatusDialog}
              />
            ))}
          </Box>
        </>
      )}

      {/* Create and edit dialog */}

      {formOpen && (editingType ? canEdit : canCreate) && (
        <OutpassTypeForm
          key={editingType?.id ?? "create"}
          passType={editingType}
          saving={saving}
          error={formError}
          onClose={closeForm}
          onSubmit={handleSave}
        />
      )}

      {/* Activation and deactivation dialog */}

      <Dialog
        open={selectedType !== null}
        fullWidth
        maxWidth="xs"
        onClose={() => {
          if (!statusMutation.isPending) {
            setSelectedType(null);
          }
        }}
      >
        <DialogTitle>
          {selectedType?.active
            ? "Deactivate Pass Type"
            : "Activate Pass Type"}
        </DialogTitle>

        <DialogContent>
          <Stack spacing={2}>

            {statusError && (
              <Alert severity="error">
                {statusError}
              </Alert>
            )}

            <DialogContentText>
              Are you sure you want to{" "}
              {selectedType?.active
                ? "deactivate"
                : "activate"}{" "}
              {selectedType?.name}?
            </DialogContentText>

            {selectedType?.active && (
              <Alert severity="warning">
                This pass type will no longer be
                available in the active pass type list.
                Historical records will be retained.
              </Alert>
            )}
          </Stack>
        </DialogContent>

        <DialogActions>
          <Button
            disabled={statusMutation.isPending}
            onClick={() => setSelectedType(null)}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color={
              selectedType?.active
                ? "error"
                : "success"
            }
            disabled={statusMutation.isPending}
            onClick={() => {
              void handleStatusChange();
            }}
          >
            {statusMutation.isPending
              ? "Updating..."
              : selectedType?.active
                ? "Deactivate"
                : "Activate"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Success notification */}

      <Snackbar
        open={Boolean(successMessage)}
        autoHideDuration={4000}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        onClose={() => setSuccessMessage("")}
      >
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setSuccessMessage("")}
        >
          {successMessage}
        </Alert>
      </Snackbar>
    </Stack>
  );
}
