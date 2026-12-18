export const DEVICE_TYPES = [
    { label: "Climate", value: "Climate" },
    { label: "Fertigator", value: "Fertigator" },
    { label: "Weather Station", value: "WeatherStation" },
] as const;

export type DeviceType = typeof DEVICE_TYPES[number]["value"];

export interface DeviceSummary {
    id: number;
    name: string;
    deviceType: string;
    lastSeenAt: string | null;
    status: "Online" | "Offline" | "NeverConnected";
    macAddress?: string;
    isShared?: boolean;
    mqttIntervalSeconds?: number;
}

export interface CreateDevicePayload {
    deviceType: string;
    macAddress: string;
    name: string;
    farmId: number;
    zoneId?: number | null;
    blockId?: number | null;
    isShared?: boolean | null;
    mqttIntervalSeconds?: number | null;
}

export interface CreateDeviceResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: {
        id: number;
    } | null;
}

export interface UpdateDevicePayload {
    name: string;
    macAddress: string;
    isShared: boolean;
    mqttIntervalSeconds: number;
}

export interface MoveDevicePayload {
    farmId: number;
    zoneId: number | null;
    blockId: number | null;
}

export interface DeviceApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: null;
}

export interface DeviceAssignment {
    farmId: number;
    farmName: string;
    zoneId: number | null;
    zoneName: string | null;
    blockId: number | null;
    blockName: string | null;
}

export interface AdminDevice {
    id: number;
    name: string;
    deviceType: string;
    macAddress: string;
    assignment: DeviceAssignment;
    isShared: boolean;
    mqttIntervalSeconds: number;
    lastSeenAt: string | null;
    status: "Online" | "Offline" | "NeverConnected" | string;
}

export interface PagedDevices {
    items: AdminDevice[];
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
}

export interface PagedDevicesApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: PagedDevices | null;
}

export interface ServedArea {
    zoneId: number | null;
    zoneName: string | null;
    blockId: number | null;
    blockName: string | null;
}

export interface Sensor {
    id: number;
    name: string;
    sensorType: string;
    unit: string | null;
    value: number | null;
    busAddress?: number;
    channelIndex?: number;
    areas?: ServedArea[];
    calibrationSlots?: (number | null)[] | null;
    calibration?: { slots?: (number | null)[] | null } | (number | null)[] | null;
    isCalibrated?: boolean;
}

export interface AdminSensor extends Sensor {
    busAddress: number;
    channelIndex: number;
    areas: ServedArea[];
    calibration: (number | null)[] | null;
}

export interface AdminActuator {
    id: number;
    name: string;
    actuatorType: string;
    channelIndex: number;
    isRemoteEnabled: boolean;
    controlMode: string;
    override: { state: boolean; expiresAt: string | null } | null;
    value: number | null;
    areas: ServedArea[];
}

export interface AdminDeviceDetails {
    id: number;
    name: string;
    deviceType: string;
    macAddress: string;
    assignment: DeviceAssignment;
    isShared: boolean;
    mqttIntervalSeconds: number;
    lastSeenAt: string | null;
    status: "Online" | "Offline" | "NeverConnected" | string;
    sensors: AdminSensor[];
    actuators: AdminActuator[];
}

export interface AdminDeviceDetailsApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: AdminDeviceDetails | null;
}

export interface SensorType {
    sensorType: string;
    displayName: string;
    unit: string | null;
}

export interface SensorTypesApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: SensorType[] | null;
}

export type ActuatorControlMode = "Off" | "On" | "Auto" | "Schedule";

export interface ActuatorUserRef {
    id: number;
    name: string;
}

export interface ActuatorRuleSummary {
    id: number;
    name: string;
    targetState: boolean;
}

export interface ActuatorNextSchedule {
    id: number;
    name: string;
    runAt: string;
    durationSeconds: number;
}

export interface ActuatorOverride {
    state: boolean;
    expiresAt: string | null;
    setBy?: ActuatorUserRef | null;
}

export interface Actuator {
    id: number;
    name: string;
    actuatorType: string;
    isRemoteEnabled: boolean;
    controlMode: ActuatorControlMode | string;
    override: ActuatorOverride | null;
    modeChangedAt?: string | null;
    modeChangedBy?: ActuatorUserRef | null;
    rules?: ActuatorRuleSummary[];
    nextSchedule?: ActuatorNextSchedule | null;
    value: number | null;
    channelIndex?: number;
    areas?: ServedArea[];
}

export interface DeviceDetails {
    id: number;
    name: string;
    deviceType: string;
    assignment: DeviceAssignment;
    lastSeenAt: string | null;
    status: "Online" | "Offline" | "NeverConnected" | string;
    sensors: Sensor[];
    actuators: Actuator[];
    macAddress?: string;
    isShared?: boolean;
    mqttIntervalSeconds?: number;
}

export interface DeviceDetailsApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: DeviceDetails | null;
}

export interface ClimateDevice {
    id: number;
    name: string;
    status: "Online" | "Offline" | "NeverConnected" | string;
    lastSeenAt: string | null;
}

export interface ClimateMetric {
    sensorType: "AmbientTemperature" | "RelativeHumidity" | "Co2" | "LightIntensity" | string;
    displayName: string;
    unit: string | null;
    average: number | null;
    min: number | null;
    max: number | null;
    sensors: Sensor[];
}

export interface ClimateOverview {
    device: ClimateDevice;
    metrics: ClimateMetric[];
    actuators: Actuator[];
}

export interface ClimateOverviewApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: ClimateOverview | null;
}

export interface ClimateReadingsSensor {
    id: number;
    name: string;
    areas: ServedArea[];
}

export interface ClimateReadingsMetric {
    sensorType: "AmbientTemperature" | "RelativeHumidity" | "Co2" | "LightIntensity" | string;
    displayName: string;
    unit: string | null;
    average: SensorReadingPoint[];
    sensors: ClimateReadingsSensor[];
}

export interface ClimateReadings {
    resolution: string;
    metrics: ClimateReadingsMetric[];
}

export interface ClimateReadingsApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: ClimateReadings | null;
}

export interface SensorReadingPoint {
    time: string;
    avg: number | null;
    min: number | null;
    max: number | null;
}

export interface SensorReadings {
    resolution: "raw" | "10m" | "30m" | "1h" | "1d" | string;
    points: SensorReadingPoint[];
}

export interface SensorReadingsApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: SensorReadings | null;
}

export interface AddSensorPayload {
    sensorType: string;
    name: string;
    busAddress: number;
    channelIndex: number;
}

export interface AddSensorResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: {
        id: number;
    } | null;
}

export interface ActuatorType {
    actuatorType: string;
    displayName: string;
}

export interface ActuatorTypesApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: ActuatorType[] | null;
}

export interface AddActuatorPayload {
    actuatorType: string;
    name: string;
    channelIndex: number;
    isRemoteEnabled: boolean;
}

export interface AddActuatorResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: {
        id: number;
    } | null;
}

export interface UpdateActuatorPayload {
    name: string;
    channelIndex: number;
    isRemoteEnabled: boolean;
}

export interface ActuatorAreaInput {
    zoneId: number | null;
    blockId: number | null;
}

export interface UpdateActuatorAreasPayload {
    areas: ActuatorAreaInput[];
}

export interface SetActuatorModePayload {
    mode: ActuatorControlMode | string;
}

export interface SetActuatorModeResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: null;
}

export interface SetActuatorOverridePayload {
    state: boolean;
    expiresAt: string | null;
}

export interface SetActuatorOverrideResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: null;
}

export interface RuleCondition {
    id: number;
    sensorId: number | null;
    operator: string | null;
    threshold: number | null;
    actuatorId?: number | null;
    state?: string | null;
}

export interface RuleConditionInput {
    sensorId?: number | null;
    operator?: string | null;
    threshold?: number | null;
    actuatorId?: number | null;
    state?: string | null;
}

export interface ActuatorRule {
    id: number;
    name: string;
    matchType: "All" | "Any" | string;
    targetState: boolean;
    delaySeconds?: number;
    isEnabled: boolean;
    conditions: RuleCondition[];
}

export interface CreateActuatorRulePayload {
    name: string;
    matchType: "All" | "Any" | string;
    targetState: boolean;
    delaySeconds?: number;
    isEnabled: boolean;
    conditions: RuleConditionInput[];
}

export interface UpdateActuatorRulePayload {
    name: string;
    matchType: "All" | "Any" | string;
    targetState: boolean;
    delaySeconds?: number;
    isEnabled: boolean;
    conditions: RuleConditionInput[];
}

export interface RuleSensor {
    id: number;
    name: string;
    sensorType: string;
    unit: string | null;
    deviceId: number;
    deviceName: string;
    isOwnDevice: boolean;
}

export interface RuleActuator {
    id: number;
    name: string;
    actuatorType: string;
    deviceId: number;
    deviceName: string;
    isOwnDevice: boolean;
}

export interface RuleOptions {
    sensors: RuleSensor[];
    actuators: RuleActuator[];
}

export interface ActuatorRulesApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: ActuatorRule[] | null;
}

export interface ActuatorRuleApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: ActuatorRule | null;
}

export interface RuleSensorsApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: RuleSensor[] | null;
}

export interface RuleOptionsApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: RuleOptions | null;
}

export interface ActuatorSchedule {
    id: number;
    name: string;
    cronExpression: string;
    durationSeconds: number;
    isEnabled: boolean;
}

export interface CreateActuatorSchedulePayload {
    name: string;
    cronExpression: string;
    durationSeconds: number;
    isEnabled: boolean;
}

export interface UpdateActuatorSchedulePayload {
    name: string;
    cronExpression: string;
    durationSeconds: number;
    isEnabled: boolean;
}

export interface ActuatorSchedulesApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: ActuatorSchedule[] | null;
}

export interface ActuatorScheduleApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: ActuatorSchedule | null;
}

export interface ActuatorModePeriod {
    mode: string;
    from: string;
    to: string | null;
    setBy: string | null;
}

export interface RulePeriodCondition {
    sensorId: number;
    sensorName: string;
    deviceName: string;
    operator: string;
    threshold: number;
}

export interface ActuatorRulePeriod {
    ruleId: number;
    name: string;
    matchType: string;
    targetState: boolean;
    isEnabled: boolean;
    conditions: RulePeriodCondition[];
    from: string;
    to: string | null;
    createdAt: string;
    createdBy: string | null;
    updatedAt: string | null;
    updatedBy: string | null;
}

export interface ActuatorSchedulePeriod {
    scheduleId: number;
    name: string;
    cronExpression: string;
    durationSeconds: number;
    isEnabled: boolean;
    from: string;
    to: string | null;
    createdAt: string;
    createdBy: string | null;
    updatedAt: string | null;
    updatedBy: string | null;
}

export interface ActuatorOverrideEvent {
    at: string;
    kind: "Set" | "Removed" | "Expired" | string;
    by: string | null;
    state: boolean;
    expiresAt: string | null;
}

export interface ActuatorHistory {
    modes: ActuatorModePeriod[];
    rules: ActuatorRulePeriod[];
    schedules: ActuatorSchedulePeriod[];
    overrideEvents: ActuatorOverrideEvent[];
}

export interface ActuatorHistoryApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: ActuatorHistory | null;
}

export interface ActuatorStateEvent {
    time: string;
    status: number; // 1 = ON, 0 = OFF
    mode: string;
}

export interface ActuatorStateHistory {
    events: ActuatorStateEvent[];
}

export interface ActuatorStateHistoryApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: ActuatorStateHistory | null;
}

export interface UpdateSensorCalibrationPayload {
    slots: (number | null)[];
}

export interface UpdateSensorCalibrationApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: null;
}

export interface FertilizerTankSummary {
    id: number;
    name: string;
    fertilizerTypeId: number;
    fertilizerTypeName: string;
    fertilizerCategory: "Ec" | "Acid" | "Base" | string;
    capacityLitres: number;
}

export interface FertilizerTanksApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: FertilizerTankSummary[] | null;
}

export interface FertigationPart {
    id: number;
    name: string;
    deviceId: number;
    deviceName: string;
}

export interface FertilizerTank extends FertilizerTankSummary {
    drainLevelLitres: number | null;
    levelSensor: FertigationPart | null;
    outFlowSensor: FertigationPart | null;
    outputActuator: FertigationPart | null;
    circulationActuator: FertigationPart | null;
}

export interface AdminFertilizerTanksApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: FertilizerTank[] | null;
}

export interface FertilizerType {
    id: number;
    displayName: string;
    category: "Ec" | "Acid" | "Base" | string;
}

export interface FertilizerTypesApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: FertilizerType[] | null;
}

export interface AddFertilizerTankPayload {
    name: string;
    fertilizerTypeId: number;
    capacityLitres: number;
    drainLevelLitres: number | null;
    levelSensorId: number | null;
    outFlowSensorId: number | null;
    outputActuatorId: number | null;
    circulationActuatorId: number | null;
}

export interface AddFertilizerTankResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: { id: number } | null;
}

export type UpdateFertilizerTankPayload = AddFertilizerTankPayload;

export interface FertilizerTankActionApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: null;
}

export interface FertigationLevelSensor {
    id: number;
    value: number | null;
}

export interface FertigatorProcessTankSummary {
    id: number;
    type: "Freshwater" | "Mixing" | string;
    capacityLitres: number | null;
    levelSensor: FertigationLevelSensor | null;
}

export interface ProcessTanksApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: FertigatorProcessTankSummary[] | null;
}

export interface FertigationSensorPart {
    id: number;
    name: string;
    deviceId: number;
    deviceName: string;
    value: number | null;
}

export interface FertigationActuatorPart {
    id: number;
    name: string;
    deviceId: number;
    deviceName: string;
    value: number | null;
}

export interface FertigatorProcessTank {
    id: number;
    type: "Freshwater" | "Mixing" | string;
    capacityLitres: number | null;
    drainLevelLitres: number | null;
    levelSensor: FertigationSensorPart | null;
    inFlowSensor: FertigationSensorPart | null;
    outFlowSensor: FertigationSensorPart | null;
    inputActuator: FertigationActuatorPart | null;
    outputActuator: FertigationActuatorPart | null;
    circulationActuator: FertigationActuatorPart | null;
}

export interface AdminProcessTanksApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: FertigatorProcessTank[] | null;
}

export interface AddProcessTankPayload {
    type: "Freshwater" | "Mixing" | string;
    capacityLitres: number | null;
    drainLevelLitres: number | null;
    levelSensorId: number | null;
    inFlowSensorId: number | null;
    outFlowSensorId: number | null;
    inputActuatorId: number | null;
    outputActuatorId: number | null;
    circulationActuatorId: number | null;
}

export interface AddProcessTankResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: { id: number } | null;
}

export interface ScheduleRecipe {
    id: number;
    name: string;
}

export interface NextSchedule {
    id: number;
    name: string;
    runAt: string;
    recipe: ScheduleRecipe;
}

export interface FertigationCycleRef {
    id: number;
    name: string;
}

export interface FertigationRun {
    recipe: FertigationCycleRef | null;
    schedule: FertigationCycleRef | null;
    trigger: string;
    mode: string;
    state: string;
    startedAt: string;
}

export interface FertigatorFeedSummary {
    id: number;
    feedType: "Nft" | "Feed" | "Outlet" | string;
    capacityLitres: number | null;
    setLevelLitres: number | null;
    levelSensor: FertigationLevelSensor | null;
    area: ServedArea | null;
    nextSchedule: NextSchedule | null;
    run: FertigationRun | null;
}

export interface FeedsApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: FertigatorFeedSummary[] | null;
}

export interface FertigatorFeed {
    id: number;
    feedType: "Nft" | "Feed" | "Outlet" | string;
    capacityLitres: number | null;
    drainLevelLitres: number | null;
    setLevelLitres: number | null;
    levelSensor: FertigationSensorPart | null;
    inFlowSensor: FertigationSensorPart | null;
    outFlowSensor: FertigationSensorPart | null;
    inputActuator: FertigationActuatorPart | null;
    outputActuator: FertigationActuatorPart | null;
    circulationActuator: FertigationActuatorPart | null;
    area: ServedArea | null;
    nextSchedule: NextSchedule | null;
    run: FertigationRun | null;
}

export interface AdminFeedsApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: FertigatorFeed[] | null;
}

export interface FeedIrrigationActuator {
    id: number;
    name: string;
    deviceId: number;
    deviceName: string;
    actuatorType: string;
    channelIndex: number;
    isRemoteEnabled: boolean;
    controlMode: string;
    override: { state: boolean; expiresAt: string | null } | null;
    value: number | null;
    areas: ServedArea[];
}

export interface FeedIrrigation {
    id: number;
    feedId: number;
    actuator: FeedIrrigationActuator;
}

export interface FeedIrrigationsApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: FeedIrrigation[] | null;
}

export interface UpdateFeedIrrigationPayload {
    actuatorId: number;
}

export interface FeedIrrigationActionApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: null;
}

export type AddFeedIrrigationPayload = UpdateFeedIrrigationPayload;

export interface AddFeedIrrigationResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: { id: number } | null;
}

export interface AreaInput {
    zoneId: number | null;
    blockId: number | null;
}

export interface AddFeedPayload {
    feedType: "Nft" | "Feed" | "Outlet" | string;
    capacityLitres: number;
    drainLevelLitres: number | null;
    area: AreaInput;
    levelSensorId: number | null;
    inFlowSensorId: number | null;
    outFlowSensorId: number | null;
    inputActuatorId: number | null;
    outputActuatorId: number | null;
    circulationActuatorId: number | null;
}

export interface AddFeedResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: { id: number } | null;
}

export type UpdateFeedPayload = Omit<AddFeedPayload, "feedType">;

export interface FeedActionApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: null;
}

export type RecipeStepMode = "Ec" | "Rate" | "Ratio" | "Time" | "Ph";

export interface RecipeTank {
    id: number;
    name: string;
}

export interface RecipeStep {
    number: number;
    mode: RecipeStepMode | string;
    tank: RecipeTank | null;
    value: number | null;
    low: number | null;
    high: number | null;
}

export interface FertigationRecipe {
    id: number;
    name: string;
    finalEc: number | null;
    steps: RecipeStep[];
}

export interface RecipesApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: FertigationRecipe[] | null;
}

export interface RecipeStepInput {
    mode: RecipeStepMode | string;
    fertilizerTankId: number | null;
    value: number | null;
    low: number | null;
    high: number | null;
}

export interface RecipePayload {
    name: string;
    finalEc: number | null;
    steps: RecipeStepInput[];
}

export interface AddRecipeResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: { id: number } | null;
}

export interface RecipeActionApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: null;
}

export interface FertigationScheduleRecipe {
    id: number;
    name: string;
}

export interface FertigationSchedule {
    id: number;
    name: string;
    recipe: FertigationScheduleRecipe;
    cronExpression: string;
    fillLevelLitres: number;
    startWithDrain: boolean;
    isEnabled: boolean;
}

export interface FertigationSchedulesApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: FertigationSchedule[] | null;
}

export interface FertigationSchedulePayload {
    name: string;
    recipeId: number;
    cronExpression: string;
    fillLevelLitres: number;
    startWithDrain: boolean;
    isEnabled: boolean;
}

export interface AddFertigationScheduleResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: { id: number } | null;
}

export interface FertigationScheduleActionApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: null;
}

export interface UpdateFeedSetLevelPayload {
    setLevelLitres: number | null;
}

export interface FertigationCycleFeed {
    id: number;
    feedType: string | null;
    area: ServedArea | null;
    isDeleted: boolean;
}

export interface FertigationCycleRef {
    id: number;
    name: string;
}

export interface FertigationCycleValues {
    ec: number | null;
    ph: number | null;
    levelLitres: number | null;
}

export interface FertigationCycleUser {
    id: number;
    name: string;
}

export interface FertigationCycleSummary {
    id: number;
    recipe: FertigationCycleRef | null;
    schedule: FertigationCycleRef | null;
    trigger: "Schedule" | "App" | "Display" | string;
    startedBy: FertigationCycleUser | null;
    mode:
        | "Fertigate"
        | "FertigateWithDrain"
        | "Freshwater"
        | "FreshwaterWithDrain"
        | "Drain"
        | string;
    start: FertigationCycleValues;
    end: FertigationCycleValues;
    setLevelLitres: number | null;
    completed: boolean;
    stoppedReason: string | null;
}

export interface FertigatorTimelineIrrigation {
    actuatorId: number;
    actuatorName: string;
    deviceId: number;
    deviceName: string;
    isDeleted: boolean;
    areas: ServedArea[];
}

export interface FertigatorTimelineItem {
    type: "Cycle" | "Irrigation" | string;
    startedAt: string;
    endedAt: string | null;
    feed: FertigationCycleFeed;
    cycle: FertigationCycleSummary | null;
    irrigation: FertigatorTimelineIrrigation | null;
}

export interface PagedFertigatorTimeline {
    items: FertigatorTimelineItem[];
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
}

export interface FertigatorTimelineApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: PagedFertigatorTimeline | null;
}

export interface GetFertigatorTimelineParams {
    from: string;
    to: string;
    feedId?: number;
    page?: number;
    pageSize?: number;
}

export interface FertigationCycleSchedule {
    id: number;
    name: string;
    cronExpression: string;
    fillLevelLitres: number;
    startWithDrain: boolean;
}

export interface FertigationCycleDetails {
    id: number;
    feed: FertigationCycleFeed;
    recipe: FertigationRecipe | null;
    schedule: FertigationCycleSchedule | null;
    trigger: "Schedule" | "App" | "Display" | string;
    startedBy: FertigationCycleUser | null;
    mode: string;
    startedAt: string;
    endedAt: string;
    start: FertigationCycleValues;
    end: FertigationCycleValues;
    setLevelLitres: number | null;
    completed: boolean;
    stoppedReason: string | null;
}

export interface FertigationCycleDetailsApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: FertigationCycleDetails | null;
}

export interface FertigationCyclePoint {
    time: string;
    value: number | null;
}

export interface FertigationCycleSeries {
    role: "Ec" | "Ph" | "FeedLevel" | "MixLevel" | string;
    sensorId: number;
    unit: string | null;
    resolution: "raw" | "1m" | string;
    points: FertigationCyclePoint[];
}

export interface FertigationCycleReadingsApiResponse {
    errorCode: number;
    errorMessage: string | null;
    success: boolean;
    message: string | null;
    data: FertigationCycleSeries[] | null;
}








