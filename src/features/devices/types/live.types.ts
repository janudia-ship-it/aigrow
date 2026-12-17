export interface LiveTicketData {
    ticket: string;
    hubUrl: string;
}

export interface LiveWatchResult {
    watching: number[];
    refused: number[];
}

export interface LiveSensorValue {
    id: number;
    value: number | null;
}

export interface LiveActuatorValue {
    id: number;
    value: number | null;
}

export interface DeviceLive {
    deviceId: number;
    lastSeenAt: string | null;
    status: "Online" | "Offline" | "NeverConnected" | string;
    sensors: LiveSensorValue[];
    actuators: LiveActuatorValue[];
}

export interface DeviceRemoved {
    deviceId: number;
}
