
import { Card, CardContent, Stack, Typography } from "@mui/material";
import type { SvgIconComponent } from "@mui/icons-material";

interface OutpassSummaryCardProps {
  title: string;
  value: number | string;
  icon: SvgIconComponent;
  color: string;
}

export default function OutpassSummaryCard({
  title,
  value,
  icon: Icon,
  color,
}: OutpassSummaryCardProps) {
  return (
    <Card
      variant="outlined"
      sx={{
        height: "100%",
        borderRadius: 2,
      }}
    >
      <CardContent>
        <Stack spacing={2}>
          <Icon sx={{ fontSize: 36, color }} />

          <Typography
            variant="body2"
            color="text.secondary"
          >
            {title}
          </Typography>

          <Typography
            variant="h4"
            sx={{ fontWeight: 700 }}
          >
            {value}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
