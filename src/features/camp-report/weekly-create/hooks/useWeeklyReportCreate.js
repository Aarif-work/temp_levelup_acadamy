import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { weeklyCampReportCreateService } from "@features/camp-report/weekly-create/services/weeklyReportCreateApi";

const normalizeDate = (dStr) => {
  if (!dStr) return "";
  try {
    const isoDate = dStr.includes("T") ? dStr.split("T")[0] : dStr;
    return isoDate.trim();
  } catch {
    return dStr;
  }
};

/**
 * Hook that encapsulates state, data fetching, and handlers for
 * the weekly report creation flow.
 * Currently the WeeklyCampReportCreate component manages its own
 * state internally. This hook is prepared for future extraction.
 */
export function useWeeklyReportCreate() {
  const { campId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const campusId =
    searchParams.get("campusId") ||
    searchParams.get("campusid") ||
    "";

  return {
    campId,
    navigate,
    campusId,
    normalizeDate,
    weeklyCampReportCreateService,
  };
}
