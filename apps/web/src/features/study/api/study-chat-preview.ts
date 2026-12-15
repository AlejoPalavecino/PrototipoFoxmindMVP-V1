/** Lee la vista previa del chat de una carpeta; devuelve null si no hay texto o la respuesta falla. */
export async function fetchStudyChatPreview(folderId: string, requestId: string, signal: AbortSignal): Promise<string | null> {
  const response = await fetch(`/api/v1/study-folders/${encodeURIComponent(folderId)}/chat-previews/${encodeURIComponent(requestId)}`,
    { credentials: 'same-origin', cache: 'no-store', signal });
  if (!response.ok) return null;
  const body = await response.json() as { markdown?: unknown };
  return typeof body.markdown === 'string' && body.markdown.trim() ? body.markdown : null;
}
