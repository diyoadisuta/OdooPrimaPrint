import { getSession, type UserSession } from '@/lib/session';

// Server-side Odoo JSON-RPC client for CV Prima Print (Odoo 14)

export class OdooUnauthorizedError extends Error {
  status = 401;
  constructor(message = 'Sesi Anda belum aktif atau sudah berakhir. Silakan login kembali.') {
    super(message);
    this.name = 'OdooUnauthorizedError';
  }
}

export interface OdooMany2One {
  0: number;
  1: string;
}

export type OdooFieldVal = string | number | boolean | OdooMany2One | number[] | null;

interface JsonRpcResponse<T = unknown> {
  jsonrpc: string;
  id: number;
  result?: T;
  error?: {
    code?: number;
    message?: string;
    data?: {
      name?: string;
      message?: string;
      debug?: string;
    };
  };
}

const getConfig = () => {
  const url = process.env.ODOO_URL;
  const db = process.env.ODOO_DB;
  if (!url || !db) {
    throw new Error('Odoo environment variables (ODOO_URL, ODOO_DB) are not configured.');
  }
  return { url, db };
};

let rpcCounter = 1;

const RETRYABLE_STATUSES = new Set([502, 503, 504, 520, 521, 522, 523, 524, 530]);

export async function jsonRpc<T = unknown>(
  service: 'common' | 'object',
  method: string,
  args: unknown[]
): Promise<T> {
  const { url } = getConfig();
  const body = JSON.stringify({
    jsonrpc: '2.0',
    method: 'call',
    params: { service, method, args },
    id: rpcCounter++,
  });

  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        cache: 'no-store',
      });

      if (!res.ok) {
        if (RETRYABLE_STATUSES.has(res.status) && attempt < 2) {
          await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
          continue;
        }
        if (res.status === 530 || res.status === 503) {
          throw new Error(
            `Server Odoo sedang tidak dapat dijangkau sementara (HTTP ${res.status}). Silakan klik Coba Lagi beberapa saat lagi.`
          );
        }
        throw new Error(`Odoo HTTP ${res.status}: ${res.statusText}`);
      }

      const payload = (await res.json()) as JsonRpcResponse<T>;
      if (payload.error) {
        const msg =
          payload.error.data?.message ||
          payload.error.message ||
          'Unknown Odoo JSON-RPC error';
        throw new Error(msg);
      }
      return payload.result as T;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      const isNetworkErr =
        lastError.message.includes('fetch failed') ||
        lastError.message.includes('ECONNRESET') ||
        lastError.message.includes('ETIMEDOUT');
      if (isNetworkErr && attempt < 2) {
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
        continue;
      }
      throw lastError;
    }
  }

  throw lastError || new Error('Gagal menghubungi server Odoo.');
}

export interface OdooUserRecord {
  id: number;
  name: string;
  login: string;
  email: string | false;
  company_id: OdooMany2One | false;
  partner_id: OdooMany2One | false;
  employee_id: OdooMany2One | false;
}

export async function authenticateOdoo(
  username: string,
  passwordOrApiKey: string
): Promise<Omit<UserSession, 'exp'>> {
  const { db } = getConfig();
  const uid = await jsonRpc<number | false>('common', 'authenticate', [
    db,
    username.trim(),
    passwordOrApiKey,
    {},
  ]);
  if (!uid) {
    throw new OdooUnauthorizedError('Username/email atau password Odoo salah.');
  }

  const users = await jsonRpc<OdooUserRecord[]>('object', 'execute_kw', [
    db,
    uid,
    passwordOrApiKey,
    'res.users',
    'search_read',
    [[['id', '=', uid]]],
    {
      fields: ['id', 'name', 'login', 'email', 'company_id', 'partner_id', 'employee_id'],
      limit: 1,
    },
  ]);

  const user = users[0];
  if (!user) {
    throw new OdooUnauthorizedError('Data akun Odoo tidak ditemukan.');
  }

  return {
    uid,
    login: user.login || username.trim(),
    password: passwordOrApiKey,
    name: user.name || user.login || username.trim(),
    email: user.email ? String(user.email) : null,
    employeeId: m2oId(user.employee_id),
    partnerId: m2oId(user.partner_id),
    companyId: m2oId(user.company_id),
  };
}

export async function getOdooUid(): Promise<number> {
  const session = await getSession();
  if (!session) {
    throw new OdooUnauthorizedError();
  }
  return session.uid;
}

export async function executeKw<T = unknown>(
  model: string,
  method: string,
  args: unknown[] = [],
  kwargs: Record<string, unknown> = {}
): Promise<T> {
  const { db } = getConfig();
  const session = await getSession();
  if (!session) {
    throw new OdooUnauthorizedError();
  }
  try {
    return await jsonRpc<T>('object', 'execute_kw', [
      db,
      session.uid,
      session.password,
      model,
      method,
      args,
      kwargs,
    ]);
  } catch (err) {
    if (err instanceof Error && err.message.toLowerCase().includes('access denied')) {
      throw new OdooUnauthorizedError('Kredensial Odoo Anda tidak valid atau telah berubah. Silakan login ulang.');
    }
    throw err;
  }
}

export async function searchRead<T = Record<string, unknown>>(
  model: string,
  domain: unknown[] = [],
  fields: string[] = [],
  options: { limit?: number; offset?: number; order?: string } = {}
): Promise<T[]> {
  return executeKw<T[]>(model, 'search_read', [domain], {
    fields,
    limit: options.limit ?? 50,
    offset: options.offset ?? 0,
    ...(options.order ? { order: options.order } : {}),
  });
}

export async function searchCount(model: string, domain: unknown[] = []): Promise<number> {
  return executeKw<number>(model, 'search_count', [domain]);
}

export async function readGroup<T = Record<string, unknown>>(
  model: string,
  domain: unknown[],
  fields: string[],
  groupby: string[],
  options: { lazy?: boolean; orderby?: string; limit?: number } = {}
): Promise<T[]> {
  return executeKw<T[]>(model, 'read_group', [domain, fields, groupby], {
    lazy: options.lazy ?? false,
    ...(options.orderby ? { orderby: options.orderby } : {}),
    ...(options.limit ? { limit: options.limit } : {}),
  });
}

export async function createRecord(model: string, values: Record<string, unknown>): Promise<number> {
  return executeKw<number>(model, 'create', [values]);
}

export async function writeRecord(
  model: string,
  ids: number[],
  values: Record<string, unknown>
): Promise<boolean> {
  return executeKw<boolean>(model, 'write', [ids, values]);
}

export function formatOdooDateTime(dateStr: string | false | null | undefined): string {
  if (!dateStr) return '-';
  // Odoo stores UTC datetimes as "YYYY-MM-DD HH:MM:SS"
  const iso = dateStr.includes('T') ? dateStr : `${dateStr.replace(' ', 'T')}Z`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  });
}

export function toOdooUtcString(localIsoOrDate: string | Date): string {
  const d = typeof localIsoOrDate === 'string' ? new Date(localIsoOrDate) : localIsoOrDate;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

export function m2oName(val: OdooFieldVal): string {
  if (Array.isArray(val) && val.length >= 2) return String(val[1]);
  return '-';
}

export function m2oId(val: OdooFieldVal): number | null {
  if (Array.isArray(val) && typeof val[0] === 'number') return val[0];
  return null;
}

export async function getCurrentUserContext() {
  const uid = await getOdooUid();
  const users = await searchRead<{
    id: number;
    name: string;
    login: string;
    email: string | false;
    company_id: OdooMany2One | false;
    partner_id: OdooMany2One | false;
    employee_id: OdooMany2One | false;
  }>('res.users', [['id', '=', uid]], ['name', 'login', 'email', 'company_id', 'partner_id', 'employee_id'], {
    limit: 1,
  });
  return users[0] ?? null;
}
