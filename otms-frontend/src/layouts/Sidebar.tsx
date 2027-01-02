import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import {
  Box,
  Chip,
  Collapse,
  Divider,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
} from "@mui/material";
import { useEffect, useState } from "react";

import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import BusinessOutlinedIcon from "@mui/icons-material/BusinessOutlined";
import EmojiEventsOutlinedIcon from "@mui/icons-material/EmojiEventsOutlined";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import LogoutIcon from "@mui/icons-material/Logout";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import { NavLink, useLocation } from "react-router-dom";
import {
  isApplicationRoute,
  matchesRoute,
  normalizePath,
} from "../config/applicationRoutes";
import { navigationItems } from "../config/navigation";
import CompanyBrand from "../features/applications/components/CompanyBrand";
import { useAccess } from "../features/auth/hooks/useAccess";
import { useAuth } from "../features/auth/hooks/useAuth";
import { outpassNavigationItems } from "../features/outpass/config/outpassNavigation";
import { performanceOptions } from "../features/performance/config/performanceConfig";
import { verificationOptions } from "../features/verifications/config/verificationConfig";
export const DRAWER_WIDTH = 215;

interface SidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
  desktopOpen?: boolean;
}

export default function Sidebar({
  mobileOpen,
  onClose,
  desktopOpen = true,
}: SidebarProps) {
  const { user, logout } = useAuth();
  const access = useAccess();
  const { pathname } = useLocation();

  const normalizedPath = normalizePath(pathname);

  const [expanded, setExpanded] = useState({
    master: false,
    overtime: false,
  });

  /**
   * Determines whether the current page
   * belongs to the Outpass module.
   */
  const isOutpass = matchesRoute(
    normalizedPath,
    "/outpass",
  );

  /**
   * Determines whether the current page
   * belongs to Applications or Master.
   */
  const isApplicationPage = isApplicationRoute(
    normalizedPath,
  );

  /**
   * Determines whether the current page
   * belongs to the Verification module.
   */
  const isVerification = matchesRoute(
    normalizedPath,
    "/verifications",
  );
  const isDailyProductivity = matchesRoute(
    normalizedPath,
    "/daily-productivity",
  );
  const isPerformance = matchesRoute(
    normalizedPath,
    "/performance",
  );
  const grantedPermissions = access.data?.permissions ?? [];

  const verificationItems = verificationOptions.filter(({ permission }) =>
    grantedPermissions.includes(permission) ||
    grantedPermissions.includes(permission.replace(/_VIEW$/, "_UPDATE"))
  );
  const performanceItems = performanceOptions.filter(({ permission }) =>
    !permission || grantedPermissions.includes(permission)
  );
  const canSeeItem = (item: { permissionAnyOf?: string[]; permission?: string }) =>
    Boolean(user) && (item.permissionAnyOf
      ? item.permissionAnyOf.some(code => access.data?.permissions.includes(code))
      : item.permission ? access.data?.permissions.includes(item.permission) : true);
  const items = navigationItems.filter(canSeeItem);

  const outpassItems = outpassNavigationItems.filter(canSeeItem);
  const directItems = items.filter((item) => !item.section &&
    (isApplicationPage ? item.path === "/" : true));
  const masterItems = items.filter((item) => item.section === "master");
  const overtimeItems = items.filter((item) => item.section === "overtime");

  /**
   * Automatically expands the appropriate sidebar
   * section when navigating between pages.
   */
  useEffect(() => {
    const current = navigationItems.find((item) =>
      matchesRoute(normalizedPath, item.path),
    );

    const section =
      current?.section ??
      (isApplicationPage
        ? "master"
        : matchesRoute(normalizedPath, "/overtime") ||
          matchesRoute(normalizedPath, "/approvals")
          ? "overtime"
          : undefined);

    if (section) {
      setExpanded((previous) => {
        if (previous[section]) {
          return previous;
        }

        return {
          ...previous,
          [section]: true,
        };
      });
    }
  }, [normalizedPath, isApplicationPage]);

  const itemStyles = {
    borderRadius: isDailyProductivity ? "12px 20px 20px 12px" : 2,
    mb: 0.75,
    minHeight: 44,
    color: isDailyProductivity ? "#D3DDF0" : "#CBD5E1",
    border: isDailyProductivity ? "1px solid transparent" : undefined,
    transition: "background-color 180ms ease, color 180ms ease, box-shadow 180ms ease, border-color 180ms ease",
    "& .MuiListItemText-primary": { fontSize: "0.875rem", fontWeight: 500, },
    "& .MuiSvgIcon-root": { fontSize: 21, },
    "&.active": isDailyProductivity
      ? {
          clipPath: "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%)",
          background: "linear-gradient(105deg, rgba(255, 211, 78, 0.28), rgba(255, 211, 78, 0.09) 78%)",
          borderColor: "#F5CC52",
          color: "#FFD34E",
          boxShadow: "inset 3px 0 0 #FFD34E, 0 0 15px rgba(245, 204, 82, 0.2)",
          filter: "drop-shadow(0 0 5px rgba(245, 204, 82, 0.24))",
        }
      : { backgroundColor: "rgba(212, 183, 122, 0.12)", color: "#D4B77A", boxShadow: "inset 3px 0 0 #D4B77A" },
    "&.active .MuiListItemText-primary": { fontWeight: 600, },
    "&:hover": isDailyProductivity
      ? { backgroundColor: "rgba(8, 123, 255, 0.16)", borderColor: "rgba(8, 123, 255, 0.42)" }
      : { backgroundColor: "#1E293B" },
    "&.active:hover": isDailyProductivity
      ? { background: "linear-gradient(105deg, rgba(255, 211, 78, 0.34), rgba(255, 211, 78, 0.12) 78%)" }
      : { backgroundColor: "rgba(212, 183, 122, 0.18)" },
  };

  function renderItem(item: (typeof navigationItems)[number], nested = false) {
    const Icon = item.icon;

    // Upcoming features
    if (item.comingSoon) {
      return (
        <ListItemButton key={`${item.path}-${item.label}`} disabled
          sx={{ ...itemStyles, pl: nested ? 4 : 2, "&.Mui-disabled": { opacity: 0.7, }, }} >
          <ListItemIcon sx={{ color: "inherit", minWidth: 40, }} >
            <Icon />
          </ListItemIcon>

          <ListItemText
            primary={item.label}
            secondary={
              <Chip label="Coming soon" size="small" variant="outlined"
                sx={{ mt: 0.5, height: 18, fontSize: "10px", fontWeight: 500, color: "#FBBF24", borderColor: "#FBBF24", }} />
            }
            slotProps={{
              secondary: {
                component: "div",
              },
            }}
          />
        </ListItemButton>
      );
    }

    // Available features
    return (
      <ListItemButton key={`${item.path}-${item.label}`} component={NavLink}
        to={item.path} end={item.path === "/"} onClick={onClose}
        sx={{ ...itemStyles, pl: nested ? 4 : 2, }}
      >
        <ListItemIcon
          sx={{ color: "inherit", minWidth: 40, }}
        >
          <Icon />
        </ListItemIcon>
        <ListItemText primary={item.label} />
      </ListItemButton>
    );
  }


  /**
   * Renders a collapsible sidebar navigation section.
   */
  function renderSection(
    key: "master" | "overtime",
    label: string,
    Icon: typeof BusinessOutlinedIcon,
    sectionItems: typeof items,
  ) {
    if (!sectionItems.length) {
      return null;
    }

    const isOpen = expanded[key];

    const isActive = sectionItems.some((item) =>
      matchesRoute(normalizedPath, item.path),
    );

    return (
      <Box key={key}>
        <ListItemButton
          onClick={() =>
            setExpanded((previous) => ({
              ...previous,
              [key]: !previous[key],
            }))
          }
          aria-expanded={isOpen}
          sx={{
            ...itemStyles,
            color: isActive ? "#FFFFFF" : "#CBD5E1",
            fontWeight: isActive ? 600 : 400,
          }}
        >
          <ListItemIcon
            sx={{
              color: "inherit",
              minWidth: 40,
            }}
          >
            <Icon />
          </ListItemIcon>

          <ListItemText primary={label} />

          {isOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
        </ListItemButton>

        <Collapse
          in={isOpen}
          timeout="auto"
          unmountOnExit
        >
          <List component="div" disablePadding>
            {sectionItems.map((item) =>
              renderItem(item, true),
            )}
          </List>
        </Collapse>
      </Box>
    );
  }

  const drawerContent = (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>
      <Toolbar
        disableGutters
        sx={{ px: 2.5, py: 2.5, flexShrink: 0, flexDirection: "column", alignItems: "flex-start", gap: 1.5, }} >
        <CompanyBrand size="small" darkBackground />
        {/* <Typography variant="caption" sx={{ color: "#94A3B8", fontWeight: 500, letterSpacing: 1, }}
        >
          {isOutpass
            ? "OUT PASS MANAGEMENT"
            : "OVERTIME MANAGEMENT"}
        </Typography> */}
      </Toolbar>


      <Divider sx={{ borderColor: "#334155" }} />

      {/* Logged-in user role
      <Box sx={{ px: 3, py: 2, flexShrink: 0 }}>
        <Typography
          variant="caption"
          sx={{ color: "#94A3B8" }}
        >
          {user ? ROLE_LABELS[user.role] : ""}
        </Typography>
      </Box> */}

      {/* Application-specific navigation */}
      <List
        sx={{
          px: 1.5,
          flexGrow: 1,
          overflowY: "auto",
          overflowX: "hidden",
          minHeight: 0,
        }}
      >
        {isDailyProductivity ? (
          <>
            {/* Applications */}
            {items
              .filter((item) => item.path === "/")
              .map((item) => renderItem(item))}

            {/* Daily Productivity */}
            {canSeeItem({ permission: "DEPARTMENT_VIEW" }) &&
              canSeeItem({ permission: "EMPLOYEE_VIEW" }) && (
                <ListItemButton
                  component={NavLink}
                  to="/daily-productivity"
                  end
                  onClick={onClose}
                  sx={{
                    ...itemStyles,
                    pl: 2,
                  }}
                >
                  <ListItemIcon
                    sx={{
                      color: "inherit",
                      minWidth: 40,
                    }}
                  >
                    <TrendingUpOutlinedIcon />
                  </ListItemIcon>

                  <ListItemText primary="Daily Productivity" />
                </ListItemButton>
              )}

            {/* Import Production and Live Rankings */}
            {canSeeItem({ permission: "DEPARTMENT_VIEW" }) &&
              canSeeItem({ permission: "EMPLOYEE_VIEW" }) &&
              canSeeItem({ permission: "WORKFORCE_SCOPE_ALL" }) && (
                <>
                  {/* Import Production */}
                  <ListItemButton
                    component={NavLink}
                    to="/daily-productivity/import"
                    end
                    onClick={onClose}
                    sx={{
                      ...itemStyles,
                      pl: 2,
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        color: "inherit",
                        minWidth: 40,
                      }}
                    >
                      <UploadFileOutlinedIcon />
                    </ListItemIcon>

                    <ListItemText primary="Import Production" />
                  </ListItemButton>

                  {/* Live Rankings */}
                  <ListItemButton
                    component={NavLink}
                    to="/daily-productivity/rankings"
                    end
                    onClick={onClose}
                    sx={{
                      ...itemStyles,
                      pl: 2,
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        color: "inherit",
                        minWidth: 40,
                      }}
                    >
                      <EmojiEventsOutlinedIcon />
                    </ListItemIcon>

                    <ListItemText primary="Live Rankings" />
                  </ListItemButton>
                </>
              )}

            {/* Work Types */}
            {canSeeItem({ permission: "DEPARTMENT_VIEW" }) &&
              canSeeItem({ permission: "EMPLOYEE_VIEW" }) && (
                <ListItemButton
                  component={NavLink}
                  to="/daily-productivity/work-types"
                  end
                  onClick={onClose}
                  sx={{
                    ...itemStyles,
                    pl: 2,
                  }}
                >
                  <ListItemIcon
                    sx={{
                      color: "inherit",
                      minWidth: 40,
                    }}
                  >
                    <SettingsOutlinedIcon />
                  </ListItemIcon>

                  <ListItemText primary="Work Types" />
                </ListItemButton>
              )}
          </>
        ) : isPerformance ? (
          <>
            {items
              .filter((item) => item.path === "/")
              .map((item) => renderItem(item))}
            <ListItemButton component={NavLink} to="/performance" end onClick={onClose}
              sx={itemStyles}>
              <ListItemIcon sx={{ color: "inherit", minWidth: 40 }}>
                <TrendingUpOutlinedIcon />
              </ListItemIcon>
              <ListItemText primary="Performance Reports" />
            </ListItemButton>
            {performanceItems.map(({ id, path, name, icon: Icon }) => (
              <ListItemButton key={id} component={NavLink} to={path} end onClick={onClose}
                sx={itemStyles}>
                <ListItemIcon sx={{ color: "inherit", minWidth: 40 }}>
                  <Icon />
                </ListItemIcon>
                <ListItemText primary={name} />
              </ListItemButton>
            ))}
          </>
        ) : isOutpass ? (
          /* Outpass navigation */
          outpassItems.map((item) => renderItem(item))
        ) : isVerification ? (
          /* Verification navigation */
          verificationItems.map(
            ({ id, path, name, icon: Icon }) => (
              <ListItemButton
                key={id}
                component={NavLink}
                to={path}
                onClick={onClose}
                sx={itemStyles}
              >
                <ListItemIcon
                  sx={{
                    color: "inherit",
                    minWidth: 40,
                  }}
                >
                  <Icon />
                </ListItemIcon>

                <ListItemText primary={name} />
              </ListItemButton>
            ),
          )
        ) : (
          /* Existing Master and Overtime navigation */
          <>
            {directItems.map((item) => renderItem(item))}

            {isApplicationPage &&
              renderSection(
                "master",
                "Master",
                BusinessOutlinedIcon,
                masterItems,
              )}

            {!isApplicationPage &&
              renderSection(
                "overtime",
                "Overtime",
                AccessTimeOutlinedIcon,
                overtimeItems,
              )}
          </>
        )}
      </List>
      <Divider sx={{ borderColor: "#334155" }} />

      {/* Logout */}
      <List sx={{ px: 1.75, pt: 1, pb: 1.75, flexShrink: 0 }}>
        <ListItemButton
          onClick={logout}
          sx={{
            borderRadius: 2,
            width: isDailyProductivity ? "68%" : "100%",
            minWidth: isDailyProductivity ? 150 : undefined,
            maxWidth: isDailyProductivity ? 220 : undefined,
            color: isDailyProductivity ? "#FFFFFF" : "#CBD5E1",
            minHeight: isDailyProductivity ? 46 : 44,
            ...(isDailyProductivity ? {
              borderRadius: 999,
              border: "1px solid rgba(8, 123, 255, 0.76)",
              backgroundColor: "rgba(6, 20, 56, 0.82)",
              boxShadow: "0 0 10px rgba(8, 123, 255, 0.18)",
              transition: "background-color 180ms ease, border-color 180ms ease, box-shadow 180ms ease",
              "&:hover": {
                backgroundColor: "rgba(8, 123, 255, 0.2)",
                borderColor: "#FFD34E",
                boxShadow: "0 0 13px rgba(8, 123, 255, 0.3), 0 0 7px rgba(245, 204, 82, 0.14)",
              },
              "&.Mui-focusVisible": { outline: "2px solid #FFD34E", outlineOffset: 2 },
              "&:active": { backgroundColor: "rgba(8, 123, 255, 0.3)" },
            } : {
              "&:hover": {
              backgroundColor: "rgba(239, 68, 68, 0.12)",
              color: "#FCA5A5",
              },
            }),
          }}
        >
          <ListItemIcon sx={{ color: "inherit" }}>
            <LogoutIcon />
          </ListItemIcon>

          <ListItemText primary="Logout" />
        </ListItemButton>
      </List>


    </Box>
  );


  const paperStyles = {
    width: DRAWER_WIDTH,
    boxSizing: "border-box",
    backgroundColor: isDailyProductivity ? "#061438" : "#0F172A",
    ...(isDailyProductivity ? {
      backgroundImage: "url('/images/Productivity Today, Progress Tomorrow.png')",
      backgroundSize: "100% auto",
      backgroundPosition: "left bottom 18px",
      backgroundRepeat: "no-repeat",
    } : {}),
    color: "#FFFFFF",
    borderRight: "1px solid #1E293B",
  };

  return (
    <Box
      component="nav"
      sx={{
        width: {
          md: desktopOpen ? DRAWER_WIDTH : 0,
        },
        flexShrink: {
          md: 0,
        },
        transition: "width 0.25s ease",
        overflow: "hidden",
      }}
    >
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onClose}
        sx={{
          display: {
            xs: "block",
            md: "none",
          },
          "& .MuiDrawer-paper": paperStyles,
        }}
      >
        {drawerContent}
      </Drawer>

      <Drawer
        variant="permanent"
        sx={{
          display: {
            xs: "none",
            md: desktopOpen ? "block" : "none",
          },
          "& .MuiDrawer-paper": paperStyles,
        }}
      >
        {drawerContent}
      </Drawer>
    </Box>
  );
}
