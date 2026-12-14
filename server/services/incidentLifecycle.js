const ALLOWED_TRANSITIONS = {
  Open: ['Acknowledged'],
  Acknowledged: ['Investigating'],
  Investigating: ['Resolved'],
  Resolved: [],
};

export function isValidTransition(currentStatus, nextStatus) {
  const allowed = Object.hasOwn(ALLOWED_TRANSITIONS, currentStatus)
    ? ALLOWED_TRANSITIONS[currentStatus]
    : [];
  return allowed.includes(nextStatus);
}

export function getNextAllowedStatuses(currentStatus) {
  return Object.hasOwn(ALLOWED_TRANSITIONS, currentStatus)
    ? ALLOWED_TRANSITIONS[currentStatus]
    : [];
}
