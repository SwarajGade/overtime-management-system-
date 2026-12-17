import {
  Box,
  Button,
  Typography
} from "@mui/material";

import { Link } from "react-router-dom";

import ArrowBackOutlinedIcon from
  "@mui/icons-material/ArrowBackOutlined";

import OsTicketCard from
  "../components/OsTicketCard";

import { osTicketOptions } from
  "../config/osTicketConfig";
import { useAccess } from "../../../auth/hooks/useAccess";

export default function OsTicketPage() {
  const access = useAccess();
  const visibleOptions = osTicketOptions.filter(option => access.data?.permissions.includes(option.permission));

  return (
    <Box>

      <Button
        component={Link}
        to="/"
        startIcon={<ArrowBackOutlinedIcon />}
        sx={{ mb: 3 }}
      >
        Back to Applications
      </Button>

      <Typography
        variant="h4"
        gutterBottom
        sx={{ fontWeight: 700 }}
      >
        OsTicket
      </Typography>

      <Typography
        color="text.secondary"
        sx={{ mb: 3 }}
      >
        Choose how you want to access the
        ticketing system.
      </Typography>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)"
          },
          gap: 2
        }}
      >
        {visibleOptions.map((option) => (
          <OsTicketCard
            key={option.id}
            name={option.name}
            description={option.description}
            icon={option.icon}
            url={option.url}
          />
        ))}
      </Box>

    </Box>
  );
}
