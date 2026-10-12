import { getApiBaseUrl } from "@/constants/api";

const FALLBACK_AVATAR = "https://i.pravatar.cc/200?u=ecosort";

function getApiOrigin(): string {
  const raw = getApiBaseUrl().trim().replace(/\/$/, "");
  if (!raw) return "";
  try {
    return new URL(raw).origin;
  } catch {
    return "";
  }
}

function isLoopbackHostname(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return (
    h === "127.0.0.1" ||
    h === "localhost" ||
    h === "::1" ||
    h === "[::1]"
  );
}

/** Makes avatar URLs load on device/emulator when API runs on LAN but server returned localhost. */
export function resolveAvatarDisplayUrl(
  raw: string | null | undefined
): string {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return FALLBACK_AVATAR;

  const origin = getApiOrigin();
  if (!origin) return FALLBACK_AVATAR;

  if (trimmed.startsWith("/")) {
    return `${origin}${trimmed}`;
  }

  try {
    const u = new URL(trimmed);
    const o = new URL(origin);
    const path = u.pathname;

    const isOurAvatarPath = path
      .toLowerCase()
      .startsWith("/uploads/avatars/");

    if (isOurAvatarPath || isLoopbackHostname(u.hostname)) {
      u.protocol = o.protocol;
      u.host = o.host;
      return u.toString();
    }
  } catch {
    return FALLBACK_AVATAR;
  }

  return trimmed;
}
