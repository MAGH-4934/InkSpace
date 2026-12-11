/** Safely reads a profile relation returned by Supabase.
 * Supabase may return a related row as an object or a one-item array.
 */
export function getProfileDisplayName(profile: unknown, fallback: string): string {
  const candidate = Array.isArray(profile) ? profile[0] : profile;

  if (candidate && typeof candidate === "object" && "display_name" in candidate) {
    const displayName = candidate.display_name;
    if (typeof displayName === "string" && displayName.trim()) {
      return displayName;
    }
  }

  return fallback;
}
