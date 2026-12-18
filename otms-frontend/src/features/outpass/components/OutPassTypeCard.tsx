import {
  Box,
  Button,
  Card,
  CardContent,
  CardActions,
  Chip,
  Divider,
  Stack,
  Typography,
} from "@mui/material";

import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import RemoveCircleOutlineIcon from "@mui/icons-material/RemoveCircleOutlined";
import PowerSettingsNewOutlinedIcon from "@mui/icons-material/PowerSettingsNewOutlined";
import type { OutpassType } from "../outpass.types";

interface OutpassTypeCardProps {
  passType: OutpassType;
  canEdit: boolean;
  canChangeStatus: boolean;
  disabled?: boolean;
  onEdit: (passType: OutpassType) => void;
  onToggleStatus: (passType: OutpassType) => void;
}

interface PolicyItemProps {
  label: string;
  required: boolean;
}

function PolicyItem({
  label,
  required,
  }: PolicyItemProps) {
  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{ alignItems: "center" }}
    >
      {required ? (
        <CheckCircleOutlineIcon
          color="success"
          fontSize="small"
        />
      ) : (
        <RemoveCircleOutlineIcon
          color="disabled"
          fontSize="small"
        />
      )}

      <Typography variant="body2">
        {label}
      </Typography>
    </Stack>
  );
}

export default function OutpassTypeCard({
  passType,
  canEdit,
  canChangeStatus,
  disabled = false,
  onEdit,
  onToggleStatus,
}: OutpassTypeCardProps) {

  return (
    <Card
      variant="outlined"
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        borderRadius: 2,
        overflow: "hidden",
      }}
    >
      <Box
        sx={{
          height: 5,
          bgcolor: passType.colorCode,
        }}
      />

      <CardContent sx={{ flexGrow: 1 }}>
        <Stack spacing={2}>

          {/* Pass heading */}

          <Stack
            direction="row"
            spacing={1.5}
            sx={{ alignItems: "center" }}
          >
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: 2,
                bgcolor: `${passType.colorCode}18`,
                color: passType.colorCode,
                display: "grid",
                placeItems: "center",
                flexShrink: 0,
              }}
            >
              <ConfirmationNumberOutlinedIcon />
            </Box>

            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                  overflowWrap: "anywhere",
                }}
              >
                {passType.name}
              </Typography>

              <Typography
                variant="caption"
                color="text.secondary"
              >
                {passType.code}
              </Typography>
            </Box>

            <Chip
              size="small"
              label={passType.active ? "Active" : "Inactive"}
              color={passType.active ? "success" : "default"}
              variant="outlined"
            />
          </Stack>

          <Chip
            size="small"
            label={
              passType.movementType === "INTERNAL"
                ? "Internal Movement"
                : "External Movement"
            }
            variant="outlined"
            sx={{ alignSelf: "flex-start" }}
          />

          {passType.description && (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ overflowWrap: "anywhere" }}
            >
              {passType.description}
            </Typography>
          )}

          <Divider />

          {/* Duration details */}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(2, 1fr)",
              gap: 2,
            }}
          >
            <Box>
              <Typography
                variant="caption"
                color="text.secondary"
              >
                Default Duration
              </Typography>

              <Typography sx={{ fontWeight: 600 }}>
                {passType.defaultDurationMinutes === null
                  ? "Not fixed"
                  : `${passType.defaultDurationMinutes} min`}
              </Typography>
            </Box>

            <Box>
              <Typography
                variant="caption"
                color="text.secondary"
              >
                Maximum Duration
              </Typography>

              <Typography sx={{ fontWeight: 600 }}>
                {passType.maxDurationMinutes === null
                  ? "Not fixed"
                  : `${passType.maxDurationMinutes} min`}
              </Typography>
            </Box>
          </Box>

          <Divider />

          {/* Workflow configuration */}

          <Typography
            variant="subtitle2"
            sx={{ fontWeight: 600 }}
          >
            Workflow Configuration
          </Typography>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(2, 1fr)",
              gap: 1.5,
            }}
          >
            <PolicyItem
              label="Approval"
              required={passType.approvalRequired}
            />

            <PolicyItem
              label="Verification"
              required={passType.verificationRequired}
            />

            <PolicyItem
              label="Return"
              required={passType.returnRequired}
            />

            <PolicyItem
              label="Reason"
              required={passType.reasonRequired}
            />
          </Box>
        </Stack>
      </CardContent>

      {(canEdit || canChangeStatus) && (
        <>
          <Divider />

          <CardActions
            sx={{
              justifyContent: "flex-end",
              p: 2,
              flexWrap: "wrap",
              gap: 1,
            }}
          >
            <Button
              size="small"
              variant="outlined"
              color={passType.active ? "error" : "success"}
              startIcon={<PowerSettingsNewOutlinedIcon />}
              disabled={disabled}
              onClick={() => onToggleStatus(passType)}
              sx={{ display: canChangeStatus ? undefined : "none" }}
            >
              {passType.active ? "Deactivate" : "Activate"}
            </Button>

            <Button
              size="small"
              variant="outlined"
              startIcon={<EditOutlinedIcon />}
              disabled={disabled}
              onClick={() => onEdit(passType)}
              sx={{ display: canEdit ? undefined : "none" }}
            >
              Edit
            </Button>
          </CardActions>
        </>
      )}
    </Card>
  );
}
