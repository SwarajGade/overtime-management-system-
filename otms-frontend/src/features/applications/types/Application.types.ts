
import type { SvgIconComponent } from "@mui/icons-material";
import type { RoleType } from "../../../types/common.types";

export interface ApplicationConfig {
  name: string;
  description: string;
  icon: SvgIconComponent;
  path?: string;
  externalUrl?: string;
  roles: RoleType[];
  color: string;
  backgroundColor: string;
}
