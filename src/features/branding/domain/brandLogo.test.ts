import { describe, expect, it } from "vitest";
import {
  MAX_BRAND_LOGOS,
  moveBrandLogo,
  normalizeBrandLogos,
  resolveDisplayBrandLogos,
  withSortOrder,
} from "./brandLogo";

describe("normalizeBrandLogos", () => {
  it("sorts by sortOrder and caps at max logos", () => {
    const logos = normalizeBrandLogos([
      { url: "https://b.example/logo.png", sortOrder: 1, alt: "B" },
      { url: "https://a.example/logo.png", sortOrder: 0, alt: "A" },
      { url: "https://c.example/logo.png", sortOrder: 2, alt: "C" },
    ]);

    expect(logos).toHaveLength(MAX_BRAND_LOGOS);
    expect(logos[0]?.url).toBe("https://a.example/logo.png");
    expect(logos[1]?.url).toBe("https://b.example/logo.png");
  });

  it("ignores invalid entries", () => {
    expect(normalizeBrandLogos([{ url: "  " }, null, "bad"])).toEqual([]);
  });
});

describe("resolveDisplayBrandLogos", () => {
  it("falls back to Steam when empty", () => {
    const logos = resolveDisplayBrandLogos([]);
    expect(logos).toHaveLength(1);
    expect(logos[0]?.alt).toBe("Steam Energy");
  });

  it("keeps configured logos", () => {
    const configured = [{ url: "https://partner.example/logo.png", sortOrder: 0 }];
    expect(resolveDisplayBrandLogos(configured)).toEqual(configured);
  });
});

describe("moveBrandLogo", () => {
  it("reorders and reassigns sortOrder", () => {
    const logos = withSortOrder([
      { url: "https://a.example", sortOrder: 0 },
      { url: "https://b.example", sortOrder: 1 },
    ]);

    const moved = moveBrandLogo(logos, 1, 0);
    expect(moved[0]?.url).toBe("https://b.example");
    expect(moved[0]?.sortOrder).toBe(0);
    expect(moved[1]?.sortOrder).toBe(1);
  });
});
