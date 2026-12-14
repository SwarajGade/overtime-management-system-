import { Box, Card, CardActionArea, CardContent, Chip, Stack, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import ExitToAppOutlinedIcon from "@mui/icons-material/ExitToAppOutlined";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import ArchitectureOutlinedIcon from "@mui/icons-material/ArchitectureOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import TodayOutlinedIcon from "@mui/icons-material/TodayOutlined";
import PrecisionManufacturingOutlinedIcon from "@mui/icons-material/PrecisionManufacturingOutlined";
import { useAuth } from "../auth/hooks/useAuth";
import type { RoleType } from "../../types/common.types";
import type { SvgIconComponent } from "@mui/icons-material";

const allRoles: RoleType[] = ["ADMIN", "SUPERVISOR", "PRODUCTION_MANAGER", "GENERAL_MANAGER", "MANAGEMENT"];

const apps: { name: string; icon: SvgIconComponent; path?: string; roles: RoleType[] }[] = [
  { name: "OTMS", icon: AccessTimeOutlinedIcon, path: "/dashboard", roles: allRoles },
  { name: "Out Pass", icon: ExitToAppOutlinedIcon, roles: allRoles },
  { name: "Performance Reports", icon: AssessmentOutlinedIcon, roles: allRoles },
  { name: "Order", icon: ShoppingCartOutlinedIcon, roles: allRoles },
  { name: "CAD/CAM", icon: ArchitectureOutlinedIcon, roles: allRoles },
  { name: "Stone Tickets", icon: ConfirmationNumberOutlinedIcon, roles: allRoles },
  { name: "Daily Productivity", icon: TodayOutlinedIcon, roles: allRoles },
  { name: "PPC", icon: PrecisionManufacturingOutlinedIcon, roles: allRoles },
];

export default function HomePage() {
  const { user } = useAuth();
  const visibleApps = apps.filter((app) => user && app.roles.includes(user.role));
  return (
    <Box>
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 700 }}>Applications</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>Choose a workspace.</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(4, 1fr)" }, gap: 2 }}>
        {visibleApps.map(({ name, icon: Icon, path }) => (
          <Card key={name} variant="outlined" sx={{ minHeight: 170 }}>
            {path ? (
              <CardActionArea component={Link} to={path} sx={{ height: "100%" }}>
                <CardContent><Stack spacing={2} sx={{ alignItems: "flex-start" }}>
                  <Icon color="primary" sx={{ fontSize: 42 }} />
                  <Typography variant="h6">{name}</Typography>
                </Stack></CardContent>
              </CardActionArea>
            ) : (
              <CardContent><Stack spacing={2} sx={{ alignItems: "flex-start" }}>
                <Icon color="disabled" sx={{ fontSize: 42 }} />
                <Typography variant="h6">{name}</Typography>
                <Chip size="small" label="Coming soon" />
              </Stack></CardContent>
            )}
          </Card>
        ))}
      </Box>
    </Box>
  );
}
