import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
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
import { DEFAULT_NOTEBOOK_TITLE, todayISO } from "./letters";
import {
  sortLetters,
  toLetter,
  type LetterRow,
  type Notebook,
  type PartnerSummary,
  type ProfileRow,
  type RevisionRow,
} from "./notebook-map";

export type ProfileInput = {
  displayName?: string;
  initial?: string;
  notebookTitle?: string;
  notebookTagline?: string;
  characterTags?: string[];
};

export type AvatarInput = { fileName: string; contentType: string; dataBase64: string };

export type DraftInput = {
  title: string;
  place: string;
  body: string;
  signature: string;
  note: string;
};

export type FirestoreUserDoc = {
  id: string;
  displayName: string;
  initial: string;
  pairCode: string;
  partnerId: string | null;
  notebookTitle: string;
  notebookTagline: string;
  avatarUrl: string;
  avatarPath: string;
  characterTags: string[];
  role: "user" | "admin";
  isSuspended: boolean;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
};

type FirestoreLetterDoc = {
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

type FirestoreRevisionDoc = {
  id: string;
  letterId: string;
  savedAt: string;
  savedBy: string;
  note: string;
  title: string;
  place: string;
  body: string;
};

const OWNER_ADMIN_EMAIL = "thuggt450@gmail.com";
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function clean(value: string, fallback = "") {
  const trimmed = (value ?? "").trim();
  return trimmed.length > 0 ? trimmed.slice(0, 20000) : fallback;
}

export function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === "string" && value.length > 0) return value;
  return new Date().toISOString();
}

export function mapUserDocToProfileRow(user: FirestoreUserDoc): ProfileRow {
  return {
    id: user.id,
    display_name: user.displayName,
    initial: user.initial,
    pair_code: user.pairCode,
    partner_id: user.partnerId ?? null,
    notebook_title: user.notebookTitle,
    notebook_tagline: user.notebookTagline ?? "",
    avatar_url: user.avatarPath || user.avatarUrl || "",
    character_tags: Array.isArray(user.characterTags) ? user.characterTags : [],
    role: user.role === "admin" ? "admin" : "user",
    is_suspended: Boolean(user.isSuspended),
  };
}

function mapUserDocToPartnerSummary(user: FirestoreUserDoc): PartnerSummary {
  return {
    id: user.id,
    display_name: user.displayName,
    initial: user.initial,
    notebook_title: user.notebookTitle,
    notebook_tagline: user.notebookTagline ?? "",
    avatar_url: user.avatarPath || user.avatarUrl || "",
    character_tags: Array.isArray(user.characterTags) ? user.characterTags : [],
  };
}

export function randomPairCode(length = 6): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += CODE_ALPHABET[bytes[i]! % CODE_ALPHABET.length];
  }
  return out;
}

export async function generateUniquePairCode(): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = randomPairCode(6);
    try {
      const existing = await getDoc(doc(db, "pairCodes", candidate));
      if (!existing.exists()) return candidate;
    } catch {
      return candidate;
    }
  }
  return randomPairCode(8);
}

async function requireVerifiedUser() {
  const user = (await waitForAuthReady()) ?? auth.currentUser;
  if (!user) throw new Error("Sign in required");
  if (!user.emailVerified) {
    throw new Error("Please verify your email address before opening your notebook.");
  }
  return user;
}

export async function ensureUserProfile(): Promise<FirestoreUserDoc> {
  const user = await requireVerifiedUser();
  const uid = user.uid;
  const email = (user.email ?? "").trim();
  const isOwnerAdmin = email.toLowerCase() === OWNER_ADMIN_EMAIL;
  const userRef = doc(db, "users", uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }

  if (snap.exists()) {
    const existing = snap.data() as FirestoreUserDoc;
    if (existing.isSuspended) {
      throw new Error("This writer account has been suspended by a curator.");
    }
    if (isOwnerAdmin && existing.role !== "admin") {
      try {
        await updateDoc(userRef, {
          role: "admin",
          isSuspended: false,
          updatedAt: serverTimestamp(),
        });
        existing.role = "admin";
        existing.isSuspended = false;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    }

    // Keep private email doc in sync if missing
    try {
      const privRef = doc(db, "users", uid, "private", "info");
      const privSnap = await getDoc(privRef);
      if (!privSnap.exists() || (privSnap.data() as { email?: string })?.email !== email) {
        await setDoc(privRef, {
          email: email.slice(0, 320),
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Non-fatal sync
    }

    return existing;
  }

  let defaultTitle = DEFAULT_NOTEBOOK_TITLE;
  try {
    const settingsSnap = await getDoc(doc(db, "appSettings", "default"));
    if (settingsSnap.exists()) {
      const rawTitle = (settingsSnap.data() as { defaultNotebookTitle?: string })
        .defaultNotebookTitle;
      if (rawTitle && rawTitle.trim().length > 0) {
        defaultTitle = rawTitle.trim().slice(0, 120);
      }
    }
  } catch {
    // Use built-in default title if global settings doc hasn't been created yet
  }

  const fallbackName = email.split("@")[0] || "Anonymous";
  const displayName = clean(user.displayName ?? "", fallbackName).slice(0, 80);
  const initial = (displayName.charAt(0).toUpperCase() || "A").slice(0, 4);
  const pairCode = await generateUniquePairCode();

  const newProfile: FirestoreUserDoc = {
    id: uid,
    displayName,
    initial,
    pairCode,
    partnerId: null,
    notebookTitle: defaultTitle,
    notebookTagline: "",
    avatarUrl: "",
    avatarPath: "",
    characterTags: [],
    role: isOwnerAdmin ? "admin" : "user",
    isSuspended: false,
  };

  const batch = writeBatch(db);
  batch.set(userRef, {
    ...newProfile,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, "users", uid, "private", "info"), {
    email: email.slice(0, 320),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, "pairCodes", pairCode), {
    code: pairCode,
    ownerId: uid,
    displayName,
    partnerId: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }

  return newProfile;
}

async function fetchLettersForAuthor(authorId: string): Promise<LetterRow[]> {
  let letterSnap;
  try {
    letterSnap = await getDocs(
      query(collection(db, "letters"), where("authorId", "==", authorId), limit(100)),
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "letters");
  }

  const rows: LetterRow[] = await Promise.all(
    letterSnap.docs.map(async (letterDoc) => {
      const data = letterDoc.data() as FirestoreLetterDoc;
      let revDocs: RevisionRow[] = [];
      try {
        const revSnap = await getDocs(
          query(collection(db, "letters", letterDoc.id, "revisions"), limit(100)),
        );
        revDocs = revSnap.docs.map((revDoc) => {
          const r = revDoc.data() as FirestoreRevisionDoc;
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
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, `letters/${letterDoc.id}/revisions`);
      }

      return {
        id: data.id || letterDoc.id,
        author_id: data.authorId,
        entry_no: data.entryNo,
        title: data.title,
        place: data.place,
        body: data.body,
        marginalia: data.marginalia,
        signature: data.signature,
        written_at: data.writtenAt,
        edited_at: data.editedAt ?? null,
        letter_revisions: revDocs,
      } satisfies LetterRow;
    }),
  );

  return rows;
}

export async function loadNotebook(): Promise<Notebook> {
  const myProfile = await ensureUserProfile();
  let partnerDoc: FirestoreUserDoc | null = null;

  if (myProfile.partnerId) {
    try {
      const partnerSnap = await getDoc(doc(db, "users", myProfile.partnerId));
      if (partnerSnap.exists()) {
        partnerDoc = partnerSnap.data() as FirestoreUserDoc;
      }
    } catch {
      partnerDoc = null;
    }
  }

  const [myRows, partnerRows] = await Promise.all([
    fetchLettersForAuthor(myProfile.id),
    partnerDoc ? fetchLettersForAuthor(partnerDoc.id) : Promise.resolve([] as LetterRow[]),
  ]);

  return {
    profile: mapUserDocToProfileRow(myProfile),
    partner: partnerDoc ? mapUserDocToPartnerSummary(partnerDoc) : null,
    avatarUrl: myProfile.avatarUrl || null,
    partnerAvatarUrl: partnerDoc?.avatarUrl || null,
    mine: sortLetters(myRows.map(toLetter)),
    theirs: sortLetters(partnerRows.map(toLetter)),
  };
}

export async function saveProfile(input: ProfileInput): Promise<ProfileRow> {
  const current = await ensureUserProfile();
  const patch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  let nextName: string | null = null;
  const rawName = clean(input.displayName ?? "");
  if (rawName) {
    nextName = rawName.slice(0, 80);
    patch["displayName"] = nextName;
    patch["initial"] = clean(input.initial ?? "", nextName.charAt(0).toUpperCase()).slice(0, 4);
  } else if (clean(input.initial ?? "")) {
    patch["initial"] = clean(input.initial ?? "").slice(0, 4);
  }

  const rawTitle = clean(input.notebookTitle ?? "");
  if (rawTitle) patch["notebookTitle"] = rawTitle.slice(0, 120);
  if (input.notebookTagline !== undefined) {
    patch["notebookTagline"] = (input.notebookTagline ?? "").trim().slice(0, 140);
  }
  if (input.characterTags !== undefined) {
    patch["characterTags"] = Array.from(
      new Set(
        input.characterTags.map((tag) => tag.trim().slice(0, 40)).filter((tag) => tag.length > 0),
      ),
    ).slice(0, 30);
  }

  const userRef = doc(db, "users", current.id);
  try {
    await updateDoc(userRef, patch);
    if (nextName && current.pairCode) {
      await updateDoc(doc(db, "pairCodes", current.pairCode), {
        displayName: nextName,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    const updatedSnap = await getDoc(userRef);
    if (!updatedSnap.exists()) throw new Error("Profile no longer exists");
    return mapUserDocToProfileRow(updatedSnap.data() as FirestoreUserDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${current.id}`);
  }
}

async function compressPortraitToDataUrl(dataBase64: string, contentType: string): Promise<string> {
  const rawDataUrl = `data:${contentType || "image/jpeg"};base64,${dataBase64}`;
  if (typeof window === "undefined" || typeof document === "undefined") {
    if (rawDataUrl.length <= 240000) return rawDataUrl;
    throw new Error("Portrait image is too large");
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxEdge = 360;
      const scale = Math.min(1, maxEdge / Math.max(img.width || 1, img.height || 1));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        if (rawDataUrl.length <= 240000) resolve(rawDataUrl);
        else reject(new Error("Could not process portrait image"));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      for (const quality of [0.82, 0.7, 0.56, 0.42]) {
        const encoded = canvas.toDataURL("image/jpeg", quality);
        if (encoded.length <= 240000) {
          resolve(encoded);
          return;
        }
      }
      reject(new Error("Portrait image is still too large after compression"));
    };
    img.onerror = () => reject(new Error("Could not decode image"));
    img.src = rawDataUrl;
  });
}

export async function saveAvatar(input: AvatarInput) {
  const current = await ensureUserProfile();
  const ext = (input.fileName.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const cleanName = input.fileName.trim().slice(0, 120) || `portrait.${ext || "jpg"}`;
  const portraitId = `${current.id}_${Date.now()}`;
  const path = `${current.id}/avatar-${Date.now()}.${ext || "jpg"}`;
  const dataUrl = await compressPortraitToDataUrl(input.dataBase64, input.contentType);

  try {
    await setDoc(doc(db, "portraits", portraitId), {
      id: portraitId,
      ownerId: current.id,
      path,
      name: cleanName,
      dataUrl,
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, "users", current.id), {
      avatarUrl: dataUrl,
      avatarPath: path,
      updatedAt: serverTimestamp(),
    });
    return { path, url: dataUrl };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `portraits/${portraitId}`);
  }
}

export async function insertLetter(draft: DraftInput): Promise<{ id: string }> {
  const current = await ensureUserProfile();
  let maxEntry = 0;
  try {
    const existingSnap = await getDocs(
      query(collection(db, "letters"), where("authorId", "==", current.id), limit(100)),
    );
    for (const d of existingSnap.docs) {
      const n = (d.data() as { entryNo?: number }).entryNo ?? 0;
      if (n > maxEntry) maxEntry = n;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "letters");
  }

  const entryNo = maxEntry + 1;
  const now = todayISO();
  const id = crypto.randomUUID();
  const revId = crypto.randomUUID();
  const title = clean(draft.title, "Untitled entry").slice(0, 160);
  const place = clean(draft.place).slice(0, 120);
  const body = clean(draft.body).slice(0, 20000);
  const signature = clean(draft.signature, current.displayName || "Anonymous").slice(0, 80);
  const marginalia = clean(draft.note, "Freshly written").slice(0, 4000);

  try {
    await setDoc(doc(db, "letters", id), {
      id,
      authorId: current.id,
      entryNo,
      title,
      place,
      body,
      marginalia,
      signature,
      writtenAt: now,
      editedAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, "letters", id, "revisions", revId), {
      id: revId,
      letterId: id,
      savedAt: now,
      savedBy: signature,
      note: "Initial draft",
      title,
      place,
      body,
      createdAt: serverTimestamp(),
    });

    return { id };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `letters/${id}`);
  }
}

export async function reviseLetter(draft: DraftInput & { id: string }): Promise<{ id: string }> {
  const current = await ensureUserProfile();
  const now = todayISO();
  const revId = crypto.randomUUID();
  const signature = clean(draft.signature, current.displayName || "Anonymous").slice(0, 80);
  const title = clean(draft.title, "Untitled entry").slice(0, 160);
  const place = clean(draft.place).slice(0, 120);
  const body = clean(draft.body).slice(0, 20000);
  const note = clean(draft.note, "Revised").slice(0, 200);

  try {
    await updateDoc(doc(db, "letters", draft.id), {
      title,
      place,
      body,
      signature,
      marginalia: note,
      editedAt: now,
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, "letters", draft.id, "revisions", revId), {
      id: revId,
      letterId: draft.id,
      savedAt: now,
      savedBy: signature,
      note,
      title,
      place,
      body,
      createdAt: serverTimestamp(),
    });

    return { id: draft.id };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `letters/${draft.id}`);
  }
}

export async function runPairing(
  rawCode: string,
): Promise<{ ok: boolean; error?: string; partner_name?: string }> {
  const current = await ensureUserProfile();
  if (current.partnerId) {
    return { ok: false, error: "You are already paired with another writer" };
  }

  const normalized = rawCode
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  if (normalized.length < 4 || normalized.length > 16) {
    return { ok: false, error: "Enter a valid pairing code" };
  }

  const codeRef = doc(db, "pairCodes", normalized);
  let codeSnap;
  try {
    codeSnap = await getDoc(codeRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `pairCodes/${normalized}`);
  }

  if (!codeSnap.exists()) {
    return { ok: false, error: "No notebook matches that pairing code" };
  }

  const pairData = codeSnap.data() as {
    code: string;
    ownerId: string;
    displayName: string;
    partnerId: string | null;
  };

  if (pairData.ownerId === current.id) {
    return { ok: false, error: "That is your own pairing code" };
  }
  if (pairData.partnerId) {
    return { ok: false, error: "That pairing code has already been claimed" };
  }

  const batch = writeBatch(db);
  batch.update(doc(db, "users", current.id), {
    partnerId: pairData.ownerId,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, "users", pairData.ownerId), {
    partnerId: current.id,
    updatedAt: serverTimestamp(),
  });
  batch.update(codeRef, {
    partnerId: current.id,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { ok: true, partner_name: pairData.displayName };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `pairCodes/${normalized}`);
  }
}

export async function removeLetter(letterId: string): Promise<{ id: string }> {
  const current = await ensureUserProfile();
  const letterRef = doc(db, "letters", letterId);

  try {
    const snap = await getDoc(letterRef);
    if (!snap.exists()) throw new Error("Letter not found");
    const authorId = (snap.data() as { authorId?: string }).authorId;
    if (authorId !== current.id) {
      throw new Error("You can only delete your own letters");
    }

    const [revsSnap, repliesSnap] = await Promise.all([
      getDocs(query(collection(db, "letters", letterId, "revisions"), limit(200))),
      getDocs(query(collection(db, "letters", letterId, "replies"), limit(200))),
    ]);

    await Promise.all([
      ...revsSnap.docs.map((d) => deleteDoc(d.ref)),
      ...repliesSnap.docs.map((d) => deleteDoc(d.ref)),
    ]);

    await deleteDoc(letterRef);
    return { id: letterId };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `letters/${letterId}`);
  }
}
