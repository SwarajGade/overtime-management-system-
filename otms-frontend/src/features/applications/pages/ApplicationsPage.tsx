
import { useMemo, useState } from "react";

import {
  Box,
  Stack,
  Typography,
  TextField,
  InputAdornment,
  Divider,
  IconButton,
  Alert,
  Button,
  CircularProgress,
} from "@mui/material";

import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";

import { useAuth } from "../../auth/hooks/useAuth";

import WelcomeBanner from "../components/WelcomeBanner";
import ApplicationGrid from "../components/ApplicationGrid";

import { applicationIcons, applicationVisuals } from "../config/applications";
import { useAccess } from "../../auth/hooks/useAccess";
import AppsOutlinedIcon from "@mui/icons-material/AppsOutlined";
import type { ApplicationConfig } from "../types/Application.types";
import { getErrorMessage } from "../../../utils/errorUtils";

export default function ApplicationsPage() {
  const { user } = useAuth();
  const access = useAccess();

  const [search, setSearch] = useState("");

  const visibleApps = useMemo(() => {
    if (!user) {
      return [];
    }

    const searchTerm = search.trim().toLowerCase();

    const registered: ApplicationConfig[] = (access.data?.applications ?? []).map((app) => {
      const visual = applicationVisuals[app.code];
      return {
        name: app.name,
        description: app.description ?? "",
        icon: applicationIcons[app.iconIdentifier ?? ""] ?? visual?.icon ?? AppsOutlinedIcon,
        path: app.availability === "ACTIVE" ? app.internalRoute ?? undefined : undefined,
        externalUrl: app.availability === "ACTIVE" ? app.externalUrl ?? undefined : undefined,
        color: visual?.color ?? "#475569",
        backgroundColor: visual?.backgroundColor ?? "#E2E8F0",
        exclusiveLabel: visual?.exclusiveLabel,
      };
    });
    return registered.filter((application) => {

      const matchesSearch =
        application.name.toLowerCase().includes(searchTerm) ||
        application.description
          .toLowerCase()
          .includes(searchTerm);

      return matchesSearch;
    });
  }, [user, search, access.data]);

  const activeApps = visibleApps.filter(
    (application) =>
      Boolean(application.path || application.externalUrl)
  );

  const upcomingApps = visibleApps.filter(
    (application) =>
      !application.path && !application.externalUrl
  );

  if (!user) {
    return null;
  }

  return (
    <Box
      sx={{
        maxWidth: 1600,
        mx: "auto",
        py: { xs: 1, md: 2 },
      }}
    >
      <Stack spacing={4}>
        {access.isPending && <CircularProgress size={24} />}
        {access.isError && <Alert severity="error" action={<Button onClick={() => void access.refetch()}>Retry</Button>}>{getErrorMessage(access.error)}</Alert>}
        {/* Welcome Section */}
        <WelcomeBanner
          fullName={user.fullName}
          role={user.role}
        />

        {/* Applications Header */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          sx={{
            alignItems: {
              xs: "stretch",
              sm: "center",
            },
            justifyContent: "space-between",
          }}
        >
          <Box>
            <Typography
              variant="h5"
              sx={{
                fontWeight: 700,
                color: "#17243A",
              }}
            >
              My Applications
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.5 }}
            >
              Select an application to get started.
            </Typography>
          </Box>

          <TextField
            size="small"
            placeholder="Search applications..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            sx={{
              width: {
                xs: "100%",
                sm: 300,
              },
              "& .MuiOutlinedInput-root": {
                borderRadius: 2.5,
                backgroundColor: "#FFFFFF",
              },
            }}
            slotProps={{
              htmlInput: {
                "aria-label": "Search applications",
              },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchOutlinedIcon color="action" />
                  </InputAdornment>
                ),
                endAdornment: search ? (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      aria-label="Clear search"
                      onClick={() => setSearch("")}
                    >
                      <CloseOutlinedIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : undefined,
              },
            }}
          />
        </Stack>

        {/* Available Applications */}
        {activeApps.length > 0 && (
          <Box>
            <Typography
              variant="subtitle2"
              sx={{
                mb: 2,
                color: "#64748B",
                fontWeight: 600,
              }}
            >
              AVAILABLE APPLICATIONS ({activeApps.length})
            </Typography>

            <ApplicationGrid applications={activeApps} />
          </Box>
        )}

        {/* Upcoming Applications */}
        {upcomingApps.length > 0 && (
          <Box>
            {activeApps.length > 0 && (
              <Divider sx={{ mb: 3 }} />
            )}

            <Typography
              variant="h6"
              sx={{
                fontWeight: 600,
                color: "#17243A",
              }}
            >
              Upcoming Applications
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.5, mb: 2.5 }}
            >
              New applications planned for the workspace.
            </Typography>

            <ApplicationGrid applications={upcomingApps} />
          </Box>
        )}

        {/* Empty Search Result */}
        {visibleApps.length === 0 && (
          <Box
            sx={{
              py: 6,
              textAlign: "center",
            }}
          >
            <SearchOutlinedIcon
              sx={{
                fontSize: 48,
                color: "#94A3B8",
                mb: 1,
              }}
            />

            <Typography
              variant="h6"
              sx={{ fontWeight: 600 }}
            >
              No applications found
            </Typography>

            <Typography color="text.secondary">
              {search
                ? "Try searching with a different keyword."
                : "No applications are assigned to your role."}
            </Typography>
          </Box>
        )}

        {/* Footer */}
        <Divider />

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          sx={{ justifyContent: "space-between" }}
        >
          <Typography
            variant="caption"
            color="text.secondary"
          >
            © {new Date().getFullYear()} Enterprise Workspace
          </Typography>

          <Typography
            variant="caption"
            color="text.secondary"
          >
            For internal use only
          </Typography>
        </Stack>
      </Stack>
    </Box>
  );
}
