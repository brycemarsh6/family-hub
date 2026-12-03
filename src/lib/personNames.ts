// The one first-name rule for a person's display name (the chart chips, the
// Report, Manage and the dashboard's words). No imports, so a client component
// can take it without pulling the chore graph along.

export const firstNameOf = (displayName: string) => displayName.trim().split(/\s+/)[0] || displayName;
