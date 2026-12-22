import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { AdminAppConfig, AdminUserPatch } from "./admin-types";
import {
  adminDeleteLetter,
  adminDeleteRevision,
  adminDeleteStorage,
  adminPairUsers,
  adminUnpairUsers,
  deleteAdminUser,
  getAdminOverview,
  listAdminAuditLogs,
  listAdminLetters,
  listAdminStorage,
  listAdminUsers,
  updateAdminConfig,
  updateAdminUser,
} from "./firebase-admin";
import { notebookKey } from "./use-notebook";

export const adminKeys = {
  all: ["admin"] as const,
  overview: ["admin", "overview"] as const,
  users: ["admin", "users"] as const,
  letters: ["admin", "letters"] as const,
  storage: ["admin", "storage"] as const,
  audit: ["admin", "audit"] as const,
};

export function useAdminOverview() {
  return useQuery({
    queryKey: adminKeys.overview,
    queryFn: () => getAdminOverview(),
    retry: false,
  });
}

export function useAdminUsers() {
  return useQuery({
    queryKey: adminKeys.users,
    queryFn: () => listAdminUsers(),
    retry: false,
  });
}

export function useAdminLetters() {
  return useQuery({
    queryKey: adminKeys.letters,
    queryFn: () => listAdminLetters(),
    retry: false,
  });
}

export function useAdminStorage() {
  return useQuery({
    queryKey: adminKeys.storage,
    queryFn: () => listAdminStorage(),
    retry: false,
  });
}

export function useAdminAuditLogs() {
  return useQuery({
    queryKey: adminKeys.audit,
    queryFn: () => listAdminAuditLogs(),
    retry: false,
  });
}

function useInvalidateAdmin() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: adminKeys.all });
    void queryClient.invalidateQueries({ queryKey: notebookKey });
  };
}

export function useUpdateAdminUser() {
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: ({ data }: { data: AdminUserPatch }) => updateAdminUser(data),
    onSuccess: invalidate,
  });
}

export function useDeleteAdminUser() {
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: ({ data }: { data: { userId: string } }) => deleteAdminUser(data.userId),
    onSuccess: invalidate,
  });
}

export function useAdminPairUsers() {
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: ({ data }: { data: { userAId: string; userBId: string } }) =>
      adminPairUsers(data.userAId, data.userBId),
    onSuccess: invalidate,
  });
}

export function useAdminUnpairUsers() {
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: ({ data }: { data: { userId: string } }) => adminUnpairUsers(data.userId),
    onSuccess: invalidate,
  });
}

export function useAdminDeleteLetter() {
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: ({ data }: { data: { letterId: string } }) => adminDeleteLetter(data.letterId),
    onSuccess: invalidate,
  });
}

export function useAdminDeleteRevision() {
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: ({ data }: { data: { letterId: string; revisionId: string } }) =>
      adminDeleteRevision(data.letterId, data.revisionId),
    onSuccess: invalidate,
  });
}

export function useAdminDeleteStorage() {
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: ({ data }: { data: { path: string } }) => adminDeleteStorage(data.path),
    onSuccess: invalidate,
  });
}

export function useUpdateAdminConfig() {
  const invalidate = useInvalidateAdmin();
  return useMutation({
    mutationFn: ({ data }: { data: Partial<AdminAppConfig> }) => updateAdminConfig(data),
    onSuccess: invalidate,
  });
}
