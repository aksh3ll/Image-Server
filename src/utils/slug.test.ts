import { expect, it } from "vitest";
import { slugify } from "./slug";

it("slugify should return a consistent slug for the same input", () => {
  const input = "https://example.com/image.jpg";
  const slug1 = slugify(input);
  const slug2 = slugify(input);
  expect(slug1).toBe(slug2);
});

it("slugify should return different slugs for different inputs", () => {
  const input1 = "https://example.com/image1.jpg";
  const input2 = "https://example.com/image2.jpg";
  const slug1 = slugify(input1);
  const slug2 = slugify(input2);
  expect(slug1).not.toBe(slug2);
});

it("slugify should return a slug of reasonable length", () => {
  const input = "https://example.com/very/long/path/to/image.jpg";
  const slug = slugify(input);
  expect(slug.length).toBeLessThan(64); // Assuming we want slugs to be less than 64 characters
});

it("slugify should return a slug that is URL-safe", () => {
  const input = "https://example.com/image with spaces.jpg";
  const slug = slugify(input);
  expect(slug).not.toMatch(/\s/); // Slug should not contain spaces
  expect(slug).toMatch(/^[a-zA-Z0-9_-]+$/); // Slug should only contain URL-safe characters
});
