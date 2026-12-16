import {
  Box,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";

import type { Role } from "../types/role.types";

interface Props {
  roles: Role[];
}

export default function RoleSummaryCards({ roles }: Props) {

  const activeCount = roles.filter(
    (role) => role.active
  ).length;

  const cards = [
    {
      title: "Total Roles",
      value: roles.length,
      icon: ShieldOutlinedIcon,
      color: "primary.main",
    },
    {
      title: "Active Roles",
      value: activeCount,
      icon: CheckCircleOutlineIcon,
      color: "success.main",
    },
    {
      title: "Inactive Roles",
      value: roles.length - activeCount,
      icon: BlockOutlinedIcon,
      color: "error.main",
    },
  ];

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          sm: "repeat(3, minmax(0, 1fr))",
        },
        gap: 2,
      }}
    >
      {cards.map((card) => {

        const Icon = card.icon;

        return (
          <Paper
            key={card.title}
            variant="outlined"
            sx={{ p: 2.5 }}
          >
            <Stack
              direction="row"
              spacing={2}
              sx={{
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Box>
                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  {card.title}
                </Typography>

                <Typography
                  variant="h4"
                  sx={{
                    fontWeight: 600,
                    mt: 0.5,
                  }}
                >
                  {card.value}
                </Typography>
              </Box>

              <Icon
                sx={{
                  fontSize: 36,
                  color: card.color,
                }}
              />
            </Stack>
          </Paper>
        );
      })}
    </Box>
  );
}