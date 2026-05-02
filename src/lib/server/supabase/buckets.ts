export const STORAGE_BUCKETS = {} as const;

export type StorageBucketId = (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS];

export const USER_SCOPED_BUCKET_IDS: StorageBucketId[] = [];
