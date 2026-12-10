/**
 * -------------------------------------------------------
 * Campus Store Unit Tests
 * -------------------------------------------------------
 * Purpose: Verify useCampusStore Zustand actions and fetch logic.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { useDataStore } from "../../../../src/store/useDataStore";
import { campusService } from "@features/campus/services/campusApi";

vi.mock("@features/campus/services/campusApi", () => ({
  campusService: {
    getAllCampuses: vi.fn(),
    getCampuses: vi.fn(),
    getCampusDetails: vi.fn(),
    createCampus: vi.fn(),
  },
}));

describe("useDataStore - Campuses", () => {
  beforeEach(() => {
    useDataStore.setState({
      campuses: [],
      campusDetails: null,
      isFetchingCampuses: false,
      lastCampusesFetchTime: 0,
      isLoading: false,
      error: null,
    });
    vi.clearAllMocks();
  });

  // Verify fetching campuses updates state
  it("should fetch campuses and update store state", async () => {
    const mockCampuses = [{ campus_id: "c1", campus_name: "Main Campus" }];
    vi.mocked(campusService.getAllCampuses).mockResolvedValueOnce(mockCampuses);

    await useDataStore.getState().fetchCampuses(true);
    expect(useDataStore.getState().campuses.length).toBe(1);
    expect(useDataStore.getState().campuses[0].id).toBe("c1");
  });
});
