
import { Box, Stack, Typography } from "@mui/material";

import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import DashboardCustomizeOutlinedIcon from "@mui/icons-material/DashboardCustomizeOutlined";

interface WelcomeBannerProps {
    fullName: string;
    role: string;
}

export default function WelcomeBanner({fullName, role,
}: WelcomeBannerProps) {
    const formattedRole = role
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());

    return (
        <Box
            sx={{
                position: "relative",
                overflow: "hidden",
                borderRadius: 4,
                p: { xs: 3, md: 4 },
                background:
                    "linear-gradient(120deg, #14243C 0%, #1E3A5F 60%, #2563EB 100%)",
                color: "#FFFFFF",
            }}
        >
            <DashboardCustomizeOutlinedIcon
                aria-hidden="true"
                sx={{
                    position: "absolute",
                    right: 30,
                    top: "50%",
                    transform: "translateY(-50%)",
                    fontSize: 180,
                    opacity: 0.08,
                    display: { xs: "none", md: "block" },
                }}
            />

            <Stack spacing={1.5} sx={{ position: "relative" }}>

                <Typography
                    variant="h4"
                    sx={{
                        fontWeight: 700,
                        fontSize: {
                            xs: "1.6rem",
                            md: "2rem",
                        },
                    }}
                >
                    Welcome, {fullName}
                </Typography>

                <Typography
                    variant="body1"
                    sx={{ color: "#DBEAFE" }}
                >
                    Access your business applications from one place.
                </Typography>

                <Stack
                    direction="row"
                    spacing={1}
                    sx={{
                        alignItems: "center",
                        pt: 1,
                    }}
                >
                    <ShieldOutlinedIcon sx={{ fontSize: 18 }} />

                    <Typography
                        variant="body2"
                        sx={{ color: "#BFDBFE" }}
                    >
                        {formattedRole} · Internal Workspace
                    </Typography>
                </Stack>
            </Stack>
        </Box>
    );
}
