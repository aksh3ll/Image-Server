import { expect, it, vi, beforeEach } from "vitest";
import { downloadImage } from "./imageDownloader";

const IMAGE_DATA = Buffer.from("fake-image-bytes");

function bufferToArrayBuffer(buf: Buffer): ArrayBuffer {
  const out = new ArrayBuffer(buf.byteLength);
  new Uint8Array(out).set(buf);
  return out;
}

function makeFetchResponse(ok: boolean, status: number, body: ArrayBuffer) {
  return Promise.resolve({
    ok,
    status,
    arrayBuffer: () => Promise.resolve(body),
  });
}

beforeEach(() => {
  vi.restoreAllMocks();
});

it("downloadImage should return a Buffer with the image data on success", async () => {
  vi.spyOn(globalThis, "fetch").mockReturnValue(
    makeFetchResponse(true, 200, bufferToArrayBuffer(IMAGE_DATA)) as ReturnType<typeof fetch>,
  );

  const result = await downloadImage("https://example.com/image.jpg", 5000);
  expect(result).toBeInstanceOf(Buffer);
  expect(result.toString()).toBe(IMAGE_DATA.toString());
});

it("downloadImage should throw on a non-OK HTTP response", async () => {
  vi.spyOn(globalThis, "fetch").mockReturnValue(
    makeFetchResponse(false, 404, new ArrayBuffer(0)) as ReturnType<
      typeof fetch
    >,
  );

  await expect(
    downloadImage("https://example.com/missing.jpg", 5000),
  ).rejects.toThrow("404");
});

it("downloadImage should throw when fetch rejects (e.g. timeout)", async () => {
  vi.spyOn(globalThis, "fetch").mockRejectedValue(
    new DOMException("The operation was aborted", "AbortError"),
  );

  await expect(
    downloadImage("https://example.com/slow.jpg", 1),
  ).rejects.toThrow();
});
