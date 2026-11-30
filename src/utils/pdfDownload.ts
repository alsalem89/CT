export async function downloadMinistryProposalPdf(): Promise<{
  ok: boolean;
  error?: string;
}> {
  const endpoints = [
    '/api/ministry-proposal.pdf?download=1',
    '/creative-teacher-ministry-proposal.pdf',
  ];

  for (const url of endpoints) {
    try {
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) continue;

      const contentType = response.headers.get('content-type') || '';
      const buffer = await response.arrayBuffer();
      const headerBytes = new Uint8Array(buffer.slice(0, 5));
      const signature = String.fromCharCode(...headerBytes);

      if (!contentType.includes('pdf') && signature !== '%PDF-') {
        continue;
      }
      if (signature !== '%PDF-') {
        continue;
      }

      const blob = new Blob([buffer], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = 'Creative-Teacher-MOE-Kuwait.pdf';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
      return { ok: true };
    } catch {
      // Try next fallback endpoint
    }
  }

  return {
    ok: false,
    error:
      'قد يمنع إطار المعاينة التنزيل التلقائي للملفات. استخدم زر «فتح في تبويب جديد» أو «طباعة / حفظ كـ PDF».',
  };
}
