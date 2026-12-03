const PREVIEW_MAX = 100;

export function buildMessagePushPreview(
  content: string,
  messageType: string | null | undefined,
  attachmentCount: number,
  hasOnlyImages: boolean,
  photoLabel: string,
  attachmentLabel: string,
): string {
  const trimmed = content.trim();
  if (trimmed.length > 0) {
    return trimmed.slice(0, PREVIEW_MAX);
  }

  if (
    (messageType ?? "").toLowerCase() === "image" ||
    (attachmentCount > 0 && hasOnlyImages)
  ) {
    return photoLabel;
  }

  if (attachmentCount > 0) {
    return attachmentLabel;
  }

  return "";
}