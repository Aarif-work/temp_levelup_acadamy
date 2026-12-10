import { useEffect } from 'react';
import { versionService } from '../services/versionService';

/**
 * Global component that checks active system version against localStorage.
 * If API version != localStorage version, updates localStorage and hot reloads website.
 */
export default function VersionChecker() {


  useEffect(() => {
    // Run version check once on initial mount
    versionService.checkAndApplyVersion();

    // Periodic check disabled to stop repeating API calls
    // const interval = setInterval(() => {
    //   versionService.checkAndApplyVersion();
    // }, 300000);

    // return () => clearInterval(interval);
  }, []); // Run on mount only, not on every route change


  return null;
}
