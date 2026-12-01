/** Café LTE-friendly cap for a single attachment before upload. */
export const MESSAGE_ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;

export function attachmentExceedsLimit(size: number): boolean {
  return size > MESSAGE_ATTACHMENT_MAX_BYTES;
}