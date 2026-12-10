import { useEffect, useState, useRef, useCallback } from 'react';
import { useDataStore } from '../../../store/useDataStore';

export function useEngagement({ campId, campusId, fromDate, toDate }) {
  const {
    campParentEngagementSummary,
    fetchCampParentEngagementSummary,
    beltParentEngagementSummary,
    fetchBeltParentEngagementSummary,
    partnershipParentEngagementSummary,
    fetchPartnershipParentEngagementSummary
  } = useDataStore();

  const [selectedStudent, setSelectedStudent] = useState(null);
  const statusFilter = "all";
  const [isLocalLoading, setIsLocalLoading] = useState(true);
  const fetchIdRef = useRef(0);

  /* eslint-disable react-hooks/set-state-in-effect */
  const refetch = useCallback(() => {
    const currentFetchId = ++fetchIdRef.current;
    setIsLocalLoading(true);

    Promise.allSettled([
      fetchCampParentEngagementSummary(campId, campusId, statusFilter, fromDate || undefined, toDate || undefined),
      fetchBeltParentEngagementSummary(undefined, campusId),
      fetchPartnershipParentEngagementSummary(undefined, campusId)
    ]).finally(() => {
      if (currentFetchId === fetchIdRef.current) {
        setIsLocalLoading(false);
      }
    });
  }, [campId, campusId, statusFilter, fromDate, toDate, fetchCampParentEngagementSummary, fetchBeltParentEngagementSummary, fetchPartnershipParentEngagementSummary]);

  useEffect(() => {
    refetch();
  }, [refetch]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const combinedSummary = [
    ...(Array.isArray(campParentEngagementSummary) ? campParentEngagementSummary : []),
    ...(Array.isArray(beltParentEngagementSummary) ? beltParentEngagementSummary.map(beltItem => ({
      ...beltItem,
      camp_name: beltItem.class_name,
      camp_id: beltItem.class_id,
      camp_start_date: beltItem.class_start_date,
      camp_end_date: beltItem.class_end_date,
      belt_reports_sent: beltItem.weekly_emails_sent,
      belt_reports_opened: beltItem.weekly_emails_opened,
      weekly_emails_sent: 0,
      weekly_emails_opened: 0,
      daily_emails_sent: 0,
      daily_emails_opened: 0,
      is_belt: true
    })) : []),
    ...(Array.isArray(partnershipParentEngagementSummary) ? partnershipParentEngagementSummary.map(pItem => ({
      ...pItem,
      camp_name: pItem.class_name || pItem.school_name,
      camp_id: pItem.class_id || pItem.school_id,
      camp_start_date: pItem.class_start_date,
      camp_end_date: pItem.class_end_date,
      partnership_reports_sent: pItem.weekly_emails_sent || pItem.partnership_reports_sent || pItem.reports_sent || 0,
      partnership_reports_opened: pItem.weekly_emails_opened || pItem.partnership_reports_opened || pItem.reports_opened || 0,
      weekly_emails_sent: 0,
      weekly_emails_opened: 0,
      daily_emails_sent: 0,
      daily_emails_opened: 0,
      is_partnership: true
    })) : [])
  ];

  const displayData = combinedSummary
    .filter(item => {
      if (campId && String(item.camp_id) !== String(campId) && String(item.class_id) !== String(campId)) return false;

      if (item.has_opened === true) return true;
      if (item.daily_emails_opened > 0 || item.weekly_emails_opened > 0 || item.belt_reports_opened > 0 || item.partnership_reports_opened > 0) return true;
      if (Array.isArray(item.daily_logs) && item.daily_logs.some(log => log.is_opened)) return true;
      if (Array.isArray(item.weekly_logs) && item.weekly_logs.some(log => log.is_opened)) return true;
      
      // Also show the student if they have zero engagement but they belong to this camp
      // The user wants to see all enrolled students for the camp in the engagement screen.
      if (campId) return true;
      return false;
    });

  return {
    selectedStudent,
    setSelectedStudent,
    isLocalLoading,
    displayData,
    refetch,
  };
}
