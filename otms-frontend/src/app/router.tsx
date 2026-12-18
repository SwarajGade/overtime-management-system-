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
const OutpassDashboardPage = lazy(() => import("../features/outpass/pages/OutpassDashboardPage"));
const OutpassTypesPage = lazy(() => import("../features/outpass/pages/OutPassTypesPage"));
const RoleManagementPage = lazy(() => import("../features/roles/pages/RoleManagementPage"));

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
          { path: "/forgot-password", element: <ForgotPasswordPage /> },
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
            path: "osticket",
            element: <OsTicketPage />,
          },
          {
            index: true,
            element: (
              <HomePage />
            ),
          },

          {
            path: "dashboard",
            element: <DashboardPage />,
          },
          {
            path: "outpass/dashboard",
            element: <OutpassDashboardPage />,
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
                path: "users",
                element: <UsersPage />,
              },
              {
                path: "dashboard",
                element: <DashboardPage />,
              },
            ],
          },

          // ADMIN ROUTES
          {
            element: (
              <RoleRoute allowedRoles={["ADMIN"]} />
            ),

            children: [
              {
                path: "users",
                element: <UsersPage />,
              },
              {
                path: "departments",
                element: <DepartmentsPage />,
              },
              {
                path: "assignments",
                element: <AssignmentsPage />,
              },
            ],
          },

          {
            element: <RoleRoute allowedRoles={["ADMIN", "MANAGEMENT"]} />,
            children: [{
              path: "employees", element: <EmployeesPage />,

            }, {
              path: "outpass/types", element: <OutpassTypesPage />,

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
