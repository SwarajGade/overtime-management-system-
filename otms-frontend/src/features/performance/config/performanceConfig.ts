import SupportAgentOutlinedIcon from
  "@mui/icons-material/SupportAgentOutlined";

import ConfirmationNumberOutlinedIcon from
  "@mui/icons-material/ConfirmationNumberOutlined";

const BASE_URL =
  import.meta.env.VITE_OSTICKET_BASE_URL;

export const performanceOptions = [
  {
    id: "costing",
    name: "costing",
    description:
      "Manage, respond to and resolve support tickets.",
    icon: SupportAgentOutlinedIcon,
    url: `${BASE_URL}/scp/login.php`
  },
  {
    id: "employee performance ",
    name: "employee performance ",
    description:
      "Submit a new support request.",
    icon: ConfirmationNumberOutlinedIcon,
    url: `${BASE_URL}/login.php`
  }
];