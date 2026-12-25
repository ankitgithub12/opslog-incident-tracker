export const ROLES = ['admin', 'engineer'];
export const SEVERITIES = ['SEV1', 'SEV2', 'SEV3', 'SEV4'];
// Listed in workflow order.
export const STATUSES = ['open', 'investigating', 'resolved', 'closed'];
export const TIMELINE_TYPES = ['created', 'status_changed', 'assigned', 'comment'];
export const NOTIFICATION_TYPES = ['reported', 'assigned', 'unassigned', 'status_changed', 'comment'];

/** The statuses of incidents that still need fixing. */
export const UNRESOLVED = ['open', 'investigating'];
