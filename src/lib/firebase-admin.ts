import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";

import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  waitForAuthReady,
} from "@/integrations/firebase/client";
import type {
  AdminActivityPoint,
  AdminAppConfig,
  AdminAuditEntry,
  AdminLetterRecord,
  AdminOverview,
  AdminRole,
  AdminStorageItem,
  AdminUserPatch,
  AdminUserRecord,
} from "./admin-types";
import {
  ensureUserProfile,
  generateUniquePairCode,
  timestampToIso,
  type FirestoreUserDoc,
} from "./firebase-notebook";
import { DEFAULT_NOTEBOOK_TITLE } from "./letters";
import { sortLetters, toLetter, type LetterRow, type RevisionRow } from "./notebook-map";

const OWNER_ADMIN_EMAIL = "thuggt450@gmail.com";

function clean(value: string, fallback = "") {
  const trimmed = (value ?? "").trim();
  return trimmed.length > 0 ? trimmed.slice(0, 20000) : fallback;
}

async function assertAdmin(): Promise<{ adminId: string; adminName: string }> {
  const user = (await waitForAuthReady()) ?? auth.currentUser;
  if (!user) throw new Error("Sign in required");
  if (!user.emailVerified) throw new Error("Curator email verification is required.");

  const profile = await ensureUserProfile();
  const isOwnerEmail = (user.email ?? "").trim().toLowerCase() === OWNER_ADMIN_EMAIL;

  if (!isOwnerEmail) {
    let hasAdminGrant = false;
    try {
      const grant = await getDoc(doc(db, "admins", user.uid));
      hasAdminGrant = grant.exists();
    } catch {
      hasAdminGrant = false;
    }
    if (!hasAdminGrant) {
      throw new Error("Curator privileges are required to open this desk.");
    }
  }

  return {
    adminId: user.uid,
    adminName: (profile.displayName || user.email || "Curator").slice(0, 80),
  };
}

async function recordAudit(
  adminId: string,
  adminName: string,
  action: string,
  targetType: string,
  targetId: string,
  summary: string,
) {
  const id = crypto.randomUUID();
  try {
    await setDoc(doc(db, "adminAuditLogs", id), {
      id,
      adminId,
      adminName: adminName.slice(0, 80),
      action: action.slice(0, 64),
      targetType: targetType.slice(0, 64),
      targetId: targetId.slice(0, 256),
      summary: summary.slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `adminAuditLogs/${id}`);
  }
}

async function getFirebaseAppConfig(): Promise<AdminAppConfig> {
  try {
    const snap = await getDoc(doc(db, "appSettings", "default"));
    if (!snap.exists()) {
      return {
        defaultNotebookTitle: DEFAULT_NOTEBOOK_TITLE,
        suggestedTags: [],
        maintenanceNotice: "",
      };
    }
    const data = snap.data() as {
      defaultNotebookTitle?: string;
      suggestedTags?: string[];
      maintenanceNotice?: string;
    };
    return {
      defaultNotebookTitle: data.defaultNotebookTitle || DEFAULT_NOTEBOOK_TITLE,
      suggestedTags: Array.isArray(data.suggestedTags) ? data.suggestedTags : [],
      maintenanceNotice: data.maintenanceNotice ?? "",
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, "appSettings/default");
  }
}

export async function listAdminUsers(): Promise<AdminUserRecord[]> {
  await assertAdmin();

  let usersSnap;
  let lettersSnap;
  try {
    [usersSnap, lettersSnap] = await Promise.all([
      getDocs(query(collection(db, "users"), limit(200))),
      getDocs(query(collection(db, "letters"), limit(500))),
    ]);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "users");
  }

  const userDocs = usersSnap.docs.map((d) => d.data() as FirestoreUserDoc);
  const nameById = new Map(userDocs.map((u) => [u.id, u.displayName]));

  const emailEntries = await Promise.all(
    userDocs.map(async (u) => {
      try {
        const priv = await getDoc(doc(db, "users", u.id, "private", "info"));
        const email = priv.exists() ? ((priv.data() as { email?: string }).email ?? "") : "";
        return [u.id, email] as const;
      } catch {
        return [u.id, ""] as const;
      }
    }),
  );
  const emailById = new Map(emailEntries);

  const letterCounts = new Map<string, { letters: number; revisions: number }>();
  await Promise.all(
    lettersSnap.docs.map(async (letterDoc) => {
      const data = letterDoc.data() as { authorId: string };
      let revCount = 0;
      try {
        const revs = await getDocs(
          query(collection(db, "letters", letterDoc.id, "revisions"), limit(100)),
        );
        revCount = revs.size;
      } catch {
        revCount = 0;
      }
      const prev = letterCounts.get(data.authorId) ?? { letters: 0, revisions: 0 };
      prev.letters += 1;
      prev.revisions += revCount;
      letterCounts.set(data.authorId, prev);
    }),
  );

  return userDocs
    .map((row) => {
      const counts = letterCounts.get(row.id) ?? { letters: 0, revisions: 0 };
      return {
        id: row.id,
        displayName: row.displayName,
        initial: row.initial,
        email: emailById.get(row.id) ?? "",
        pairCode: row.pairCode,
        partnerId: row.partnerId ?? null,
        partnerName: row.partnerId ? (nameById.get(row.partnerId) ?? null) : null,
        notebookTitle: row.notebookTitle,
        notebookTagline: row.notebookTagline ?? "",
        characterTags: Array.isArray(row.characterTags) ? row.characterTags : [],
        avatarUrl: row.avatarUrl || null,
        avatarPath: row.avatarPath || "",
        role: (row.role === "admin" ? "admin" : "user") as AdminRole,
        isSuspended: Boolean(row.isSuspended),
        letterCount: counts.letters,
        revisionCount: counts.revisions,
        createdAt: timestampToIso(row.createdAt),
      } satisfies AdminUserRecord;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listAdminLetters(): Promise<AdminLetterRecord[]> {
  await assertAdmin();

  let lettersSnap;
  let usersSnap;
  try {
    [lettersSnap, usersSnap] = await Promise.all([
      getDocs(query(collection(db, "letters"), limit(500))),
      getDocs(query(collection(db, "users"), limit(200))),
    ]);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "letters");
  }

  const profileMap = new Map(
    usersSnap.docs.map((d) => {
      const u = d.data() as FirestoreUserDoc;
      return [u.id, { name: u.displayName, partnerId: u.partnerId ?? null }];
    }),
  );

  const mapped: AdminLetterRecord[] = await Promise.all(
    lettersSnap.docs.map(async (letterDoc) => {
      const row = letterDoc.data() as {
        id: string;
        authorId: string;
        entryNo: number;
        title: string;
        place: string;
        body: string;
        marginalia: string;
        signature: string;
        writtenAt: string;
        editedAt: string | null;
      };

      let revs: RevisionRow[] = [];
      try {
        const revSnap = await getDocs(
          query(collection(db, "letters", letterDoc.id, "revisions"), limit(100)),
        );
        revs = revSnap.docs.map((revDoc) => {
          const r = revDoc.data() as {
            id: string;
            savedAt: string;
            savedBy: string;
            note: string;
            title: string;
            place: string;
            body: string;
          };
          return {
            id: r.id || revDoc.id,
            saved_at: r.savedAt,
            saved_by: r.savedBy,
            note: r.note,
            title: r.title,
            place: r.place,
            body: r.body,
          };
        });
      } catch {
        revs = [];
      }

      const letterRow: LetterRow = {
        id: row.id || letterDoc.id,
        author_id: row.authorId,
        entry_no: row.entryNo,
        title: row.title,
        place: row.place,
        body: row.body,
        marginalia: row.marginalia,
        signature: row.signature,
        written_at: row.writtenAt,
        edited_at: row.editedAt ?? null,
        letter_revisions: revs,
      };

      const author = profileMap.get(row.authorId);
      const partner = author?.partnerId ? profileMap.get(author.partnerId) : undefined;
      return {
        ...toLetter(letterRow),
        authorId: row.authorId,
        authorName: author?.name ?? row.signature,
        partnerName: partner?.name ?? null,
      } satisfies AdminLetterRecord;
    }),
  );

  return sortLetters(mapped) as AdminLetterRecord[];
}

export async function listAdminStorage(): Promise<AdminStorageItem[]> {
  await assertAdmin();

  let usersSnap;
  let portraitsSnap;
  try {
    [usersSnap, portraitsSnap] = await Promise.all([
      getDocs(query(collection(db, "users"), limit(200))),
      getDocs(query(collection(db, "portraits"), limit(500))),
    ]);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "portraits");
  }

  const userById = new Map(
    usersSnap.docs.map((d) => {
      const u = d.data() as FirestoreUserDoc;
      return [u.id, u];
    }),
  );
  const ownerByPath = new Map(
    usersSnap.docs
      .map((d) => d.data() as FirestoreUserDoc)
      .filter((u) => Boolean(u.avatarPath))
      .map((u) => [u.avatarPath, u]),
  );

  return portraitsSnap.docs
    .map((pDoc) => {
      const p = pDoc.data() as {
        id: string;
        ownerId: string;
        path: string;
        name: string;
        dataUrl: string;
        createdAt?: unknown;
      };
      const boundUser = ownerByPath.get(p.path) ?? null;
      const uploader = userById.get(p.ownerId) ?? null;
      return {
        path: p.path,
        name: p.name,
        ownerId: boundUser?.id ?? uploader?.id ?? null,
        ownerName: boundUser?.displayName ?? null,
        isOrphaned: boundUser === null,
        url: p.dataUrl || null,
        createdAt: timestampToIso(p.createdAt),
      } satisfies AdminStorageItem;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listAdminAuditLogs(): Promise<AdminAuditEntry[]> {
  await assertAdmin();

  try {
    const snap = await getDocs(
      query(collection(db, "adminAuditLogs"), orderBy("createdAt", "desc"), limit(200)),
    );
    return snap.docs.map((d) => {
      const row = d.data() as {
        id: string;
        adminId: string;
        adminName: string;
        action: string;
        targetType: string;
        targetId: string;
        summary: string;
        createdAt?: unknown;
      };
      return {
        id: row.id || d.id,
        adminId: row.adminId,
        adminName: row.adminName,
        action: row.action,
        targetType: row.targetType,
        targetId: row.targetId,
        summary: row.summary,
        createdAt: timestampToIso(row.createdAt),
      } satisfies AdminAuditEntry;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "adminAuditLogs");
  }
}

export async function getAdminOverview(): Promise<AdminOverview> {
  await assertAdmin();

  const [users, letters, storage, auditLogs, config] = await Promise.all([
    listAdminUsers(),
    listAdminLetters(),
    listAdminStorage(),
    listAdminAuditLogs(),
    getFirebaseAppConfig(),
  ]);

  const pairedProfiles = users.filter((u) => u.partnerId !== null).length;
  const totalRevisions = letters.reduce((sum, l) => sum + l.revisions.length, 0);

  const byMonth = new Map<string, { letters: number; revisions: number }>();
  for (const letter of letters) {
    const key = letter.writtenAt.slice(0, 7);
    const bucket = byMonth.get(key) ?? { letters: 0, revisions: 0 };
    bucket.letters += 1;
    byMonth.set(key, bucket);
    for (const rev of letter.revisions) {
      const rKey = rev.savedAt.slice(0, 7);
      const rBucket = byMonth.get(rKey) ?? { letters: 0, revisions: 0 };
      rBucket.revisions += 1;
      byMonth.set(rKey, rBucket);
    }
  }

  const activity: AdminActivityPoint[] = Array.from(byMonth.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, counts]) => ({
      period,
      letters: counts.letters,
      revisions: counts.revisions,
    }));

  return {
    stats: {
      totalUsers: users.length,
      adminCount: users.filter((u) => u.role === "admin").length,
      pairedCouples: Math.floor(pairedProfiles / 2),
      unpairedUsers: users.length - pairedProfiles,
      suspendedUsers: users.filter((u) => u.isSuspended).length,
      totalLetters: letters.length,
      totalRevisions,
      storageObjects: storage.length,
      orphanedAssets: storage.filter((s) => s.isOrphaned).length,
    },
    activity,
    recentLetters: letters.slice(0, 5),
    recentAudit: auditLogs.slice(0, 6),
    config,
  };
}

export async function updateAdminUser(patch: AdminUserPatch): Promise<AdminUserRecord> {
  const { adminId, adminName } = await assertAdmin();
  const userRef = doc(db, "users", patch.userId);

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${patch.userId}`);
  }
  if (!existingSnap.exists()) throw new Error("Writer not found");
  const existing = existingSnap.data() as FirestoreUserDoc;

  const updateData: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  let nextName = existing.displayName;
  if (patch.displayName !== undefined) {
    nextName = clean(patch.displayName, "Anonymous").slice(0, 80);
    updateData["displayName"] = nextName;
    updateData["initial"] = (nextName.charAt(0).toUpperCase() || "A").slice(0, 4);
  }
  if (patch.notebookTitle !== undefined) {
    updateData["notebookTitle"] = clean(patch.notebookTitle, DEFAULT_NOTEBOOK_TITLE).slice(0, 120);
  }
  if (patch.notebookTagline !== undefined) {
    updateData["notebookTagline"] = patch.notebookTagline.trim().slice(0, 140);
  }
  if (patch.role !== undefined) {
    updateData["role"] = patch.role;
  }
  if (patch.isSuspended !== undefined) {
    updateData["isSuspended"] = patch.isSuspended;
  }
  if (patch.clearAvatar) {
    updateData["avatarUrl"] = "";
    updateData["avatarPath"] = "";
  }

  let newPairCode: string | null = null;
  if (patch.regeneratePairCode) {
    newPairCode = await generateUniquePairCode();
    updateData["pairCode"] = newPairCode;
  }

  try {
    await updateDoc(userRef, updateData);

    if (patch.role === "admin") {
      await setDoc(doc(db, "admins", patch.userId), {
        uid: patch.userId,
        grantedBy: adminId,
        createdAt: serverTimestamp(),
      });
    } else if (patch.role === "user") {
      await deleteDoc(doc(db, "admins", patch.userId)).catch(() => {});
    }

    if (newPairCode) {
      if (existing.pairCode) {
        await deleteDoc(doc(db, "pairCodes", existing.pairCode)).catch(() => {});
      }
      await setDoc(doc(db, "pairCodes", newPairCode), {
        code: newPairCode,
        ownerId: patch.userId,
        displayName: nextName,
        partnerId: existing.partnerId ?? null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (patch.displayName !== undefined && existing.pairCode) {
      await updateDoc(doc(db, "pairCodes", existing.pairCode), {
        displayName: nextName,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }

    await recordAudit(
      adminId,
      adminName,
      "USER_UPDATED",
      "profile",
      patch.userId,
      `Updated writer ${nextName}`,
    );

    const users = await listAdminUsers();
    const found = users.find((u) => u.id === patch.userId);
    if (!found) throw new Error("Writer not found");
    return found;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${patch.userId}`);
  }
}

export async function deleteAdminUser(targetUserId: string): Promise<{ ok: true }> {
  const { adminId, adminName } = await assertAdmin();
  if (adminId === targetUserId) throw new Error("You cannot delete your own curator account");

  try {
    const targetSnap = await getDoc(doc(db, "users", targetUserId));
    const target = targetSnap.exists() ? (targetSnap.data() as FirestoreUserDoc) : null;

    if (target?.partnerId) {
      await updateDoc(doc(db, "users", target.partnerId), {
        partnerId: null,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }

    // Remove user's letters and revision subcollections
    const lettersSnap = await getDocs(
      query(collection(db, "letters"), where("authorId", "==", targetUserId), limit(500)),
    );
    for (const letterDoc of lettersSnap.docs) {
      const revsSnap = await getDocs(
        query(collection(db, "letters", letterDoc.id, "revisions"), limit(200)),
      );
      for (const revDoc of revsSnap.docs) {
        await deleteDoc(revDoc.ref);
      }
      const repliesSnap = await getDocs(
        query(collection(db, "letters", letterDoc.id, "replies"), limit(200)),
      );
      for (const replyDoc of repliesSnap.docs) {
        await deleteDoc(replyDoc.ref);
      }
      await deleteDoc(letterDoc.ref);
    }

    // Remove user's portraits
    const portraitsSnap = await getDocs(
      query(collection(db, "portraits"), where("ownerId", "==", targetUserId), limit(200)),
    );
    for (const pDoc of portraitsSnap.docs) {
      await deleteDoc(pDoc.ref);
    }

    if (target?.pairCode) {
      await deleteDoc(doc(db, "pairCodes", target.pairCode)).catch(() => {});
    }
    await deleteDoc(doc(db, "admins", targetUserId)).catch(() => {});
    await deleteDoc(doc(db, "users", targetUserId, "private", "info")).catch(() => {});
    await deleteDoc(doc(db, "users", targetUserId));

    await recordAudit(
      adminId,
      adminName,
      "USER_DELETED",
      "profile",
      targetUserId,
      `Removed writer "${target?.displayName ?? targetUserId}" and notebook records`,
    );
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${targetUserId}`);
  }
}

export async function adminPairUsers(userAId: string, userBId: string): Promise<{ ok: true }> {
  const { adminId, adminName } = await assertAdmin();
  if (userAId === userBId) throw new Error("Cannot pair a writer with themselves");

  try {
    const [snapA, snapB] = await Promise.all([
      getDoc(doc(db, "users", userAId)),
      getDoc(doc(db, "users", userBId)),
    ]);
    if (!snapA.exists() || !snapB.exists()) throw new Error("Both writers must exist");

    const userA = snapA.data() as FirestoreUserDoc;
    const userB = snapB.data() as FirestoreUserDoc;
    if (userA.partnerId || userB.partnerId) {
      throw new Error("One or both writers are already paired");
    }

    const batch = writeBatch(db);
    batch.update(doc(db, "users", userAId), {
      partnerId: userBId,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, "users", userBId), {
      partnerId: userAId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    if (userA.pairCode) {
      await updateDoc(doc(db, "pairCodes", userA.pairCode), {
        partnerId: userBId,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    if (userB.pairCode) {
      await updateDoc(doc(db, "pairCodes", userB.pairCode), {
        partnerId: userAId,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }

    await recordAudit(
      adminId,
      adminName,
      "PAIR_CREATED",
      "pair",
      `${userAId}:${userBId}`,
      `Bound notebooks between ${userA.displayName} and ${userB.displayName}`,
    );
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${userAId}`);
  }
}

export async function adminUnpairUsers(userId: string): Promise<{ ok: true }> {
  const { adminId, adminName } = await assertAdmin();

  try {
    const snap = await getDoc(doc(db, "users", userId));
    if (!snap.exists()) throw new Error("Writer not found");
    const user = snap.data() as FirestoreUserDoc;
    if (!user.partnerId) throw new Error("Writer is not currently paired");

    const partnerId = user.partnerId;
    const partnerSnap = await getDoc(doc(db, "users", partnerId));
    const partner = partnerSnap.exists() ? (partnerSnap.data() as FirestoreUserDoc) : null;

    const batch = writeBatch(db);
    batch.update(doc(db, "users", userId), {
      partnerId: null,
      updatedAt: serverTimestamp(),
    });
    if (partner) {
      batch.update(doc(db, "users", partnerId), {
        partnerId: null,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();

    if (user.pairCode) {
      await updateDoc(doc(db, "pairCodes", user.pairCode), {
        partnerId: null,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    if (partner?.pairCode) {
      await updateDoc(doc(db, "pairCodes", partner.pairCode), {
        partnerId: null,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }

    await recordAudit(
      adminId,
      adminName,
      "PAIR_SEVERED",
      "pair",
      `${userId}:${partnerId}`,
      `Separated notebooks for ${user.displayName}`,
    );
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${userId}`);
  }
}

export async function adminDeleteLetter(letterId: string): Promise<{ ok: true }> {
  const { adminId, adminName } = await assertAdmin();

  try {
    const letterRef = doc(db, "letters", letterId);
    const snap = await getDoc(letterRef);
    const existing = snap.exists() ? (snap.data() as { title?: string; signature?: string }) : null;

    const revsSnap = await getDocs(
      query(collection(db, "letters", letterId, "revisions"), limit(200)),
    );
    for (const revDoc of revsSnap.docs) {
      await deleteDoc(revDoc.ref);
    }
    const repliesSnap = await getDocs(
      query(collection(db, "letters", letterId, "replies"), limit(200)),
    );
    for (const replyDoc of repliesSnap.docs) {
      await deleteDoc(replyDoc.ref);
    }
    await deleteDoc(letterRef);

    await recordAudit(
      adminId,
      adminName,
      "LETTER_DELETED",
      "letter",
      letterId,
      `Removed manuscript "${existing?.title ?? letterId}" by ${existing?.signature ?? "unknown"}`,
    );
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `letters/${letterId}`);
  }
}

export async function adminDeleteRevision(
  letterId: string,
  revisionId: string,
): Promise<{ ok: true }> {
  const { adminId, adminName } = await assertAdmin();

  try {
    const revsSnap = await getDocs(
      query(collection(db, "letters", letterId, "revisions"), limit(200)),
    );
    if (revsSnap.size <= 1) {
      throw new Error("Cannot delete the sole remaining revision; delete the manuscript instead");
    }
    await deleteDoc(doc(db, "letters", letterId, "revisions", revisionId));

    await recordAudit(
      adminId,
      adminName,
      "REVISION_DELETED",
      "letter_revision",
      revisionId,
      `Pruned revision ${revisionId} from manuscript ${letterId}`,
    );
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `letters/${letterId}/revisions/${revisionId}`);
  }
}

export async function adminDeleteStorage(path: string): Promise<{ ok: true }> {
  const { adminId, adminName } = await assertAdmin();

  try {
    const portraitsSnap = await getDocs(
      query(collection(db, "portraits"), where("path", "==", path), limit(20)),
    );
    for (const pDoc of portraitsSnap.docs) {
      await deleteDoc(pDoc.ref);
    }

    const usersSnap = await getDocs(
      query(collection(db, "users"), where("avatarPath", "==", path), limit(20)),
    );
    for (const uDoc of usersSnap.docs) {
      await updateDoc(uDoc.ref, {
        avatarUrl: "",
        avatarPath: "",
        updatedAt: serverTimestamp(),
      });
    }

    await recordAudit(adminId, adminName, "ASSET_PURGED", "storage", path, `Purged ${path}`);
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `portraits/${path}`);
  }
}

export async function updateAdminConfig(config: Partial<AdminAppConfig>): Promise<AdminAppConfig> {
  const { adminId, adminName } = await assertAdmin();

  try {
    const current = await getFirebaseAppConfig();
    const next: AdminAppConfig = {
      defaultNotebookTitle:
        config.defaultNotebookTitle !== undefined
          ? clean(config.defaultNotebookTitle, DEFAULT_NOTEBOOK_TITLE).slice(0, 120)
          : current.defaultNotebookTitle,
      suggestedTags:
        config.suggestedTags !== undefined
          ? Array.from(
              new Set(config.suggestedTags.map((t) => t.trim().slice(0, 40)).filter(Boolean)),
            ).slice(0, 30)
          : current.suggestedTags,
      maintenanceNotice:
        config.maintenanceNotice !== undefined
          ? config.maintenanceNotice.trim().slice(0, 400)
          : current.maintenanceNotice,
    };

    await setDoc(doc(db, "appSettings", "default"), {
      id: "default",
      defaultNotebookTitle: next.defaultNotebookTitle,
      suggestedTags: next.suggestedTags,
      maintenanceNotice: next.maintenanceNotice,
      updatedAt: serverTimestamp(),
    });

    await recordAudit(
      adminId,
      adminName,
      "CONFIG_UPDATED",
      "config",
      "default",
      "Updated ledger defaults",
    );
    return next;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, "appSettings/default");
  }
}
