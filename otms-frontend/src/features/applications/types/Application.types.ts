import type { ApplicationIcon } from "../config/applications";

export interface ApplicationConfig {
  name: string;
  description: string;
  icon: ApplicationIcon;
  path?: string;
  externalUrl?: string;
  color: string;
  backgroundColor: string;
  exclusiveLabel?: string;
}