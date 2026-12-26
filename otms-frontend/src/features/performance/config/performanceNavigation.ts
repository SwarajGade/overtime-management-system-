import { performanceOptions } from "./performanceConfig";

/**
 * Performance Reports sidebar navigation.
 *
 * Derived from the centralized performance configuration
 * to maintain consistent routes, labels and permissions.
 */
export const performanceNavigationItems =
  performanceOptions.map((option) => ({
    label: option.name,
    path: option.path,
    icon: option.icon,
    permission: option.permission,
  }));
