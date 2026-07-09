import { describe, expect, it } from "vitest";
import {
  isFirebaseStorageUrl,
  isImageDataUri,
  isProxiedAssetUrl,
  resolveAssetFetchUrl,
  toCdnAssetUrl,
} from "./cdnAssetUrl";

describe("cdnAssetUrl", () => {
  it("proxies Firebase Storage URLs through the Vercel CDN route", () => {
    const remote =
      "https://firebasestorage.googleapis.com/v0/b/demo/o/campaigns%2Fa.png?alt=media&token=abc";
    expect(toCdnAssetUrl(remote)).toBe(`/cdn/asset?src=${encodeURIComponent(remote)}`);
  });

  it("proxies Steam and partner brand hosts through the CDN route", () => {
    const steam = "https://www.steamenergydrink.com/logo.png";
    expect(toCdnAssetUrl(steam)).toBe(`/cdn/asset?src=${encodeURIComponent(steam)}`);

    const kenafric = "https://kenafricbev.com/assets/logo.png";
    expect(toCdnAssetUrl(kenafric)).toBe(`/cdn/asset?src=${encodeURIComponent(kenafric)}`);
  });

  it("leaves other remote URLs unchanged", () => {
    const remote = "https://cdn.example.com/logo.png";
    expect(toCdnAssetUrl(remote)).toBe(remote);
  });

  it("leaves data URIs unchanged and does not treat them as proxied", () => {
    const dataUri = "data:image/png;base64,iVBORw0KGgo=";
    expect(isImageDataUri(dataUri)).toBe(true);
    expect(toCdnAssetUrl(dataUri)).toBe(dataUri);
    expect(isProxiedAssetUrl(dataUri)).toBe(false);
    expect(resolveAssetFetchUrl(dataUri)).toBe(dataUri);
  });

  it("detects Firebase Storage hosts", () => {
    expect(
      isFirebaseStorageUrl(
        "https://firebasestorage.googleapis.com/v0/b/demo/o/file.png?alt=media&token=x"
      )
    ).toBe(true);
    expect(isFirebaseStorageUrl("https://example.com/file.png")).toBe(false);
  });

  it("detects proxied asset hosts", () => {
    expect(isProxiedAssetUrl("https://www.steamenergydrink.com/logo.png")).toBe(true);
    expect(isProxiedAssetUrl("https://kenafricbev.com/logo.png")).toBe(true);
    expect(isProxiedAssetUrl("https://example.com/file.png")).toBe(false);
  });

  it("resolves fetch URLs through the CDN proxy", () => {
    const remote =
      "https://firebasestorage.googleapis.com/v0/b/demo/o/file.png?alt=media&token=x";
    expect(resolveAssetFetchUrl(remote)).toContain("/cdn/asset?src=");
  });
});
