import {
    Card,
    CardActionArea,
    CardContent,
    Stack,
    Typography,
} from "@mui/material";

import ArrowForwardOutlinedIcon from "@mui/icons-material/ArrowForwardOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";

import { Link } from "react-router-dom";

import type { SvgIconComponent } from "@mui/icons-material";

interface VerificationProps {
    name: string;
    description: string;
    icon: SvgIconComponent;
    path: string;
}

export default function VerificationCard({
    name,
    description,
    icon: Icon,
    path,
}: VerificationProps) {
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
