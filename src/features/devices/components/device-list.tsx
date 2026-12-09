"use client";

import { useState } from "react";
import { useFarmDevices } from "../hooks/use-farm-devices";
import DeviceCard from "./device-card";
import AddDeviceModal from "./add-device-modal";
import EditDeviceModal from "./edit-device-modal";
import MoveDeviceModal from "./move-device-modal";
import DeleteDeviceModal from "./delete-device-modal";
import RenameDeviceModal from "./rename-device-modal";
import { Skeleton } from "@/components/ui/skeleton";
import type { DeviceSummary } from "../types/device";

interface DeviceListProps {
    farmId: number;
    isManager?: boolean;
    canRename?: boolean;
}

export default function DeviceList({ farmId, isManager, canRename }: DeviceListProps) {
    const { devices, loading, error, refetch } = useFarmDevices(farmId);
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editingDevice, setEditingDevice] = useState<DeviceSummary | null>(null);
    const [movingDevice, setMovingDevice] = useState<DeviceSummary | null>(null);
    const [deletingDevice, setDeletingDevice] = useState<DeviceSummary | null>(null);
    const [renamingDevice, setRenamingDevice] = useState<DeviceSummary | null>(null);

    return (
        <div className="rounded-xl border border-[var(--card-border)] p-5 bg-[var(--surface)] shadow-[var(--shadow-card)]">
            {/* Header: Title + Add Device button */}
            <div className="flex items-center justify-between pb-3 mb-4 flex-wrap gap-2">
                <h2 className="text-base sm:text-lg font-semibold text-[var(--text-heading)]">
                    Devices
                </h2>

                {isManager && (
                    <button
                        type="button"
                        onClick={() => setIsAddOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] dark:bg-[var(--color-accent-mint)] px-3 py-1.5 text-xs font-medium text-white dark:text-[#001A1A] hover:opacity-90 transition-opacity cursor-pointer"
                    >
                        <span>Add Devices</span>
                    </button>
                )}
            </div>

            {loading && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
                    {Array.from({ length: 4 }).map((_, idx) => (
                        <div
                            key={idx}
                            className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-4 space-y-3"
                        >
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <Skeleton className="h-9 w-9 rounded-lg shrink-0" />
                                    <div className="space-y-1.5">
                                        <Skeleton className="h-4 w-32" />
                                        <Skeleton className="h-3 w-20" />
                                    </div>
                                </div>
                                <Skeleton className="h-5 w-16 rounded-full" />
                            </div>
                            <div className="flex items-center justify-between pt-1">
                                <Skeleton className="h-3.5 w-24" />
                                <Skeleton className="h-7 w-20 rounded-lg" />
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {error && (
                <p className="text-sm text-red-500 py-3">
                    {error}
                </p>
            )}

            {!loading && !error && devices.length === 0 && (
                <p className="text-sm text-gray-400 py-3">
                    No devices found for this farm.
                </p>
            )}

            {!loading && !error && devices.length > 0 && (
                <div className="space-y-3">
                    {devices.map((device) => (
                        <DeviceCard
                            key={device.id}
                            device={device}
                            isManager={isManager}
                            canRename={canRename}
                            onEdit={(d) => setEditingDevice(d)}
                            onMove={(d) => setMovingDevice(d)}
                            onDelete={(d) => setDeletingDevice(d)}
                            onRename={(d) => setRenamingDevice(d)}
                        />
                    ))}
                </div>
            )}

            {/* Add Device Modal */}
            <AddDeviceModal
                farmId={farmId}
                isOpen={isAddOpen}
                onClose={() => setIsAddOpen(false)}
                onDeviceCreated={refetch}
            />

            {/* Edit Device Modal */}
            {editingDevice && (
                <EditDeviceModal
                    device={editingDevice}
                    isOpen={true}
                    onClose={() => setEditingDevice(null)}
                    onDeviceUpdated={() => { refetch(); setEditingDevice(null); }}
                />
            )}

            {/* Move Device Modal */}
            {movingDevice && (
                <MoveDeviceModal
                    device={movingDevice}
                    isOpen={true}
                    onClose={() => setMovingDevice(null)}
                    onDeviceMoved={() => { refetch(); setMovingDevice(null); }}
                />
            )}

            {/* Delete Device Modal */}
            {deletingDevice && (
                <DeleteDeviceModal
                    device={deletingDevice}
                    isOpen={true}
                    onClose={() => setDeletingDevice(null)}
                    onDeviceDeleted={() => { refetch(); setDeletingDevice(null); }}
                />
            )}

            {/* Rename Device Modal */}
            {renamingDevice && (
                <RenameDeviceModal
                    device={renamingDevice}
                    isOpen={true}
                    onClose={() => setRenamingDevice(null)}
                    onDeviceRenamed={() => { refetch(); setRenamingDevice(null); }}
                />
            )}
        </div>
    );
}
