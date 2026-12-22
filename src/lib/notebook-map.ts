import type { Letter, Revision } from "./letters";

export type ProfileRow = {
  id: string;
  display_name: string;
  initial: string;
  pair_code: string;
  partner_id: string | null;
  notebook_title: string;
  notebook_tagline: string;
  avatar_url: string;
  character_tags: string[];
  role?: "user" | "admin";
  is_suspended?: boolean;
};

export type RevisionRow = {
  id: string;
  saved_at: string;
  saved_by: string;
  note: string;
  title: string;
  place: string;
  body: string;
};

export type LetterRow = {
  id: string;
  author_id: string;
  entry_no: number;
  title: string;
  place: string;
  body: string;
  marginalia: string;
  signature: string;
  written_at: string;
  edited_at: string | null;
  letter_revisions?: RevisionRow[] | null;
};

export type PartnerSummary = {
  id: string;
  display_name: string;
  initial: string;
  notebook_title: string;
  notebook_tagline: string;
  avatar_url: string;
  character_tags: string[];
};

export type Notebook = {
  profile: ProfileRow | null;
  partner: PartnerSummary | null;
  avatarUrl: string | null;
  partnerAvatarUrl: string | null;
  mine: Letter[];
  theirs: Letter[];
};

function toRevision(row: RevisionRow): Revision {
  return {
    id: row.id,
    savedAt: row.saved_at,
    savedBy: row.saved_by,
    note: row.note,
    title: row.title,
    place: row.place,
    body: row.body,
  };
}

export function toLetter(row: LetterRow): Letter {
  const revisions = (row.letter_revisions ?? [])
    .map(toRevision)
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt));

  return {
    id: row.id,
    entryNo: row.entry_no,
    title: row.title,
    place: row.place,
    body: row.body,
    author: row.signature,
    signature: row.signature,
    initial: row.signature.trim().charAt(0).toUpperCase() || "?",
    writtenAt: row.written_at,
    editedAt: row.edited_at,
    marginalia: row.marginalia,
    revisions,
  };
}

export function sortLetters(letters: Letter[]): Letter[] {
  return [...letters].sort(
    (a, b) => b.writtenAt.localeCompare(a.writtenAt) || b.entryNo - a.entryNo,
  );
}
