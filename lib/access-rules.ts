// Who may do what with a report. Every server function asks here. No browser or server APIs.
// The read policies in supabase/migrations say the same thing about seeing.

export type Owned = { owner: string; workspace_id: string | null };
export type Person = { id: string; /** The one workspace they are in now. */ workspaceId: string | null };

/**
 * `see` includes adding a retake, marking the result and replying.
 * `manage` is deleting it or a reply to it, and changing its link.
 */
export type Access = { see: boolean; manage: boolean };

export function accessTo(report: Owned, person: Person): Access {
  const isMaker = report.owner === person.id;
  // Someone who was removed loses the reports they made there too.
  const see = report.workspace_id === null ? isMaker : report.workspace_id === person.workspaceId;
  return { see, manage: see && isMaker };
}
