import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDataStore } from '../../../store/useDataStore';

let globalLastFetched = { activeTab: null, campId: null, reportType: null, timestamp: 0 };

export function useFeedback({ propCampId, reportType = 'daily' }) {
  const { 
    feedback, 
    fetchFeedback, 
    updateFeedbackReadStatus,
    isLoading
  } = useDataStore();

  const { tab, campId: routeCampId } = useParams();
  const campId = propCampId || routeCampId;
  const navigate = useNavigate();
  const [localTab, setLocalTab] = useState('unread');
  const [isLocalLoading, setIsLocalLoading] = useState(true);
  const activeTab = propCampId ? localTab : ((tab === 'readed' || tab === 'read') ? 'read' : 'unread');

  useEffect(() => {
    if (propCampId) return;
    if (!tab) {
      navigate('/feedback/unreded', { replace: true });
    }
  }, [tab, navigate, propCampId]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!propCampId && !tab) return;
    setIsLocalLoading(true);
    const now = Date.now();
    if (
      globalLastFetched.activeTab === activeTab &&
      globalLastFetched.campId === campId &&
      globalLastFetched.reportType === reportType &&
      now - globalLastFetched.timestamp < 500
    ) {
      setIsLocalLoading(false);
      return;
    }
    globalLastFetched = { activeTab, campId, reportType, timestamp: now };
    fetchFeedback(activeTab, campId, reportType)
      .catch(() => {})
      .finally(() => {
        setIsLocalLoading(false);
      });
  }, [activeTab, campId, fetchFeedback, tab, propCampId, reportType]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const displayedFeedback = feedback.filter((item) => {
    if (activeTab === 'unread') {
      return !item.isRead;
    }
    if (activeTab === 'read') {
      return item.isRead;
    }
    return true;
  });

  const unreadCount = feedback.filter(item => !item.isRead).length;
  const readCount = feedback.filter(item => item.isRead).length;

  const handleToggleRead = async (id, currentReadStatus) => {
    try {
      await updateFeedbackReadStatus(id, !currentReadStatus);
    } catch (err) {
      console.error('Failed to toggle read status:', err);
    }
  };

  return {
    feedback,
    isLoading: isLocalLoading || isLoading,
    campId,
    activeTab,
    localTab,
    setLocalTab,
    displayedFeedback,
    unreadCount,
    readCount,
    handleToggleRead,
    navigate,
    tab,
  };
}
