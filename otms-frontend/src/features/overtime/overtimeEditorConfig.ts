export const OT_CONFIG = {
  DEFAULT_HOURS: 1,
  HOUR_OPTIONS: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  MAX_EMPLOYEES: 100,
  MAX_REASON_LENGTH: 500,
  REQUESTS_PATH: "/overtime/requests",
};

export const OT_API = {
  BASE: "/overtime",
  EMPLOYEES: "/employees/me",
  DETAIL: (id: number | string) => `/overtime/${id}`,
};
