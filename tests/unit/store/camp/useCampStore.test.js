/**
 * -------------------------------------------------------
 * Camp Store Unit Tests
 * -------------------------------------------------------
 * Purpose: Verify useCampStore Zustand actions and camp list state.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { useDataStore } from "../../../../src/store/useDataStore";
import { campService } from "@features/camp/services/campApi";

vi.mock("@features/camp/services/campApi", () => ({
  campService: {
    getAllCamps: vi.fn(),
    getCampTeachers: vi.fn().mockResolvedValue([]),
    getCamps: vi.fn(),
    createCamp: vi.fn(),
    updateCamp: vi.fn(),
  },
}));

describe("useDataStore - Camps", () => {
  beforeEach(() => {
    useDataStore.setState({
      camps: [],
      isLoading: false,
      isFetchingCamps: false,
      error: null,
    });
    vi.clearAllMocks();
  });

  // Verify fetching camps populates state
  it("should fetch camps and set state", async () => {
    const mockCamps = [{ camp_id: "cmp1", camp_name: "Robotics Camp" }];
    vi.mocked(campService.getAllCamps).mockResolvedValueOnce(mockCamps);
    vi.mocked(campService.getCampTeachers).mockResolvedValueOnce([]);

    await useDataStore.getState().fetchCamps(undefined, true);
    expect(useDataStore.getState().camps.length).toBe(1);
    expect(useDataStore.getState().camps[0].id).toBe("cmp1");
  });
});
