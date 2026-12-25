// Values match server/src/constants.js. The text is what people see.
export const SEVERITIES = {
  SEV1: 'Critical: customers are blocked',
  SEV2: 'Major: something important is broken',
  SEV3: 'Minor: there is a workaround',
  SEV4: 'Low: cosmetic or a small annoyance',
};

// Listed in workflow order.
export const STATUSES = {
  open: 'Open',
  investigating: 'Investigating',
  resolved: 'Resolved',
  closed: 'Closed',
};
