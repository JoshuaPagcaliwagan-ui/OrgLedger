import { auth } from './firebase';

export async function apiFetch<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in to access organization records.');
  }
  const token = await currentUser.getIdToken();

  const headers = new Headers(options.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (body?.error) {
        message = body.error;
      }
    } catch {
      // ignore non-json errors
    }
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export interface OrganizationDto {
  id: number;
  code: string;
  name: string;
  category: string;
  description: string;
  foundedYear: number;
}

export interface StudentDto {
  id: number;
  studentNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  gender: string;
  degreeProgram: string;
}

export interface EventDto {
  id: number;
  organizationId: number;
  organizationCode: string;
  organizationName: string;
  title: string;
  eventDate: string;
  venue: string;
  academicYear: string;
  semester: string;
  budget: string;
  status: string;
  description: string;
}

export function formatCurrency(amount: number | string): string {
  const num = typeof amount === 'string' ? Number(amount) : amount;
  return `₱${num.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>
) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
