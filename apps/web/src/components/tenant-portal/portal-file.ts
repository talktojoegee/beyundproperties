export function portalFileObjectUrl(payload: {
  file: string;
  mimeType: string;
}) {
  const binary = atob(payload.file);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return URL.createObjectURL(new Blob([bytes], { type: payload.mimeType }));
}

export function openPortalFile(
  payload: { file: string; mimeType: string; fileName: string },
  mode: 'view' | 'download',
) {
  const url = portalFileObjectUrl(payload);
  if (mode === 'download') {
    const link = document.createElement('a');
    link.href = url;
    link.download = payload.fileName;
    link.click();
  } else {
    const opened = window.open(url, '_blank', 'noopener,noreferrer');
    if (!opened) {
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
    }
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
