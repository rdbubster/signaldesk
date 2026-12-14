const ALLOWED_TRANSITIONS = {
  Open: ['Acknowledged'],
  Acknowledged: ['Investigating'],
  Investigating: ['Resolved'],
  Resolved: [],
};

export function isValidTransition(currentStatus, nextStatus) {
  const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
  return allowed.includes(nextStatus);
}

export function getNextAllowedStatuses(currentStatus) {
  return ALLOWED_TRANSITIONS[currentStatus] || [];
}
