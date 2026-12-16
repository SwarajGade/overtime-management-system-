
import {
  Box,
  Button,
  Paper,
  TextField,
  IconButton,
  Tooltip,
} from "@mui/material";

import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";

import { getTodayDate } from "../../../utils/dateUtils";

interface DashboardFiltersProps {
  fromDate: string;
  toDate: string;
  onFromDateChange: (value: string) => void;
  onToDateChange: (value: string) => void;
  onRefresh: () => void;
  refreshing?: boolean;
  invalidRange?: boolean;
}

export default function DashboardFilters({
  fromDate,
  toDate,
  onFromDateChange,
  onToDateChange,
  onRefresh,
  refreshing = false,
  invalidRange = false,
}: DashboardFiltersProps) {

  const selectToday = () => {
    const today = getTodayDate();

    onFromDateChange(today);
    onToDateChange(today);
  };

  const selectThisMonth = () => {
    const today = getTodayDate();

    onFromDateChange(`${today.slice(0, 7)}-01`);
    onToDateChange(today);
  };

  const dateFieldStyles = {
    width: {
      xs: "100%",
      sm: 190,
    },
    flexShrink: 0,

    "& .MuiOutlinedInput-root": {
      borderRadius: 2,
      backgroundColor: "#FFFFFF",
    },
  };

  const buttonStyles = {
    textTransform: "none",
    whiteSpace: "nowrap",
    flexShrink: 0,
    height: 40,
    px: 2,
    borderRadius: 2,
    fontWeight: 500,
  };

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        borderRadius: 3,
        borderColor: "#E2E8F0",
        backgroundColor: "#FFFFFF",
      }}
    >
      <Box
        sx={{
          display: "flex",
          flexDirection: {
            xs: "column",
            sm: "row",
          },
          alignItems: {
            xs: "stretch",
            sm: "center",
          },
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        {/* From Date */}
        <TextField
          type="date"
          label="From date"
          size="small"
          value={fromDate}
          onChange={(event) =>
            onFromDateChange(event.target.value)
          }
          slotProps={{
            inputLabel: {
              shrink: true,
            },
          }}
          sx={dateFieldStyles}
        />

        {/* To Date */}
        <TextField
          type="date"
          label="To date"
          size="small"
          value={toDate}
          error={invalidRange}
          onChange={(event) =>
            onToDateChange(event.target.value)
          }
          slotProps={{
            inputLabel: {
              shrink: true,
            },
          }}
          sx={dateFieldStyles}
        />

        {/* Quick Date Filters */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            flexShrink: 0,
            gap: 1,
          }}
        >
          <Button
            variant="outlined"
            onClick={selectToday}
            sx={buttonStyles}
          >
            Today
          </Button>

          <Button
            variant="outlined"
            onClick={selectThisMonth}
            sx={buttonStyles}
          >
            This Month
          </Button>
        </Box>

        {/* Refresh */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            ml: {
              xs: 0,
              sm: "auto",
            },
            flexShrink: 0,
          }}
        >
          <Tooltip title="Refresh dashboard">
            <span>
              <IconButton
                aria-label="Refresh dashboard"
                onClick={onRefresh}
                disabled={refreshing || invalidRange}
                sx={{
                  width: 40,
                  height: 40,
                  border: "1px solid #E2E8F0",
                  borderRadius: 2,
                  color: "#64748B",

                  "&:hover": {
                    backgroundColor: "#F1F5F9",
                    color: "#0F172A",
                  },
                }}
              >
                <RefreshOutlinedIcon />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      </Box>
    </Paper>
  );
}
