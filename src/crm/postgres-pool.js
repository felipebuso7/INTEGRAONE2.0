let poolPromise;

export async function getCrmPool() {
  if (!process.env.DATABASE_URL) { const error = new Error('CRM_DATABASE_NOT_CONFIGURED'); error.code = 'CRM_DATABASE_NOT_CONFIGURED'; throw error; }
  if (!poolPromise) poolPromise = import('pg').then(({ Pool }) => new Pool({ connectionString: process.env.DATABASE_URL, max: 5, ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: true } : undefined }));
  return poolPromise;
}
