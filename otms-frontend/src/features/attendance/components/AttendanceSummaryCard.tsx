import type { ReactNode } from "react";

import {
  Box,
  Card,
  CardActionArea,
  Typography,
} from "@mui/material";

interface AttendanceSummaryCardProps {
  title: string;
  value: number;
  icon: ReactNode;
  color: string;
  selected?: boolean;
  onClick: () => void;
}

export default function AttendanceSummaryCard({
  title,
  value,
  icon,
  color,
  selected = false,
  onClick,
}: AttendanceSummaryCardProps) {
  return (
    <Card
      variant="outlined"
      sx={{
        height: "100%",
        borderRadius: 2,
        borderColor: selected ? color : "divider",
        bgcolor: selected ? `${color}08` : "background.paper",
      }}
    >
      <CardActionArea
        onClick={onClick}
        aria-pressed={selected}
        sx={{ p: 2.5, height: "100%" }}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          <Box>
            <Typography
              variant="body2"
              color="text.secondary"
            >
              {title}
            </Typography>

            <Typography
              component="div"
              variant="h4"
              sx={{ fontWeight: 700, mt: 1 }}
            >
              {value.toLocaleString()}
            </Typography>
          </Box>

          <Box
            sx={{
              width: 46,
              height: 46,
              borderRadius: 2,
              display: "grid",
              placeItems: "center",
              color,
              bgcolor: `${color}15`,
            }}
          >
            {icon}
          </Box>
        </Box>
      </CardActionArea>
    </Card>
  );
}