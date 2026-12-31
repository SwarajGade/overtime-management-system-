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

import PermissionRoute from "../routes/PermissionRoute";
import ProtectedRoute from "../routes/ProtectedRoute";
import PublicRoute from "../routes/PublicRoute";

import { useAccess } from "../features/auth/hooks/useAccess";
import ForbiddenPage from "../features/auth/pages/ForbiddenPage";
import ProfilePage from "../features/profile/pages/ProfilePage";
import ExcelImporterPage from "../shared/excel-importer/pages/ExcelImporterPage";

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
const EmployeePerformancePage = lazy(() => import("../features/performance/pages/EmployeePerformancePage"));
const EmployeeEvaluationPage = lazy(() => import("../features/performance/pages/EmployeeEvaluationPage"));
const ImportEmployeePerformancePage = lazy(() => import("../features/performance/pages/ImportEmployeePerformancePage"));
const OutpassDashboardPage = lazy(() => import("../features/outpass/pages/OutpassDashboardPage"));
const OutpassTypesPage = lazy(() => import("../features/outpass/pages/OutPassTypesPage"));
const OutpassFlowPage = lazy(() => import("../features/outpass/pages/OutpassFlowPage"));
const OutpassCheckpointsPage = lazy(() => import("../features/outpass/pages/OutpassCheckpointsPage"));
const RoleManagementPage = lazy(() => import("../features/roles/pages/RoleManagementPage"));
const PermissionManagementPage = lazy(() => import("../features/permissions/pages/PermissionManagementPage"));
const ApplicationManagementPage = lazy(() => import("../features/applications/pages/ApplicationManagementPage"));
const AuditLogsPage = lazy(() => import("../features/audit/pages/AuditLogsPage"));
const OvertimeVerificationPage = lazy(() => import("../features/overtime/OvertimeVerificationPage"));
const OutpassLandingRoute = lazy(() => import("../features/outpass/routes/OutpassLandingRoute"));
const VerificationPage = lazy(() => import("../features/verifications/pages/VerificationPage"));
const VerificationDetailPage = lazy(() => import("../features/verifications/pages/VerificationDetailPage"));
const AttendanceVerificationPage = lazy(() => import("../features/verifications/pages/AttendanceVerificationPage"));
const EmployeeAttendancePage = lazy(() => import("../features/attendance/pages/EmployeeAttendancePage"),);
const OvertimeCalculationPage = lazy(
  () => import(
    "../features/overtime/calculation/pages/OvertimeCalculationPage"
  )
);
const DailyProductivityPage = lazy(
  () =>
    import(
      "../features/daily-productivity/pages/DailyProductivityPage"
    )
);
const WorkTypeManagementPage = lazy(
  () =>
    import(
      "../features/daily-productivity/pages/WorkTypeManagementPage"
    )
);
const ProductionImportPage = lazy(
  () =>
    import(
      "../features/daily-productivity/importer/pages/ProductionImportPage"
    )
);

const CompanyProductivityDashboardPage = lazy(
  () =>
    import(
      "../features/daily-productivity/production/pages/CompanyProductivityDashboardPage"
    )
);

const ExecutiveProductivityDashboardPage = lazy(
  () => import("../features/daily-productivity/executive-dashboard/pages/ExecutiveProductivityDashboardPage")
);
function OvertimeCalculationRoute() {

  const access = useAccess();

  const permissions = access.data?.permissions ?? [];

  return (
    <OvertimeCalculationPage
      permissions={permissions}
    />
  );
}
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

          {
            element: <PermissionRoute anyOf={["OSTICKET_AGENT_LOGIN", "OSTICKET_CREATE_TICKET"]} />, children: [
              { path: "osticket", element: <OsTicketPage /> },
            ]
          },
          { path: "performance", element: <PerformancePage /> },
          {
            element: <PermissionRoute permission="PERFORMANCE_COSTING" />, children: [
              { path: "performance/costing", element: <PerformanceDetailPage title="Costing" /> },
            ]
          },
          {
            element: <PermissionRoute permission="PERFORMANCE_EMPLOYEE" />, children: [
              { path: "performance/employee", element: <EmployeePerformancePage /> },
            ]
          },
          { path: "performance/employee/import", element: <ImportEmployeePerformancePage /> },
          { path: "performance/evaluations", element: <EmployeeEvaluationPage /> },
          { path: "performance/evaluations/:id", element: <EmployeeEvaluationPage /> },
          {
            path: "master/excel-importer",
            element: <ExcelImporterPage />,
          },
          // Daily Productivity Application
          {
            element: (
              <PermissionRoute permission="DEPARTMENT_VIEW" />
            ),
            children: [
              {
                element: (
                  <PermissionRoute permission="EMPLOYEE_VIEW" />
                ),
                children: [
                  // New standalone executive dashboard (frontend preview)
                  {
                    path: "daily-productivity/executive-dashboard",
                    element: <ExecutiveProductivityDashboardPage />,
                  },

                  // Existing Daily Productivity
                  {
                    path: "daily-productivity",
                    element: <DailyProductivityPage />,
                  },

                  // Existing Work Type Configuration
                  {
                    path: "daily-productivity/work-types",
                    element: <WorkTypeManagementPage />,
                  },

                  // Production Import and Rankings
                  {
                    element: (
                      <PermissionRoute permission="WORKFORCE_SCOPE_ALL" />
                    ),
                    children: [
                      {
                        path: "daily-productivity/import",
                        element: <ProductionImportPage />,
                      },
                      {
                        path: "daily-productivity/rankings",
                        element: <CompanyProductivityDashboardPage />,
                      },
                    ],
                  },
                ],
              },
            ],
          },
          {
            element: (
              <PermissionRoute
                anyOf={[
                  "SALE_VERIFICATION_VIEW",
                  "SALE_VERIFICATION_UPDATE",
                  "ATTENDANCE_VERIFICATION_VIEW",
                  "ATTENDANCE_VERIFICATION_UPDATE",
                  "WASTAGE_VERIFICATION_VIEW",
                  "WASTAGE_VERIFICATION_UPDATE",
                ]}
              />
            ),
            children: [{ path: "verifications", element: <VerificationPage /> }],
          },
          {
            element: (
              <PermissionRoute
                anyOf={["SALE_VERIFICATION_VIEW", "SALE_VERIFICATION_UPDATE"]}
              />
            ),
            children: [
              {
                path: "verifications/sales",
                element: <VerificationDetailPage title="Sale Verification" />,
              },
            ],
          },
          {
            element: (
              <PermissionRoute
                anyOf={["ATTENDANCE_VERIFICATION_VIEW", "ATTENDANCE_VERIFICATION_UPDATE"]}
              />
            ),
            children: [
              {
                path: "verifications/attendence",
                element: <AttendanceVerificationPage />,
              },
            ],
          },
          {
            element: (
              <PermissionRoute
                anyOf={["WASTAGE_VERIFICATION_VIEW", "WASTAGE_VERIFICATION_UPDATE"]}
              />
            ),
            children: [
              {
                path: "verifications/wastage",
                element: <VerificationDetailPage title="Wastage Verification" />,
              },
            ],
          },
          {
            path: "outpass",
            element: <OutpassLandingRoute />,
          },
          {
            index: true,
            element: (
              <HomePage />
            ),
          },

          {
            element: <PermissionRoute permission="OT_DASHBOARD_VIEW" />, children: [
              { path: "dashboard", element: <DashboardPage /> },
            ]
          },
          {
            element: <PermissionRoute permission="OUTPASS_REPORT_VIEW" />, children: [
              { path: "outpass/dashboard", element: <OutpassDashboardPage /> },
            ]
          },
          {
            element: <PermissionRoute anyOf={["OUTPASS_REPORT_VIEW", "OUTPASS_REPORT_EXPORT"]} />, children: [
              { path: "outpass/reports", element: <OutpassFlowPage mode="reports" /> },
            ]
          },
          {
            element: <PermissionRoute permission="OUTPASS_PASS_TYPE_VIEW" />, children: [
              { path: "outpass/types", element: <OutpassTypesPage /> },
            ]
          },
          {
            element: <PermissionRoute permission="OUTPASS_REQUEST_CREATE" />, children: [
              { path: "outpass/create", element: <OutpassFlowPage mode="create" /> },
            ]
          },
          {
            element: <PermissionRoute anyOf={["OUTPASS_CHECKPOINT_VIEW", "OUTPASS_CHECKPOINT_MANAGE"]} />, children: [
              { path: "outpass/checkpoints", element: <OutpassCheckpointsPage /> },
            ]
          },
          {
            element: <PermissionRoute permission="OUTPASS_REQUEST_VIEW" />, children: [
              { path: "outpass/requests", element: <OutpassFlowPage mode="requests" /> },
              { path: "outpass/outside", element: <OutpassFlowPage mode="outside" /> },
            ]
          },
          {
            element: <PermissionRoute permission="OUTPASS_APPROVE" />, children: [
              { path: "outpass/approvals", element: <OutpassFlowPage mode="approvals" /> },
            ]
          },
          {
            element: <PermissionRoute permission="OUTPASS_VERIFY" />, children: [
              { path: "outpass/verification", element: <OutpassFlowPage mode="verification" /> },
            ]
          },
          {
            element: <PermissionRoute permission="OUTPASS_GATE" />, children: [
              { path: "outpass/gate", element: <OutpassFlowPage mode="gate" /> },
            ]
          },
          {
            element: <PermissionRoute permission="DEPARTMENT_VIEW" />, children: [
              { path: "departments", element: <DepartmentsPage /> },
            ]
          },
          {
            element: <PermissionRoute permission="EMPLOYEE_VIEW" />, children: [
              { path: "employees", element: <EmployeesPage /> },
            ]
          },
          // Employee Attendance - Master
          {
            element: (
              <PermissionRoute
                anyOf={[
                  "EMPLOYEE_ATTENDANCE_VIEW",
                  "EMPLOYEE_ATTENDANCE_EXPORT",
                  "ATTENDANCE_VERIFICATION_VIEW",
                  "ATTENDANCE_VERIFICATION_UPDATE",
                ]}
              />
            ),
            children: [
              {
                path: "master/employee-attendance",
                element: <EmployeeAttendancePage />,
              },
            ],
          },
          {
            path: "profile",
            element: <ProfilePage />,
          },

          {
            path: "403",
            element: <ForbiddenPage />,
          },

          {
            element: <PermissionRoute permission="OT_REPORT_VIEW" />, children: [
              { path: "reports", element: <ReportsPage /> },
            ]
          },

          {
            element: <PermissionRoute permission="ROLE_VIEW" />, children: [
              { path: "roles", element: <RoleManagementPage /> },
            ]
          },
          {
            element: <PermissionRoute permission="PERMISSION_VIEW" />, children: [
              { path: "permissions", element: <PermissionManagementPage /> },
            ]
          },
          {
            element: <PermissionRoute permission="APPLICATION_VIEW" />, children: [
              { path: "applications/manage", element: <ApplicationManagementPage /> },
            ]
          },
          {
            element: <PermissionRoute permission="AUDIT_VIEW" />, children: [
              { path: "audit-logs", element: <AuditLogsPage /> },
            ]
          },

          {
            element: <PermissionRoute anyOf={["USER_VIEW", "USER_CREATE"]} />, children: [
              { path: "users", element: <UsersPage /> },
            ]
          },

          {
            element: <PermissionRoute permission="OT_VERIFICATION_VIEW" />, children: [
              { path: "approvals/verification", element: <OvertimeVerificationPage /> },
            ]
          },

          {
            element: <PermissionRoute anyOf={["EMPLOYEE_ASSIGN", "ASSIGNMENT_SCOPE_ALL_READ"]} />, children: [
              { path: "assignments", element: <AssignmentsPage /> },
            ]
          },

          // SUPERVISOR ROUTES
          {
            element: <PermissionRoute anyOf={["WORKFORCE_SCOPE_ALL", "OT_REQUEST_CREATE", "OT_REQUEST_UPDATE", "OT_REQUEST_SUBMIT", "OT_PRODUCTION_APPROVE"]} />, children: [
              { path: "my-employees", element: <AssignedEmployeesPage /> },
            ]
          },
          {
            element: <PermissionRoute permission="OT_REQUEST_CREATE" />, children: [
              { path: "overtime/create", element: <OvertimeEditorPage /> },
            ]
          },
          {
            element: <PermissionRoute permission="OT_REQUEST_UPDATE" />, children: [
              { path: "overtime/:id/edit", element: <OvertimeEditorPage /> },
            ]
          },
          {
            element: <PermissionRoute permission="OT_REQUEST_VIEW" />, children: [
              { path: "overtime/requests", element: <OvertimeRequestsPage key="supervisor" mode="supervisor" /> },
            ]
          },

          {
            element: (
              <PermissionRoute
                anyOf={[
                  "OT_CALCULATION_VIEW",
                  "OT_CALCULATION_JOB_VIEW",
                ]}
              />
            ),

            children: [
              {
                path: "overtime/calculations",
                element: <OvertimeCalculationRoute />,
              },
            ],
          },
          // PRODUCTION MANAGER ROUTES
          {
            element: (
              <PermissionRoute anyOf={["OT_PRODUCTION_APPROVE", "OT_PRODUCTION_REJECT"]} />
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
              <PermissionRoute anyOf={["OT_GENERAL_MANAGER_APPROVE", "OT_GENERAL_MANAGER_REJECT"]} />
            ),
            children: [{
              path: "approvals/general-manager",
              element: <OvertimeRequestsPage key="general-manager" mode="general-manager" />,
            }],
          },


          {
            element: (
              <PermissionRoute anyOf={["OT_MANAGEMENT_APPROVE", "OT_MANAGEMENT_REJECT"]} />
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
