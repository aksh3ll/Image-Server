import { expect, it, vi, beforeEach } from "vitest";

vi.mock("../config", () => ({
  config: { dataDir: "/data" },
}));

vi.mock("fs/promises", () => ({
  access: vi.fn(),
  readFile: vi.fn(),
  writeFile: vi.fn(),
  mkdir: vi.fn(),
}));

vi.mock("fs", () => ({
  constants: { F_OK: 0 },
}));

import { access, readFile, writeFile, mkdir } from "fs/promises";
import {
  originalExists,
  readOriginal,
  writeOriginal,
  resizedExists,
  readResized,
  writeResized,
} from "./cacheService";

const ID = "abcd1234efgh5678";
const DIMENSIONS = "800x600";
const FORMAT = "webp";
const DATA = Buffer.from("image-bytes");

beforeEach(() => {
  vi.resetAllMocks();
});

it("originalExists should return true when the file is accessible", async () => {
  vi.mocked(access).mockResolvedValue(undefined);
  expect(await originalExists(ID)).toBe(true);
});

it("originalExists should return false when the file is not accessible", async () => {
  vi.mocked(access).mockRejectedValue(new Error("ENOENT"));
  expect(await originalExists(ID)).toBe(false);
});

it("readOriginal should return file contents as a Buffer", async () => {
  vi.mocked(readFile).mockResolvedValue(DATA as unknown as string);
  const result = await readOriginal(ID);
  expect(result).toBe(DATA);
  expect(readFile).toHaveBeenCalledOnce();
});

it("writeOriginal should create directory and write buffer", async () => {
  vi.mocked(mkdir).mockResolvedValue(undefined);
  vi.mocked(writeFile).mockResolvedValue(undefined);

  await writeOriginal(ID, DATA);

  expect(mkdir).toHaveBeenCalledOnce();
  expect(writeFile).toHaveBeenCalledOnce();
  const [path] = vi.mocked(writeFile).mock.calls[0]!;
  expect(path).toContain(ID);
  expect(path).toContain(".0");
});

it("resizedExists should return true when the resized file is accessible", async () => {
  vi.mocked(access).mockResolvedValue(undefined);
  expect(await resizedExists(ID, DIMENSIONS, FORMAT)).toBe(true);
});

it("resizedExists should return false when the resized file is not accessible", async () => {
  vi.mocked(access).mockRejectedValue(new Error("ENOENT"));
  expect(await resizedExists(ID, DIMENSIONS, FORMAT)).toBe(false);
});

it("readResized should return file contents as a Buffer", async () => {
  vi.mocked(readFile).mockResolvedValue(DATA as unknown as string);
  const result = await readResized(ID, DIMENSIONS, FORMAT);
  expect(result).toBe(DATA);
});

it("writeResized should create directory and write buffer", async () => {
  vi.mocked(mkdir).mockResolvedValue(undefined);
  vi.mocked(writeFile).mockResolvedValue(undefined);

  await writeResized(ID, DIMENSIONS, FORMAT, DATA);

  expect(mkdir).toHaveBeenCalledOnce();
  expect(writeFile).toHaveBeenCalledOnce();
  const [path] = vi.mocked(writeFile).mock.calls[0]!;
  expect(path).toContain(ID);
  expect(path).toContain(`_${DIMENSIONS}.${FORMAT}`);
});
