import { useEffect, useMemo, useState } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { useDataStore } from '../store/useDataStore';
import api from '../utils/api';

const campusNameCache = {};
const inflightRequests = {};

export function useActiveCampus() {
  const { campusId: urlCampusId, campusName: urlCampusName } = useParams();
  const location = useLocation();
  const { campuses, campusDetails } = useDataStore();

  const routeCampusMatch = location?.pathname?.match(/^\/([^/]+)\/([0-9a-fA-F-]+)(?:\/|$)/);
  const routeCampusId = routeCampusMatch ? routeCampusMatch[2] : null;
  const routeCampusSlug = routeCampusMatch ? routeCampusMatch[1] : null;

  const activeCampusId = urlCampusId || routeCampusId || (typeof window !== 'undefined' ? sessionStorage.getItem('activeCampusId') : null);
  const [fetchedName, setFetchedName] = useState('');

  const activeCampus = useMemo(() => {
    if (!activeCampusId) return null;
    return (campuses || []).find((c) => String(c.id || c.campus_id) === String(activeCampusId)) || null;
  }, [campuses, activeCampusId]);

  const storedName = typeof window !== 'undefined' ? sessionStorage.getItem('activeCampusName') : '';
  const hasKnownName = Boolean(
    activeCampus?.campus_name ||
    activeCampus?.name ||
    (campusDetails && String(campusDetails.id || campusDetails.campus_id) === String(activeCampusId) && (campusDetails.campus_name || campusDetails.name)) ||
    (storedName && storedName.toLowerCase() !== 'all') ||
    (activeCampusId && campusNameCache[String(activeCampusId)])
  );

  useEffect(() => {
    if (!activeCampusId || activeCampusId === 'all' || hasKnownName) return;

    const cid = String(activeCampusId);
    let cancelled = false;

    if (!inflightRequests[cid]) {
      inflightRequests[cid] = api
        .get(`/campuses/${cid}`, { skipGlobalErrorLogging: true })
        .then((res) => {
          const name = res.data?.campus_name || res.data?.name || '';
          if (name) {
            campusNameCache[cid] = name;
            if (typeof window !== 'undefined') {
              sessionStorage.setItem('activeCampusName', name);
            }
          }
          return name;
        })
        .catch(() => '')
        .finally(() => {
          delete inflightRequests[cid];
        });
    }

    inflightRequests[cid].then((name) => {
      if (!cancelled && name) {
        setFetchedName(name);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [activeCampusId, hasKnownName]);

  const activeCampusName = useMemo(() => {
    if (!activeCampusId) return '';
    if (activeCampus) {
      return activeCampus.campus_name || activeCampus.name || '';
    }
    if (campusDetails && String(campusDetails.id || campusDetails.campus_id) === String(activeCampusId)) {
      const detailName = campusDetails.campus_name || campusDetails.name || '';
      if (detailName) return detailName;
    }
    if (campusNameCache[String(activeCampusId)]) {
      return campusNameCache[String(activeCampusId)];
    }
    if (fetchedName) {
      return fetchedName;
    }
    if (storedName && storedName.toLowerCase() !== 'all') {
      return storedName;
    }
    const slug = urlCampusName || routeCampusSlug;
    if (slug && slug !== 'campus') {
      return slug.replace(/-/g, ' ');
    }
    return '';
  }, [activeCampusId, activeCampus, campusDetails, fetchedName, storedName, urlCampusName, routeCampusSlug]);

  return {
    activeCampusId,
    activeCampus,
    activeCampusName,
  };
}
