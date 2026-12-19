import SupportAgentOutlinedIcon from
  "@mui/icons-material/SupportAgentOutlined";

import ConfirmationNumberOutlinedIcon from
  "@mui/icons-material/ConfirmationNumberOutlined";

const BASE_URL =
  import.meta.env.VITE_OSTICKET_BASE_URL;

export const osTicketOptions = [
  {
    id: "agent-login",
    permission: "OSTICKET_AGENT_LOGIN",
    name: "Agent Login",
    description:
      "Manage, respond to and resolve support tickets.",
    icon: SupportAgentOutlinedIcon,
    url: `${BASE_URL}/scp/login.php`
  },
  {
    id: "create-ticket",
    permission: "OSTICKET_CREATE_TICKET",
    name: "Create Ticket",
    description:
      "Submit a new support request.",
    icon: ConfirmationNumberOutlinedIcon,
    url: `${BASE_URL}/login.php`
  }
];
