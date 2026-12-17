"use client";

import { useEffect, useRef, useState } from "react";
import {
    HubConnection,
    HubConnectionBuilder,
    HttpTransportType,
    LogLevel,
} from "@microsoft/signalr";
import type {
    DeviceLive,
    DeviceRemoved,
    LiveTicketData,
    LiveWatchResult,
} from "../types/live.types";

export type LiveConnectionState =
    | "idle"
    | "connecting"
    | "connected"
    | "reconnecting"
    | "disconnected"
    | "error";

interface UseLiveDeviceOptions {
    deviceId?: number | null;
    enabled?: boolean;
    onDeviceLive?: (payload: DeviceLive) => void;
    onDeviceRemoved?: (payload: DeviceRemoved) => void;
    onReconnected?: () => void;
}

async function fetchLiveTicket(): Promise<{
    data: LiveTicketData | null;
    status: number;
    errorMessage?: string;
}> {
    let res = await fetch("/api/live/tickets", {
        method: "POST",
        cache: "no-store",
    });

    if (res.status === 401) {
        // Attempt token refresh once before failing
        const refreshRes = await fetch("/api/auth/refresh", {
            method: "POST",
            cache: "no-store",
        }).catch(() => null);

        if (refreshRes && refreshRes.ok) {
            res = await fetch("/api/live/tickets", {
                method: "POST",
                cache: "no-store",
            });
        }
    }

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success || !json.data?.ticket || !json.data?.hubUrl) {
        return {
            data: null,
            status: res.status,
            errorMessage: json.errorMessage || "Failed to obtain live ticket.",
        };
    }

    return {
        data: json.data as LiveTicketData,
        status: res.status,
    };
}
//how lon to wait before tryin to reconncet when the server sent a 429 error
function getBackoffDelayMs(attempt: number, isRateLimited: boolean): number {
    if (isRateLimited) {
        // 429 TooManyRequests -> wait ~60s with slight jitter
        const jitter = 0.9 + Math.random() * 0.2;
        return Math.round(60_000 * jitter);
    }
    const baseMs = Math.min(30_000, 1000 * Math.pow(2, attempt));
    const jitter = 0.8 + Math.random() * 0.4; // +/- 20%
    return Math.round(baseMs * jitter);
}

export function useLiveDevice({
    deviceId,
    enabled = true,
    onDeviceLive,
    onDeviceRemoved,
    onReconnected,
}: UseLiveDeviceOptions) {
    const [connectionState, setConnectionState] =
        useState<LiveConnectionState>("idle");
    const [lastLive, setLastLive] = useState<DeviceLive | null>(null);
    const [liveError, setLiveError] = useState<string | null>(null);

    const onDeviceLiveRef = useRef(onDeviceLive);
    const onDeviceRemovedRef = useRef(onDeviceRemoved);
    const onReconnectedRef = useRef(onReconnected);

    useEffect(() => {
        onDeviceLiveRef.current = onDeviceLive;
    }, [onDeviceLive]);

    useEffect(() => {
        onDeviceRemovedRef.current = onDeviceRemoved;
    }, [onDeviceRemoved]);

    useEffect(() => {
        onReconnectedRef.current = onReconnected;
    }, [onReconnected]);

    useEffect(() => {
        if (!enabled || !deviceId || deviceId <= 0) {
            return;
        }

        let disposed = false;
        let currentConn: HubConnection | null = null;
        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
        let attempt = 0;
        let hasConnectedOnce = false;

        const scheduleReconnect = (isRateLimited = false) => {
            if (disposed) return;
            setConnectionState("reconnecting");
            const delay = getBackoffDelayMs(attempt, isRateLimited);
            attempt = Math.min(attempt + 1, 6);
            reconnectTimer = setTimeout(() => {
                void connect();
            }, delay);
        };

        const connect = async () => {
            if (disposed) return;
            setConnectionState(hasConnectedOnce ? "reconnecting" : "connecting");
            setLiveError(null);

            const ticketRes = await fetchLiveTicket().catch(() => ({
                data: null,
                status: 500,
                errorMessage: "Network error while requesting live ticket.",
            }));

            if (disposed) return;

            if (!ticketRes.data) {
                if (ticketRes.status === 401) {
                    setConnectionState("disconnected");
                    setLiveError("Session expired. Please log in again.");
                    return;
                }
                setLiveError(ticketRes.errorMessage || "Live connection failed.");
                scheduleReconnect(ticketRes.status === 429);
                return;
            }

            const { ticket, hubUrl } = ticketRes.data;



            const connection = new HubConnectionBuilder()
                .withUrl(hubUrl, {
                    accessTokenFactory: () => ticket,
                    transport: HttpTransportType.WebSockets,
                    skipNegotiation: true,
                })
                .configureLogging(LogLevel.Warning)
                .build();

            currentConn = connection;

            connection.on("deviceLive", (payload: DeviceLive) => {
                if (disposed || payload.deviceId !== deviceId) return;
                setLastLive(payload);
                onDeviceLiveRef.current?.(payload);
            });

            connection.on("deviceRemoved", (payload: DeviceRemoved) => {
                if (disposed || payload.deviceId !== deviceId) return;
                onDeviceRemovedRef.current?.(payload);
            });

            connection.onclose(() => {
                if (disposed) return;
                currentConn = null;
                scheduleReconnect(false);
            });

            try {
                await connection.start();
                if (disposed) {
                    await connection.stop().catch(() => { });
                    return;
                }

                const wasReconnect = hasConnectedOnce;
                hasConnectedOnce = true;
                attempt = 0;
                setConnectionState("connected");
                setLiveError(null);

                await connection
                    .invoke<LiveWatchResult>("Watch", [deviceId])
                    .catch(() => null);

                if (wasReconnect && !disposed) {
                    onReconnectedRef.current?.();
                }
            } catch (err) {
                if (disposed) return;
                currentConn = null;
                setLiveError(
                    err instanceof Error ? err.message : "Failed to connect to live hub."
                );
                scheduleReconnect(false);
            }
        };

        void connect();

        return () => {
            disposed = true;
            if (reconnectTimer) {
                clearTimeout(reconnectTimer);
                reconnectTimer = null;
            }
            const conn = currentConn;
            currentConn = null;
            if (conn) {
                conn.invoke("Unwatch", [deviceId])
                    .catch(() => { })
                    .finally(() => {
                        conn.stop().catch(() => { });
                    });
            }
        };
    }, [deviceId, enabled]);

    const effectiveConnectionState: LiveConnectionState =
        !enabled || !deviceId || deviceId <= 0 ? "idle" : connectionState;

    return {
        connectionState: effectiveConnectionState,
        lastLive,
        liveError,
    };
}
