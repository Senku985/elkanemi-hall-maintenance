import { describe, expect, it } from "vitest";

import { detectImageType } from "@/lib/photo";
import { formatDateTime, jobNumber } from "@/lib/requests";
import { parseForm, registerSchema, requestSchema } from "@/lib/validation";

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("parseForm", () => {
  const request = {
    category: "plumbing",
    title: "  Tap won't stop  ",
    location: "Room T1",
    description: "Dripping since Monday morning.",
  };

  it("returns trimmed data for a valid form", () => {
    expect(parseForm(requestSchema, form(request)).data?.title).toBe("Tap won't stop");
  });

  it("returns errors by field and keeps what was typed", () => {
    const { state } = parseForm(requestSchema, form({ ...request, category: "magic", title: " " }));
    expect(Object.keys(state!.errors!).sort()).toEqual(["category", "title"]);
    expect(state!.values!.location).toBe("Room T1");
  });

  it("never returns the password to the page", () => {
    const { state } = parseForm(
      registerSchema,
      form({ email: "nope", password: "secret-password" }),
    );
    expect(JSON.stringify(state)).not.toContain("secret-password");
  });
});

describe("detectImageType", () => {
  it("recognises images by their content", () => {
    expect(detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.type).toBe("image/jpeg");
    expect(detectImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))?.type).toBe("image/png");
    expect(detectImageType(new TextEncoder().encode("RIFF1234WEBP"))?.type).toBe("image/webp");
  });

  it("rejects anything else", () => {
    expect(detectImageType(new TextEncoder().encode("<script>alert(1)</script>"))).toBeNull();
    expect(detectImageType(new Uint8Array())).toBeNull();
  });
});

describe("formatting", () => {
  it("pads job numbers", () => {
    expect(jobNumber(7)).toBe("0007");
    expect(jobNumber(12345)).toBe("12345");
  });

  it("shows Lagos time wherever the server runs", () => {
    expect(formatDateTime("2026-12-29T23:30:00Z")).toContain("30 Dec 2026");
  });
});
