import { NextResponse } from 'next/server';
import {
  MAX_CONTEXT_FILE_BYTES,
  isSupportedContextFile,
  parseUserContextFile,
} from '@/lib/context-parser';

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') || '';

    let fileName = '';
    let content = '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');
      if (!(file instanceof File)) {
        return NextResponse.json({ error: 'Missing file in form data.' }, { status: 400 });
      }
      if (file.size > MAX_CONTEXT_FILE_BYTES) {
        return NextResponse.json({ error: 'File exceeds 512KB limit.' }, { status: 400 });
      }
      fileName = file.name;
      content = await file.text();
    } else {
      const body = (await request.json()) as { fileName?: string; content?: string };
      fileName = body.fileName ?? '';
      content = body.content ?? '';
    }

    if (!fileName || !isSupportedContextFile(fileName)) {
      return NextResponse.json(
        { error: 'Unsupported file format. Allowed: .csv, .json, .txt, .ics' },
        { status: 400 }
      );
    }

    const summary = parseUserContextFile(fileName, content);
    return NextResponse.json({ summary });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to parse uploaded file' },
      { status: 400 }
    );
  }
}
