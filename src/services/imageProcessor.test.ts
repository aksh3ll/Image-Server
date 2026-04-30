import { expect, it, vi, beforeEach } from "vitest";

const mockIdentify = vi.fn();
const mockResize = vi.fn();
const mockToBuffer = vi.fn();

const mockGmInstance = {
  identify: mockIdentify,
  resize: vi.fn().mockReturnThis(),
  toBuffer: mockToBuffer,
};

vi.mock("gm", () => {
  const gmFactory = Object.assign(vi.fn(() => mockGmInstance), {
    subClass: vi.fn(),
  });
  gmFactory.subClass.mockReturnValue(gmFactory);
  return { default: gmFactory };
});

import { identifyImage, resizeImage } from "./imageProcessor";

const FAKE_IMAGE = Buffer.from("fake-image-bytes");

beforeEach(() => {
  vi.clearAllMocks();
  mockGmInstance.resize.mockReturnThis();
});

it("identifyImage should return format, width, and height", async () => {
  mockIdentify.mockImplementation((_cb: unknown) => {
    const cb = _cb as (
      err: null,
      data: { Format: string; size: { width: number; height: number } },
    ) => void;
    cb(null, { Format: "JPEG", size: { width: 1200, height: 800 } });
  });

  const result = await identifyImage(FAKE_IMAGE);
  expect(result).toEqual({ format: "jpeg", width: 1200, height: 800 });
});

it("identifyImage should normalise format to lowercase", async () => {
  mockIdentify.mockImplementation((_cb: unknown) => {
    const cb = _cb as (
      err: null,
      data: { Format: string; size: { width: number; height: number } },
    ) => void;
    cb(null, { Format: "PNG", size: { width: 100, height: 100 } });
  });

  const result = await identifyImage(FAKE_IMAGE);
  expect(result.format).toBe("png");
});

it("identifyImage should reject on error", async () => {
  mockIdentify.mockImplementation((_cb: unknown) => {
    const cb = _cb as (err: Error) => void;
    cb(new Error("identify failed"));
  });

  await expect(identifyImage(FAKE_IMAGE)).rejects.toThrow("identify failed");
});

it("resizeImage should return resized buffer", async () => {
  const OUTPUT = Buffer.from("resized-bytes");
  mockToBuffer.mockImplementation((_fmt: string, cb: (err: null, buf: Buffer) => void) => {
    cb(null, OUTPUT);
  });

  const result = await resizeImage(FAKE_IMAGE, 800, 600, "webp");
  expect(result).toBe(OUTPUT);
  expect(mockGmInstance.resize).toHaveBeenCalledWith(800, 600);
  expect(mockToBuffer).toHaveBeenCalledWith("WEBP", expect.any(Function));
});

it("resizeImage should reject on error", async () => {
  mockToBuffer.mockImplementation((_fmt: string, cb: (err: Error) => void) => {
    cb(new Error("resize failed"));
  });

  await expect(resizeImage(FAKE_IMAGE, 800, 600, "webp")).rejects.toThrow(
    "resize failed",
  );
});
