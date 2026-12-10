import { useDataStore } from './useDataStore';

export const useCampusStore = (selector) => {
  const state = useDataStore();
  const campusState = {
    campuses: state.campuses || [],
    isFetchingCampuses: state.isFetchingCampuses || false,
    fetchCampuses: state.fetchCampuses,
  };
  if (typeof selector === 'function') {
    return selector(campusState);
  }
  return campusState;
};

useCampusStore.getState = () => {
  const state = useDataStore.getState();
  return {
    campuses: state.campuses || [],
    isFetchingCampuses: state.isFetchingCampuses || false,
    fetchCampuses: state.fetchCampuses,
  };
};
