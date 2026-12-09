/**
 * @info - Every TanStack Query key in the app, in one place.
 *
 * Keys are arrays from general to specific, so invalidating a prefix
 * (queryKeys.people.all) also invalidates everything under it. Add a key
 * here before using it; never write a key array inline in a component.
 */
export const queryKeys = {
  campuses: {
    all: ["campuses"] as const,
    public: () => [...queryKeys.campuses.all, "public"] as const,
  },
  people: {
    all: ["people"] as const,
  },
  platformRoles: {
    all: ["platform-roles"] as const,
  },
  memberships: {
    all: ["memberships"] as const,
  },
  departments: {
    all: ["departments"] as const,
  },
  joinApplications: {
    all: ["join-applications"] as const,
  },
  cohorts: {
    all: ["cohorts"] as const,
  },
  campusApplications: {
    all: ["campus-applications"] as const,
  },
  meetings: {
    all: ["meetings"] as const,
  },
  buildLogs: {
    all: ["build-logs"] as const,
  },
  submissions: {
    all: ["submissions"] as const,
  },
} as const;
