import {
  createBrowserRouter,
  Navigate,
  Link,
} from "react-router-dom";

import {
  Box,
  Button,
  Typography,
} from "@mui/material";

import UsersPage from "../features/users/pages/UsersPage";
import DepartmentsPage from "../features/departments/DepartmentsPage";
import EmployeesPage from "../features/employees/EmployeesPage";
import AssignmentsPage from "../features/assignments/AssignmentsPage";
import AssignedEmployeesPage from "../features/overtime/AssignedEmployeesPage";
import OvertimeEditorPage from "../features/overtime/OvertimeEditorPage";
import OvertimeRequestsPage from "../features/overtime/OvertimeRequestsPage";
import ReportsPage from "../features/reports/ReportsPage";
import ChangePasswordPage from "../features/auth/pages/ChangePasswordPage";

import AuthLayout from "../layouts/AuthLayout";
import DashboardLayout from "../layouts/DashboardLayout";

import ProtectedRoute from "../routes/ProtectedRoute";
import PublicRoute from "../routes/PublicRoute";
import RoleRoute from "../routes/RoleRoute";

import LoginPage from
  "../features/auth/pages/LoginPage";

import ForbiddenPage from
  "../features/auth/pages/ForbiddenPage";

import ProfilePage from
  "../features/auth/pages/ProfilePage";

import DashboardPage from
  "../features/dashboard/pages/DashboardPage";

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
        to="/dashboard"
        variant="contained"
      >
        Back to Dashboard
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
            index: true,
            element: (
              <Navigate to="/dashboard" replace />
            ),
          },

          {
            path: "dashboard",
            element: <DashboardPage />,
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
      path: "employees",
      element: <EmployeesPage />,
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
