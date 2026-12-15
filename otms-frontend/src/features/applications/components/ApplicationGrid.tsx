
import { Box, Typography } from "@mui/material";

import ApplicationCard from "./ApplicationCard";
import type { ApplicationConfig } from "../types/Application.types";

interface ApplicationGridProps {
  applications: ApplicationConfig[];
}

export default function ApplicationGrid({
  applications,
}: ApplicationGridProps) {
  if (applications.length === 0) {
    return (
      <Typography
        color="text.secondary"
        sx={{ py: 3, textAlign: "center" }}
      >
        No applications found.
      </Typography>
    );
  }

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          sm: "repeat(2, minmax(0, 1fr))",
          md: "repeat(3, minmax(0, 1fr))",
          xl: "repeat(4, minmax(0, 1fr))",
        },
        gap: 2.5,
      }}
    >
      {applications.map((application) => (
        <ApplicationCard
          key={application.name}
          application={application}
        />
      ))}
    </Box>
  );
}
