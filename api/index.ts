import type { Request, Response } from 'express';
import { createApiApp } from '../server/app.js';

const app = createApiApp();

export default function handler(req: Request, res: Response) {
  try {
    if (req.url && req.url.includes('__api_path=')) {
      const parsed = new URL(req.url, 'http://localhost');
      const apiPath = parsed.searchParams.get('__api_path');
      if (apiPath !== null) {
        parsed.searchParams.delete('__api_path');
        const remainingQs = parsed.searchParams.toString();
        const cleanPath = apiPath.replace(/^\/+/, '');
        req.url = `/api/${cleanPath}${remainingQs ? `?${remainingQs}` : ''}`;
      }
    }
    return app(req, res);
  } catch (err: any) {
    if (!res.headersSent) {
      res.status(500).json({ error: err?.message || 'Internal serverless error' });
    }
  }
}
