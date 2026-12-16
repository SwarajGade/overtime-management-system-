
import { useMemo, useState } from "react";

import {
  Box,
  Stack,
  Typography,
  TextField,
  InputAdornment,
  Divider,
  IconButton,
} from "@mui/material";

import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";

import { useAuth } from "../../auth/hooks/useAuth";

import WelcomeBanner from "../components/WelcomeBanner";
import ApplicationGrid from "../components/ApplicationGrid";

import { applications } from "../config/applications";

export default function ApplicationsPage() {
  const { user } = useAuth();

  const [search, setSearch] = useState("");

  const visibleApps = useMemo(() => {
    if (!user) {
      return [];
    }

    const searchTerm = search.trim().toLowerCase();

    return applications.filter((application) => {
      const hasPermission = user.fullAccess || (
        application.name === "OTMS"
          ? user.permissions?.some((code) => code.startsWith("OTMS_"))
          : application.name === "Out Pass"
            ? user.permissions?.some((code) => code.startsWith("OUTPASS_"))
            : false
      );

      const matchesSearch =
        application.name.toLowerCase().includes(searchTerm) ||
        application.description
          .toLowerCase()
          .includes(searchTerm);

      return hasPermission && matchesSearch;
    });
  }, [user, search]);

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
                : "No applications have been assigned to your account."}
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
