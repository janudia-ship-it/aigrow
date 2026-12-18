"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
    Cpu,
    ArrowLeft,
    Clock,
    Wifi,
    WifiOff,
    HelpCircle,
    Activity,
    MapPin,
    ToggleLeft,
    ToggleRight,
    Sliders,
    AlertCircle,
    RefreshCw,
    Pencil,
    ArrowRightLeft,
    Trash2,
    Tag,
    ChevronDown,
    ChevronUp,
    Info,
    MoreVertical,
    Plus,
    Droplets,
    FlaskConical,
    Gauge,
    History,
} from "lucide-react";
import { useDeviceById } from "@/features/devices/hooks/use-device-by-id";
import { useFertilizerTanks } from "@/features/devices/hooks/use-fertilizer-tanks";
import { useProcessTanks } from "@/features/devices/hooks/use-process-tanks";
import { useFeeds } from "@/features/devices/hooks/use-feeds";
import { useFeedIrrigations } from "@/features/devices/hooks/use-feed-irrigations";
import { useRecipes } from "@/features/devices/hooks/use-recipes";
import { useFertigationSchedules } from "@/features/devices/hooks/use-fertigation-schedules";
import { updateFertigationSchedule } from "@/features/devices/services/device-service";
import { formatFertigationCronHuman } from "@/features/devices/utils/fertigation-cron";
import { useSensorTypes } from "@/features/devices/hooks/use-sensor-types";
import { useActuatorTypes } from "@/features/devices/hooks/use-actuator-types";
import EditDeviceModal from "./edit-device-modal";
import MoveDeviceModal from "./move-device-modal";
import DeleteDeviceModal from "./delete-device-modal";
import RenameDeviceModal from "./rename-device-modal";
import RenameSensorModal from "./rename-sensor-modal";
import AddSensorModal from "./add-sensor-modal";
import AddActuatorModal from "./add-actuator-modal";
import AddFertilizerTankModal from "./add-fertilizer-tank-modal";
import UpdateFertilizerTankModal from "./update-fertilizer-tank-modal";
import DeleteFertilizerTankModal from "./delete-fertilizer-tank-modal";
import AddProcessTankModal from "./add-process-tank-modal";
import UpdateFeedIrrigationModal from "./update-feed-irrigation-modal";
import AddFeedIrrigationModal from "./add-feed-irrigation-modal";
import DeleteFeedIrrigationModal from "./delete-feed-irrigation-modal";
import AddFeedModal from "./add-feed-modal";
import UpdateFeedModal from "./update-feed-modal";
import DeleteFeedModal from "./delete-feed-modal";
import UpdateFeedSetLevelModal from "./update-feed-set-level-modal";
import RecipeFormModal from "./recipe-form-modal";
import DeleteRecipeModal from "./delete-recipe-modal";
import FertigationScheduleFormModal from "./fertigation-schedule-form-modal";
import { Skeleton } from "@/components/ui/skeleton";
import DeleteFertigationScheduleModal from "./delete-fertigation-schedule-modal";
import DeviceBreadcrumb from "./device-breadcrumb";
import { useDevicesBasePath } from "../hooks/use-devices-base-path";
import DeleteSensorModal from "./delete-sensor-modal";
import UpdateSensorAreaModal from "./update-sensor-area-modal";
import UpdateSensorCalibrationModal from "./update-sensor-calibration-modal";
import SensorCard from "./sensor-card";
import ActuatorCard from "./actuator-card";
import RenameActuatorModal from "./rename-actuator-modal";
import UpdateActuatorModal from "./update-actuator-modal";
import UpdateActuatorAreaModal from "./update-actuator-area-modal";
import DeleteActuatorModal from "./delete-actuator-modal";
import SetActuatorModeModal from "./set-actuator-mode-modal";
import SetActuatorOverrideModal from "./set-actuator-override-modal";
import { canUpdateDevice, canRenameSensor, canRenameActuator } from "@/features/farms/utils/permissions";
import { useFarmMembers } from "@/features/farms/hooks/use-farm-members";
import { useDeviceClimate } from "../hooks/use-device-climate";
import ClimateNowCard from "./climate-now-card";
import ClimateHistoryCard from "./climate-history-card";
import LiveReadingsCard from "./live-readings-card";
import FertigatorOverviewSummary from "./fertigator-overview-summary";
import FertigationCyclesView from "./fertigation-cycles-view";
import { useLiveDevice } from "../hooks/use-live-device";
import type { DeviceLive } from "../types/live.types";
import type { UserProfile } from "@/features/auth/types/auth.types";
import type { DeviceDetails, AdminDeviceDetails, ClimateOverview, Sensor, Actuator, FertilizerTank, ServedArea, FeedIrrigation, FertigatorFeed, FertigatorFeedSummary, FertigationRecipe, FertigationSchedule } from "../types/device";

function formatFeedAreaTitle(area: ServedArea | null): string {
    if (!area) return "Area not set";
    if (!area.zoneName && !area.blockName) return "Whole Farm";
    if (area.zoneName && area.blockName) return `${area.zoneName} › ${area.blockName}`;
    return area.zoneName || area.blockName || "Whole Farm";
}

const statusConfig: Record<
    string,
    { icon: typeof Wifi; label: string; className: string }
> = {
    Online: {
        icon: Wifi,
        label: "Online",
        className: "bg-[#D7E8DF] text-[#1E5440] dark:bg-[#1C3A32] dark:text-[#6EE7B7]",
    },
    Offline: {
        icon: WifiOff,
        label: "Offline",
        className: "bg-[#FDE2E2] text-[#991B1B] dark:bg-[#3D1414] dark:text-[#FCA5A5]",
    },
    NeverConnected: {
        icon: HelpCircle,
        label: "Never Connected",
        className: "bg-[#E2E8F0] text-[#475569] dark:bg-[#2D3748] dark:text-[#CBD5E1]",
    },
};

interface DeviceDetailViewProps {
    deviceId: number;
    currentUser?: UserProfile | null;
}

export default function DeviceDetailView({
    deviceId,
    currentUser,
}: DeviceDetailViewProps) {
    const router = useRouter();
    const devicesBase = useDevicesBasePath();
    const baseDevicePath = `${devicesBase}/${deviceId}`;
    const [user, setUser] = useState<UserProfile | null>(currentUser ?? null);
    const [activeTab, setActiveTab] = useState<"overview" | "fertigation" | "sensors" | "actuators" | "history">("overview");
    const [nowMs, setNowMs] = useState<number | null>(null);

    useEffect(() => {
        const update = () => setNowMs(Date.now());
        const id = setTimeout(update, 0);
        const interval = setInterval(update, 30_000);
        return () => {
            clearTimeout(id);
            clearInterval(interval);
        };
    }, []);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isMoveModalOpen, setIsMoveModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isRenameModalOpen, setIsRenameModalOpen] = useState(false);
    const [isAddSensorOpen, setIsAddSensorOpen] = useState(false);
    const [isAddActuatorOpen, setIsAddActuatorOpen] = useState(false);
    const [isAddTankOpen, setIsAddTankOpen] = useState(false);
    const [updatingTank, setUpdatingTank] = useState<FertilizerTank | null>(null);
    const [deletingTank, setDeletingTank] = useState<FertilizerTank | null>(null);
    const [tankMenuId, setTankMenuId] = useState<number | null>(null);
    const [isAddProcessTankOpen, setIsAddProcessTankOpen] = useState(false);
    const [editingIrrigation, setEditingIrrigation] = useState<FeedIrrigation | null>(null);
    const [deletingIrrigation, setDeletingIrrigation] = useState<FeedIrrigation | null>(null);
    const [irrigationMenuId, setIrrigationMenuId] = useState<number | null>(null);
    const [addingIrrigationFeed, setAddingIrrigationFeed] = useState<{ id: number; label: string } | null>(null);
    const [isAddFeedOpen, setIsAddFeedOpen] = useState(false);
    const [updatingFeed, setUpdatingFeed] = useState<FertigatorFeed | null>(null);
    const [deletingFeed, setDeletingFeed] = useState<FertigatorFeedSummary | null>(null);
    const [setLevelFeed, setSetLevelFeed] = useState<(FertigatorFeedSummary | FertigatorFeed) | null>(null);
    const [feedMenuId, setFeedMenuId] = useState<number | null>(null);
    const [collapsedIrrigations, setCollapsedIrrigations] = useState<Record<number, boolean>>({});
    const [isAddRecipeOpen, setIsAddRecipeOpen] = useState(false);
    const [updatingRecipe, setUpdatingRecipe] = useState<FertigationRecipe | null>(null);
    const [deletingRecipe, setDeletingRecipe] = useState<FertigationRecipe | null>(null);
    const [recipeMenuId, setRecipeMenuId] = useState<number | null>(null);
    const [collapsedSchedules, setCollapsedSchedules] = useState<Record<number, boolean>>({});
    const [addingScheduleFeed, setAddingScheduleFeed] = useState<(FertigatorFeedSummary | FertigatorFeed) | null>(null);
    const [updatingSchedule, setUpdatingSchedule] = useState<{
        feed: FertigatorFeedSummary | FertigatorFeed;
        schedule: FertigationSchedule;
    } | null>(null);
    const [deletingSchedule, setDeletingSchedule] = useState<{
        feedId: number;
        schedule: FertigationSchedule;
    } | null>(null);
    const [scheduleMenuId, setScheduleMenuId] = useState<number | null>(null);
    const [togglingScheduleId, setTogglingScheduleId] = useState<number | null>(null);
    const [renamingSensor, setRenamingSensor] = useState<Sensor | null>(null);
    const [deletingSensor, setDeletingSensor] = useState<Sensor | null>(null);
    const [areaSensor, setAreaSensor] = useState<Sensor | null>(null);
    const [calibrationSensor, setCalibrationSensor] = useState<Sensor | null>(null);
    const [calibrationStatusMap, setCalibrationStatusMap] = useState<Record<number, boolean>>({});
    const [renamingActuator, setRenamingActuator] = useState<Actuator | null>(null);
    const [updatingActuator, setUpdatingActuator] = useState<Actuator | null>(null);
    const [areaActuator, setAreaActuator] = useState<Actuator | null>(null);
    const [deletingActuator, setDeletingActuator] = useState<Actuator | null>(null);
    const [modeActuator, setModeActuator] = useState<Actuator | null>(null);
    const [overrideActuator, setOverrideActuator] = useState<Actuator | null>(null);
    const [showAllSensorTypes, setShowAllSensorTypes] = useState(false);
    const [showAllActuatorTypes, setShowAllActuatorTypes] = useState(false);
    const [cardMenuOpen, setCardMenuOpen] = useState(false);
    const cardMenuRef = useRef<HTMLDivElement>(null);

    // Close dropdown when clicking outside
    useEffect(() => {
        if (!cardMenuOpen) return;
        function handleClick(e: MouseEvent) {
            if (cardMenuRef.current && !cardMenuRef.current.contains(e.target as Node)) {
                setCardMenuOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [cardMenuOpen]);

    const { sensorTypes, getSensorType } = useSensorTypes();
    const { actuatorTypes, getActuatorType } = useActuatorTypes();

    // Fetch user from session if not provided by server component
    useEffect(() => {
        if (!user || !user.role) {
            fetch("/api/auth/session")
                .then((res) => (res.ok ? res.json() : null))
                .then((data) => {
                    if (data?.user) setUser(data.user);
                })
                .catch(() => { });
        }
    }, [user]);

    const queryClient = useQueryClient();
    const isAuthorizedAdmin = canUpdateDevice(user);
    const { device, loading, error, refetch } = useDeviceById(
        deviceId,
        isAuthorizedAdmin
    );

    const handleDeviceLive = useCallback(
        (payload: DeviceLive) => {
            queryClient.setQueryData<DeviceDetails | AdminDeviceDetails | null>(
                queryKeys.devices.detail(deviceId, isAuthorizedAdmin),
                (prev) => {
                    if (!prev) return prev;
                    const sensorValueMap = new Map<number, number | null>(
                        payload.sensors.map((s) => [s.id, s.value])
                    );
                    const actuatorValueMap = new Map<number, number | null>(
                        payload.actuators.map((a) => [a.id, a.value])
                    );
                    const updatedSensors = prev.sensors.map((sensor) =>
                        sensorValueMap.has(sensor.id)
                            ? { ...sensor, value: sensorValueMap.get(sensor.id) ?? null }
                            : sensor
                    );
                    const updatedActuators = prev.actuators.map((actuator) =>
                        actuatorValueMap.has(actuator.id)
                            ? { ...actuator, value: actuatorValueMap.get(actuator.id) ?? null }
                            : actuator
                    );
                    return {
                        ...prev,
                        status: payload.status,
                        lastSeenAt: payload.lastSeenAt,
                        sensors: updatedSensors,
                        actuators: updatedActuators,
                    };
                }
            );

            queryClient.setQueryData<ClimateOverview | null>(
                queryKeys.devices.climate(deviceId),
                (prev) => {
                    if (!prev) return prev;
                    const sensorValueMap = new Map<number, number | null>(
                        payload.sensors.map((s) => [s.id, s.value])
                    );

                    const updatedMetrics = prev.metrics.map((metric) => {
                        const updatedMetricSensors = metric.sensors.map((sensor) =>
                            sensorValueMap.has(sensor.id)
                                ? { ...sensor, value: sensorValueMap.get(sensor.id) ?? null }
                                : sensor
                        );

                        const liveValues = updatedMetricSensors
                            .map((s) => s.value)
                            .filter((v): v is number => v !== null && v !== undefined && !isNaN(v));

                        if (liveValues.length === 0) {
                            return {
                                ...metric,
                                average: null,
                                min: null,
                                max: null,
                                sensors: updatedMetricSensors,
                            };
                        }

                        const sum = liveValues.reduce((acc, v) => acc + v, 0);
                        const avg = Math.round((sum / liveValues.length) * 100) / 100;
                        const min = Math.min(...liveValues);
                        const max = Math.max(...liveValues);

                        return {
                            ...metric,
                            average: avg,
                            min,
                            max,
                            sensors: updatedMetricSensors,
                        };
                    });

                    return {
                        ...prev,
                        device: {
                            ...prev.device,
                            status: payload.status,
                            lastSeenAt: payload.lastSeenAt,
                        },
                        metrics: updatedMetrics,
                    };
                }
            );
        },
        [queryClient, deviceId, isAuthorizedAdmin]
    );

    const handleLiveReload = useCallback(() => {
        void refetch();
        void queryClient.invalidateQueries({ queryKey: queryKeys.devices.climate(deviceId) });
    }, [refetch, queryClient, deviceId]);

    const handleDeviceRemoved = useCallback(() => {
        void queryClient.invalidateQueries({ queryKey: queryKeys.devices.all });
        void queryClient.invalidateQueries({ queryKey: queryKeys.farms.all });
        queryClient.setQueryData<DeviceDetails | AdminDeviceDetails | null>(
            queryKeys.devices.detail(deviceId, isAuthorizedAdmin),
            null
        );
        queryClient.setQueryData<ClimateOverview | null>(
            queryKeys.devices.climate(deviceId),
            null
        );
        void refetch();
    }, [queryClient, deviceId, isAuthorizedAdmin, refetch]);

    const { connectionState: liveConnectionState } = useLiveDevice({
        deviceId,
        enabled: Boolean(deviceId && device),
        onDeviceLive: handleDeviceLive,
        onDeviceRemoved: handleDeviceRemoved,
        onReconnected: handleLiveReload,
    });
    const isClimateDevice = device?.deviceType?.toLowerCase() === "climate";
    const {
        climate,
        loading: climateLoading,
        error: climateError,
    } = useDeviceClimate(deviceId, isClimateDevice);
    const isFertigator = device?.deviceType?.toLowerCase() === "fertigator";
    const {
        tanks: fertilizerTanks,
        loading: tanksLoading,
        error: tanksError,
        refetch: refetchTanks,
    } = useFertilizerTanks(deviceId, isFertigator, isAuthorizedAdmin);
    const {
        tanks: processTanks,
        loading: processTanksLoading,
        error: processTanksError,
        refetch: refetchProcessTanks,
    } = useProcessTanks(deviceId, isFertigator, isAuthorizedAdmin);
    const {
        feeds,
        loading: feedsLoading,
        error: feedsError,
        refetch: refetchFeeds,
    } = useFeeds(deviceId, isFertigator, isAuthorizedAdmin);
    const {
        irrigations: feedIrrigations,
        refetch: refetchFeedIrrigations,
    } = useFeedIrrigations(deviceId, isFertigator, isAuthorizedAdmin);
    const {
        recipes,
        loading: recipesLoading,
        error: recipesError,
        refetch: refetchRecipes,
    } = useRecipes(deviceId, isFertigator);
    const {
        schedulesByFeed,
        refetchFeed: refetchFeedSchedules,
    } = useFertigationSchedules(
        feeds.map((f) => f.id),
        isFertigator
    );

    // Permission checks: Admin/SuperAdmin or Device Manage permission
    const { members: farmMembers } = useFarmMembers(device?.assignment?.farmId ?? null);
    const currentMember = farmMembers.find((m) => m.userId === user?.id);
    const canManageSensors = canRenameSensor(user, currentMember?.permissions);
    const canManageActuators = canRenameActuator(user, currentMember?.permissions);
    const canManageRecipes = canRenameSensor(user, currentMember?.permissions);
    const canManageSchedules = canRenameSensor(user, currentMember?.permissions);

    const statusInfo = device
        ? statusConfig[device.status] ?? statusConfig.NeverConnected
        : null;

    return (
        <div className="space-y-6">
            {/* Top Navigation & Breadcrumbs */}
            <div className="flex items-center justify-between flex-wrap gap-2.5 sm:gap-3">
                <DeviceBreadcrumb
                    deviceId={deviceId}
                    deviceName={device?.name}
                    farmId={device?.assignment?.farmId}
                    farmName={device?.assignment?.farmName}
                />
            </div>

            {/* Loading State */}
            {loading && !device && (
                <div className="space-y-6">
                    <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-5 space-y-4">
                        <div className="flex items-start justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <Skeleton className="h-11 w-11 rounded-xl shrink-0" />
                                <div className="space-y-2">
                                    <Skeleton className="h-6 w-48" />
                                    <Skeleton className="h-4 w-64" />
                                </div>
                            </div>
                            <Skeleton className="h-6 w-20 rounded-full" />
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <Skeleton key={i} className="h-16 rounded-lg" />
                            ))}
                        </div>
                    </div>

                    <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-5 space-y-4">
                        <Skeleton className="h-5 w-32" />
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <Skeleton key={i} className="h-28 rounded-xl" />
                            ))}
                        </div>
                    </div>

                    <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-5 space-y-3">
                        <Skeleton className="h-5 w-32" />
                        {Array.from({ length: 3 }).map((_, i) => (
                            <Skeleton key={i} className="h-20 rounded-xl" />
                        ))}
                    </div>
                </div>
            )}

            {/* Error State */}
            {error && !device && (
                <div className="rounded-2xl border border-red-200 dark:border-red-800 p-6 sm:p-8 bg-white dark:bg-[#0D0D0D] text-center shadow-xs">
                    <AlertCircle className="mx-auto text-red-500 mb-2" size={28} />
                    <p className="text-sm font-semibold text-red-600 dark:text-red-400 mb-1">{error}</p>
                    <button
                        type="button"
                        onClick={() => refetch()}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#004C4B] dark:bg-[#00E5A3] px-4 py-1.5 text-xs font-medium text-white dark:text-[#001A1A] hover:bg-[#003736] dark:hover:bg-[#00CFA3] transition cursor-pointer"
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* Device Content */}
            {device && (
                <div className="space-y-5 sm:space-y-6">
                    {/* Device Summary Header */}
                    <div className="rounded-xl border border-[var(--card-border)] px-4 sm:px-5 pt-4 pb-0 bg-[var(--surface)] shadow-[var(--shadow-card)]">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-2.5 flex-wrap">
                                    <h1 className="text-xl sm:text-2xl font-semibold text-[var(--foreground)] truncate">
                                        {device.name}
                                    </h1>
                                    {statusInfo && (
                                        <span
                                            className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${statusInfo.className}`}
                                        >
                                            {statusInfo.label}
                                        </span>
                                    )}
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-hint)]">
                                    <span>
                                        {device.deviceType === "Climate"
                                            ? "Climate controller"
                                            : device.deviceType}
                                    </span>

                                    {"macAddress" in device && device.macAddress && (
                                        <span className="font-mono">{device.macAddress}</span>
                                    )}

                                    <span>
                                        {device.lastSeenAt
                                            ? (() => {
                                                if (nowMs === null) return `Last seen ${new Date(device.lastSeenAt).toLocaleString()}`;
                                                const ts = new Date(device.lastSeenAt).getTime();
                                                if (isNaN(ts)) return `Last seen ${device.lastSeenAt}`;
                                                const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
                                                if (diffSec < 45) return "Last seen just now";
                                                if (diffSec < 60) return `Last seen ${diffSec}s ago`;
                                                const diffMin = Math.floor(diffSec / 60);
                                                if (diffMin < 60) return `Last seen ${diffMin}m ago`;
                                                const diffHr = Math.floor(diffMin / 60);
                                                if (diffHr < 24) return `Last seen ${diffHr}h ago`;
                                                return `Last seen ${new Date(device.lastSeenAt).toLocaleString()}`;
                                            })()
                                            : "Never connected"}
                                    </span>

                                    {device.assignment?.farmName && (
                                        <Link
                                            href={
                                                baseDevicePath.startsWith("/all-farms")
                                                    ? `/all-farms/${device.assignment.farmId}`
                                                    : `/farm/${device.assignment.farmId}`
                                            }
                                            className="text-[var(--text-heading)] hover:underline font-medium"
                                        >
                                            {device.assignment.farmName}
                                            {device.assignment.zoneName && ` › ${device.assignment.zoneName}`}
                                            {device.assignment.blockName && ` › ${device.assignment.blockName}`}
                                        </Link>
                                    )}
                                </div>
                            </div>

                            {isAuthorizedAdmin && (
                                <div className="flex items-center gap-2 shrink-0">
                                    <div className="relative" ref={cardMenuRef}>
                                        <button
                                            type="button"
                                            aria-label="Device options"
                                            onClick={() => setCardMenuOpen((v) => !v)}
                                            className="text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 transition p-1.5 rounded-full hover:bg-gray-200/50 dark:hover:bg-gray-800 cursor-pointer"
                                        >
                                            <MoreVertical size={18} />
                                        </button>

                                        {cardMenuOpen && (
                                            <div className="absolute right-0 top-full mt-1.5 w-44 rounded-xl bg-white dark:bg-[#1C1C1E] border border-gray-200 dark:border-gray-800 shadow-lg py-1.5 z-20">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setCardMenuOpen(false);
                                                        setIsRenameModalOpen(true);
                                                    }}
                                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#E8F2EF] dark:hover:bg-[#102A27] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition text-left cursor-pointer"
                                                >
                                                    <Tag size={13} />
                                                    <span>Rename Device</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setCardMenuOpen(false);
                                                        setIsEditModalOpen(true);
                                                    }}
                                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#E8F2EF] dark:hover:bg-[#102A27] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition text-left cursor-pointer"
                                                >
                                                    <Pencil size={13} />
                                                    <span>Edit Device</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setCardMenuOpen(false);
                                                        setIsMoveModalOpen(true);
                                                    }}
                                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#E8F2EF] dark:hover:bg-[#102A27] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition text-left cursor-pointer"
                                                >
                                                    <ArrowRightLeft size={13} />
                                                    <span>Move Device</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setCardMenuOpen(false);
                                                        setIsDeleteModalOpen(true);
                                                    }}
                                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition text-left cursor-pointer"
                                                >
                                                    <Trash2 size={13} />
                                                    <span>Delete Device</span>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Device Navigation Tabs (inside bottom of header card) */}
                        <div
                            role="tablist"
                            aria-label="Device sections"
                            className="mt-4 flex items-center gap-4 sm:gap-6 border-t border-[var(--border)] overflow-x-auto"
                        >
                            <button
                                type="button"
                                role="tab"
                                aria-selected={activeTab === "overview"}
                                onClick={() => setActiveTab("overview")}
                                className={`inline-flex items-center gap-1.5 py-2.5 text-sm border-b-2 -mb-px transition-colors whitespace-nowrap cursor-pointer ${
                                    activeTab === "overview"
                                        ? "border-[var(--color-primary)] dark:border-[var(--color-accent-mint)] text-[var(--foreground)] font-semibold"
                                        : "border-transparent text-[var(--text-hint)] hover:text-[var(--foreground)] font-medium"
                                }`}
                            >
                                <span>Overview</span>
                            </button>

                            {isFertigator && (
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === "fertigation"}
                                    onClick={() => setActiveTab("fertigation")}
                                    className={`inline-flex items-center gap-1.5 py-2.5 text-sm border-b-2 -mb-px transition-colors whitespace-nowrap cursor-pointer ${
                                        activeTab === "fertigation"
                                            ? "border-[var(--color-primary)] dark:border-[var(--color-accent-mint)] text-[var(--foreground)] font-semibold"
                                            : "border-transparent text-[var(--text-hint)] hover:text-[var(--foreground)] font-medium"
                                    }`}
                                >
                                    <span>Fertigation</span>
                                </button>
                            )}

                            <button
                                type="button"
                                role="tab"
                                aria-selected={activeTab === "sensors"}
                                onClick={() => setActiveTab("sensors")}
                                className={`inline-flex items-center gap-1.5 py-2.5 text-sm border-b-2 -mb-px transition-colors whitespace-nowrap cursor-pointer ${
                                    activeTab === "sensors"
                                        ? "border-[var(--color-primary)] dark:border-[var(--color-accent-mint)] text-[var(--foreground)] font-semibold"
                                        : "border-transparent text-[var(--text-hint)] hover:text-[var(--foreground)] font-medium"
                                }`}
                            >
                                <span>Sensors</span>
                                <span className="text-xs font-mono text-[var(--text-hint)]">
                                    {device.sensors?.length ?? 0}
                                </span>
                            </button>

                            <button
                                type="button"
                                role="tab"
                                aria-selected={activeTab === "actuators"}
                                onClick={() => setActiveTab("actuators")}
                                className={`inline-flex items-center gap-1.5 py-2.5 text-sm border-b-2 -mb-px transition-colors whitespace-nowrap cursor-pointer ${
                                    activeTab === "actuators"
                                        ? "border-[var(--color-primary)] dark:border-[var(--color-accent-mint)] text-[var(--foreground)] font-semibold"
                                        : "border-transparent text-[var(--text-hint)] hover:text-[var(--foreground)] font-medium"
                                }`}
                            >
                                <span>Actuators</span>
                                <span className="text-xs font-mono text-[var(--text-hint)]">
                                    {device.actuators?.length ?? 0}
                                </span>
                            </button>

                            {isFertigator && (
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === "history"}
                                    onClick={() => setActiveTab("history")}
                                    className={`inline-flex items-center gap-1.5 py-2.5 text-sm border-b-2 -mb-px transition-colors whitespace-nowrap cursor-pointer ${
                                        activeTab === "history"
                                            ? "border-[var(--color-primary)] dark:border-[var(--color-accent-mint)] text-[var(--foreground)] font-semibold"
                                            : "border-transparent text-[var(--text-hint)] hover:text-[var(--foreground)] font-medium"
                                    }`}
                                >
                                    <span>History</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Climate Now & Climate History (Overview tab for Climate devices) */}
                    {activeTab === "overview" && isClimateDevice && (
                        <>
                            <ClimateNowCard
                                deviceId={deviceId}
                                climate={climate}
                                loading={climateLoading}
                                error={climateError}
                                isLiveConnected={liveConnectionState === "connected"}
                            />
                            <ClimateHistoryCard
                                deviceId={deviceId}
                                isClimateDevice={isClimateDevice}
                            />
                        </>
                    )}

                    {/* Live Readings Card & Fertigator Summary Cards (Overview tab for non-Climate devices) */}
                    {activeTab === "overview" && !isClimateDevice && (
                        <>
                            <LiveReadingsCard
                                deviceId={deviceId}
                                sensors={device.sensors || []}
                                lastSeenAt={device.lastSeenAt}
                                getSensorType={getSensorType}
                                isLiveConnected={liveConnectionState === "connected"}
                            />
                            {isFertigator && (
                                <FertigatorOverviewSummary
                                    feeds={feeds}
                                    fertilizerTanks={fertilizerTanks}
                                    processTanks={processTanks}
                                    irrigations={feedIrrigations}
                                    schedulesByFeed={schedulesByFeed}
                                    onOpenFertigationTab={() => setActiveTab("fertigation")}
                                />
                            )}
                        </>
                    )}

                    {/* Sensors Section */}
                    {activeTab === "sensors" && (
                    <section
                        aria-labelledby="sensors-heading"
                        className="rounded-xl border border-[var(--card-border)] p-4 sm:p-5 bg-[var(--surface)] shadow-[var(--shadow-card)]"
                    >
                        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                            <div className="flex items-center gap-2.5">
                                <h2
                                    id="sensors-heading"
                                    className="text-base sm:text-lg font-semibold text-[var(--foreground)]"
                                >
                                    Sensors
                                </h2>
                                <span className="rounded-md bg-[var(--surface-muted)] border border-[var(--border)] px-2 py-0.5 text-xs font-mono font-medium text-[var(--text-hint)]">
                                    {device.sensors?.length ?? 0}
                                </span>
                                {liveConnectionState === "connected" && (
                                    <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-[#00E5A3]">
                                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-[#00E5A3] animate-pulse" />
                                        Live
                                    </span>
                                )}
                            </div>
                            {isAuthorizedAdmin && (
                                <button
                                    type="button"
                                    onClick={() => setIsAddSensorOpen(true)}
                                    className="inline-flex h-9 items-center rounded-lg bg-[var(--color-primary)] dark:bg-[var(--color-accent-mint)] px-3.5 text-xs font-medium text-white dark:text-[#001A1A] hover:opacity-90 transition-opacity cursor-pointer"
                                >
                                    Add Sensor
                                </button>
                            )}
                        </div>

                        {!device.sensors || device.sensors.length === 0 ? (
                            <div className="py-8 text-center">
                                <p className="text-sm text-[var(--text-hint)]">
                                    No sensors configured for this device.
                                </p>
                                {isAuthorizedAdmin && (
                                    <button
                                        type="button"
                                        onClick={() => setIsAddSensorOpen(true)}
                                        className="mt-3 inline-flex h-9 items-center rounded-lg border border-dashed border-[var(--color-primary)] dark:border-[var(--color-accent-mint)] px-4 text-xs font-medium text-[var(--text-heading)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                                    >
                                        Add First Sensor
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-hint)]">
                                            <th className="py-2.5 px-4">Sensor</th>
                                            <th className="py-2.5 px-4">Type</th>
                                            <th className="py-2.5 px-4">Live Reading</th>
                                            {isAuthorizedAdmin && <th className="py-2.5 px-4">Calibration</th>}
                                            <th className="py-2.5 px-4 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--border)] bg-[var(--surface)]">
                                        {device.sensors.map((sensor) => (
                                            <SensorCard
                                                key={sensor.id}
                                                sensor={sensor}
                                                deviceId={deviceId}
                                                calibrationOn={calibrationStatusMap[sensor.id]}
                                                sensorTypeInfo={getSensorType(sensor.sensorType)}
                                                canManage={canManageSensors}
                                                isAdmin={isAuthorizedAdmin}
                                                onRename={(s) => setRenamingSensor(s)}
                                                onUpdateSensor={(s) => setRenamingSensor(s)}
                                                onUpdateArea={(s) => setAreaSensor(s)}
                                                onUpdateCalibration={(s) => setCalibrationSensor(s)}
                                                onDelete={(s) => setDeletingSensor(s)}
                                            />
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                    )}

                    {/* Actuators Section */}
                    {(activeTab === "actuators" || (activeTab === "overview" && !isClimateDevice && !isFertigator && device.deviceType !== "WeatherStation")) && (
                    <div className="rounded-xl border border-[var(--card-border)] p-5 bg-[var(--surface)] shadow-[var(--shadow-card)]">
                            <div className="flex items-center justify-between  mb-4 flex-wrap gap-2">
                                <div className="flex items-center gap-2.5">
                                    <h2 className="text-base sm:text-lg font-semibold text-[var(--foreground)]">
                                        Actuators
                                    </h2>
                                    {liveConnectionState === "connected" && (
                                        <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-[#00E5A3]">
                                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-[#00E5A3] animate-pulse" />
                                            Live
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="rounded-md bg-[var(--surface-muted)] border border-[var(--border)] px-2.5 py-1 text-xs font-medium text-[var(--text-hint)]">
                                        {device.actuators?.length ?? 0} {device.actuators?.length === 1 ? "actuator" : "actuators"}
                                    </span>
                                    {isAuthorizedAdmin && device.deviceType !== "WeatherStation" && (
                                        <button
                                            type="button"
                                            onClick={() => setIsAddActuatorOpen(true)}
                                            className="inline-flex h-8 items-center rounded-lg bg-[var(--color-primary)] dark:bg-[var(--color-accent-mint)] px-3 text-xs font-medium text-white dark:text-[#001A1A] hover:opacity-90 transition-opacity cursor-pointer"
                                        >
                                            Add Actuator
                                        </button>
                                    )}
                                </div>
                            </div>

                            {!device.actuators || device.actuators.length === 0 ? (
                                <div className="py-8 text-center">
                                    <p className="text-sm text-[var(--text-hint)]">
                                        No actuators configured for this device.
                                    </p>
                                    {isAuthorizedAdmin && device.deviceType !== "WeatherStation" && (
                                        <button
                                            type="button"
                                            onClick={() => setIsAddActuatorOpen(true)}
                                            className="mt-3 inline-flex items-center rounded-lg border border-dashed border-[var(--color-primary)] dark:border-[var(--color-accent-mint)] px-4 py-2 text-xs font-medium text-[var(--text-heading)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                                        >
                                            Add First Actuator
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-hint)]">
                                                <th className="py-2.5 px-4">Actuator</th>
                                                <th className="py-2.5 px-4">State</th>
                                                <th className="py-2.5 px-4">Control Mode</th>
                                                <th className="py-2.5 px-4">Manual / Override</th>
                                                <th className="py-2.5 px-4 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[var(--border)] bg-[var(--surface)]">
                                            {device.actuators.map((actuator) => (
                                                <ActuatorCard
                                                    key={actuator.id}
                                                    actuator={actuator}
                                                    actuatorTypeInfo={getActuatorType(actuator.actuatorType)}
                                                    canManage={canManageActuators}
                                                    isAdmin={isAuthorizedAdmin}
                                                    deviceId={device.id}
                                                    sensors={device.sensors}
                                                    onRename={(a: Actuator) => setRenamingActuator(a)}
                                                    onUpdateActuator={(a: Actuator) => setUpdatingActuator(a)}
                                                    onUpdateArea={(a: Actuator) => setAreaActuator(a)}
                                                    onDelete={(a: Actuator) => setDeletingActuator(a)}
                                                    onModeChanged={() => refetch()}
                                                />
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {device.status !== "Online" && (
                                <p className="text-xs text-gray-400 mt-4 italic">
                                    * Actuator states (1 = ON, 0 = OFF) are reported only while the device is Online.
                                </p>
                            )}
                        </div>
                    )}

                    {/* Fertilizer Tanks Card (Fertigator Devices Only) */}
                    {activeTab === "fertigation" && isFertigator && (
                        <div className="rounded-xl bg-[var(--surface)] border border-[var(--card-border)] p-5 shadow-[var(--shadow-card)]">
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-4 ">
                                <div className="flex items-center gap-2">
                                    <h2 className="text-base sm:text-lg font-semibold text-[var(--foreground)]">
                                        Fertilizer Tanks
                                    </h2>
                                    <span className="rounded-md bg-[var(--surface-muted)] border border-[var(--border)] px-2 py-0.5 text-xs font-medium text-[var(--text-hint)]">
                                        {fertilizerTanks.length}
                                    </span>
                                </div>
                                {isAuthorizedAdmin && (
                                    <button
                                        type="button"
                                        onClick={() => setIsAddTankOpen(true)}
                                        className="inline-flex h-8 items-center rounded-lg bg-[var(--color-primary)] dark:bg-[var(--color-accent-mint)] px-3 text-xs font-medium text-white dark:text-[#001A1A] hover:opacity-90 transition-opacity cursor-pointer"
                                    >
                                        Add fertilizer tank
                                    </button>
                                )}
                            </div>

                            {tanksError ? (
                                <div className="rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 p-3 flex items-center gap-2 text-xs text-red-600 dark:text-red-400">
                                    <AlertCircle size={15} className="shrink-0" />
                                    <span>{tanksError}</span>
                                </div>
                            ) : tanksLoading ? (
                                <div className="py-8 flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                    <RefreshCw size={16} className="animate-spin text-[#004C4B] dark:text-[#00E5A3]" />
                                    <span>Loading fertilizer tanks...</span>
                                </div>
                            ) : fertilizerTanks.length === 0 ? (
                                <div className="py-8 text-center">
                                    <p className="text-sm text-gray-400">
                                        No fertilizer tanks configured for this fertigator.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {fertilizerTanks.map((tank) => {
                                        const cat = tank.fertilizerCategory;
                                        const categoryClass =
                                            cat === "Acid"
                                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                                                : cat === "Base"
                                                    ? "bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300"
                                                    : "bg-[#D7E8DF] text-[#1E5440] dark:bg-[#1C3A32] dark:text-[#6EE7B7]";
                                        const isAdminTank = "drainLevelLitres" in tank;

                                        return (
                                            <div
                                                key={tank.id}
                                                className="rounded-xl border border-gray-200 dark:border-gray-800 bg-[#EEF4F1]/40 dark:bg-[#142623]/40 p-4 sm:p-5 space-y-3"
                                            >
                                                {/* Top Row: Tank Name + Category Badge + 3-dot Menu */}
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                                                        <p className="text-sm sm:text-base font-semibold text-gray-900 dark:text-gray-100 truncate">
                                                            {tank.name}
                                                        </p>
                                                        <span
                                                            className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${categoryClass}`}
                                                        >
                                                            {tank.fertilizerCategory}
                                                        </span>
                                                    </div>

                                                    {isAuthorizedAdmin && isAdminTank && (
                                                        <div className="relative shrink-0">
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setTankMenuId((prev) =>
                                                                        prev === tank.id ? null : tank.id
                                                                    );
                                                                }}
                                                                aria-label="Tank options"
                                                                className="p-1.5 rounded-full text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-200/50 dark:hover:bg-gray-800 cursor-pointer transition"
                                                            >
                                                                <MoreVertical size={15} />
                                                            </button>

                                                            {tankMenuId === tank.id && (
                                                                <div
                                                                    onClick={(e) => e.stopPropagation()}
                                                                    className="absolute right-0 top-full mt-1 w-44 rounded-xl bg-white dark:bg-[#1C1C1E] border border-gray-200 dark:border-gray-800 shadow-xl py-1.5 z-30"
                                                                >
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setTankMenuId(null);
                                                                            setUpdatingTank(tank);
                                                                        }}
                                                                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#E8F2EF] dark:hover:bg-[#102A27] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition text-left cursor-pointer"
                                                                    >
                                                                        <Pencil size={12} />
                                                                        <span>Update Tank</span>
                                                                    </button>
                                                                    <div className="my-1 border-t border-gray-100 dark:border-gray-800" />
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setTankMenuId(null);
                                                                            setDeletingTank(tank);
                                                                        }}
                                                                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition text-left cursor-pointer"
                                                                    >
                                                                        <Trash2 size={12} />
                                                                        <span>Delete Tank</span>
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Fertilizer Type, Capacity & Drain Level line */}
                                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                                                    <span>
                                                        Fertilizer type{" "}
                                                        <strong className="text-gray-700 dark:text-gray-200">
                                                            {tank.fertilizerTypeName}
                                                        </strong>
                                                    </span>
                                                    <span>·</span>
                                                    <span>
                                                        Capacity{" "}
                                                        <strong className="text-gray-700 dark:text-gray-200">
                                                            {tank.capacityLitres.toLocaleString()} L
                                                        </strong>
                                                    </span>
                                                    {isAdminTank && tank.drainLevelLitres !== null && (
                                                        <>
                                                            <span>·</span>
                                                            <span>
                                                                Drain level{" "}
                                                                <strong className="text-gray-700 dark:text-gray-200">
                                                                    {tank.drainLevelLitres.toLocaleString()} L
                                                                </strong>
                                                            </span>
                                                        </>
                                                    )}
                                                </div>

                                                {/* Sensors & Actuators (Admin) */}
                                                {isAdminTank && (
                                                    <div className="pt-2 border-t border-gray-200/60 dark:border-gray-800/60 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                                                        {[
                                                            { label: "Level Sensor", part: tank.levelSensor },
                                                            { label: "Out-Flow Sensor", part: tank.outFlowSensor },
                                                            { label: "Output Actuator", part: tank.outputActuator },
                                                            { label: "Circulation Actuator", part: tank.circulationActuator },
                                                        ].map(({ label, part }) => (
                                                            <div
                                                                key={label}
                                                                className="rounded-lg border border-gray-200/80 dark:border-gray-800/80 bg-white/80 dark:bg-[#0D0D0D]/80 px-3 py-2 flex flex-col gap-0.5 min-w-0"
                                                            >
                                                                <span className="text-[11px] text-gray-400">{label}</span>
                                                                <span className="truncate font-medium text-gray-700 dark:text-gray-200">
                                                                    {part ? `${part.name} (${part.deviceName})` : "—"}
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Process Tanks Card (Fertigator Devices Only) */}
                    {activeTab === "fertigation" && isFertigator && (
                        <div className="rounded-xl bg-[var(--surface)] border border-[var(--card-border)] p-5 shadow-[var(--shadow-card)]">
                            <div className="flex flex-wrap items-center justify-between gap-2  mb-4">
                                <div className="flex items-center gap-2">
                                    <h2 className="text-base sm:text-lg font-semibold text-[var(--foreground)]">
                                        Process Tanks
                                    </h2>
                                    <span className="rounded-md bg-[var(--surface-muted)] border border-[var(--border)] px-2 py-0.5 text-xs font-medium text-[var(--text-hint)]">
                                        {processTanks.length}
                                    </span>
                                </div>
                                {isAuthorizedAdmin && (
                                    <button
                                        type="button"
                                        onClick={() => setIsAddProcessTankOpen(true)}
                                        className="inline-flex h-8 items-center rounded-lg bg-[var(--color-primary)] dark:bg-[var(--color-accent-mint)] px-3 text-xs font-medium text-white dark:text-[#001A1A] hover:opacity-90 transition-opacity cursor-pointer"
                                    >
                                        Add process tank
                                    </button>
                                )}
                            </div>

                            {processTanksError ? (
                                <div className="rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 p-3 flex items-center gap-2 text-xs text-red-600 dark:text-red-400">
                                    <AlertCircle size={15} className="shrink-0" />
                                    <span>{processTanksError}</span>
                                </div>
                            ) : processTanksLoading ? (
                                <div className="py-8 flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                    <RefreshCw size={16} className="animate-spin text-[#004C4B] dark:text-[#00E5A3]" />
                                    <span>Loading process tanks...</span>
                                </div>
                            ) : processTanks.length === 0 ? (
                                <div className="py-8 text-center">
                                    <p className="text-sm text-gray-400">
                                        No process tanks configured for this fertigator.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {processTanks.map((tank) => {
                                        const isFreshwater = tank.type === "Freshwater";
                                        const typeBadgeClass = isFreshwater
                                            ? "bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300"
                                            : "bg-[#D7E8DF] text-[#1E5440] dark:bg-[#1C3A32] dark:text-[#6EE7B7]";
                                        const isAdminTank = "drainLevelLitres" in tank;
                                        const levelVal = tank.levelSensor?.value ?? null;
                                        const capVal = tank.capacityLitres ?? null;
                                        const levelPct =
                                            levelVal !== null && capVal && capVal > 0
                                                ? Math.max(0, Math.min(100, (levelVal / capVal) * 100))
                                                : 0;

                                        return (
                                            <div
                                                key={tank.id}
                                                className="rounded-xl border border-gray-200 dark:border-gray-800 bg-[#EEF4F1]/40 dark:bg-[#142623]/40 p-4 sm:p-5 space-y-3"
                                            >
                                                {/* Top Row: Tank Type Title + Badge */}
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                                                        <p className="text-sm sm:text-base font-semibold text-gray-900 dark:text-gray-100 truncate">
                                                            {tank.type}
                                                        </p>
                                                        <span
                                                            className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${typeBadgeClass}`}
                                                        >
                                                            {isFreshwater ? "Fresh Water" : tank.type}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Capacity & Drain Level line */}
                                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                                                    <span>
                                                        Capacity{" "}
                                                        <strong className="text-gray-700 dark:text-gray-200">
                                                            {capVal !== null
                                                                ? `${capVal.toLocaleString()} L`
                                                                : "Mains Supply"}
                                                        </strong>
                                                    </span>
                                                    {isAdminTank && tank.drainLevelLitres !== null && (
                                                        <>
                                                            <span>·</span>
                                                            <span>
                                                                Drain level{" "}
                                                                <strong className="text-gray-700 dark:text-gray-200">
                                                                    {tank.drainLevelLitres.toLocaleString()} L
                                                                </strong>
                                                            </span>
                                                        </>
                                                    )}
                                                </div>

                                                {/* Level Progress Bar (when level sensor exists) */}
                                                {tank.levelSensor && (
                                                    <div className="space-y-1.5">
                                                        <p className="text-xs text-gray-600 dark:text-gray-300 font-medium">
                                                            Level {levelVal !== null ? `${levelVal.toLocaleString()} L` : "—"}
                                                            {capVal !== null ? ` / ${capVal.toLocaleString()} L` : ""}
                                                        </p>
                                                        {capVal !== null && (
                                                            <div className="h-2 w-full max-w-xs rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                                                                <div
                                                                    className="h-full rounded-full bg-[#004C4B] dark:bg-[#00E5A3] transition-all"
                                                                    style={{ width: `${levelPct}%` }}
                                                                />
                                                            </div>
                                                        )}
                                                        {isAdminTank && tank.levelSensor && (
                                                            <p className="text-[11px] text-gray-500 dark:text-gray-400">
                                                                Level sensor{" "}
                                                                <strong className="text-gray-700 dark:text-gray-200">
                                                                    {tank.levelSensor.name} ({tank.levelSensor.deviceName})
                                                                </strong>
                                                            </p>
                                                        )}
                                                    </div>
                                                )}

                                                {/* Sensors & Actuators (Admin) */}
                                                {isAdminTank && (
                                                    <div className="pt-2 border-t border-gray-200/60 dark:border-gray-800/60 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                                                        {[
                                                            { label: "In-Flow Sensor", part: tank.inFlowSensor, isActuator: false },
                                                            { label: "Out-Flow Sensor", part: tank.outFlowSensor, isActuator: false },
                                                            { label: "Input Actuator", part: tank.inputActuator, isActuator: true },
                                                            { label: "Output Actuator", part: tank.outputActuator, isActuator: true },
                                                            { label: "Circulation Actuator", part: tank.circulationActuator, isActuator: true },
                                                        ].map(({ label, part, isActuator }) => (
                                                            <div
                                                                key={label}
                                                                className="rounded-lg border border-gray-200/80 dark:border-gray-800/80 bg-white/80 dark:bg-[#0D0D0D]/80 px-3 py-2 flex flex-col gap-0.5 min-w-0"
                                                            >
                                                                <span className="text-[11px] text-gray-400">{label}</span>
                                                                <span className="truncate font-medium text-gray-700 dark:text-gray-200">
                                                                    {part
                                                                        ? `${part.name} (${part.deviceName})${part.value !== null
                                                                            ? isActuator
                                                                                ? ` · ${part.value === 1 ? "ON" : "OFF"}`
                                                                                : ` · ${part.value}`
                                                                            : ""
                                                                        }`
                                                                        : "—"}
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Feeds Card (Fertigator Devices Only) */}
                    {activeTab === "fertigation" && isFertigator && (
                        <div className="rounded-xl bg-[var(--surface)] border border-[var(--card-border)] p-5 shadow-[var(--shadow-card)]">
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                                <div className="flex items-center gap-2">
                                    <h2 className="text-base sm:text-lg font-semibold text-[var(--foreground)]">
                                        Feeds
                                    </h2>
                                    <span className="rounded-md bg-[var(--surface-muted)] border border-[var(--border)] px-2 py-0.5 text-xs font-medium text-[var(--text-hint)]">
                                        {feeds.length}
                                    </span>
                                </div>
                                {isAuthorizedAdmin && feeds.length < 6 && (
                                    <button
                                        type="button"
                                        onClick={() => setIsAddFeedOpen(true)}
                                        className="inline-flex h-8 items-center rounded-lg bg-[var(--color-primary)] dark:bg-[var(--color-accent-mint)] px-3 text-xs font-medium text-white dark:text-[#001A1A] hover:opacity-90 transition-opacity cursor-pointer"
                                    >
                                        Add feed
                                    </button>
                                )}
                            </div>

                            {feedsError ? (
                                <div className="rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 p-3 flex items-center gap-2 text-xs text-red-600 dark:text-red-400">
                                    <AlertCircle size={15} className="shrink-0" />
                                    <span>{feedsError}</span>
                                </div>
                            ) : feedsLoading ? (
                                <div className="py-8 flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                    <RefreshCw size={16} className="animate-spin text-[#004C4B] dark:text-[#00E5A3]" />
                                    <span>Loading feeds...</span>
                                </div>
                            ) : feeds.length === 0 ? (
                                <div className="py-8 text-center">
                                    <p className="text-sm text-gray-400">
                                        No feeds configured for this fertigator.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {feeds.map((feed) => {
                                        const isAdminFeed = "drainLevelLitres" in feed;
                                        const feedTypeLabel =
                                            feed.feedType === "Nft"
                                                ? "NFT tank"
                                                : feed.feedType === "Feed"
                                                    ? "Feed tank"
                                                    : "Outlet";
                                        const feedTypeBadgeClass =
                                            feed.feedType === "Outlet"
                                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                                                : "bg-[#D7E8DF] text-[#1E5440] dark:bg-[#1C3A32] dark:text-[#6EE7B7]";
                                        const irrigationsForFeed = feedIrrigations.filter(
                                            (irr) => irr.feedId === feed.id
                                        );
                                        const isIrrCollapsed = !!collapsedIrrigations[feed.id];
                                        const levelVal = feed.levelSensor?.value ?? null;
                                        const capVal = feed.capacityLitres ?? null;
                                        const levelPct =
                                            levelVal !== null && capVal && capVal > 0
                                                ? Math.max(0, Math.min(100, (levelVal / capVal) * 100))
                                                : 0;

                                        return (
                                            <div
                                                key={feed.id}
                                                className="rounded-xl border border-gray-200 dark:border-gray-800 bg-[#EEF4F1]/40 dark:bg-[#142623]/40 p-4 sm:p-5 space-y-3"
                                            >
                                                {/* Top Row: Area Title + Feed Type Badge + 3-dot Menu */}
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                                                        <p className="text-sm sm:text-base font-semibold text-gray-900 dark:text-gray-100 truncate">
                                                            {formatFeedAreaTitle(feed.area)}
                                                        </p>
                                                        <span
                                                            className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${feedTypeBadgeClass}`}
                                                        >
                                                            {feedTypeLabel}
                                                        </span>
                                                    </div>

                                                    {(() => {
                                                        const canChangeSetLevel =
                                                            canManageSchedules && feed.feedType !== "Outlet";
                                                        const canAdminEditFeed = isAuthorizedAdmin && isAdminFeed;
                                                        if (!canChangeSetLevel && !canAdminEditFeed) return null;

                                                        return (
                                                            <div className="relative shrink-0">
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setFeedMenuId((prev) =>
                                                                            prev === feed.id ? null : feed.id
                                                                        );
                                                                    }}
                                                                    aria-label="Feed options"
                                                                    className="p-1.5 rounded-full text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-200/50 dark:hover:bg-gray-800 cursor-pointer transition"
                                                                >
                                                                    <MoreVertical size={15} />
                                                                </button>

                                                                {feedMenuId === feed.id && (
                                                                    <div
                                                                        onClick={(e) => e.stopPropagation()}
                                                                        className="absolute right-0 top-full mt-1 w-44 rounded-xl bg-white dark:bg-[#1C1C1E] border border-gray-200 dark:border-gray-800 shadow-xl py-1.5 z-30"
                                                                    >
                                                                        {canChangeSetLevel && (
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => {
                                                                                    setFeedMenuId(null);
                                                                                    setSetLevelFeed(feed);
                                                                                }}
                                                                                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#E8F2EF] dark:hover:bg-[#102A27] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition text-left cursor-pointer"
                                                                            >
                                                                                <Gauge size={12} />
                                                                                <span>Change Set Level</span>
                                                                            </button>
                                                                        )}
                                                                        {canAdminEditFeed && (
                                                                            <>
                                                                                {canChangeSetLevel && (
                                                                                    <div className="my-1 border-t border-gray-100 dark:border-gray-800" />
                                                                                )}
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => {
                                                                                        setFeedMenuId(null);
                                                                                        setUpdatingFeed(feed);
                                                                                    }}
                                                                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#E8F2EF] dark:hover:bg-[#102A27] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition text-left cursor-pointer"
                                                                                >
                                                                                    <Pencil size={12} />
                                                                                    <span>Update Feed</span>
                                                                                </button>
                                                                                <div className="my-1 border-t border-gray-100 dark:border-gray-800" />
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => {
                                                                                        setFeedMenuId(null);
                                                                                        setDeletingFeed(feed);
                                                                                    }}
                                                                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition text-left cursor-pointer"
                                                                                >
                                                                                    <Trash2 size={12} />
                                                                                    <span>Delete Feed</span>
                                                                                </button>
                                                                            </>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })()}
                                                </div>

                                                {/* Capacity & Drain Level line */}
                                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                                                    <span>
                                                        Capacity{" "}
                                                        <strong className="text-gray-700 dark:text-gray-200">
                                                            {capVal !== null ? `${capVal.toLocaleString()} L` : "—"}
                                                        </strong>
                                                    </span>
                                                    {isAdminFeed && feed.drainLevelLitres !== null && (
                                                        <>
                                                            <span>·</span>
                                                            <span>
                                                                Drain level{" "}
                                                                <strong className="text-gray-700 dark:text-gray-200">
                                                                    {feed.drainLevelLitres.toLocaleString()} L
                                                                </strong>
                                                            </span>
                                                        </>
                                                    )}
                                                    {feed.setLevelLitres !== null && (
                                                        <>
                                                            <span>·</span>
                                                            <span>
                                                                Set level{" "}
                                                                <strong className="text-gray-700 dark:text-gray-200">
                                                                    {feed.setLevelLitres.toLocaleString()} L
                                                                </strong>
                                                            </span>
                                                        </>
                                                    )}
                                                </div>

                                                {/* Level Progress Bar (when level sensor exists) */}
                                                {feed.levelSensor && (
                                                    <div className="space-y-1.5">
                                                        <p className="text-xs text-gray-600 dark:text-gray-300 font-medium">
                                                            Level {levelVal !== null ? `${levelVal.toLocaleString()} L` : "—"}
                                                            {capVal !== null ? ` / ${capVal.toLocaleString()} L` : ""}
                                                        </p>
                                                        {capVal !== null && (
                                                            <div className="h-2 w-full max-w-xs rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                                                                <div
                                                                    className="h-full rounded-full bg-[#004C4B] dark:bg-[#00E5A3] transition-all"
                                                                    style={{ width: `${levelPct}%` }}
                                                                />
                                                            </div>
                                                        )}
                                                        {isAdminFeed && feed.levelSensor && (
                                                            <p className="text-[11px] text-gray-500 dark:text-gray-400">
                                                                Level sensor{" "}
                                                                <strong className="text-gray-700 dark:text-gray-200">
                                                                    {feed.levelSensor.name}
                                                                </strong>
                                                            </p>
                                                        )}
                                                    </div>
                                                )}

                                                {/* Active Run Banner */}
                                                {feed.run && (
                                                    <div className="rounded-lg bg-[#004C4B]/10 dark:bg-[#00E5A3]/10 border border-[#004C4B]/20 dark:border-[#00E5A3]/20 px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
                                                        <span className="font-semibold text-[#004C4B] dark:text-[#00E5A3]">
                                                            Running: {feed.run.state} ({feed.run.mode})
                                                        </span>
                                                        <span className="text-gray-600 dark:text-gray-300">
                                                            {feed.run.recipe ? `Recipe: ${feed.run.recipe.name}` : `Trigger: ${feed.run.trigger}`}
                                                        </span>
                                                    </div>
                                                )}

                                                {/* Collapsible Irrigations Section (Admin) */}
                                                {isAuthorizedAdmin && (
                                                    <div className="pt-2 space-y-2.5">
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setCollapsedIrrigations((prev) => ({
                                                                        ...prev,
                                                                        [feed.id]: !prev[feed.id],
                                                                    }))
                                                                }
                                                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition cursor-pointer"
                                                            >
                                                                {isIrrCollapsed ? (
                                                                    <ChevronDown size={14} />
                                                                ) : (
                                                                    <ChevronUp size={14} />
                                                                )}
                                                                <span>Irrigations</span>
                                                                <span className="text-gray-400 font-medium">
                                                                    {irrigationsForFeed.length} / 8
                                                                </span>
                                                            </button>

                                                            {feed.feedType !== "Outlet" && irrigationsForFeed.length < 8 && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setAddingIrrigationFeed({
                                                                            id: feed.id,
                                                                            label: formatFeedAreaTitle(feed.area),
                                                                        })
                                                                    }
                                                                    className="inline-flex items-center gap-1 rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#1A1A1E] px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-200 hover:border-[#004C4B] dark:hover:border-[#00E5A3] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition cursor-pointer"
                                                                >
                                                                    <Plus size={12} />
                                                                    <span>Add irrigation</span>
                                                                </button>
                                                            )}
                                                        </div>

                                                        {!isIrrCollapsed && (
                                                            irrigationsForFeed.length === 0 ? (
                                                                <p className="text-xs text-gray-400 italic pl-1">
                                                                    No irrigations linked.
                                                                </p>
                                                            ) : (
                                                                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0D0D0D] divide-y divide-gray-100 dark:divide-gray-800">
                                                                    {irrigationsForFeed.map((irr) => {
                                                                        const firstArea = irr.actuator.areas?.[0] ?? null;
                                                                        return (
                                                                            <div
                                                                                key={irr.id}
                                                                                className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                                                                            >
                                                                                <div className="min-w-0 space-y-1">
                                                                                    <div className="flex flex-wrap items-center gap-2">
                                                                                        <p className="text-xs sm:text-sm font-semibold text-gray-800 dark:text-gray-100 truncate">
                                                                                            {irr.actuator.name}
                                                                                        </p>
                                                                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#D7E8DF] text-[#1E5440] dark:bg-[#1C3A32] dark:text-[#6EE7B7]">
                                                                                            {irr.actuator.actuatorType}
                                                                                        </span>
                                                                                    </div>
                                                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                                                        <span className="inline-flex items-center gap-1 rounded-md border border-gray-200 dark:border-gray-700 px-2 py-0.5 text-[11px] text-gray-600 dark:text-gray-300">
                                                                                            <MapPin size={10} className="text-gray-400" />
                                                                                            <span>{formatFeedAreaTitle(firstArea)}</span>
                                                                                        </span>
                                                                                    </div>
                                                                                </div>

                                                                                <div className="relative shrink-0">
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={(e) => {
                                                                                            e.stopPropagation();
                                                                                            setIrrigationMenuId((prev) =>
                                                                                                prev === irr.id ? null : irr.id
                                                                                            );
                                                                                        }}
                                                                                        aria-label="Irrigation options"
                                                                                        className="p-1.5 rounded-full text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer"
                                                                                    >
                                                                                        <MoreVertical size={14} />
                                                                                    </button>

                                                                                    {irrigationMenuId === irr.id && (
                                                                                        <div
                                                                                            onClick={(e) => e.stopPropagation()}
                                                                                            className="absolute right-0 top-full mt-1 w-44 rounded-xl bg-white dark:bg-[#1C1C1E] border border-gray-200 dark:border-gray-800 shadow-xl py-1.5 z-30"
                                                                                        >
                                                                                            <button
                                                                                                type="button"
                                                                                                onClick={() => {
                                                                                                    setIrrigationMenuId(null);
                                                                                                    setEditingIrrigation(irr);
                                                                                                }}
                                                                                                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#E8F2EF] dark:hover:bg-[#102A27] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition text-left cursor-pointer"
                                                                                            >
                                                                                                <Pencil size={12} />
                                                                                                <span>Update Irrigation</span>
                                                                                            </button>
                                                                                            <div className="my-1 border-t border-gray-100 dark:border-gray-800" />
                                                                                            <button
                                                                                                type="button"
                                                                                                onClick={() => {
                                                                                                    setIrrigationMenuId(null);
                                                                                                    setDeletingIrrigation(irr);
                                                                                                }}
                                                                                                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition text-left cursor-pointer"
                                                                                            >
                                                                                                <Trash2 size={12} />
                                                                                                <span>Delete Irrigation</span>
                                                                                            </button>
                                                                                        </div>
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            )
                                                        )}
                                                    </div>
                                                )}

                                                {/* Collapsible Fertigation Schedules Section */}
                                                {(() => {
                                                    const schedulesForFeed = schedulesByFeed[feed.id] ?? [];
                                                    const isSchedCollapsed = !!collapsedSchedules[feed.id];

                                                    return (
                                                        <div className="pt-2 space-y-2.5">
                                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setCollapsedSchedules((prev) => ({
                                                                            ...prev,
                                                                            [feed.id]: !prev[feed.id],
                                                                        }))
                                                                    }
                                                                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition cursor-pointer"
                                                                >
                                                                    {isSchedCollapsed ? (
                                                                        <ChevronDown size={14} />
                                                                    ) : (
                                                                        <ChevronUp size={14} />
                                                                    )}
                                                                    <span>Fertigation schedules</span>
                                                                    <span className="text-gray-400 font-medium">
                                                                        {schedulesForFeed.length} / 8
                                                                    </span>
                                                                </button>

                                                                {canManageSchedules && schedulesForFeed.length < 8 && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setAddingScheduleFeed(feed)}
                                                                        className="inline-flex items-center gap-1 rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#1A1A1E] px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-200 hover:border-[#004C4B] dark:hover:border-[#00E5A3] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition cursor-pointer"
                                                                    >
                                                                        <Plus size={12} />
                                                                        <span>Add schedule</span>
                                                                    </button>
                                                                )}
                                                            </div>

                                                            {/* Next Schedule Line */}
                                                            {feed.nextSchedule && (
                                                                <p className="text-[11px] text-gray-400">
                                                                    Next: {feed.nextSchedule.name} ·{" "}
                                                                    {new Date(feed.nextSchedule.runAt).toLocaleString([], {
                                                                        month: "short",
                                                                        day: "numeric",
                                                                        year: "numeric",
                                                                        hour: "numeric",
                                                                        minute: "2-digit",
                                                                    })}
                                                                    {feed.nextSchedule.recipe?.name
                                                                        ? ` · ${feed.nextSchedule.recipe.name}`
                                                                        : ""}
                                                                </p>
                                                            )}

                                                            {!isSchedCollapsed && (
                                                                schedulesForFeed.length === 0 ? (
                                                                    <p className="text-xs text-gray-400 pl-5">
                                                                        No fertigation schedules configured for this feed.
                                                                    </p>
                                                                ) : (
                                                                    <div className="rounded-lg border border-gray-200/80 dark:border-gray-800/80 bg-white dark:bg-[#0D0D0D] divide-y divide-gray-100 dark:divide-gray-800/80">
                                                                        {schedulesForFeed.map((sched) => (
                                                                            <div
                                                                                key={sched.id}
                                                                                className="px-4 py-3 space-y-1"
                                                                            >
                                                                                <div className="flex items-center justify-between gap-2">
                                                                                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                                                                                        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                                                                                            {sched.name}
                                                                                        </p>
                                                                                        {sched.startWithDrain && (
                                                                                            <span className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#D7E8DF] text-[#1E5440] dark:bg-[#1C3A32] dark:text-[#6EE7B7]">
                                                                                                Drain first
                                                                                            </span>
                                                                                        )}
                                                                                    </div>

                                                                                    <div className="flex items-center gap-2 shrink-0">
                                                                                        {canManageSchedules ? (
                                                                                            <button
                                                                                                type="button"
                                                                                                role="switch"
                                                                                                aria-checked={sched.isEnabled}
                                                                                                aria-label={sched.isEnabled ? "Disable schedule" : "Enable schedule"}
                                                                                                disabled={togglingScheduleId === sched.id}
                                                                                                onClick={async () => {
                                                                                                    setTogglingScheduleId(sched.id);
                                                                                                    try {
                                                                                                        await updateFertigationSchedule(sched.id, {
                                                                                                            name: sched.name,
                                                                                                            recipeId: sched.recipe.id,
                                                                                                            cronExpression: sched.cronExpression,
                                                                                                            fillLevelLitres: sched.fillLevelLitres,
                                                                                                            startWithDrain: sched.startWithDrain,
                                                                                                            isEnabled: !sched.isEnabled,
                                                                                                        });
                                                                                                        await refetchFeedSchedules(feed.id);
                                                                                                        refetchFeeds();
                                                                                                    } catch {
                                                                                                        // ignore
                                                                                                    } finally {
                                                                                                        setTogglingScheduleId(null);
                                                                                                    }
                                                                                                }}
                                                                                                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-50 ${sched.isEnabled
                                                                                                    ? "bg-[#004C4B] dark:bg-[#00E5A3]"
                                                                                                    : "bg-gray-300 dark:bg-gray-700"
                                                                                                    }`}
                                                                                            >
                                                                                                <span
                                                                                                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white dark:bg-[#0D0D0D] transition-transform ${sched.isEnabled ? "translate-x-4.5" : "translate-x-1"
                                                                                                        }`}
                                                                                                />
                                                                                            </button>
                                                                                        ) : (
                                                                                            <span
                                                                                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${sched.isEnabled
                                                                                                    ? "bg-[#D7E8DF] text-[#1E5440] dark:bg-[#1C3A32] dark:text-[#6EE7B7]"
                                                                                                    : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                                                                                                    }`}
                                                                                            >
                                                                                                {sched.isEnabled ? "Enabled" : "Disabled"}
                                                                                            </span>
                                                                                        )}

                                                                                        {canManageSchedules && (
                                                                                            <div className="relative">
                                                                                                <button
                                                                                                    type="button"
                                                                                                    onClick={(e) => {
                                                                                                        e.stopPropagation();
                                                                                                        setScheduleMenuId((prev) =>
                                                                                                            prev === sched.id ? null : sched.id
                                                                                                        );
                                                                                                    }}
                                                                                                    aria-label="Schedule options"
                                                                                                    className="p-1.5 rounded-full text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer"
                                                                                                >
                                                                                                    <MoreVertical size={14} />
                                                                                                </button>

                                                                                                {scheduleMenuId === sched.id && (
                                                                                                    <div
                                                                                                        onClick={(e) => e.stopPropagation()}
                                                                                                        className="absolute right-0 top-full mt-1 w-44 rounded-xl bg-white dark:bg-[#1C1C1E] border border-gray-200 dark:border-gray-800 shadow-xl py-1.5 z-30"
                                                                                                    >
                                                                                                        <button
                                                                                                            type="button"
                                                                                                            onClick={() => {
                                                                                                                setScheduleMenuId(null);
                                                                                                                setUpdatingSchedule({ feed, schedule: sched });
                                                                                                            }}
                                                                                                            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#E8F2EF] dark:hover:bg-[#102A27] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition text-left cursor-pointer"
                                                                                                        >
                                                                                                            <Pencil size={12} />
                                                                                                            <span>Update Schedule</span>
                                                                                                        </button>
                                                                                                        <div className="my-1 border-t border-gray-100 dark:border-gray-800" />
                                                                                                        <button
                                                                                                            type="button"
                                                                                                            onClick={() => {
                                                                                                                setScheduleMenuId(null);
                                                                                                                setDeletingSchedule({ feedId: feed.id, schedule: sched });
                                                                                                            }}
                                                                                                            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition text-left cursor-pointer"
                                                                                                        >
                                                                                                            <Trash2 size={12} />
                                                                                                            <span>Delete Schedule</span>
                                                                                                        </button>
                                                                                                    </div>
                                                                                                )}
                                                                                            </div>
                                                                                        )}
                                                                                    </div>
                                                                                </div>

                                                                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                                                                    {formatFertigationCronHuman(sched.cronExpression)}
                                                                                </p>
                                                                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                                                                    Recipe{" "}
                                                                                    <strong className="font-medium text-gray-700 dark:text-gray-200">
                                                                                        {sched.recipe.name}
                                                                                    </strong>{" "}
                                                                                    · Fill to{" "}
                                                                                    <strong className="font-medium text-gray-700 dark:text-gray-200">
                                                                                        {sched.fillLevelLitres.toLocaleString()} L
                                                                                    </strong>
                                                                                </p>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                )
                                                            )}
                                                        </div>
                                                    );
                                                })()}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Recipes Card (Fertigator Devices Only) */}
                    {activeTab === "fertigation" && isFertigator && (
                        <div className="rounded-xl bg-[var(--surface)] border border-[var(--card-border)] p-5 shadow-[var(--shadow-card)]">
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                                <div className="flex items-center gap-2">
                                    <h2 className="text-base sm:text-lg font-semibold text-[var(--foreground)]">
                                        Recipes
                                    </h2>
                                    <span className="rounded-md bg-[var(--surface-muted)] border border-[var(--border)] px-2 py-0.5 text-xs font-medium text-[var(--text-hint)]">
                                        {recipes.length}
                                    </span>
                                </div>
                                {canManageRecipes && recipes.length < 8 && (
                                    <button
                                        type="button"
                                        onClick={() => setIsAddRecipeOpen(true)}
                                        className="inline-flex h-8 items-center rounded-lg bg-[var(--color-primary)] dark:bg-[var(--color-accent-mint)] px-3 text-xs font-medium text-white dark:text-[#001A1A] hover:opacity-90 transition-opacity cursor-pointer"
                                    >
                                        Add recipe
                                    </button>
                                )}
                            </div>

                            {recipesError ? (
                                <div className="rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 p-3 flex items-center gap-2 text-xs text-red-600 dark:text-red-400">
                                    <AlertCircle size={15} className="shrink-0" />
                                    <span>{recipesError}</span>
                                </div>
                            ) : recipesLoading ? (
                                <div className="py-8 flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                    <RefreshCw size={16} className="animate-spin text-[#004C4B] dark:text-[#00E5A3]" />
                                    <span>Loading recipes...</span>
                                </div>
                            ) : recipes.length === 0 ? (
                                <div className="py-8 text-center">
                                    <p className="text-sm text-gray-400">
                                        No recipes configured for this fertigator.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {recipes.map((recipe) => {
                                        const primaryStep = recipe.steps.find((s) => s.mode !== "Ph");
                                        const primaryMode = primaryStep?.mode ?? recipe.steps[0]?.mode ?? "Ec";
                                        const modeBadgeClass =
                                            primaryMode === "Ph"
                                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                                                : "bg-[#D7E8DF] text-[#1E5440] dark:bg-[#1C3A32] dark:text-[#6EE7B7]";

                                        return (
                                            <div
                                                key={recipe.id}
                                                className="rounded-xl border border-gray-200 dark:border-gray-800 bg-[#EEF4F1]/40 dark:bg-[#142623]/40 p-4 sm:p-5 space-y-3"
                                            >
                                                {/* Top Row: Recipe Name + Mode Badge + 3-dot Menu */}
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                                                        <p className="text-sm sm:text-base font-semibold text-gray-900 dark:text-gray-100 truncate">
                                                            {recipe.name}
                                                        </p>
                                                        <span
                                                            className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${modeBadgeClass}`}
                                                        >
                                                            {primaryMode === "Ec" ? "EC" : primaryMode === "Ph" ? "pH" : primaryMode}
                                                        </span>
                                                        {recipe.finalEc !== null && (
                                                            <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300">
                                                                Final EC {recipe.finalEc} mS/cm
                                                            </span>
                                                        )}
                                                    </div>

                                                    {canManageRecipes && (
                                                        <div className="relative shrink-0">
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setRecipeMenuId((prev) =>
                                                                        prev === recipe.id ? null : recipe.id
                                                                    );
                                                                }}
                                                                aria-label="Recipe options"
                                                                className="p-1.5 rounded-full text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-200/50 dark:hover:bg-gray-800 cursor-pointer transition"
                                                            >
                                                                <MoreVertical size={15} />
                                                            </button>

                                                            {recipeMenuId === recipe.id && (
                                                                <div
                                                                    onClick={(e) => e.stopPropagation()}
                                                                    className="absolute right-0 top-full mt-1 w-44 rounded-xl bg-white dark:bg-[#1C1C1E] border border-gray-200 dark:border-gray-800 shadow-xl py-1.5 z-30"
                                                                >
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setRecipeMenuId(null);
                                                                            setUpdatingRecipe(recipe);
                                                                        }}
                                                                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#E8F2EF] dark:hover:bg-[#102A27] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition text-left cursor-pointer"
                                                                    >
                                                                        <Pencil size={12} />
                                                                        <span>Update Recipe</span>
                                                                    </button>
                                                                    <div className="my-1 border-t border-gray-100 dark:border-gray-800" />
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setRecipeMenuId(null);
                                                                            setDeletingRecipe(recipe);
                                                                        }}
                                                                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition text-left cursor-pointer"
                                                                    >
                                                                        <Trash2 size={12} />
                                                                        <span>Delete Recipe</span>
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Metadata line */}
                                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                                                    <span>
                                                        Steps{" "}
                                                        <strong className="text-gray-700 dark:text-gray-200">
                                                            {recipe.steps.length}
                                                        </strong>
                                                    </span>
                                                    {primaryMode === "Ec" && (
                                                        <>
                                                            <span>·</span>
                                                            <span>
                                                                Total EC{" "}
                                                                <strong className="text-gray-700 dark:text-gray-200">
                                                                    {recipe.steps
                                                                        .filter((s) => s.mode === "Ec" && s.value !== null)
                                                                        .reduce((acc, s) => acc + (s.value ?? 0), 0)
                                                                        .toFixed(2).replace(/\.?0+$/, "")}{" "}
                                                                    mS/cm
                                                                </strong>
                                                            </span>
                                                        </>
                                                    )}
                                                </div>

                                                {/* Steps list */}
                                                {recipe.steps.length > 0 && (
                                                    <div className="rounded-lg border border-gray-200/80 dark:border-gray-800/80 bg-white dark:bg-[#0D0D0D] divide-y divide-gray-100 dark:divide-gray-800/80">
                                                        {recipe.steps.map((step) => {
                                                            const valueDisplay =
                                                                step.mode === "Ph"
                                                                    ? `pH ${step.low ?? "—"} – ${step.high ?? "—"}`
                                                                    : step.mode === "Ec"
                                                                        ? `+${step.value ?? "—"} mS/cm`
                                                                        : step.mode === "Rate"
                                                                            ? `${step.value ?? "—"} ml/L`
                                                                            : step.mode === "Ratio"
                                                                                ? `1 : ${step.value ?? "—"}`
                                                                                : `${step.value ?? "—"} s`;

                                                            return (
                                                                <div
                                                                    key={step.number}
                                                                    className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                                                                >
                                                                    <div className="flex items-center gap-2 min-w-0">
                                                                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#E8F2EF] dark:bg-[#102A27] text-[#004C4B] dark:text-[#00E5A3] text-[11px] font-bold shrink-0">
                                                                            {step.number}
                                                                        </span>
                                                                        <span className="font-medium text-gray-800 dark:text-gray-100 truncate">
                                                                            {step.mode === "Ph"
                                                                                ? "Acid / Base Tanks"
                                                                                : step.tank
                                                                                    ? step.tank.name
                                                                                    : "Deleted Tank"}
                                                                        </span>
                                                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300 shrink-0">
                                                                            {step.mode === "Ec" ? "EC" : step.mode === "Ph" ? "pH" : step.mode}
                                                                        </span>
                                                                    </div>
                                                                    <span className="font-semibold text-gray-900 dark:text-gray-100 shrink-0">
                                                                        {valueDisplay}
                                                                    </span>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {/* History Tab (Fertigator Devices Only) */}
                    {activeTab === "history" && isFertigator && (
                        <div className="rounded-xl bg-[var(--surface)] border border-[var(--card-border)] p-4 sm:p-5 shadow-[var(--shadow-card)]">
                            <FertigationCyclesView deviceId={deviceId} embedded />
                        </div>
                    )}
                </div>
            )}

            {/* Rename Device Modal */}
            {device && (
                <RenameDeviceModal
                    device={device}
                    isOpen={isRenameModalOpen}
                    onClose={() => setIsRenameModalOpen(false)}
                    onDeviceRenamed={() => {
                        refetch();
                    }}
                />
            )}

            {/* Rename Sensor Modal */}
            {renamingSensor && (
                <RenameSensorModal
                    sensor={renamingSensor}
                    isOpen={true}
                    onClose={() => setRenamingSensor(null)}
                    onSensorRenamed={() => {
                        refetch();
                        setRenamingSensor(null);
                    }}
                />
            )}

            {/* Add Sensor Modal */}
            {device && (
                <AddSensorModal
                    deviceId={deviceId}
                    isOpen={isAddSensorOpen}
                    onClose={() => setIsAddSensorOpen(false)}
                    onSensorAdded={() => {
                        refetch();
                    }}
                />
            )}

            {/* Add Actuator Modal */}
            {device && (
                <AddActuatorModal
                    deviceId={deviceId}
                    deviceType={device.deviceType}
                    isOpen={isAddActuatorOpen}
                    onClose={() => setIsAddActuatorOpen(false)}
                    onActuatorAdded={() => {
                        refetch();
                    }}
                />
            )}

            {/* Add Fertilizer Tank Modal */}
            {device && isFertigator && (
                <AddFertilizerTankModal
                    deviceId={deviceId}
                    farmId={device.assignment?.farmId ?? 0}
                    isOpen={isAddTankOpen}
                    onClose={() => setIsAddTankOpen(false)}
                    onTankAdded={() => {
                        refetchTanks();
                    }}
                />
            )}

            {/* Update Fertilizer Tank Modal */}
            {device && isFertigator && (
                <UpdateFertilizerTankModal
                    tank={updatingTank}
                    farmId={device.assignment?.farmId ?? 0}
                    isOpen={!!updatingTank}
                    onClose={() => setUpdatingTank(null)}
                    onTankUpdated={() => {
                        refetchTanks();
                        setUpdatingTank(null);
                    }}
                />
            )}

            {/* Delete Fertilizer Tank Modal */}
            <DeleteFertilizerTankModal
                tank={deletingTank}
                isOpen={!!deletingTank}
                onClose={() => setDeletingTank(null)}
                onTankDeleted={() => {
                    refetchTanks();
                    setDeletingTank(null);
                }}
            />

            {/* Add Process Tank Modal */}
            {device && isFertigator && (
                <AddProcessTankModal
                    deviceId={deviceId}
                    farmId={device.assignment?.farmId ?? 0}
                    isOpen={isAddProcessTankOpen}
                    onClose={() => setIsAddProcessTankOpen(false)}
                    onTankAdded={() => {
                        refetchProcessTanks();
                    }}
                />
            )}

            {/* Update Feed Irrigation Modal */}
            {device && isFertigator && (
                <UpdateFeedIrrigationModal
                    irrigation={editingIrrigation}
                    farmId={device.assignment?.farmId ?? 0}
                    isOpen={!!editingIrrigation}
                    onClose={() => setEditingIrrigation(null)}
                    onIrrigationUpdated={() => {
                        refetchFeedIrrigations();
                        setEditingIrrigation(null);
                    }}
                />
            )}

            {/* Add Feed Irrigation Modal */}
            {device && isFertigator && (
                <AddFeedIrrigationModal
                    feedId={addingIrrigationFeed?.id ?? null}
                    feedLabel={addingIrrigationFeed?.label ?? ""}
                    farmId={device.assignment?.farmId ?? 0}
                    isOpen={!!addingIrrigationFeed}
                    onClose={() => setAddingIrrigationFeed(null)}
                    onIrrigationAdded={() => {
                        refetchFeedIrrigations();
                    }}
                />
            )}

            {/* Delete Feed Irrigation Modal */}
            <DeleteFeedIrrigationModal
                irrigation={deletingIrrigation}
                isOpen={!!deletingIrrigation}
                onClose={() => setDeletingIrrigation(null)}
                onIrrigationDeleted={() => {
                    refetchFeedIrrigations();
                    setDeletingIrrigation(null);
                }}
            />

            {/* Add Feed Modal */}
            {device && isFertigator && (
                <AddFeedModal
                    deviceId={deviceId}
                    farmId={device.assignment?.farmId ?? 0}
                    isOpen={isAddFeedOpen}
                    onClose={() => setIsAddFeedOpen(false)}
                    onFeedAdded={() => {
                        refetchFeeds();
                    }}
                />
            )}

            {/* Update Feed Modal */}
            {device && isFertigator && (
                <UpdateFeedModal
                    feed={updatingFeed}
                    farmId={device.assignment?.farmId ?? 0}
                    isOpen={!!updatingFeed}
                    onClose={() => setUpdatingFeed(null)}
                    onFeedUpdated={() => {
                        refetchFeeds();
                        refetchFeedIrrigations();
                        setUpdatingFeed(null);
                    }}
                />
            )}

            {/* Delete Feed Modal */}
            <DeleteFeedModal
                feed={deletingFeed}
                feedLabel={deletingFeed ? formatFeedAreaTitle(deletingFeed.area) : ""}
                isOpen={!!deletingFeed}
                onClose={() => setDeletingFeed(null)}
                onFeedDeleted={() => {
                    refetchFeeds();
                    refetchFeedIrrigations();
                    setDeletingFeed(null);
                }}
            />

            {/* Update Feed Set Level Modal */}
            <UpdateFeedSetLevelModal
                feed={setLevelFeed}
                feedLabel={setLevelFeed ? formatFeedAreaTitle(setLevelFeed.area) : ""}
                isOpen={!!setLevelFeed}
                onClose={() => setSetLevelFeed(null)}
                onUpdated={() => {
                    refetchFeeds();
                    setSetLevelFeed(null);
                }}
            />

            {/* Add / Update Recipe Modal */}
            {device && isFertigator && (
                <RecipeFormModal
                    deviceId={deviceId}
                    recipe={updatingRecipe}
                    fertilizerTanks={fertilizerTanks}
                    isOpen={isAddRecipeOpen || !!updatingRecipe}
                    onClose={() => {
                        setIsAddRecipeOpen(false);
                        setUpdatingRecipe(null);
                    }}
                    onSaved={() => {
                        refetchRecipes();
                    }}
                />
            )}

            {/* Delete Recipe Modal */}
            <DeleteRecipeModal
                recipe={deletingRecipe}
                isOpen={!!deletingRecipe}
                onClose={() => setDeletingRecipe(null)}
                onRecipeDeleted={() => {
                    refetchRecipes();
                    setDeletingRecipe(null);
                }}
            />

            {/* Add / Update Fertigation Schedule Modal */}
            {device && isFertigator && (
                <FertigationScheduleFormModal
                    feed={addingScheduleFeed ?? updatingSchedule?.feed ?? null}
                    feedLabel={
                        addingScheduleFeed
                            ? formatFeedAreaTitle(addingScheduleFeed.area)
                            : updatingSchedule
                                ? formatFeedAreaTitle(updatingSchedule.feed.area)
                                : ""
                    }
                    schedule={updatingSchedule?.schedule ?? null}
                    recipes={recipes}
                    isOpen={!!addingScheduleFeed || !!updatingSchedule}
                    onClose={() => {
                        setAddingScheduleFeed(null);
                        setUpdatingSchedule(null);
                    }}
                    onSaved={(fId) => {
                        refetchFeedSchedules(fId);
                        refetchFeeds();
                    }}
                />
            )}

            {/* Delete Fertigation Schedule Modal */}
            <DeleteFertigationScheduleModal
                schedule={deletingSchedule?.schedule ?? null}
                feedId={deletingSchedule?.feedId ?? null}
                isOpen={!!deletingSchedule}
                onClose={() => setDeletingSchedule(null)}
                onScheduleDeleted={(fId) => {
                    refetchFeedSchedules(fId);
                    refetchFeeds();
                    setDeletingSchedule(null);
                }}
            />

            {/* Delete Sensor Modal */}
            <DeleteSensorModal
                sensor={deletingSensor}
                isOpen={!!deletingSensor}
                onClose={() => setDeletingSensor(null)}
                onSensorDeleted={() => {
                    refetch();
                    setDeletingSensor(null);
                }}
            />

            {/* Update Sensor Area Modal */}
            <UpdateSensorAreaModal
                sensor={areaSensor}
                farmId={device?.assignment?.farmId ?? 0}
                isOpen={!!areaSensor}
                onClose={() => setAreaSensor(null)}
                onAreaUpdated={() => {
                    refetch();
                    setAreaSensor(null);
                }}
            />

            {/* Update Sensor Calibration Modal */}
            <UpdateSensorCalibrationModal
                sensor={calibrationSensor}
                isOpen={!!calibrationSensor}
                onClose={() => setCalibrationSensor(null)}
                onCalibrationUpdated={(sensorId, slots) => {
                    const isOn = slots.some((v) => v !== null && v !== undefined);
                    setCalibrationStatusMap((prev) => ({
                        ...prev,
                        [sensorId]: isOn,
                    }));
                    refetch();
                    setCalibrationSensor(null);
                }}
            />

            {/* Rename Actuator Modal */}
            {renamingActuator && (
                <RenameActuatorModal
                    actuator={renamingActuator}
                    isOpen={true}
                    onClose={() => setRenamingActuator(null)}
                    onActuatorRenamed={() => {
                        refetch();
                        setRenamingActuator(null);
                    }}
                />
            )}

            {/* Update Actuator Modal */}
            {updatingActuator && (
                <UpdateActuatorModal
                    actuator={updatingActuator}
                    isOpen={true}
                    onClose={() => setUpdatingActuator(null)}
                    onActuatorUpdated={() => {
                        refetch();
                        setUpdatingActuator(null);
                    }}
                />
            )}

            {/* Update Actuator Area Modal */}
            <UpdateActuatorAreaModal
                actuator={areaActuator}
                farmId={device?.assignment?.farmId ?? 0}
                isOpen={!!areaActuator}
                onClose={() => setAreaActuator(null)}
                onAreaUpdated={() => {
                    refetch();
                    setAreaActuator(null);
                }}
            />

            {/* Delete Actuator Modal */}
            <DeleteActuatorModal
                actuator={deletingActuator}
                isOpen={!!deletingActuator}
                onClose={() => setDeletingActuator(null)}
                onActuatorDeleted={() => {
                    refetch();
                    setDeletingActuator(null);
                }}
            />

            {/* Set Actuator Mode Modal */}
            {modeActuator && (
                <SetActuatorModeModal
                    actuator={modeActuator}
                    isOpen={true}
                    onClose={() => setModeActuator(null)}
                    onModeChanged={() => {
                        refetch();
                        setModeActuator(null);
                    }}
                />
            )}

            {/* Set Actuator Override Modal */}
            {overrideActuator && (
                <SetActuatorOverrideModal
                    actuator={overrideActuator}
                    isOpen={true}
                    onClose={() => setOverrideActuator(null)}
                    onOverrideSet={() => {
                        refetch();
                        setOverrideActuator(null);
                    }}
                />
            )}

            {/* Update Device Modal */}
            {device && (
                <EditDeviceModal
                    device={device}
                    isOpen={isEditModalOpen}
                    onClose={() => setIsEditModalOpen(false)}
                    onDeviceUpdated={() => {
                        refetch();
                    }}
                />
            )}

            {/* Move Device Modal */}
            {device && (
                <MoveDeviceModal
                    device={device}
                    isOpen={isMoveModalOpen}
                    onClose={() => setIsMoveModalOpen(false)}
                    onDeviceMoved={() => {
                        refetch();
                    }}
                />
            )}

            {/* Delete Device Modal */}
            {device && (
                <DeleteDeviceModal
                    device={device}
                    isOpen={isDeleteModalOpen}
                    onClose={() => setIsDeleteModalOpen(false)}
                    onDeviceDeleted={() => {
                        void queryClient.invalidateQueries({ queryKey: queryKeys.devices.all });
                        void queryClient.invalidateQueries({ queryKey: queryKeys.farms.all });
                        if (typeof window !== "undefined" && window.history.length > 1) {
                            router.back();
                        } else {
                            router.push("/farm");
                        }
                    }}
                />
            )}
        </div>
    );
}
