export const queryKeys = {
  farms: {
    all: ["farms"] as const,
    list: () => [...queryKeys.farms.all, "list"] as const,
    adminList: (params: {
      page: number;
      pageSize: number;
      search: string;
    }) => [...queryKeys.farms.all, "admin-list", params] as const,
    detail: (farmId: number | null) =>
      [...queryKeys.farms.all, "detail", farmId] as const,
    members: (farmId: number | null) =>
      [...queryKeys.farms.all, "members", farmId] as const,
    zones: (farmId: number | null) =>
      [...queryKeys.farms.all, "zones", farmId] as const,
  },
  devices: {
    all: ["devices"] as const,
    adminList: (params: {
      page: number;
      pageSize: number;
      search: string;
      farmId: number | undefined;
      deviceType: string;
    }) => [...queryKeys.devices.all, "admin-list", params] as const,
    byFarm: (farmId: number | null) =>
      [...queryKeys.devices.all, "by-farm", farmId] as const,
    detail: (deviceId: number | null, isAdmin: boolean) =>
      [...queryKeys.devices.all, "detail", deviceId, { isAdmin }] as const,
    climate: (deviceId: number | null) =>
      [...queryKeys.devices.all, "climate", deviceId] as const,
    climateReadings: (
      deviceId: number | null,
      params: { from: string; to: string; sensorType?: string }
    ) => [...queryKeys.devices.all, "climate-readings", deviceId, params] as const,
    sensorTypes: (sensorType?: string) =>
      [...queryKeys.devices.all, "sensor-types", sensorType ?? "all"] as const,
    actuatorTypes: (actuatorType?: string) =>
      [...queryKeys.devices.all, "actuator-types", actuatorType ?? "all"] as const,
    fertilizerTanks: (deviceId: number | null, isAdmin: boolean) =>
      [...queryKeys.devices.all, "fertilizer-tanks", deviceId, { isAdmin }] as const,
    processTanks: (deviceId: number | null, isAdmin: boolean) =>
      [...queryKeys.devices.all, "process-tanks", deviceId, { isAdmin }] as const,
    feeds: (deviceId: number | null, isAdmin: boolean) =>
      [...queryKeys.devices.all, "feeds", deviceId, { isAdmin }] as const,
    feedIrrigations: (deviceId: number | null, isAdmin: boolean) =>
      [...queryKeys.devices.all, "feed-irrigations", deviceId, { isAdmin }] as const,
    recipes: (deviceId: number | null) =>
      [...queryKeys.devices.all, "recipes", deviceId] as const,
    fertigationSchedules: (feedIds: number[]) =>
      [...queryKeys.devices.all, "fertigation-schedules", feedIds] as const,
    fertigationCycles: (
      deviceId: number | null,
      params: {
        from: string;
        to: string;
        feedId?: number;
        page?: number;
        pageSize?: number;
      }
    ) => [...queryKeys.devices.all, "fertigation-cycles", deviceId, params] as const,
    fertigationCycleDetail: (
      deviceId: number | null,
      cycleId: number | null
    ) => [...queryKeys.devices.all, "fertigation-cycle-detail", deviceId, cycleId] as const,
  },
  users: {
    all: ["users"] as const,
    adminList: (params: {
      page: number;
      pageSize: number;
      search: string;
      role: string;
      isActive: boolean | undefined;
      isEmailVerified: boolean | undefined;
    }) => [...queryKeys.users.all, "admin-list", params] as const,
  },
};
