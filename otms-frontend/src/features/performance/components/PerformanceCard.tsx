import {
    Box,
    Card,
    CardActionArea,
    Stack,
    Typography,
} from "@mui/material";

import ArrowForwardOutlinedIcon from
    "@mui/icons-material/ArrowForwardOutlined";

import { Link } from "react-router-dom";

import type { SvgIconComponent } from "@mui/icons-material";

interface PerformanceCardProps {
    name: string;
    description: string;
    icon: SvgIconComponent;
    path: string;
}

export default function PerformanceCard({
    name,
    description,
    icon: Icon,
    path,
}: PerformanceCardProps) {
    return (
        <Card
            variant="outlined"
            sx={{
                height: "100%",
                borderRadius: 2,
                transition: "all 0.2s ease",
                "&:hover": {
                    borderColor: "primary.main",
                    boxShadow: 2,
                    transform: "translateY(-2px)",
                },
                "&:hover .performance-arrow": {
                    color: "primary.main",
                    transform: "translateX(3px)",
                },
            }}
        >
            <CardActionArea
                component={Link}
                to={path}
                sx={{
                    height: "100%",
                    minHeight: 100,
                    p: 2,
                }}
            >
                <Stack
                    direction="row"
                    spacing={1.5}
                    sx={{
                        alignItems: "center",
                        width: "100%",
                    }}
                >
                    {/* Application Icon */}
                    <Box
                        sx={{
                            width: 46,
                            height: 46,
                            flexShrink: 0,
                            borderRadius: 2,
                            bgcolor: "action.hover",
                            color: "primary.main",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        <Icon sx={{ fontSize: 27 }} />
                    </Box>

                    {/* Application Information */}
                    <Box
                        sx={{
                            flex: 1,
                            minWidth: 0,
                        }}
                    >
                        <Typography
                            variant="subtitle1"
                            sx={{
                                fontWeight: 700,
                                fontSize: "0.95rem",
                                lineHeight: 1.4,
                                mb: 0.5,
                            }}
                        >
                            {name}
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{
                                fontSize: "0.8rem",
                                lineHeight: 1.5,
                            }}
                        >
                            {description}
                        </Typography>
                    </Box>

                    {/* Navigation Arrow */}
                    <ArrowForwardOutlinedIcon
                        className="performance-arrow"
                        sx={{
                            fontSize: 18,
                            color: "text.secondary",
                            flexShrink: 0,
                            transition: "all 0.2s ease",
                        }}
                    />
                </Stack>
            </CardActionArea>
        </Card>
    );
}