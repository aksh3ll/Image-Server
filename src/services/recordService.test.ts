import { expect, it, vi, beforeEach } from "vitest";

vi.mock("../config", () => ({
  config: { dataDir: "/data" },
}));

vi.mock("fs/promises", () => ({
  readFile: vi.fn(),
  writeFile: vi.fn(),
  mkdir: vi.fn(),
}));

import { readFile, writeFile, mkdir } from "fs/promises";
import { readRecord, writeRecord, type ImageRecord } from "./recordService";

const mockRecord: ImageRecord = {
  id: "abcd1234efgh5678",
  url: "https://example.com/image.jpg",
  format: "jpeg",
  width: 800,
  height: 600,
  createdAt: "2026-01-01T00:00:00.000Z",
};

beforeEach(() => {
  vi.resetAllMocks();
});

it("readRecord should return parsed record when file exists", async () => {
  vi.mocked(readFile).mockResolvedValue(JSON.stringify(mockRecord));
  const result = await readRecord(mockRecord.id);
  expect(result).toEqual(mockRecord);
  expect(readFile).toHaveBeenCalledOnce();
});

it("readRecord should return null when file does not exist", async () => {
  vi.mocked(readFile).mockRejectedValue(new Error("ENOENT"));
  const result = await readRecord(mockRecord.id);
  expect(result).toBeNull();
});

it("writeRecord should create directory and write JSON file", async () => {
  vi.mocked(mkdir).mockResolvedValue(undefined);
  vi.mocked(writeFile).mockResolvedValue(undefined);

  await writeRecord(mockRecord);

  expect(mkdir).toHaveBeenCalledOnce();
  expect(writeFile).toHaveBeenCalledOnce();
  const [path, content] = vi.mocked(writeFile).mock.calls[0]!;
  expect(path).toContain(mockRecord.id);
  expect(path).toContain(".json");
  expect(JSON.parse(content as string)).toEqual(mockRecord);
});
