import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  insertLetter,
  loadNotebook,
  removeLetter,
  reviseLetter,
  runPairing,
  saveAvatar,
  saveProfile,
  type AvatarInput,
  type DraftInput,
  type ProfileInput,
} from "./firebase-notebook";

export const notebookKey = ["notebook"] as const;

export function useNotebook() {
  return useQuery({
    queryKey: notebookKey,
    queryFn: () => loadNotebook(),
  });
}

export function useCreateLetter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ data }: { data: DraftInput }) => insertLetter(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notebookKey }),
  });
}

export function useUpdateLetter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ data }: { data: DraftInput & { id: string } }) => reviseLetter(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notebookKey }),
  });
}

export function useDeleteLetter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ data }: { data: { id: string } }) => removeLetter(data.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notebookKey }),
  });
}

export function usePairWithCode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ data }: { data: { code: string } }) => runPairing(data.code),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notebookKey }),
  });
}

export function useUpsertProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ data }: { data: ProfileInput }) => saveProfile(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notebookKey }),
  });
}

export function useUploadAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ data }: { data: AvatarInput }) => saveAvatar(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notebookKey }),
  });
}
