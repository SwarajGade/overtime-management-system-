import { lazy } from "react";
import {
  createBrowserRouter,
  Link,
} from "react-router-dom";

import {
  Box,
  Button,
  Typography,
} from "@mui/material";

import AuthLayout from "../layouts/AuthLayout";

import ProtectedRoute from "../routes/ProtectedRoute";
import PublicRoute from "../routes/PublicRoute";
import RoleRoute from "../routes/RoleRoute";
import PermissionRoute from "../routes/PermissionRoute";

import ForbiddenPage from "../features/auth/pages/ForbiddenPage";
import ProfilePage from "../features/profile/pages/ProfilePage";


const LoginPage = lazy(() => import("../features/auth/pages/LoginPage"));
const ForgotPasswordPage = lazy(() => import("../features/auth/pages/ForgotPasswordPage"));
const ChangePasswordPage = lazy(() => import("../features/auth/pages/ChangePasswordPage"));
const DashboardLayout = lazy(() => import("../layouts/DashboardLayout"));
const DashboardPage = lazy(() => import("../features/dashboard/pages/DashboardPage"));
const HomePage = lazy(() => import("../features/applications/pages/ApplicationsPage"));
const UsersPage = lazy(() => import("../features/users/pages/UsersPage"));
const DepartmentsPage = lazy(() => import("../features/departments/DepartmentsPage"));
const EmployeesPage = lazy(() => import("../features/employees/EmployeesPage"));
const AssignmentsPage = lazy(() => import("../features/assignments/AssignmentsPage"));
const AssignedEmployeesPage = lazy(() => import("../features/overtime/AssignedEmployeesPage"));
const OvertimeEditorPage = lazy(() => import("../features/overtime/OvertimeEditorPage"));
const OvertimeRequestsPage = lazy(() => import("../features/overtime/OvertimeRequestsPage"));
const ReportsPage = lazy(() => import("../features/reports/ReportsPage"));
const OsTicketPage = lazy(() => import("../features/applications/osticket/pages/OsTicketPage"));
const PerformancePage = lazy(() => import("../features/performance/pages/PerformancePage"));
const PerformanceDetailPage = lazy(() => import("../features/performance/pages/PerformanceDetailPage"));
const OutpassDashboardPage = lazy(() => import("../features/outpass/pages/OutpassDashboardPage"));
const OutpassTypesPage = lazy(() => import("../features/outpass/pages/OutPassTypesPage"));
const OutpassFlowPage = lazy(() => import("../features/outpass/pages/OutpassFlowPage"));
const OutpassCheckpointsPage = lazy(() => import("../features/outpass/pages/OutpassCheckpointsPage"));
const RoleManagementPage = lazy(() => import("../features/roles/pages/RoleManagementPage"));
const PermissionManagementPage = lazy(() => import("../features/permissions/pages/PermissionManagementPage"));
const ApplicationManagementPage = lazy(() => import("../features/applications/pages/ApplicationManagementPage"));
const AuditLogsPage = lazy(() => import("../features/audit/pages/AuditLogsPage"));
const OvertimeVerificationPage = lazy(() => import("../features/overtime/OvertimeVerificationPage"));

function NotFoundPage() {
  return (
    <Box sx={{ textAlign: "center", py: 10 }}>
      <Typography variant="h2">
        404
      </Typography>

      <Typography sx={{ my: 2 }}>
        Page not found
      </Typography>

      <Button
        component={Link}
        to="/"
        variant="contained"
      >
        Back to Home
      </Button>
    </Box>
  );
}

export const router = createBrowserRouter([
  {
    element: <PublicRoute />,

    children: [
      {
        element: <AuthLayout />,

        children: [
          {
            path: "/login",
            element: <LoginPage />,
          },
          { path: "/forgot-password/reset", element: <ForgotPasswordPage /> },
        ],
      },
    ],
  },

  {
    element: <ProtectedRoute />,

    children: [
      {
        element: <AuthLayout />,
        children: [{ path: "/change-password", element: <ChangePasswordPage /> }],
      },
      {
        path: "/",
        element: <DashboardLayout />,

        children: [

          { element: <PermissionRoute anyOf={["OSTICKET_AGENT_LOGIN", "OSTICKET_CREATE_TICKET"]} />, children: [
            { path: "osticket", element: <OsTicketPage /> },
          ] },
          { element: <PermissionRoute anyOf={["PERFORMANCE_COSTING", "PERFORMANCE_EMPLOYEE"]} />, children: [
            { path: "performance", element: <PerformancePage /> },
          ] },
          { element: <PermissionRoute permission="PERFORMANCE_COSTING" />, children: [
            { path: "performance/costing", element: <PerformanceDetailPage title="Costing" /> },
          ] },
          { element: <PermissionRoute permission="PERFORMANCE_EMPLOYEE" />, children: [
            { path: "performance/employee", element: <PerformanceDetailPage title="Employee Performance" /> },
          ] },
          {
            index: true,
            element: (
              <HomePage />
            ),
          },

          { element: <PermissionRoute permission="OT_DASHBOARD_VIEW" />, children: [
            { path: "dashboard", element: <DashboardPage /> },
          ] },
          { element: <PermissionRoute permission="OUTPASS_PASS_TYPE_VIEW" />, children: [
            { path: "outpass/dashboard", element: <OutpassDashboardPage /> },
            { path: "outpass/types", element: <OutpassTypesPage /> },
          ] },
          { element: <PermissionRoute permission="OUTPASS_REQUEST_CREATE" />, children: [
            { path: "outpass/create", element: <OutpassFlowPage mode="create" /> },
          ] },
          { element: <PermissionRoute permission="OUTPASS_PASS_TYPE_CREATE" />, children: [
            { path: "outpass/checkpoints", element: <OutpassCheckpointsPage /> },
          ] },
          { element: <PermissionRoute anyOf={["OUTPASS_REQUEST_VIEW", "OUTPASS_APPROVE", "OUTPASS_VERIFY", "OUTPASS_GATE"]} />, children: [
            { path: "outpass/requests", element: <OutpassFlowPage mode="requests" /> },
            { path: "outpass/approvals", element: <OutpassFlowPage mode="approvals" /> },
            { path: "outpass/verification", element: <OutpassFlowPage mode="verification" /> },
            { path: "outpass/gate", element: <OutpassFlowPage mode="gate" /> },
            { path: "outpass/outside", element: <OutpassFlowPage mode="outside" /> },
            { path: "outpass/reports", element: <OutpassFlowPage mode="reports" /> },
          ] },
          { element: <PermissionRoute permission="DEPARTMENT_VIEW" />, children: [
            { path: "departments", element: <DepartmentsPage /> },
          ] },
          { element: <PermissionRoute permission="EMPLOYEE_VIEW" />, children: [
            { path: "employees", element: <EmployeesPage /> },
          ] },
          {
            path: "profile",
            element: <ProfilePage />,
          },

          {
            path: "403",
            element: <ForbiddenPage />,
          },

          {
            path: "reports",
            element: <ReportsPage />,
          },

          // SUPER ADMIN ROUTES
          {
            element: (
              <RoleRoute allowedRoles={["SUPER_ADMIN"]} />
            ),

            children: [
              {
                path: "roles",
                element: <RoleManagementPage />,
              },
              {
                path: "permissions",
                element: <PermissionManagementPage />,
              },
              { path: "applications/manage", element: <ApplicationManagementPage /> },
              { path: "audit-logs", element: <AuditLogsPage /> },
              {
                path: "users",
                element: <UsersPage />,
              },
            ],
          },

          // ADMIN ROUTES
          {
            element: (
              <RoleRoute allowedRoles={["ADMIN", "SUPER_ADMIN"]} />
            ),

            children: [
              { path: "approvals/verification", element: <OvertimeVerificationPage /> },
              {
                path: "users",
                element: <UsersPage />,
              },
              {
                path: "assignments",
                element: <AssignmentsPage />,
              },
            ],
          },

          // SUPERVISOR ROUTES
          {
            element: (
              <RoleRoute
                allowedRoles={["ADMIN", "SUPERVISOR"]}
              />
            ),

            children: [
              {
                path: "my-employees",
                element: <AssignedEmployeesPage />,
              },
              {
                path: "overtime/create",
                element: <OvertimeEditorPage />,
              },
              {
                path: "overtime/:id/edit",
                element: <OvertimeEditorPage />,
              },
              {
                path: "overtime/requests",
                element: <OvertimeRequestsPage key="supervisor" mode="supervisor" />,
              },
            ],
          },

          // PRODUCTION MANAGER ROUTES
          {
            element: (
              <RoleRoute
                allowedRoles={["ADMIN", "PRODUCTION_MANAGER"]}
              />
            ),

            children: [
              {
                path: "approvals/production",
                element: <OvertimeRequestsPage key="production" mode="production" />,
              },
            ],
          },

          // MANAGEMENT ROUTES
          {
            element: (
              <RoleRoute allowedRoles={["ADMIN", "GENERAL_MANAGER"]} />
            ),
            children: [{
              path: "approvals/general-manager",
              element: <OvertimeRequestsPage key="general-manager" mode="general-manager" />,
            }],
          },


          {
            element: (
              <RoleRoute
                allowedRoles={["ADMIN", "MANAGEMENT"]}
              />
            ),

            children: [
              {
                path: "approvals/management",
                element: <OvertimeRequestsPage key="management" mode="management" />,
              },
            ],
          },

          {
            path: "*",
            element: <NotFoundPage />,
          },
        ],
      },
    ],
  },
]);
