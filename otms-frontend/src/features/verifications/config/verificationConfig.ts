
import PriceCheckOutlinedIcon from "@mui/icons-material/PriceCheckOutlined";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";

export const verificationOptions = [

    {
        id: "sales",
        permission: "SALE_VERIFICATION_VIEW",
        name: "Sales",
        description: "Review sales reports.",
        icon: PriceCheckOutlinedIcon,
        path: "/verifications/sales"
    },
    {
        id: "attendence",
        permission: "ATTENDANCE_VERIFICATION_VIEW",
        name: "Attendence Verification",
        description: "Review attendence verification.",
        icon: AssessmentOutlinedIcon,
        path: "/verifications/attendence"
    },
    {
        id: "wastage",
        permission: "WASTAGE_VERIFICATION_VIEW",
        name: "Wastage verifications",
        description: "Review wastage verifications reports.",
        icon: AssessmentOutlinedIcon,
        path: "/verifications/wastage"
    }
];