import type { Letter } from "./letters";

export type AdminRole = "user" | "admin";

export type AdminUserRecord = {
  id: string;
  displayName: string;
  initial: string;
  email: string;
  pairCode: string;
  partnerId: string | null;
  partnerName: string | null;
  notebookTitle: string;
  notebookTagline: string;
  characterTags: string[];
  avatarUrl: string | null;
  avatarPath: string;
  role: AdminRole;
  isSuspended: boolean;
  letterCount: number;
  revisionCount: number;
  createdAt: string;
};

export type AdminPairRecord = {
  pairKey: string;
  userA: AdminUserRecord;
  userB: AdminUserRecord;
  combinedLetters: number;
  combinedRevisions: number;
};

export type AdminLetterRecord = Letter & {
  authorId: string;
  authorName: string;
  partnerName: string | null;
};

export type AdminStorageItem = {
  path: string;
  name: string;
  ownerId: string | null;
  ownerName: string | null;
  isOrphaned: boolean;
  url: string | null;
  createdAt: string;
};

export type AdminAuditEntry = {
  id: string;
  adminId: string;
  adminName: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
};

export type AdminAppConfig = {
  defaultNotebookTitle: string;
  suggestedTags: string[];
  maintenanceNotice: string;
};

export type AdminActivityPoint = {
  period: string;
  letters: number;
  revisions: number;
};

export type AdminOverview = {
  stats: {
    totalUsers: number;
    adminCount: number;
    pairedCouples: number;
    unpairedUsers: number;
    suspendedUsers: number;
    totalLetters: number;
    totalRevisions: number;
    storageObjects: number;
    orphanedAssets: number;
  };
  activity: AdminActivityPoint[];
  recentLetters: AdminLetterRecord[];
  recentAudit: AdminAuditEntry[];
  config: AdminAppConfig;
};

export type AdminUserPatch = {
  userId: string;
  displayName?: string;
  notebookTitle?: string;
  notebookTagline?: string;
  role?: AdminRole;
  isSuspended?: boolean;
  regeneratePairCode?: boolean;
  clearAvatar?: boolean;
};
