import { useState } from "react";
import { Alert, Stack, TextField } from "@mui/material";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import PageHeader from "../../components/common/PageHeader";
import type { PageResponse } from "../../types/api.types";
import { getErrorMessage } from "../../utils/errorUtils";
import { readApi, type AssignedEmployee } from "./overtimeApi";

const columns: GridColDef<AssignedEmployee>[] = [
  { field: "employeeCode", headerName: "Code", width: 130 },
  { field: "fullName", headerName: "Name", minWidth: 160, flex: 1 },
  { field: "departmentName", headerName: "Department", minWidth: 150, flex: 1 },
  { field: "designation", headerName: "Designation", width: 150 },
  { field: "active", headerName: "Status", width: 110, valueFormatter: (active: boolean) => active ? "Active" : "Inactive" },
];

export default function AssignedEmployeesPage() {
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState({ page: 0, pageSize: 20 });
  const result = useQuery({
    queryKey: ["employees", "mine", search, pagination], placeholderData: keepPreviousData,
    queryFn: ({ signal }) => readApi<PageResponse<AssignedEmployee>>("/employees/me", signal, {
      search: search.trim() || undefined, page: pagination.page, size: pagination.pageSize,
    }),
  });
  return (
    <Stack spacing={2}>
      <PageHeader title="My Employees" />
      <TextField size="small" label="Search assigned employees" value={search} onChange={(event) => {
        setSearch(event.target.value);
        setPagination((model) => ({ ...model, page: 0 }));
      }} />
      {result.isError && <Alert severity="error">{getErrorMessage(result.error)}</Alert>}
      <DataGrid columns={columns} rows={result.data?.content ?? []} loading={result.isFetching}
        rowCount={result.data?.totalElements ?? 0} paginationMode="server" paginationModel={pagination}
        onPaginationModelChange={setPagination} pageSizeOptions={[10, 20, 50, 100]}
        disableColumnFilter disableColumnSorting disableColumnMenu disableRowSelectionOnClick sx={{ height: 560 }} />
    </Stack>
  );
}
