import type {
    DeviceSummary,
    CreateDevicePayload,
    CreateDeviceResponse,
    UpdateDevicePayload,
    DeviceApiResponse,
    DeviceDetails,
    DeviceDetailsApiResponse,
    ClimateOverview,
    ClimateOverviewApiResponse,
    ClimateReadings,
    ClimateReadingsApiResponse,
    MoveDevicePayload,
    SensorType,
    SensorTypesApiResponse,
    SensorReadings,
    SensorReadingsApiResponse,
    AddSensorPayload,
    AddSensorResponse,
    ActuatorType,
    ActuatorTypesApiResponse,
    AddActuatorPayload,
    AddActuatorResponse,
    UpdateActuatorPayload,
    ActuatorAreaInput,
    ActuatorControlMode,
    SetActuatorModeResponse,
    SetActuatorOverridePayload,
    SetActuatorOverrideResponse,
    PagedDevices,
    PagedDevicesApiResponse,
    ActuatorRule,
    ActuatorRulesApiResponse,
    ActuatorRuleApiResponse,
    RuleSensor,
    RuleOptions,
    RuleOptionsApiResponse,
    CreateActuatorRulePayload,
    UpdateActuatorRulePayload,
    ActuatorSchedule,
    ActuatorSchedulesApiResponse,
    ActuatorScheduleApiResponse,
    CreateActuatorSchedulePayload,
    UpdateActuatorSchedulePayload,
    ActuatorHistory,
    ActuatorHistoryApiResponse,
    ActuatorStateHistory,
    ActuatorStateHistoryApiResponse,
    UpdateSensorCalibrationPayload,
    UpdateSensorCalibrationApiResponse,
    AdminDeviceDetails,
    AdminDeviceDetailsApiResponse,
    FertilizerTankSummary,
    FertilizerTanksApiResponse,
    FertilizerTank,
    AdminFertilizerTanksApiResponse,
    FertilizerType,
    FertilizerTypesApiResponse,
    AddFertilizerTankPayload,
    AddFertilizerTankResponse,
    UpdateFertilizerTankPayload,
    FertilizerTankActionApiResponse,
    FertigatorProcessTankSummary,
    ProcessTanksApiResponse,
    FertigatorProcessTank,
    AdminProcessTanksApiResponse,
    AddProcessTankPayload,
    AddProcessTankResponse,
    FertigatorFeedSummary,
    FeedsApiResponse,
    FertigatorFeed,
    AdminFeedsApiResponse,
    FeedIrrigation,
    FeedIrrigationsApiResponse,
    UpdateFeedIrrigationPayload,
    FeedIrrigationActionApiResponse,
    AddFeedIrrigationPayload,
    AddFeedIrrigationResponse,
    AddFeedPayload,
    AddFeedResponse,
    UpdateFeedPayload,
    FeedActionApiResponse,
    FertigationRecipe,
    RecipesApiResponse,
    RecipePayload,
    AddRecipeResponse,
    RecipeActionApiResponse,
    FertigationSchedule,
    FertigationSchedulesApiResponse,
    FertigationSchedulePayload,
    AddFertigationScheduleResponse,
    FertigationScheduleActionApiResponse,
    UpdateFeedSetLevelPayload,
    PagedFertigatorTimeline,
    FertigatorTimelineApiResponse,
    GetFertigatorTimelineParams,
    FertigationCycleDetails,
    FertigationCycleDetailsApiResponse,
    FertigationCycleSeries,
    FertigationCycleReadingsApiResponse,
} from "../types/device";

export async function getFarmDevices(
    farmId: number
): Promise<DeviceSummary[]> {
    const response = await fetch(
        `/api/farms/${farmId}/devices`,
        {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
            },
            cache: "no-store",
        }
    );

    const result = await response.json().catch(() => ({
        success: false,
        errorMessage: "Failed to fetch farm devices",
        data: [],
    }));

    if (!response.ok || !result.success) {
        throw new Error(
            result.errorMessage || "Unable to retrieve devices"
        );
    }

    return result.data || [];
}

export async function createDevice(
    payload: CreateDevicePayload
): Promise<CreateDeviceResponse> {
    const response = await fetch("/api/admin/devices", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });

    const result: CreateDeviceResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to create device",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 4011) {
            throw new Error("A device with this MAC address already exists.");
        }
        if (result.errorCode === 4012) {
            throw new Error("A device with this name already exists.");
        }
        if (result.errorCode === 3200) {
            throw new Error("Farm not found.");
        }
        if (result.errorCode === 3201) {
            throw new Error("Selected zone is not part of this farm.");
        }
        if (result.errorCode === 3202) {
            throw new Error("Selected block is not part of this zone.");
        }
        throw new Error(result.errorMessage || "Unable to create device");
    }

    return result;
}

export async function updateDevice(
    deviceId: number,
    payload: UpdateDevicePayload
): Promise<void> {
    const response = await fetch(`/api/admin/devices/${deviceId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: DeviceApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to update device",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 1000) throw new Error("Validation failed. Please check all fields.");
        if (result.errorCode === 3300) throw new Error("Device not found.");
        if (result.errorCode === 4011) throw new Error("A device with this MAC address already exists.");
        if (result.errorCode === 4012) throw new Error("A device with this name already exists.");
        if (result.errorCode === 4030) throw new Error("Cannot disable sharing — another device's auto rule uses this device's sensors.");
        throw new Error(result.errorMessage || "Unable to update device");
    }
}

export async function moveDevice(
    deviceId: number,
    payload: MoveDevicePayload
): Promise<void> {
    const response = await fetch(`/api/admin/devices/${deviceId}/location`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: DeviceApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to move device",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 1000) throw new Error("Validation failed. Please verify the destination placement.");
        if (result.errorCode === 3200) throw new Error("Destination farm not found.");
        if (result.errorCode === 3201) throw new Error("Selected zone is not part of the destination farm.");
        if (result.errorCode === 3202) throw new Error("Selected block is not part of the selected zone.");
        if (result.errorCode === 3300) throw new Error("Device not found.");
        if (result.errorCode === 4030) throw new Error("Cannot move to another farm: shared sensors are in use by auto rules or using other shared sensors.");
        if (result.errorCode === 4037) throw new Error("Cannot move to another farm: sensors or actuators are in use by a fertilizer tank, process tank, or feed.");
        throw new Error(result.errorMessage || "Unable to move device");
    }
}

export async function deleteDevice(deviceId: number): Promise<void> {
    const response = await fetch(`/api/admin/devices/${deviceId}`, {
        method: "DELETE",
    });

    const result: DeviceApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to delete device",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3300) throw new Error("Device not found.");
        if (result.errorCode === 4030) throw new Error("Cannot delete — another device's auto rule uses this device's sensors.");
        throw new Error(result.errorMessage || "Unable to delete device");
    }
}

export async function renameDevice(deviceId: number, name: string): Promise<void> {
    const response = await fetch(`/api/devices/${deviceId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
    });

    const result: DeviceApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to rename device",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 4012) {
            throw new Error("A device with this name already exists on this farm.");
        }
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. You need Device Manage permission or an Admin role to rename this device.");
        }
        if (result.errorCode === 1000) {
            throw new Error("Validation failed. Device name must be between 1 and 64 characters.");
        }
        throw new Error(result.errorMessage || "Unable to rename device");
    }
}

export async function getDeviceClimate(deviceId: number): Promise<ClimateOverview> {
    const response = await fetch(`/api/devices/${deviceId}/climate`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
        cache: "no-store",
    });

    const result: ClimateOverviewApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch climate overview",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 4076) {
            throw new Error("Climate overview is only available for Climate devices.");
        }
        throw new Error(result.errorMessage || "Failed to load climate overview");
    }

    return result.data;
}

export async function getDeviceClimateReadings(
    deviceId: number,
    from: string,
    to: string,
    sensorType?: string
): Promise<ClimateReadings> {
    const params = new URLSearchParams({ from, to });
    if (sensorType) {
        params.set("sensorType", sensorType);
    }

    const response = await fetch(
        `/api/devices/${deviceId}/climate/readings?${params.toString()}`,
        {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
            },
            cache: "no-store",
        }
    );

    const result: ClimateReadingsApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch climate readings",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 4076) {
            throw new Error("Climate readings are only available for Climate devices.");
        }
        throw new Error(result.errorMessage || "Failed to load climate readings");
    }

    return result.data;
}

export async function getDeviceById(deviceId: number): Promise<DeviceDetails> {
    const response = await fetch(`/api/devices/${deviceId}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
        cache: "no-store",
    });

    const result: DeviceDetailsApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch device details",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. You don't have permission to view this device.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve device details");
    }

    return result.data;
}

export async function getSensorTypes(sensorType?: string): Promise<SensorType[]> {
    const url = sensorType
        ? `/api/sensors/types?sensorType=${encodeURIComponent(sensorType)}`
        : "/api/sensors/types";
    const response = await fetch(url, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
        cache: "no-store",
    });

    const result: SensorTypesApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch sensor types",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        throw new Error(result.errorMessage || "Unable to retrieve sensor types");
    }

    return result.data;
}

export async function renameSensor(sensorId: number, name: string): Promise<void> {
    const response = await fetch(`/api/sensors/${sensorId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
    });

    const result = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to rename sensor",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3301) {
            throw new Error("Sensor not found.");
        }
        if (result.errorCode === 4019) {
            throw new Error("A sensor with this name already exists on this device.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Device Manage permission or Admin role required.");
        }
        throw new Error(result.errorMessage || "Unable to rename sensor");
    }
}

export async function getSensorReadings(
    sensorId: number,
    from: string,
    to: string
): Promise<SensorReadings> {
    const params = new URLSearchParams({ from, to });
    const response = await fetch(`/api/sensors/${sensorId}/readings?${params.toString()}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
        cache: "no-store",
    });

    const result: SensorReadingsApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch sensor readings",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 1000) {
            throw new Error("Invalid time range or parameters for sensor readings.");
        }
        if (result.errorCode === 3301) {
            throw new Error("Sensor not found.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. You don't have permission to view readings for this sensor.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve sensor readings");
    }

    return result.data;
}

export async function addSensor(
    deviceId: number,
    payload: AddSensorPayload
): Promise<{ id: number }> {
    const response = await fetch(`/api/admin/devices/${deviceId}/sensors`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: AddSensorResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to add sensor",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 1000) {
            throw new Error("Validation failed. Please verify the sensor parameters.");
        }
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 4015) {
            throw new Error("A sensor with this bus address and channel index already exists on this device.");
        }
        if (result.errorCode === 4017) {
            throw new Error("Cannot add sensor: Maximum limit of 40 sensors per device reached.");
        }
        if (result.errorCode === 4019) {
            throw new Error("A sensor with this name already exists on this device.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Only Admin or SuperAdmin can add sensors.");
        }
        throw new Error(result.errorMessage || "Unable to add sensor");
    }

    return result.data;
}

export async function deleteSensor(sensorId: number): Promise<void> {
    const response = await fetch(`/api/admin/sensors/${sensorId}`, {
        method: "DELETE",
    });

    const result = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to delete sensor",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3301) {
            throw new Error("Sensor not found.");
        }
        if (result.errorCode === 4027) {
            throw new Error(
                "Cannot delete sensor: It is currently used by auto rules. Change or delete those rules first."
            );
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Only Admin or SuperAdmin can delete sensors.");
        }
        throw new Error(result.errorMessage || "Unable to delete sensor");
    }
}

export async function getActuatorTypes(actuatorType?: string): Promise<ActuatorType[]> {
    const url = actuatorType
        ? `/api/actuators/types?actuatorType=${encodeURIComponent(actuatorType)}`
        : "/api/actuators/types";
    const response = await fetch(url, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
        cache: "no-store",
    });

    const result: ActuatorTypesApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch actuator types",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        throw new Error(result.errorMessage || "Unable to retrieve actuator types");
    }

    return result.data;
}

export async function addActuator(
    deviceId: number,
    payload: AddActuatorPayload
): Promise<{ id: number }> {
    const response = await fetch(`/api/admin/devices/${deviceId}/actuators`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: AddActuatorResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to add actuator",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 1000) {
            throw new Error("Validation failed. Please verify the actuator parameters.");
        }
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 4016) {
            throw new Error("An actuator with this channel index already exists on this device.");
        }
        if (result.errorCode === 4018) {
            throw new Error("Cannot add actuator: Maximum limit of 20 actuators per device reached.");
        }
        if (result.errorCode === 4020) {
            throw new Error("An actuator with this name already exists on this device.");
        }
        if (result.errorCode === 4032) {
            throw new Error("Cannot add actuator: Weather stations cannot have actuators.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Only Admin or SuperAdmin can add actuators.");
        }
        throw new Error(result.errorMessage || "Unable to add actuator");
    }

    return result.data;
}

export async function renameActuator(actuatorId: number, name: string): Promise<void> {
    const response = await fetch(`/api/actuators/${actuatorId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
    });

    const result = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to rename actuator",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3302) {
            throw new Error("Actuator not found.");
        }
        if (result.errorCode === 4020) {
            throw new Error("An actuator with this name already exists on this device.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Device Manage permission or Admin role required.");
        }
        throw new Error(result.errorMessage || "Unable to rename actuator");
    }
}

export async function updateActuator(
    actuatorId: number,
    payload: UpdateActuatorPayload
): Promise<void> {
    const response = await fetch(`/api/admin/actuators/${actuatorId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to update actuator",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3302) {
            throw new Error("Actuator not found.");
        }
        if (result.errorCode === 4016) {
            throw new Error("An actuator with this channel index already exists on this device.");
        }
        if (result.errorCode === 4020) {
            throw new Error("An actuator with this name already exists on this device.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Only Admin or SuperAdmin can update actuators.");
        }
        throw new Error(result.errorMessage || "Unable to update actuator");
    }
}

export async function updateActuatorAreas(
    actuatorId: number,
    areas: ActuatorAreaInput[]
): Promise<void> {
    const response = await fetch(`/api/admin/actuators/${actuatorId}/locations`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ areas }),
    });

    const result = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to update actuator areas",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3302) {
            throw new Error("Actuator not found.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Only Admin or SuperAdmin can update actuator locations.");
        }
        throw new Error(result.errorMessage || "Unable to update actuator areas");
    }
}

export async function deleteActuator(actuatorId: number): Promise<void> {
    const response = await fetch(`/api/admin/actuators/${actuatorId}`, {
        method: "DELETE",
    });

    const result = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to delete actuator",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3302) {
            throw new Error("Actuator not found.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Only Admin or SuperAdmin can delete actuators.");
        }
        throw new Error(result.errorMessage || "Unable to delete actuator");
    }
}

export async function setActuatorMode(
    actuatorId: number,
    mode: ActuatorControlMode | string
): Promise<void> {
    const response = await fetch(`/api/actuators/${actuatorId}/mode`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
    });

    const result: SetActuatorModeResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to set actuator mode",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 4023) {
            throw new Error("Cannot change mode: Remote control is disabled for this actuator.");
        }
        if (result.errorCode === 3302) {
            throw new Error("Actuator not found.");
        }
        if (result.errorCode === 1000) {
            throw new Error("Validation failed. Mode must be Off, On, Auto, or Schedule.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Device Manage permission or an Admin role is required.");
        }
        throw new Error(result.errorMessage || "Unable to set actuator mode");
    }
}

export async function setActuatorOverride(
    actuatorId: number,
    payload: SetActuatorOverridePayload
): Promise<void> {
    const response = await fetch(`/api/actuators/${actuatorId}/override`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: SetActuatorOverrideResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to set actuator override",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 4033) {
            throw new Error(
                "Overrides require manual mode ('On' or 'Off'). Change mode to On or Off first."
            );
        }
        if (result.errorCode === 4023) {
            throw new Error("Cannot set override: Remote control is disabled for this actuator.");
        }
        if (result.errorCode === 3302) {
            throw new Error("Actuator not found.");
        }
        if (result.errorCode === 1000) {
            throw new Error(
                "Validation failed. Expiration must be in the future and at most 7 days ahead."
            );
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Device Manage permission or an Admin role is required.");
        }
        throw new Error(result.errorMessage || "Unable to set actuator override");
    }
}

export async function deleteActuatorOverride(actuatorId: number): Promise<void> {
    const response = await fetch(`/api/actuators/${actuatorId}/override`, {
        method: "DELETE",
    });

    const result = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to clear actuator override",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 4023) {
            throw new Error("Cannot clear override: Remote control is disabled for this actuator.");
        }
        if (result.errorCode === 3302) {
            throw new Error("Actuator not found.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Device Manage permission or an Admin role is required.");
        }
        throw new Error(result.errorMessage || "Unable to clear actuator override");
    }
}

/** @deprecated Use deleteActuatorOverride instead */
export async function clearActuatorOverride(
    actuatorId: number,
    _currentMode?: ActuatorControlMode | string
): Promise<void> {
    return deleteActuatorOverride(actuatorId);
}

export async function getAllDevices(params: {
    page?: number;
    pageSize?: number;
    search?: string;
    farmId?: number;
    deviceType?: string;
} = {}): Promise<PagedDevices> {
    const query = new URLSearchParams();
    if (params.page) query.set("page", String(params.page));
    if (params.pageSize) query.set("pageSize", String(params.pageSize));
    if (params.search && params.search.trim()) {
        query.set("search", params.search.trim().slice(0, 100));
    }
    if (params.farmId && params.farmId > 0) {
        query.set("farmId", String(params.farmId));
    }
    if (params.deviceType && params.deviceType.trim()) {
        query.set("deviceType", params.deviceType.trim());
    }

    const qs = query.toString();
    const url = qs ? `/api/admin/devices?${qs}` : "/api/admin/devices";

    const response = await fetch(url, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
        cache: "no-store",
    });

    const result: PagedDevicesApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch all devices",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Only Admin or SuperAdmin can view all devices.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve all devices");
    }

    return result.data;
}

export async function getActuatorRules(actuatorId: number): Promise<ActuatorRule[]> {
    const response = await fetch(`/api/actuators/${actuatorId}/rules`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
    });

    const result: ActuatorRulesApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch actuator rules",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3302) {
            throw new Error("Actuator not found.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Device View permission required.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve actuator rules");
    }

    return result.data;
}

export async function getRuleOptions(actuatorId: number): Promise<RuleOptions> {
    const response = await fetch(`/api/actuators/${actuatorId}/rule-options`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
    });

    const result: RuleOptionsApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch rule options",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3302) {
            throw new Error("Actuator not found.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve rule options");
    }

    return result.data;
}

export async function getRuleSensors(actuatorId: number): Promise<RuleSensor[]> {
    const options = await getRuleOptions(actuatorId);
    return options.sensors;
}

export async function createActuatorRule(
    actuatorId: number,
    payload: CreateActuatorRulePayload
): Promise<ActuatorRule> {
    const response = await fetch(`/api/actuators/${actuatorId}/rules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: ActuatorRuleApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to create actuator rule",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 4025) {
            throw new Error("A rule with this name already exists for this actuator.");
        }
        if (result.errorCode === 4028) {
            throw new Error("Rule limit reached: maximum 10 rules per actuator.");
        }
        if (result.errorCode === 4024) {
            throw new Error("Selected sensor cannot be used for this rule.");
        }
        if (result.errorCode === 4071) {
            throw new Error("A rule cannot watch its own actuator.");
        }
        if (result.errorCode === 4070) {
            throw new Error("Selected actuator cannot be watched for this rule.");
        }
        if (result.errorCode === 3302) {
            throw new Error("Actuator not found.");
        }
        if (result.errorCode === 1000) {
            throw new Error(result.errorMessage || "Validation failed. Please verify rule name and conditions.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Device Manage permission required.");
        }
        throw new Error(result.errorMessage || "Unable to create actuator rule");
    }

    return result.data;
}

export async function updateActuatorRule(
    actuatorId: number,
    ruleId: number,
    payload: UpdateActuatorRulePayload
): Promise<ActuatorRule> {
    const response = await fetch(`/api/actuators/${actuatorId}/rules/${ruleId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: ActuatorRuleApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to update actuator rule",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 4025) {
            throw new Error("A rule with this name already exists for this actuator.");
        }
        if (result.errorCode === 3303) {
            throw new Error("Rule not found.");
        }
        if (result.errorCode === 4024) {
            throw new Error("Selected sensor cannot be used for this rule.");
        }
        if (result.errorCode === 4071) {
            throw new Error("A rule cannot watch its own actuator.");
        }
        if (result.errorCode === 4070) {
            throw new Error("Selected actuator cannot be watched for this rule.");
        }
        if (result.errorCode === 3302) {
            throw new Error("Actuator not found.");
        }
        if (result.errorCode === 1000) {
            throw new Error(result.errorMessage || "Validation failed. Please verify rule name and conditions.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Device Manage permission required.");
        }
        throw new Error(result.errorMessage || "Unable to update actuator rule");
    }

    return result.data;
}

export async function deleteActuatorRule(
    actuatorId: number,
    ruleId: number
): Promise<void> {
    const response = await fetch(`/api/actuators/${actuatorId}/rules/${ruleId}`, {
        method: "DELETE",
    });

    const result = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to delete actuator rule",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3303) {
            throw new Error("Rule not found.");
        }
        if (result.errorCode === 3302) {
            throw new Error("Actuator not found.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Device Manage permission required.");
        }
        throw new Error(result.errorMessage || "Unable to delete actuator rule");
    }
}

export async function getActuatorSchedules(actuatorId: number): Promise<ActuatorSchedule[]> {
    const response = await fetch(`/api/actuators/${actuatorId}/schedules`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
    });

    const result: ActuatorSchedulesApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch actuator schedules",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3302) {
            throw new Error("Actuator not found.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Device View permission required.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve actuator schedules");
    }

    return result.data;
}

export async function createActuatorSchedule(
    actuatorId: number,
    payload: CreateActuatorSchedulePayload
): Promise<ActuatorSchedule> {
    const response = await fetch(`/api/actuators/${actuatorId}/schedules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: ActuatorScheduleApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to create actuator schedule",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 4026) {
            throw new Error("A schedule with this name already exists for this actuator.");
        }
        if (result.errorCode === 4029) {
            throw new Error("Schedule limit reached: maximum 10 schedules per actuator.");
        }
        if (result.errorCode === 3302) {
            throw new Error("Actuator not found.");
        }
        if (result.errorCode === 1000) {
            throw new Error(result.errorMessage || "Validation failed. Please verify schedule name and cron expression.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Device Manage permission required.");
        }
        throw new Error(result.errorMessage || "Unable to create actuator schedule");
    }

    return result.data;
}

export async function updateActuatorSchedule(
    actuatorId: number,
    scheduleId: number,
    payload: UpdateActuatorSchedulePayload
): Promise<ActuatorSchedule> {
    const response = await fetch(`/api/actuators/${actuatorId}/schedules/${scheduleId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: ActuatorScheduleApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to update actuator schedule",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 4026) {
            throw new Error("A schedule with this name already exists for this actuator.");
        }
        if (result.errorCode === 3304) {
            throw new Error("Schedule not found.");
        }
        if (result.errorCode === 3302) {
            throw new Error("Actuator not found.");
        }
        if (result.errorCode === 1000) {
            throw new Error(result.errorMessage || "Validation failed. Please verify schedule name and cron expression.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Device Manage permission required.");
        }
        throw new Error(result.errorMessage || "Unable to update actuator schedule");
    }

    return result.data;
}

export async function deleteActuatorSchedule(
    actuatorId: number,
    scheduleId: number
): Promise<void> {
    const response = await fetch(`/api/actuators/${actuatorId}/schedules/${scheduleId}`, {
        method: "DELETE",
    });

    const result = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to delete actuator schedule",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3304) {
            throw new Error("Schedule not found.");
        }
        if (result.errorCode === 3302) {
            throw new Error("Actuator not found.");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Device Manage permission required.");
        }
        throw new Error(result.errorMessage || "Unable to delete actuator schedule");
    }
}

export async function getActuatorHistory(
    actuatorId: number,
    from: string,
    to: string
): Promise<ActuatorHistory> {
    const query = new URLSearchParams({ From: from, To: to });
    const response = await fetch(`/api/actuators/${actuatorId}/history?${query.toString()}`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
    });

    const result: ActuatorHistoryApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch actuator history",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3302) {
            throw new Error("Actuator not found.");
        }
        if (result.errorCode === 1000) {
            throw new Error(result.errorMessage || "Validation failed: please check date range (max 92 days).");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Device View permission required.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve actuator history");
    }

    return result.data;
}

export async function getActuatorStateHistory(
    actuatorId: number,
    from: string,
    to: string
): Promise<ActuatorStateHistory> {
    const query = new URLSearchParams({ from, to });
    const response = await fetch(`/api/actuators/${actuatorId}/state-history?${query.toString()}`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
    });

    const result: ActuatorStateHistoryApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch actuator state history",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3302) {
            throw new Error("Actuator not found.");
        }
        if (result.errorCode === 1000) {
            throw new Error(result.errorMessage || "Validation failed: please check datetime range (max 184 days).");
        }
        if (result.errorCode === 2002) {
            throw new Error("Forbidden. Device View permission required.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve actuator state history");
    }

    return result.data;
}

export async function updateSensorCalibration(
    sensorId: number,
    payload: UpdateSensorCalibrationPayload
): Promise<void> {
    const response = await fetch(`/api/admin/sensors/${sensorId}/calibration`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: UpdateSensorCalibrationApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to update sensor calibration",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3301) {
            throw new Error("Sensor not found.");
        }
        if (result.errorCode === 1000) {
            throw new Error(
                result.errorMessage || "Invalid calibration slot value. Check range and decimal places."
            );
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Admin or SuperAdmin role required.");
        }
        throw new Error(result.errorMessage || "Unable to update sensor calibration");
    }
}

export async function getAdminDeviceSetup(
    deviceId: number
): Promise<AdminDeviceDetails> {
    const response = await fetch(`/api/admin/devices/${deviceId}`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
    });

    const result: AdminDeviceDetailsApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch device setup",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Admin or SuperAdmin role required.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve device setup");
    }

    return result.data;
}

export async function getDeviceFertilizerTanks(
    deviceId: number
): Promise<FertilizerTankSummary[]> {
    const response = await fetch(`/api/devices/${deviceId}/fertilizer-tanks`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
    });

    const result: FertilizerTanksApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch fertilizer tanks",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 4034) {
            throw new Error("Fertilizer tanks are only available for Fertigator devices.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Device View permission required.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve fertilizer tanks");
    }

    return result.data;
}

export async function getAdminDeviceFertilizerTanks(
    deviceId: number
): Promise<FertilizerTank[]> {
    const response = await fetch(
        `/api/admin/devices/${deviceId}/fertilizer-tanks`,
        {
            method: "GET",
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
        }
    );

    const result: AdminFertilizerTanksApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch admin fertilizer tanks",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 4034) {
            throw new Error("Fertilizer tanks are only available for Fertigator devices.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Admin or SuperAdmin role required.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve fertilizer tanks");
    }

    return result.data;
}

export async function getFertilizerTypes(): Promise<FertilizerType[]> {
    const response = await fetch("/api/admin/fertilizer-types", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
    });

    const result: FertilizerTypesApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch fertilizer types",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Admin or SuperAdmin role required.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve fertilizer types");
    }

    return result.data;
}

export async function addFertilizerTank(
    deviceId: number,
    payload: AddFertilizerTankPayload
): Promise<{ id: number }> {
    const response = await fetch(
        `/api/admin/devices/${deviceId}/fertilizer-tanks`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        }
    );

    const result: AddFertilizerTankResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to create fertilizer tank",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 4034) {
            throw new Error("Only a fertigator device can have fertilizer tanks.");
        }
        if (result.errorCode === 4036) {
            throw new Error("A fertilizer tank with this name already exists on this device.");
        }
        if (result.errorCode === 3305) {
            throw new Error("Selected fertilizer type was not found.");
        }
        if (result.errorCode === 3301) {
            throw new Error("Selected sensor was not found.");
        }
        if (result.errorCode === 3302) {
            throw new Error("Selected actuator was not found.");
        }
        if (result.errorCode === 4035) {
            throw new Error("Selected sensor or actuator must belong to a device on the same farm.");
        }
        if (result.errorCode === 1000) {
            throw new Error(result.errorMessage || "Validation failed. Please check tank details.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Admin or SuperAdmin role required.");
        }
        throw new Error(result.errorMessage || "Unable to create fertilizer tank");
    }

    return result.data;
}

export async function updateFertilizerTank(
    tankId: number,
    payload: UpdateFertilizerTankPayload
): Promise<void> {
    const response = await fetch(`/api/admin/fertilizer-tanks/${tankId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: FertilizerTankActionApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to update fertilizer tank",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3306) {
            throw new Error("Fertilizer tank not found.");
        }
        if (result.errorCode === 4049) {
            throw new Error("Fertilizer type cannot be changed once the tank is created.");
        }
        if (result.errorCode === 4036) {
            throw new Error("A fertilizer tank with this name already exists on this device.");
        }
        if (result.errorCode === 3301) {
            throw new Error("Selected sensor was not found.");
        }
        if (result.errorCode === 3302) {
            throw new Error("Selected actuator was not found.");
        }
        if (result.errorCode === 4035) {
            throw new Error("Selected sensor or actuator must belong to a device on the same farm.");
        }
        if (result.errorCode === 1000) {
            throw new Error(result.errorMessage || "Validation failed. Please check tank details.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Admin or SuperAdmin role required.");
        }
        throw new Error(result.errorMessage || "Unable to update fertilizer tank");
    }
}

export async function deleteFertilizerTank(tankId: number): Promise<void> {
    const response = await fetch(`/api/admin/fertilizer-tanks/${tankId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
    });

    const result: FertilizerTankActionApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to delete fertilizer tank",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3306) {
            throw new Error("Fertilizer tank not found.");
        }
        if (result.errorCode === 4048) {
            throw new Error(
                result.errorMessage ||
                    "Cannot delete this tank because it is currently used by one or more recipes."
            );
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Admin or SuperAdmin role required.");
        }
        throw new Error(result.errorMessage || "Unable to delete fertilizer tank");
    }
}

export async function getDeviceProcessTanks(
    deviceId: number
): Promise<FertigatorProcessTankSummary[]> {
    const response = await fetch(`/api/devices/${deviceId}/process-tanks`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
    });

    const result: ProcessTanksApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch process tanks",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 4058) {
            throw new Error("Process tanks are only available for Fertigator devices.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Device View permission required.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve process tanks");
    }

    return result.data;
}

export async function getAdminDeviceProcessTanks(
    deviceId: number
): Promise<FertigatorProcessTank[]> {
    const response = await fetch(`/api/admin/devices/${deviceId}/process-tanks`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
    });

    const result: AdminProcessTanksApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch admin process tanks",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 4058) {
            throw new Error("Process tanks are only available for Fertigator devices.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Admin or SuperAdmin role required.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve process tanks");
    }

    return result.data;
}

export async function addProcessTank(
    deviceId: number,
    payload: AddProcessTankPayload
): Promise<{ id: number }> {
    const response = await fetch(
        `/api/admin/devices/${deviceId}/process-tanks`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        }
    );

    const result: AddProcessTankResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to create process tank",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 4058) {
            throw new Error("Only a fertigator device can have process tanks.");
        }
        if (result.errorCode === 4059) {
            throw new Error(`A ${payload.type} tank already exists on this fertigator.`);
        }
        if (result.errorCode === 3301) {
            throw new Error("Selected sensor was not found.");
        }
        if (result.errorCode === 3302) {
            throw new Error("Selected actuator was not found.");
        }
        if (result.errorCode === 4035) {
            throw new Error("Selected sensor or actuator must belong to a device on the same farm.");
        }
        if (result.errorCode === 1000) {
            throw new Error(result.errorMessage || "Validation failed. Please check process tank details.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Admin or SuperAdmin role required.");
        }
        throw new Error(result.errorMessage || "Unable to create process tank");
    }

    return result.data;
}

export async function getDeviceFeeds(
    deviceId: number
): Promise<FertigatorFeedSummary[]> {
    const response = await fetch(`/api/devices/${deviceId}/feeds`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
    });

    const result: FeedsApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch feeds",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 4038) {
            throw new Error("Feeds are only available for Fertigator devices.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Device View permission required.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve feeds");
    }

    return result.data;
}

export async function getAdminDeviceFeeds(
    deviceId: number
): Promise<FertigatorFeed[]> {
    const response = await fetch(`/api/admin/devices/${deviceId}/feeds`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
    });

    const result: AdminFeedsApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch admin feeds",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 4038) {
            throw new Error("Feeds are only available for Fertigator devices.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Admin or SuperAdmin role required.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve feeds");
    }

    return result.data;
}

export async function getFeedIrrigations(
    deviceId: number
): Promise<FeedIrrigation[]> {
    const response = await fetch(
        `/api/devices/${deviceId}/feed-irrigations`,
        {
            method: "GET",
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
        }
    );

    const result: FeedIrrigationsApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch feed irrigations",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 4038) {
            throw new Error("Feed irrigations are only available for Fertigator devices.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. You do not have permission to view feed irrigations.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve feed irrigations");
    }

    return result.data;
}

export async function getAdminFeedIrrigations(
    deviceId: number
): Promise<FeedIrrigation[]> {
    return getFeedIrrigations(deviceId);
}

export async function updateFeedIrrigation(
    irrigationId: number,
    payload: UpdateFeedIrrigationPayload
): Promise<void> {
    const response = await fetch(`/api/admin/feed-irrigations/${irrigationId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: FeedIrrigationActionApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to update feed irrigation",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3312) {
            throw new Error("Feed irrigation not found.");
        }
        if (result.errorCode === 3302) {
            throw new Error("Selected actuator was not found.");
        }
        if (result.errorCode === 4035) {
            throw new Error("Selected actuator must belong to a device on the same farm.");
        }
        if (result.errorCode === 4060 || result.errorCode === 4061) {
            throw new Error(result.errorMessage || "This actuator cannot be used for this feed irrigation.");
        }
        if (result.errorCode === 1000) {
            throw new Error(result.errorMessage || "Validation failed. Please check the actuator selection.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Admin or SuperAdmin role required.");
        }
        throw new Error(result.errorMessage || "Unable to update feed irrigation");
    }
}

export async function addFeedIrrigation(
    feedId: number,
    payload: AddFeedIrrigationPayload
): Promise<{ id: number }> {
    const response = await fetch(`/api/admin/feeds/${feedId}/irrigations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: AddFeedIrrigationResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to add feed irrigation",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3307) {
            throw new Error("Feed not found.");
        }
        if (result.errorCode === 3302) {
            throw new Error("Selected actuator was not found.");
        }
        if (result.errorCode === 4035) {
            throw new Error("Selected actuator must belong to a device on the same farm.");
        }
        if (result.errorCode === 4060) {
            throw new Error("This actuator is already used as an irrigation on a feed.");
        }
        if (result.errorCode === 4061) {
            throw new Error(
                result.errorMessage ||
                    "The actuator's served areas must match or fall within the feed's area."
            );
        }
        if (result.errorCode === 4062) {
            throw new Error("Feed irrigation limit reached (maximum 8 irrigations per feed).");
        }
        if (result.errorCode === 1000) {
            throw new Error(result.errorMessage || "Actuator is required.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Admin or SuperAdmin role required.");
        }
        throw new Error(result.errorMessage || "Unable to add feed irrigation");
    }

    return result.data;
}

export async function deleteFeedIrrigation(irrigationId: number): Promise<void> {
    const response = await fetch(`/api/admin/feed-irrigations/${irrigationId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
    });

    const result: FeedIrrigationActionApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to delete feed irrigation",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3312) {
            throw new Error("Feed irrigation not found.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Admin or SuperAdmin role required.");
        }
        throw new Error(result.errorMessage || "Unable to delete feed irrigation");
    }
}

export async function addFeed(
    deviceId: number,
    payload: AddFeedPayload
): Promise<{ id: number }> {
    const response = await fetch(`/api/admin/devices/${deviceId}/feeds`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: AddFeedResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to create feed",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 4038) {
            throw new Error("Only a fertigator device can have feeds.");
        }
        if (result.errorCode === 3201) {
            throw new Error("Selected zone was not found on this farm.");
        }
        if (result.errorCode === 3202) {
            throw new Error("Selected block was not found in this zone.");
        }
        if (result.errorCode === 4031) {
            throw new Error("Selected area is outside this device's placement.");
        }
        if (result.errorCode === 3301) {
            throw new Error("Selected sensor was not found.");
        }
        if (result.errorCode === 3302) {
            throw new Error("Selected actuator was not found.");
        }
        if (result.errorCode === 4035) {
            throw new Error("Selected sensor or actuator must belong to a device on the same farm.");
        }
        if (result.errorCode === 4040) {
            throw new Error("Feed limit reached: maximum 6 feeds per fertigator.");
        }
        if (result.errorCode === 1000) {
            throw new Error(result.errorMessage || "Validation failed. Please check feed details.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Admin or SuperAdmin role required.");
        }
        throw new Error(result.errorMessage || "Unable to create feed");
    }

    return result.data;
}

export async function updateFeed(
    feedId: number,
    payload: UpdateFeedPayload
): Promise<void> {
    const response = await fetch(`/api/admin/feeds/${feedId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: FeedActionApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to update feed",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3307) {
            throw new Error("Feed not found.");
        }
        if (result.errorCode === 3201) {
            throw new Error("Selected zone was not found on this farm.");
        }
        if (result.errorCode === 3202) {
            throw new Error("Selected block was not found in this zone.");
        }
        if (result.errorCode === 4031) {
            throw new Error("Selected area is outside this device's placement.");
        }
        if (result.errorCode === 3301) {
            throw new Error("Selected sensor was not found.");
        }
        if (result.errorCode === 3302) {
            throw new Error("Selected actuator was not found.");
        }
        if (result.errorCode === 4035) {
            throw new Error("Selected sensor or actuator must belong to a device on the same farm.");
        }
        if (
            result.errorCode === 4056 ||
            result.errorCode === 4067 ||
            result.errorCode === 4063
        ) {
            throw new Error(
                result.errorMessage ||
                    "Feed range or area conflicts with existing schedules, set level, or irrigations."
            );
        }
        if (result.errorCode === 1000) {
            throw new Error(result.errorMessage || "Validation failed. Please check feed details.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Admin or SuperAdmin role required.");
        }
        throw new Error(result.errorMessage || "Unable to update feed");
    }
}

export async function deleteFeed(feedId: number): Promise<void> {
    const response = await fetch(`/api/admin/feeds/${feedId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
    });

    const result: FeedActionApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to delete feed",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3307) {
            throw new Error("Feed not found.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Admin or SuperAdmin role required.");
        }
        throw new Error(result.errorMessage || "Unable to delete feed");
    }
}

export async function getDeviceRecipes(
    deviceId: number
): Promise<FertigationRecipe[]> {
    const response = await fetch(`/api/devices/${deviceId}/recipes`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
    });

    const result: RecipesApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch recipes",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 4042) {
            throw new Error("Recipes are only available for Fertigator devices.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Device View permission required.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve recipes");
    }

    return result.data;
}

export async function addRecipe(
    deviceId: number,
    payload: RecipePayload
): Promise<{ id: number }> {
    const response = await fetch(`/api/devices/${deviceId}/recipes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: AddRecipeResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to add recipe",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 4042) {
            throw new Error("Recipes are only available for Fertigator devices.");
        }
        if (result.errorCode === 4043) {
            throw new Error(
                result.errorMessage || "A recipe with this name already exists on this fertigator."
            );
        }
        if (result.errorCode === 3306) {
            throw new Error(result.errorMessage || "Selected fertilizer tank was not found.");
        }
        if (result.errorCode === 4044) {
            throw new Error(result.errorMessage || "Selected fertilizer tank belongs to another device.");
        }
        if (result.errorCode === 4045) {
            throw new Error(result.errorMessage || "Selected fertilizer tank is not an EC tank.");
        }
        if (result.errorCode === 4046) {
            throw new Error(
                result.errorMessage || "A pH step requires an Acid or Base tank on this fertigator."
            );
        }
        if (result.errorCode === 4047) {
            throw new Error(
                result.errorMessage || "Maximum of 8 recipes per fertigator reached."
            );
        }
        if (result.errorCode === 1000) {
            throw new Error(result.errorMessage || "Validation failed. Please check recipe details.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Device Manage permission or Admin role required.");
        }
        throw new Error(result.errorMessage || "Unable to add recipe");
    }

    return result.data;
}

export async function updateRecipe(
    recipeId: number,
    payload: RecipePayload
): Promise<void> {
    const response = await fetch(`/api/recipes/${recipeId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: RecipeActionApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to update recipe",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3308) {
            throw new Error("Recipe not found.");
        }
        if (result.errorCode === 4043) {
            throw new Error(
                result.errorMessage || "A recipe with this name already exists on this fertigator."
            );
        }
        if (result.errorCode === 3306) {
            throw new Error(result.errorMessage || "Selected fertilizer tank was not found.");
        }
        if (result.errorCode === 4044) {
            throw new Error(result.errorMessage || "Selected fertilizer tank belongs to another device.");
        }
        if (result.errorCode === 4045) {
            throw new Error(result.errorMessage || "Selected fertilizer tank is not an EC tank.");
        }
        if (result.errorCode === 4046) {
            throw new Error(
                result.errorMessage || "A pH step requires an Acid or Base tank on this fertigator."
            );
        }
        if (result.errorCode === 1000) {
            throw new Error(result.errorMessage || "Validation failed. Please check recipe details.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Device Manage permission or Admin role required.");
        }
        throw new Error(result.errorMessage || "Unable to update recipe");
    }
}

export async function deleteRecipe(recipeId: number): Promise<void> {
    const response = await fetch(`/api/recipes/${recipeId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
    });

    const result: RecipeActionApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to delete recipe",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3308) {
            throw new Error("Recipe not found.");
        }
        if (result.errorCode === 4057) {
            throw new Error(
                result.errorMessage ||
                    "Recipe is currently used by fertigation schedules. Change or delete them first."
            );
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Device Manage permission or Admin role required.");
        }
        throw new Error(result.errorMessage || "Unable to delete recipe");
    }
}

export async function getFertigationSchedules(
    feedId: number
): Promise<FertigationSchedule[]> {
    const response = await fetch(`/api/feeds/${feedId}/schedules`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
    });

    const result: FertigationSchedulesApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch fertigation schedules",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3307) {
            throw new Error("Feed not found.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Device View permission required.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve fertigation schedules");
    }

    return result.data;
}

function mapFertigationScheduleMutationError(
    errorCode: number,
    errorMessage: string | null,
    status: number,
    fallback: string
): Error {
    if (errorCode === 3307) {
        return new Error("Feed not found.");
    }
    if (errorCode === 3309) {
        return new Error("Fertigation schedule not found.");
    }
    if (errorCode === 3308) {
        return new Error("Selected recipe was not found.");
    }
    if (errorCode === 4051) {
        return new Error("Selected recipe does not belong to this fertigator.");
    }
    if (errorCode === 4052) {
        return new Error(
            errorMessage || "This feed has no capacity set. Please set a capacity on the feed first."
        );
    }
    if (errorCode === 4053) {
        return new Error(
            errorMessage || "Fill level is out of the feed's valid range."
        );
    }
    if (errorCode === 4054) {
        return new Error(
            errorMessage || "A schedule with this name already exists on this feed."
        );
    }
    if (errorCode === 4055) {
        return new Error(
            errorMessage || "Maximum of 8 schedules per feed reached."
        );
    }
    if (errorCode === 1000) {
        return new Error(errorMessage || "Validation failed. Please check schedule details.");
    }
    if (errorCode === 2002 || status === 403) {
        return new Error("Forbidden. Device Manage permission or Admin role required.");
    }
    return new Error(errorMessage || fallback);
}

export async function addFertigationSchedule(
    feedId: number,
    payload: FertigationSchedulePayload
): Promise<{ id: number }> {
    const response = await fetch(`/api/feeds/${feedId}/schedules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: AddFertigationScheduleResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to add fertigation schedule",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        throw mapFertigationScheduleMutationError(
            result.errorCode,
            result.errorMessage,
            response.status,
            "Unable to add fertigation schedule"
        );
    }

    return result.data;
}

export async function updateFertigationSchedule(
    scheduleId: number,
    payload: FertigationSchedulePayload
): Promise<void> {
    const response = await fetch(`/api/feed-schedules/${scheduleId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: FertigationScheduleActionApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to update fertigation schedule",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        throw mapFertigationScheduleMutationError(
            result.errorCode,
            result.errorMessage,
            response.status,
            "Unable to update fertigation schedule"
        );
    }
}

export async function deleteFertigationSchedule(scheduleId: number): Promise<void> {
    const response = await fetch(`/api/feed-schedules/${scheduleId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
    });

    const result: FertigationScheduleActionApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to delete fertigation schedule",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3309) {
            throw new Error("Fertigation schedule not found.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Device Manage permission or Admin role required.");
        }
        throw new Error(result.errorMessage || "Unable to delete fertigation schedule");
    }
}

export async function updateFeedSetLevel(
    feedId: number,
    payload: UpdateFeedSetLevelPayload
): Promise<void> {
    const response = await fetch(`/api/feeds/${feedId}/set-level`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const result: FeedActionApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to update feed set level",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3307) {
            throw new Error("Feed not found.");
        }
        if (result.errorCode === 4066) {
            throw new Error(
                result.errorMessage || "Outlets do not support a set level."
            );
        }
        if (result.errorCode === 4053) {
            throw new Error(
                result.errorMessage || "Set level is out of the feed's valid range."
            );
        }
        if (result.errorCode === 1000) {
            throw new Error(
                result.errorMessage || "Validation failed. Set level must be a whole number."
            );
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Device Manage permission or Admin role required.");
        }
        throw new Error(result.errorMessage || "Unable to update feed set level");
    }
}

export async function getFertigatorTimeline(
    deviceId: number,
    params: GetFertigatorTimelineParams
): Promise<PagedFertigatorTimeline> {
    const query = new URLSearchParams();
    query.set("from", params.from);
    query.set("to", params.to);
    if (params.feedId !== undefined) query.set("feedId", String(params.feedId));
    if (params.page !== undefined) query.set("page", String(params.page));
    if (params.pageSize !== undefined) query.set("pageSize", String(params.pageSize));

    const response = await fetch(
        `/api/devices/${deviceId}/history?${query.toString()}`,
        {
            method: "GET",
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
        }
    );

    const result: FertigatorTimelineApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch fertigator timeline",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 1000) {
            throw new Error(
                result.errorMessage || "Invalid date range or filter parameters."
            );
        }
        if (result.errorCode === 3300) {
            throw new Error("Device not found.");
        }
        if (result.errorCode === 4038) {
            throw new Error("Timeline is only available for Fertigator devices.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Device View permission required.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve fertigator timeline");
    }

    return result.data;
}

export async function getFertigationCycleById(
    deviceId: number,
    cycleId: number
): Promise<FertigationCycleDetails> {
    const response = await fetch(
        `/api/devices/${deviceId}/fertigation-cycles/${cycleId}`,
        {
            method: "GET",
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
        }
    );

    const result: FertigationCycleDetailsApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch fertigation cycle details",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success || !result.data) {
        if (result.errorCode === 3311 || response.status === 404) {
            throw new Error("Fertigation cycle not found.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Device View permission required.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve fertigation cycle");
    }

    return result.data;
}

export async function getFertigationCycleReadings(
    deviceId: number,
    cycleId: number
): Promise<FertigationCycleSeries[] | null> {
    const response = await fetch(
        `/api/devices/${deviceId}/fertigation-cycles/${cycleId}/readings`,
        {
            method: "GET",
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
        }
    );

    const result: FertigationCycleReadingsApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Failed to fetch fertigation cycle readings",
        success: false,
        message: null,
        data: null,
    }));

    if (!response.ok || !result.success) {
        if (result.errorCode === 3311 || response.status === 404) {
            throw new Error("Fertigation cycle not found.");
        }
        if (result.errorCode === 2002 || response.status === 403) {
            throw new Error("Forbidden. Device View permission required.");
        }
        throw new Error(result.errorMessage || "Unable to retrieve fertigation cycle readings");
    }

    return result.data;
}





