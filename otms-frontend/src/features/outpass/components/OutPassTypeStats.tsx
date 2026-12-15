import { Box } from "@mui/material";

import ConfirmationNumberOutlinedIcon from
  "@mui/icons-material/ConfirmationNumberOutlined";

import CheckCircleOutlineIcon from
  "@mui/icons-material/CheckCircleOutlined";

import BlockOutlinedIcon from
  "@mui/icons-material/BlockOutlined";

import OutpassSummaryCard from
  "./OutpassSummaryCard";

interface OutpassTypeStatsProps {
  total: number | string;
  active: number | string;
  inactive: number | string;
}

export default function OutpassTypeStats({
  total,
  active,
  inactive,
}: OutpassTypeStatsProps) {

  const cards = [
    {
      title: "Total Pass Types",
      value: total,
      icon: ConfirmationNumberOutlinedIcon,
      color: "#2563EB",
    },
    {
      title: "Active Pass Types",
      value: active,
      icon: CheckCircleOutlineIcon,
      color: "#16A34A",
    },
    {
      title: "Inactive Pass Types",
      value: inactive,
      icon: BlockOutlinedIcon,
      color: "#64748B",
    },
  ];

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          sm: "repeat(3, 1fr)",
        },
        gap: 2,
      }}
    >
      {cards.map((card) => (
        <OutpassSummaryCard
          key={card.title}
          {...card}
        />
      ))}
    </Box>
  );
}