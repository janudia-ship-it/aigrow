
"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getDevicesBasePath } from "@/features/devices/utils/device-routes";
import { useFarmById } from "../hooks/use-farm-by-id";
import { useFarmMembers } from "../hooks/use-farm-members";
import { useDeviceById } from "@/features/devices/hooks/use-device-by-id";
import { useLiveDevice } from "@/features/devices/hooks/use-live-device";
import type { DeviceLive } from "@/features/devices/types/live.types";
import type { FarmDetails } from "../types/farm.types";
import { canEditFarmProperties, canAddDevices, canEditDeviceName } from "../utils/permissions";
import DeviceList from "@/features/devices/components/device-list";
import type { UserProfile } from "@/features/auth/types/auth.types";

import {
    ArrowRight
} from "lucide-react";
import FarmZones from "./farm-zones";
import FarmMembers from "./farm-members";
import { Skeleton } from "@/components/ui/skeleton";

// Farm data passed from FarmList
interface Farm {
    id: number;
    name: string;
    address: string;
    latitude: number | null;
    longitude: number | null;
    utcOffset?: string;
    timeZoneId?: string;
    sizeAcre: number | null;
}

interface FarmCardProps {
    farm: Farm;
    currentUser?: UserProfile | null;
}

export default function FarmCard({ farm, currentUser }: FarmCardProps) {
    const pathname = usePathname();
    const devicesBase = getDevicesBasePath(pathname);
    const [isEditing, setIsEditing] = useState(false);

    // Get farm members to check assigned permissions for this farm
    const { members } = useFarmMembers(farm.id);
    const currentMember = members.find(
        (m) =>
            (currentUser?.id && m.userId === currentUser.id) ||
            (currentUser?.userName && m.userName === currentUser.userName)
    );

    // Rule: admin / superadmin OR permissions.farm == "Manage"
    const hasEditPermission = canEditFarmProperties(
        currentUser,
        currentMember?.permissions
    );

    // Rule: ONLY admin or superadmin can add devices
    const canCreateDevices = canAddDevices(currentUser);

    // Rule: admin, superadmin, or device manager can rename devices
    const canRename = canEditDeviceName(currentUser, currentMember?.permissions);

    const queryClient = useQueryClient();

    // Get complete farm details
    const {
        farmDetails,
        loading: detailsLoading,
        error: detailsError,
        refetch: refetchFarmDetails,
    } = useFarmById(farm.id);

    const weatherDeviceId =
        farmDetails?.weather?.find((w) => w.deviceId !== null)?.deviceId ?? null;
    const { device: weatherDevice } = useDeviceById(weatherDeviceId);

    const handleWeatherLive = useCallback(
        (payload: DeviceLive) => {
            if (!weatherDevice?.sensors?.length) {
                void refetchFarmDetails();
                return;
            }

            const sensorValueMap = new Map<number, number | null>(
                payload.sensors.map((s) => [s.id, s.value])
            );

            let temperature: number | null | undefined;
            let humidity: number | null | undefined;
            let windSpeed: number | null | undefined;
            let windDirection: number | null | undefined;
            let rainLastHour: number | null | undefined;

            for (const sensor of weatherDevice.sensors) {
                if (!sensorValueMap.has(sensor.id)) continue;
                const val = sensorValueMap.get(sensor.id) ?? null;
                const st = (sensor.sensorType || "").toLowerCase();

                if (st.includes("temp")) {
                    temperature = val;
                } else if (st.includes("humid")) {
                    humidity = val;
                } else if (st.includes("wind") && st.includes("speed")) {
                    windSpeed = val;
                } else if (st.includes("wind") && st.includes("dir")) {
                    windDirection = val;
                } else if (st.includes("rain")) {
                    rainLastHour = val;
                }
            }

            queryClient.setQueryData<FarmDetails | null>(
                queryKeys.farms.detail(farm.id),
                (prev) => {
                    if (!prev) return prev;
                    return {
                        ...prev,
                        weather: prev.weather.map((w) => {
                            if (w.deviceId !== payload.deviceId) return w;
                            return {
                                ...w,
                                fetchedAt: payload.lastSeenAt ?? w.fetchedAt,
                                temperature: temperature !== undefined ? temperature : w.temperature,
                                humidity: humidity !== undefined ? humidity : w.humidity,
                                windSpeed: windSpeed !== undefined ? windSpeed : w.windSpeed,
                                windDirection:
                                    windDirection !== undefined ? windDirection : w.windDirection,
                                rainLastHour:
                                    rainLastHour !== undefined ? rainLastHour : w.rainLastHour,
                            };
                        }),
                    };
                }
            );
        },
        [weatherDevice, queryClient, farm.id, refetchFarmDetails]
    );

    const handleWeatherReload = useCallback(() => {
        void refetchFarmDetails();
    }, [refetchFarmDetails]);

    const { connectionState: weatherLiveState } = useLiveDevice({
        deviceId: weatherDeviceId,
        enabled: Boolean(weatherDeviceId),
        onDeviceLive: handleWeatherLive,
        onDeviceRemoved: handleWeatherReload,
        onReconnected: handleWeatherReload,
    });

    return (
        <div className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">

                {/* Farm Properties Card */}
                <div className="min-w-0 h-full flex flex-col rounded-xl p-5 shadow-[var(--shadow-card)] bg-[var(--surface)] border border-[var(--card-border)]">

                    <div className="flex items-center justify-between pb-3 mb-3 ">
                        <h2 className="text-base sm:text-lg font-semibold text-[var(--text-heading)]">
                            Property Facts
                        </h2>

                        {hasEditPermission && (
                            <Link
                                href={`/farm/${farm.id}/edit`}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] dark:bg-[var(--color-accent-mint)] px-3 py-1.5 text-xs font-medium text-white dark:text-[#001A1A] hover:opacity-90 transition-opacity cursor-pointer"
                            >
                                Edit
                            </Link>
                        )}
                    </div>
                    <div className="divide-y divide-[var(--border)]">

                        {/* Farm Name */}
                        <div className="flex items-center justify-between gap-3 py-2.5">
                            <p className="text-xs sm:text-sm text-[var(--text-hint)]">
                                Farm Name
                            </p>

                            <p className="text-xs sm:text-sm font-medium text-[var(--foreground)] text-right max-w-[60%] truncate">
                                {farm.name}
                            </p>
                        </div>

                        {/* Location */}
                        <div className="flex items-center justify-between gap-3 py-2.5">
                            <p className="text-xs sm:text-sm text-[var(--text-hint)]">
                                Location
                            </p>

                            <p className="text-xs sm:text-sm font-medium text-[var(--foreground)] text-right max-w-[60%] truncate">
                                {farm.address}
                            </p>
                        </div>

                        {/* Latitude / Longitude */}
                        <div className="flex items-center justify-between gap-3 py-2.5">
                            <p className="text-xs sm:text-sm text-[var(--text-hint)]">
                                Latitude / Longitude
                            </p>

                            <p className="text-xs sm:text-sm font-mono font-medium text-[var(--foreground)] text-right">
                                {farm.latitude ?? "N/A"},
                                {" "}
                                {farm.longitude ?? "N/A"}
                            </p>
                        </div>

                        {/* Time Zone */}
                        <div className="flex items-center justify-between gap-3 py-2.5">
                            <p className="text-xs sm:text-sm text-[var(--text-hint)]">
                                Time Zone
                            </p>

                            <p className="text-xs sm:text-sm font-mono font-medium text-[var(--foreground)] text-right">
                                {(() => {
                                    const rawTz =
                                        farm.utcOffset ||
                                        farmDetails?.utcOffset ||
                                        farm.timeZoneId ||
                                        farmDetails?.timeZoneId;
                                    if (!rawTz) return "N/A";
                                    if (rawTz.startsWith("+") || rawTz.startsWith("-")) {
                                        return `UTC ${rawTz}`;
                                    }
                                    return rawTz;
                                })()}
                            </p>
                        </div>

                        {/* Farm Area */}
                        <div className="flex items-center justify-between gap-3 py-2.5">
                            <p className="text-xs sm:text-sm text-[var(--text-hint)]">
                                Farm Area
                            </p>

                            <p className="text-xs sm:text-sm font-mono font-medium text-[var(--foreground)] text-right">
                                {farm.sizeAcre}
                            </p>
                        </div>
                    </div>

                </div>

                {/* Weather Details Card */}
                <div className="min-w-0 h-full flex flex-col rounded-xl border border-[var(--card-border)] p-5 shadow-[var(--shadow-card)] bg-[var(--surface)]">

                    <div className="flex items-center justify-between gap-2 pb-3 mb-3 ">
                        <div className="flex items-center gap-2">
                            <h2 className="text-base sm:text-lg font-semibold text-[var(--text-heading)]">
                                Current Weather
                            </h2>
                            {weatherLiveState === "connected" && (
                                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-[#00E5A3]">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-[#00E5A3] animate-pulse" />
                                    Live
                                </span>
                            )}
                        </div>
                        {!detailsLoading && !detailsError && farmDetails && farmDetails.weather.length > 0 && farmDetails.weather[0]?.deviceId && (
                            <Link
                                href={`${devicesBase}/${farmDetails.weather[0].deviceId}`}
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--text-heading)] hover:bg-[var(--color-fertigating-bg-light)] dark:hover:bg-[var(--color-fertigating-bg-dark)] transition-colors shrink-0"
                            >
                                <span>{farmDetails.weather[0].source}</span>
                                <ArrowRight size={11} />
                            </Link>
                        )}
                    </div>

                    {detailsLoading && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 py-2">
                            {Array.from({ length: 3 }).map((_, idx) => (
                                <div key={idx} className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-3 space-y-2">
                                    <Skeleton className="h-3.5 w-20" />
                                    <Skeleton className="h-5 w-16" />
                                </div>
                            ))}
                        </div>
                    )}

                    {detailsError && (
                        <p className="text-sm text-red-500 py-3">
                            {detailsError}
                        </p>
                    )}

                    {!detailsLoading && !detailsError && farmDetails && (

                        farmDetails.weather.length === 0 ? (

                            <p className="text-sm text-[var(--text-hint)] py-3">
                                No weather information available.
                            </p>

                        ) : (

                            <div className="flex-1 flex flex-col justify-between gap-4">

                                {farmDetails.weather.map((weather, index) => (

                                    <div
                                        key={`${weather.deviceId ?? weather.source}-${index}`}
                                        className="flex-1 flex flex-col justify-between gap-4"
                                    >
                                        {index > 0 && weather.deviceId && (
                                            <div className="flex items-center justify-end">
                                                <Link
                                                    href={`${devicesBase}/${weather.deviceId}`}
                                                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--text-heading)] hover:bg-[var(--color-fertigating-bg-light)] dark:hover:bg-[var(--color-fertigating-bg-dark)] transition-colors shrink-0"
                                                >
                                                    <span>{weather.source}</span>
                                                    <ArrowRight size={11} />
                                                </Link>
                                            </div>
                                        )}

                                        {/* Main Weather Row: Icon + Temp on Left, Metrics on Right */}
                                        <div className="flex flex-col sm:flex-row sm:items-center gap-5 flex-1">
                                            {/* Left: Weather Icon & Temperature */}
                                            <div className="sm:w-36 shrink-0 flex flex-col items-center justify-center text-center py-2">
                                                <img
                                                    src="/Images/Weather Icons/sun.png"
                                                    alt="Temperature"
                                                    className="w-16 h-16 object-contain mb-2"
                                                />
                                                <p className="text-2xl sm:text-3xl font-bold font-mono text-[var(--foreground)] tabular-nums">
                                                    {weather.temperature ?? "N/A"}°C
                                                </p>
                                                {!weather.deviceId && weather.source && (
                                                    <p className="text-xs text-[var(--text-hint)] mt-1 truncate max-w-full">
                                                        {weather.source}
                                                    </p>
                                                )}
                                            </div>

                                            {/* Right: Weather Metrics */}
                                            <div className="flex-1 min-w-0 divide-y divide-[var(--border)]">

                                                <div className="flex items-center justify-between gap-3 py-2.5">
                                                    <p className="text-xs sm:text-sm text-[var(--text-hint)]">
                                                        Humidity
                                                    </p>

                                                    <p className="text-xs sm:text-sm font-mono font-medium text-[var(--foreground)] text-right">
                                                        {weather.humidity ?? "N/A"} %
                                                    </p>
                                                </div>

                                                <div className="flex items-center justify-between gap-3 py-2.5">
                                                    <p className="text-xs sm:text-sm text-[var(--text-hint)]">
                                                        Wind Speed
                                                    </p>

                                                    <p className="text-xs sm:text-sm font-mono font-medium text-[var(--foreground)] text-right">
                                                        {weather.windSpeed ?? "N/A"} m/s
                                                    </p>
                                                </div>

                                                <div className="flex items-center justify-between gap-3 py-2.5">
                                                    <p className="text-xs sm:text-sm text-[var(--text-hint)]">
                                                        Wind Direction
                                                    </p>

                                                    <p className="text-xs sm:text-sm font-mono font-medium text-[var(--foreground)] text-right">
                                                        {weather.windDirection ?? "N/A"}
                                                    </p>
                                                </div>

                                                <div className="flex items-center justify-between gap-3 py-2.5">
                                                    <p className="text-xs sm:text-sm text-[var(--text-hint)]">
                                                        Rain Last Hour
                                                    </p>

                                                    <p className="text-xs sm:text-sm font-mono font-medium text-[var(--foreground)] text-right">
                                                        {weather.rainLastHour ?? "N/A"}
                                                    </p>
                                                </div>

                                            </div>
                                        </div>

                                        {/* Last Updated */}
                                        <div className="pt-3 border-t border-[var(--border)]">
                                            <p className="text-xs font-mono text-[var(--text-hint)]">
                                                Last Updated:{" "}
                                                {weather.fetchedAt
                                                    ? new Date(weather.fetchedAt).toLocaleString()
                                                    : "Not available"}
                                            </p>
                                        </div>

                                    </div>

                                ))}

                            </div>

                        )
                    )}
                </div>
            </div>
            {/* Farm Zones */}
            <FarmZones farmId={farm.id} isManager={hasEditPermission} />

            {/* Farm Devices */}
            <DeviceList
                farmId={farm.id}
                isManager={canCreateDevices}
                canRename={canRename}
            />

            {/* Farm Members */}
            <FarmMembers farmId={farm.id} currentUser={currentUser} isManager={hasEditPermission} />


        </div>
    );
}
