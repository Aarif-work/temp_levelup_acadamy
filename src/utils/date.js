export const formatDateRange = (startDateStr, endDateStr) => {
  if (!startDateStr) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  const parseDate = (dStr) => {
    const parts = dStr.split('-');
    return new Date(parts[0], parts[1] - 1, parts[2]);
  };
  
  try {
    const sDate = parseDate(startDateStr);
    if (!endDateStr) {
      return `${months[sDate.getMonth()]} ${sDate.getDate()}`;
    }
    const eDate = parseDate(endDateStr);
    
    if (sDate.getFullYear() !== eDate.getFullYear()) {
      return `${months[sDate.getMonth()]} ${sDate.getDate()}, ${sDate.getFullYear()} - ${months[eDate.getMonth()]} ${eDate.getDate()}, ${eDate.getFullYear()}`;
    }
    
    if (sDate.getMonth() !== eDate.getMonth()) {
      return `${months[sDate.getMonth()]} ${sDate.getDate()} - ${months[eDate.getMonth()]} ${eDate.getDate()}`;
    }
    return `${months[sDate.getMonth()]} ${sDate.getDate()} - ${eDate.getDate()}`;
  } catch {
    return startDateStr;
  }
};

export const formatAmericanDate = (dateStr) => {
  if (!dateStr) return '';
  const cleanDateStr = dateStr.split('T')[0];
  const parts = cleanDateStr.split('-');
  if (parts.length === 3) {
    return `${parts[1]}-${parts[2]}-${parts[0]}`;
  }
  return dateStr;
};

export const getLocalDateString = () => {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  const localDate = new Date(d.getTime() - offset * 60 * 1000);
  return localDate.toISOString().split('T')[0];
};
