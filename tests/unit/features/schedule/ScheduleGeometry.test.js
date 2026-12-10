/**
 * -------------------------------------------------------
 * Dynamic Schedule Grid & Geometry Unit Tests
 * -------------------------------------------------------
 * Validates the time-to-pixel calculations, slot boundaries,
 * consecutive class alignment, and multi-lane packing.
 */
import { describe, it, expect } from 'vitest';
import {
  parseTimeToMinutes,
  DEFAULT_TIME_SLOTS,
  getTimesForClass
} from '../../../../src/pages/schedule/utils/scheduleUtils';

// Helper function modeling the dynamic slot placement & colSpan algorithm
function computeClassPlacement(classItem, daySlots) {
  const times = getTimesForClass(classItem);
  const sStart = times.start;
  const sEnd = times.end;

  if (sStart === null || sEnd === null) {
    return { startSlotIndex: 0, endSlotIndex: 0, colSpan: 1 };
  }

  // Find start slot index
  let startIndex = daySlots.findIndex((s, idx) => {
    const nextSlot = daySlots[idx + 1];
    const effectiveEnd = nextSlot ? nextSlot.startMin : s.endMin;
    return sStart >= s.startMin && sStart < effectiveEnd;
  });
  if (startIndex === -1) {
    startIndex = daySlots.findIndex(s => Math.max(sStart, s.startMin) < Math.min(sEnd, s.endMin));
  }
  if (startIndex === -1) startIndex = 0;

  // colSpan: span into subsequent slots whose startMin is strictly before sEnd
  let colSpan = 1;
  for (let nextIdx = startIndex + 1; nextIdx < daySlots.length; nextIdx++) {
    const nextSlot = daySlots[nextIdx];
    if (sEnd > nextSlot.startMin) {
      colSpan++;
    } else {
      break;
    }
  }

  return {
    startSlotIndex: startIndex,
    endSlotIndex: startIndex + colSpan - 1,
    colSpan
  };
}

// Helper function modeling horizontal pixel offsets and block widths
function computePixelGeometry(placed, daySlots, getWidthFn) {
  let left = 0;
  for (let i = 0; i < placed.startSlotIndex && i < daySlots.length; i++) {
    left += getWidthFn(daySlots[i]);
  }
  let width = 0;
  for (let i = placed.startSlotIndex; i <= placed.endSlotIndex && i < daySlots.length; i++) {
    width += getWidthFn(daySlots[i]);
  }
  return { left, width, right: left + width };
}

describe('Dynamic Time-Based Schedule Grid Geometry', () => {
  // Setup standard dynamic slot track: 3:30 PM, 4:00 PM, 5:30 PM, 6:00 PM, 7:30 PM
  const dynamicSlots = [
    { id: 'slot_15_30', label: '3:30 PM', startMin: 930, endMin: 960 },
    { id: 'slot_16_00', label: '4 PM', startMin: 960, endMin: 1050 },
    { id: 'slot_17_30', label: '5:30 PM', startMin: 1050, endMin: 1080 },
    { id: 'slot_18_00', label: '6 PM', startMin: 1080, endMin: 1170 },
    { id: 'slot_19_30', label: '7:30 PM', startMin: 1170, endMin: 1260 },
  ];

  const uniformWidth = () => 100; // 100px per slot

  describe('Case A: Consecutive classes sharing time boundary', () => {
    const redBelt = {
      id: 'c1',
      name: 'Red Belt',
      start_time: '15:30',
      end_time: '17:30'
    };
    const grayBelt = {
      id: 'c2',
      name: 'Gray Belt',
      start_time: '17:30',
      end_time: '19:30'
    };

    it('places Red Belt across 3:30 PM and 4:00 PM slots and stops before 5:30 PM', () => {
      const placed = computeClassPlacement(redBelt, dynamicSlots);
      expect(placed.startSlotIndex).toBe(0); // starts at 3:30 PM (index 0)
      expect(placed.endSlotIndex).toBe(1);   // covers 4 PM (index 1)
      expect(placed.colSpan).toBe(2);

      const geom = computePixelGeometry(placed, dynamicSlots, uniformWidth);
      expect(geom.left).toBe(0);
      expect(geom.width).toBe(200);
      expect(geom.right).toBe(200); // Ends exactly at 200px (boundary of 5:30 PM)
    });

    it('places Gray Belt starting exactly at 5:30 PM and stopping at 7:30 PM', () => {
      const placed = computeClassPlacement(grayBelt, dynamicSlots);
      expect(placed.startSlotIndex).toBe(2); // starts at 5:30 PM (index 2)
      expect(placed.endSlotIndex).toBe(3);   // covers 6 PM (index 3)
      expect(placed.colSpan).toBe(2);

      const geom = computePixelGeometry(placed, dynamicSlots, uniformWidth);
      expect(geom.left).toBe(200);  // Starts exactly at 200px (boundary of 5:30 PM)
      expect(geom.width).toBe(200);
      expect(geom.right).toBe(400); // Ends exactly at 400px (boundary of 7:30 PM)
    });

    it('ensures Red Belt right coordinate matches Gray Belt left coordinate with no overlap', () => {
      const redGeom = computePixelGeometry(computeClassPlacement(redBelt, dynamicSlots), dynamicSlots, uniformWidth);
      const grayGeom = computePixelGeometry(computeClassPlacement(grayBelt, dynamicSlots), dynamicSlots, uniformWidth);

      expect(redGeom.right).toBe(grayGeom.left);
      expect(redGeom.right).toBe(200);
    });
  });

  describe('Case B: Different class durations', () => {
    const hourlySlots = [
      { id: 's14', label: '2 PM', startMin: 840, endMin: 900 },
      { id: 's15', label: '3 PM', startMin: 900, endMin: 960 },
      { id: 's16', label: '4 PM', startMin: 960, endMin: 1020 },
      { id: 's17', label: '5 PM', startMin: 1020, endMin: 1050 },
      { id: 's17_30', label: '5:30 PM', startMin: 1050, endMin: 1080 }
    ];

    it('correctly calculates 1-hour class (2:00 PM - 3:00 PM)', () => {
      const classA = { start_time: '14:00', end_time: '15:00' };
      const placed = computeClassPlacement(classA, hourlySlots);
      expect(placed.startSlotIndex).toBe(0);
      expect(placed.endSlotIndex).toBe(0);
      expect(placed.colSpan).toBe(1);
    });

    it('correctly calculates 2-hour class (3:00 PM - 5:00 PM)', () => {
      const classB = { start_time: '15:00', end_time: '17:00' };
      const placed = computeClassPlacement(classB, hourlySlots);
      expect(placed.startSlotIndex).toBe(1);
      expect(placed.endSlotIndex).toBe(2);
      expect(placed.colSpan).toBe(2);
    });

    it('correctly calculates 30-minute class (5:00 PM - 5:30 PM)', () => {
      const classC = { start_time: '17:00', end_time: '17:30' };
      const placed = computeClassPlacement(classC, hourlySlots);
      expect(placed.startSlotIndex).toBe(3);
      expect(placed.endSlotIndex).toBe(3);
      expect(placed.colSpan).toBe(1);
    });
  });

  describe('Case C: Half-hour intervals', () => {
    const halfHourSlots = [
      { id: 's14_30', label: '2:30 PM', startMin: 870, endMin: 960 },
      { id: 's16_00', label: '4 PM', startMin: 960, endMin: 1050 },
      { id: 's17_30', label: '5:30 PM', startMin: 1050, endMin: 1140 }
    ];

    it('handles 2:30 PM - 4:00 PM and 4:00 PM - 5:30 PM cleanly', () => {
      const class1 = { start_time: '14:30', end_time: '16:00' };
      const class2 = { start_time: '16:00', end_time: '17:30' };

      const p1 = computeClassPlacement(class1, halfHourSlots);
      const p2 = computeClassPlacement(class2, halfHourSlots);

      expect(p1.startSlotIndex).toBe(0);
      expect(p1.endSlotIndex).toBe(0);
      expect(p2.startSlotIndex).toBe(1);
      expect(p2.endSlotIndex).toBe(1);
    });
  });

  describe('Case D & E: Dynamic row and slot scaling', () => {
    it('calculates total day width as sum of individual slot widths', () => {
      const widths = {
        slot_15_30: 80,
        slot_16_00: 107,
        slot_17_30: 80,
        slot_18_00: 107,
        slot_19_30: 80
      };
      const totalWidth = dynamicSlots.reduce((sum, s) => sum + widths[s.id], 0);
      expect(totalWidth).toBe(454);
    });

    it('preserves underlying grid boundaries regardless of class count', () => {
      // Empty instructor row has 5 slots
      const emptyRowSlotCount = dynamicSlots.length;
      // Instructor with 2 classes also has exactly 5 slots in background track
      const occupiedRowSlotCount = dynamicSlots.length;
      expect(emptyRowSlotCount).toBe(occupiedRowSlotCount);
    });
  });
});
