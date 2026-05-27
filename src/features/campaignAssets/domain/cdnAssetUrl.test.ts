import { describe, expect, it } from "vitest";
import { isFirebaseStorageUrl, resolveAssetFetchUrl, toCdnAssetUrl } from "./cdnAssetUrl";

describe("cdnAssetUrl", () => {
  it("proxies Firebase Storage URLs through the Vercel CDN route", () => {
    const remote =
      "https://firebasestorage.googleapis.com/v0/b/demo/o/campaigns%2Fa.png?alt=media&token=abc";
    expect(toCdnAssetUrl(remote)).toBe(`/cdn/asset?src=${encodeURIComponent(remote)}`);
  });

  it("leaves non-storage URLs unchanged", () => {
    const remote = "https://www.steamenergydrink.com/logo.png";
    expect(toCdnAssetUrl(remote)).toBe(remote);
  });

  it("detects Firebase Storage hosts", () => {
    expect(
      isFirebaseStorageUrl(
        "https://firebasestorage.googleapis.com/v0/b/demo/o/file.png?alt=media&token=x"
      )
    ).toBe(true);
    expect(isFirebaseStorageUrl("https://example.com/file.png")).toBe(false);
  });

  it("resolves fetch URLs through the CDN proxy", () => {
    const remote =
      "https://firebasestorage.googleapis.com/v0/b/demo/o/file.png?alt=media&token=x";
    expect(resolveAssetFetchUrl(remote)).toContain("/cdn/asset?src=");
  });
});
