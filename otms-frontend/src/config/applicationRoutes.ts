import { navigationItems } from "./navigation";

/**
 * Master routes are automatically derived from
 * the centralized navigation configuration.
 *
 * Additional routes without sidebar navigation
 * can be registered separately.
 */
export const MASTER_ROUTES = [
  ...navigationItems
    .filter((item) => item.section === "master")
    .map((item) => item.path),

  "/profile",
];

/**
 * Normalizes the pathname by removing trailing slashes.
 */
export function normalizePath(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

/**
 * Checks whether a pathname matches a route
 * or one of its nested routes.
 */
export function matchesRoute(
  pathname: string,
  route: string,
): boolean {
  const path = normalizePath(pathname);
  const target = normalizePath(route);

  // Root route must match exactly.
  if (target === "/") {
    return path === "/";
  }

  return path === target || path.startsWith(`${target}/`);
}

/**
 * Determines whether the current route belongs
 * to the SANGHI Master module.
 */
export function isMasterRoute(pathname: string): boolean {
  return MASTER_ROUTES.some((route) =>
    matchesRoute(pathname, route),
  );
}

/**
 * Determines whether the current route belongs
 * to the application launcher or Master module.
 */
export function isApplicationRoute(pathname: string): boolean {
  return (
    normalizePath(pathname) === "/" ||
    isMasterRoute(pathname)
  );
}