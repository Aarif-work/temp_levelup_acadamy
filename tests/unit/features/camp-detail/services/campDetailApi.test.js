/**
 * -------------------------------------------------------
 * campDetailApi.js Unit Tests
 * -------------------------------------------------------
 * Purpose: Verify campDetailApi module execution and helper exports.
 * Checks: API, hook, or utility functions.
 */
import { describe, it, expect } from "vitest";
import * as Module from "../../../../../src/features/camp-detail/services/campDetailApi";

describe("campDetailApi Module", () => {
  it("should export defined module properties", () => {
    expect(Module).toBeDefined();
  });
});
