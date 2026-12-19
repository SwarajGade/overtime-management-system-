import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Divider,
  Stack,
  Typography,
} from "@mui/material";

import { Link } from "react-router-dom";

import ArrowForwardOutlinedIcon from "@mui/icons-material/ArrowForwardOutlined";
import OpenInNewOutlinedIcon from "@mui/icons-material/OpenInNewOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";

import type { ApplicationConfig } from "../types/Application.types";

interface ApplicationCardProps {
  application: ApplicationConfig;
}

export default function ApplicationCard({
  application,
}: ApplicationCardProps) {
  const {
    name,
    description,
    icon: Icon,
    path,
    externalUrl,
    color,
    backgroundColor,
    exclusiveLabel,
  } = application;

  const isAvailable = Boolean(path || externalUrl);

  const content = (
    <CardContent
      sx={{
        p: 2.5,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box",
        "&:last-child": {
          pb: 2.5,
        },
      }}
    >
      <Stack spacing={2} sx={{ flex: 1 }}>
        {/* Application Icon and Exclusive Badge */}
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
            flexWrap: "wrap",
          }}
        >
          <Box
            sx={{
              width: 52,
              height: 52,
              borderRadius: 3,
              backgroundColor,
              color,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Icon sx={{ fontSize: 28 }} />
          </Box>

          {exclusiveLabel && (
            <Chip
              icon={<LockOutlinedIcon />}
              label={exclusiveLabel}
              size="small"
              sx={{
                height: 24,
                backgroundColor: "#F3E8FF",
                color: "#7E22CE",
                fontSize: "0.65rem",
                fontWeight: 600,
                borderRadius: 1.5,
                maxWidth: "100%",

                "& .MuiChip-icon": {
                  color: "inherit",
                  fontSize: 13,
                },

                "& .MuiChip-label": {
                  px: 1,
                },
              }}
            />
          )}
        </Stack>

        {/* Application Information */}
        <Box>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 600,
              fontSize: "1.05rem",
              mb: 0.75,
              color: isAvailable ? "#17243A" : "#475569",
            }}
          >
            {name}
          </Typography>

          <Typography
            variant="body2"
            sx={{
              color: "#64748B",
              lineHeight: 1.6,
              minHeight: 44,
            }}
          >
            {description}
          </Typography>
        </Box>
      </Stack>

      <Divider sx={{ my: 2 }} />

      {/* Application Footer */}
      {isAvailable ? (
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
            color,
          }}
        >
          <Typography
            variant="body2"
            sx={{ fontWeight: 600 }}
          >
            Open application
          </Typography>

          {externalUrl && !path ? (
            <OpenInNewOutlinedIcon sx={{ fontSize: 18 }} />
          ) : (
            <ArrowForwardOutlinedIcon sx={{ fontSize: 18 }} />
          )}
        </Stack>
      ) : (
        <Box>
          <Chip
            label="Coming soon"
            size="small"
            sx={{
              backgroundColor: "#E2E8F0",
              color: "#475569",
              fontWeight: 500,
              borderRadius: 1.5,
            }}
          />
        </Box>
      )}
    </CardContent>
  );

  return (
    <Card
      variant="outlined"
      sx={{
        height: "100%",
        minHeight: 220,
        borderRadius: 3,
        borderColor: "#E2E8F0",
        backgroundColor: isAvailable ? "#FFFFFF" : "#F8FAFC",
        transition: "all 0.2s ease-in-out",

        ...(isAvailable && {
          "&:hover": {
            transform: "translateY(-4px)",
            borderColor: color,
            boxShadow: "0 8px 24px rgba(15, 23, 42, 0.09)",
          },
        }),
      }}
    >
      {path ? (
        <CardActionArea
          component={Link}
          to={path}
          sx={{ height: "100%" }}
        >
          {content}
        </CardActionArea>
      ) : externalUrl ? (
        <CardActionArea
          component="a"
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          sx={{ height: "100%" }}
        >
          {content}
        </CardActionArea>
      ) : (
        content
      )}
    </Card>
  );
}