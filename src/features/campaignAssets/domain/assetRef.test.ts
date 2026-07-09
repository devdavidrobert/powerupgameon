import { describe, expect, it } from "vitest";
import { isAssetRef, parseAssetId } from "./assetRef";

describe("assetRef", () => {
  it("detects asset:// refs", () => {
    expect(isAssetRef("asset://abc-123")).toBe(true);
    expect(parseAssetId("asset://abc-123")).toBe("abc-123");
    expect(isAssetRef("https://cdn.example/x.png")).toBe(false);
    expect(isAssetRef("data:image/png;base64,abc")).toBe(false);
    expect(isAssetRef("asset://")).toBe(false);
    expect(isAssetRef("asset://a/b")).toBe(false);
  });
});
