export const STORAGE_BUCKETS = {
  AVATARS: "avatars",
} as const;

export type StorageBucketId = (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS];

export const USER_SCOPED_BUCKET_IDS: StorageBucketId[] = [STORAGE_BUCKETS.AVATARS];
