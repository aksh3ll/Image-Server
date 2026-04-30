import { expect, it } from "vitest";
import { getRecordPath, getOriginalPath, getResizedPath } from "./idPath";

it("getRecordPath should return the correct path for a given id and dataDir", () => {
  const id = "abcd1234";
  const dataDir = "./data";
  const result = getRecordPath(id, dataDir);
  expect(result).toBe("data/records/a/b/c/d/abcd1234.json");
});

it("getOriginalPath should return the correct path for a given id and dataDir", () => {
  const id = "abcd1234";
  const dataDir = "./data";
  const result = getOriginalPath(id, dataDir);
  expect(result).toBe("data/images/a/b/c/d/abcd1234.0");
});

it("getResizedPath should return the correct path for a given id, dimensions, format, and dataDir", () => {
  const id = "abcd1234";
  const dataDir = "./data";
  const result = getResizedPath(id, "800x600", "webp", dataDir);
  expect(result).toBe("data/images/a/b/c/d/abcd1234_800x600.webp");
});

it("idPath functions should use the first 4 characters of the id as path segments", () => {
  const id = "66a3d24d6c60e1a2e0c9d9302a60573d";
  const dataDir = "/data";
  const recordPath = getRecordPath(id, dataDir);
  expect(recordPath).toContain("6/6/a/3");
});

it("idPath functions should throw for ids shorter than 4 characters", () => {
  expect(() => getRecordPath("abc", "./data")).toThrow();
  expect(() => getOriginalPath("abc", "./data")).toThrow();
  expect(() => getResizedPath("abc", "800x600", "webp", "./data")).toThrow();
});
