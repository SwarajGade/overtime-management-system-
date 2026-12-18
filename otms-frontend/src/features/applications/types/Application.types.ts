
import type { SvgIconComponent } from "@mui/icons-material";

export interface ApplicationConfig {
  name: string;
  description: string;
  icon: SvgIconComponent;
  path?: string;
  externalUrl?: string;
  color: string;
  backgroundColor: string;
}
