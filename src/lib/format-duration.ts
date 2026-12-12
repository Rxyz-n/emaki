/** Seconds as `m:ss`. Rounds up, because some videos are shorter than a second. */
export function formatDuration(seconds: number) {
  const total = Math.ceil(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}
