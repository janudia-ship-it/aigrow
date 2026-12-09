"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { getDevicesBasePath } from "../utils/device-routes";

export function useDevicesBasePath(): string {
    const pathname = usePathname();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    return mounted ? getDevicesBasePath(pathname) : "/devices";
}
