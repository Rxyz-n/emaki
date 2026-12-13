import { describe, expect, it } from "vitest";

import { formatDuration } from "./utils";

describe("formatDuration", () => {
  it.each([
    [0.33, "0:01"],
    [2, "0:02"],
    [48.009138, "0:49"],
    [59.5, "1:00"],
    [124.319637, "2:05"],
  ])("formats %s seconds as %s", (seconds, text) => {
    expect(formatDuration(seconds)).toBe(text);
  });
});
