export function getDevicesBasePath(pathname?: string | null): string {
    if (pathname?.startsWith("/all-devices")) return "/all-devices";
    if (pathname?.startsWith("/all-farms")) return "/all-farms/farm/devices";
    if (pathname?.startsWith("/farm")) return "/farm/devices";
    return "/devices";
}
