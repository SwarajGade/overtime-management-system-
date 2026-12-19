import {
    Card,
    CardActionArea,
    CardContent,
    Stack,
    Typography,
} from "@mui/material";

import ArrowForwardOutlinedIcon from "@mui/icons-material/ArrowForwardOutlined";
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
                minHeight: 180,
                transition: "0.2s",
                "&:hover": {
                    borderColor: "primary.main",
                    boxShadow: 2,
                },
            }}
        >
            <CardActionArea
                component={Link}
                to={path}
                sx={{ height: "100%" }}
            >
                <CardContent>
                    <Stack spacing={2}>
                        <Stack
                            direction="row"
                            sx={{
                                alignItems: "center",
                                justifyContent: "space-between",
                            }}
                        >
                            <Icon
                                color="primary"
                                sx={{ fontSize: 42 }}
                            />

                            <ArrowForwardOutlinedIcon
                                color="action"
                                sx={{ fontSize: 20 }}
                            />
                        </Stack>

                        <Typography
                            variant="h6"
                            sx={{ fontWeight: 600 }}
                        >
                            {name}
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                        >
                            {description}
                        </Typography>
                    </Stack>
                </CardContent>
            </CardActionArea>
        </Card>
    );
}
