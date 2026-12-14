export function isKilaiScopedUser(user: any): boolean {
  if (!user) return false;
  if (user.role === 'SUPER_ADMIN') return false;
  return (
    user.scopeLevel === 'KILAI' ||
    user.role === 'KILAI_SECRETARY' ||
    user.role === 'KILAI_LEADER'
  );
}

export function maskPhoneValue(phone?: string | null): string | null {
  if (!phone) return phone ?? null;
  const trimmed = String(phone).trim();
  if (!trimmed) return trimmed;
  if (/^[•*X]+/.test(trimmed)) return trimmed;
  if (trimmed.length <= 4) {
    return '•'.repeat(trimmed.length);
  }
  const keepDigits = trimmed.length >= 8 ? 4 : 2;
  return `${'•'.repeat(trimmed.length - keepDigits)}${trimmed.slice(-keepDigits)}`;
}

export function maskAadhaarValue(aadhaar?: string | null): string | null {
  if (!aadhaar) return aadhaar ?? null;
  const trimmed = String(aadhaar).trim();
  if (!trimmed) return trimmed;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 12) {
    return `XXXX XXXX ${digits.slice(8)}`;
  }
  if (trimmed.length > 4) {
    return `${'X'.repeat(Math.max(4, trimmed.length - 4))}${trimmed.slice(-4)}`;
  }
  return 'X'.repeat(trimmed.length);
}

export function maskIdValue(value?: string | null): string | null {
  if (!value) return value ?? null;
  const trimmed = String(value).trim();
  if (!trimmed) return trimmed;
  if (trimmed.startsWith('TVK-M-')) {
    const suffix = trimmed.length > 9 ? trimmed.slice(-3) : '';
    return `TVK-M-••••${suffix}`;
  }
  if (trimmed.length <= 3) {
    return '•'.repeat(trimmed.length);
  }
  const maskLen = Math.min(6, trimmed.length - 3);
  return `${'•'.repeat(maskLen)}${trimmed.slice(-3)}`;
}

export function maskEmailValue(email?: string | null): string | null {
  if (!email) return email ?? null;
  const trimmed = String(email).trim();
  if (!trimmed) return trimmed;
  const atIdx = trimmed.indexOf('@');
  if (atIdx <= 0) return '••••••';
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1);
  return `${local[0]}***@${domain}`;
}

function isPlainObject(val: unknown): val is Record<string, any> {
  if (!val || typeof val !== 'object') return false;
  if (val instanceof Date || Buffer.isBuffer(val) || Array.isArray(val)) return false;
  const proto = Object.getPrototypeOf(val);
  return proto === Object.prototype || proto === null;
}

function isCadreObject(obj: Record<string, any>): boolean {
  // Distinguish User objects from Cadre objects
  if ('passwordHash' in obj || ('userId' in obj && !('memberId' in obj))) {
    return false;
  }
  // Standard Prisma Cadre records contain `memberId` or (`level` + cadre contact/id fields)
  if ('memberId' in obj) {
    return true;
  }
  const isCadreLevel =
    typeof obj.level === 'string' &&
    ['DISTRICT', 'GROUP', 'UNION', 'KILAI'].includes(obj.level);
  if (
    isCadreLevel &&
    ('aadhaarNumber' in obj ||
      'voterId' in obj ||
      'homeKilaiId' in obj ||
      'attachments' in obj)
  ) {
    return true;
  }
  return false;
}

function isKilaiObject(obj: Record<string, any>): boolean {
  return (
    typeof obj.id === 'string' &&
    'unionId' in obj &&
    'secretaryName' in obj &&
    'pincode' in obj &&
    !('memberId' in obj) &&
    !('boothNo' in obj)
  );
}

function isUnionObject(obj: Record<string, any>): boolean {
  return (
    typeof obj.id === 'string' &&
    'unitType' in obj &&
    ('contactPhone' in obj || 'contactEmail' in obj || 'officeAddress' in obj)
  );
}

function isBoothObject(obj: Record<string, any>): boolean {
  return (
    typeof obj.id === 'string' &&
    'boothNo' in obj &&
    !('memberId' in obj)
  );
}

function isBoothAgentObject(obj: Record<string, any>): boolean {
  return (
    typeof obj.id === 'string' &&
    'phone' in obj &&
    !('level' in obj) &&
    !('memberId' in obj) &&
    !('pincode' in obj) &&
    !('unitType' in obj) &&
    ('panchayatId' in obj || 'panchayat' in obj || 'boothAgentId' in obj)
  );
}

function isBoothAgentAssignmentObject(obj: Record<string, any>): boolean {
  return (
    typeof obj.id === 'string' &&
    'boothId' in obj &&
    'electionId' in obj &&
    'blaFormUrl' in obj
  );
}

interface MaskContext {
  user: any;
  inOwnKilaiBooth: boolean;
}

function maskRecursive(node: any, ctx: MaskContext): any {
  if (node === null || node === undefined) return node;
  if (Array.isArray(node)) {
    return node.map((item) => maskRecursive(item, ctx));
  }
  if (!isPlainObject(node)) {
    return node;
  }

  let nextCtx = ctx;
  if (isBoothObject(node)) {
    const isOwnBooth =
      Boolean(ctx.user?.homeKilaiId) &&
      Array.isArray(node.kilais) &&
      node.kilais.some((k: any) => k?.id === ctx.user.homeKilaiId);
    nextCtx = { ...ctx, inOwnKilaiBooth: isOwnBooth };
  }

  const out: Record<string, any> = {};
  for (const key of Object.keys(node)) {
    if (key === 'translations') {
      out[key] = node[key];
      continue;
    }
    const val = node[key];
    out[key] =
      val !== null && typeof val === 'object' ? maskRecursive(val, nextCtx) : val;
  }

  const userHomeKilaiId = ctx.user?.homeKilaiId;
  const userCadreId = ctx.user?.cadre?.id;

  if (isCadreObject(out)) {
    const isOwnCadre =
      (Boolean(userCadreId) && out.id === userCadreId) ||
      (out.level === 'KILAI' &&
        Boolean(userHomeKilaiId) &&
        out.homeKilaiId === userHomeKilaiId);

    if (!isOwnCadre) {
      out.isMasked = true;
      if ('phone' in out && out.phone) {
        out.phone = maskPhoneValue(out.phone);
      }
      if ('aadhaarNumber' in out && out.aadhaarNumber) {
        out.aadhaarNumber = maskAadhaarValue(out.aadhaarNumber);
      }
      if ('voterId' in out && out.voterId) {
        out.voterId = maskIdValue(out.voterId);
      }
      if ('memberId' in out && out.memberId) {
        out.memberId = maskIdValue(out.memberId);
      }
      if ('dateOfBirth' in out) {
        out.dateOfBirth = null;
      }
      if ('dob' in out) {
        out.dob = null;
      }
      if ('remarks' in out) {
        out.remarks = null;
      }
      if ('attachments' in out) {
        out.attachments = null;
      }
      if (out.user && typeof out.user === 'object' && 'userId' in out.user) {
        out.user = {
          ...out.user,
          userId: maskPhoneValue(out.user.userId),
        };
      }
    }
    return out;
  }

  if (isKilaiObject(out)) {
    const isOwnKilai = Boolean(userHomeKilaiId) && out.id === userHomeKilaiId;
    if (!isOwnKilai) {
      out.isMasked = true;
      if ('phone' in out && out.phone) {
        out.phone = maskPhoneValue(out.phone);
      }
      if ('email' in out && out.email) {
        out.email = maskEmailValue(out.email);
      }
      if ('address' in out) {
        out.address = null;
      }
      if ('pincode' in out) {
        out.pincode = null;
      }
    }
    return out;
  }

  if (isUnionObject(out)) {
    out.isMasked = true;
    if ('contactPhone' in out && out.contactPhone) {
      out.contactPhone = maskPhoneValue(out.contactPhone);
    }
    if ('contactEmail' in out && out.contactEmail) {
      out.contactEmail = maskEmailValue(out.contactEmail);
    }
    if ('officeAddress' in out) {
      out.officeAddress = null;
    }
    return out;
  }

  if (isBoothAgentAssignmentObject(out) && !nextCtx.inOwnKilaiBooth) {
    out.isMasked = true;
    out.blaFormUrl = null;
    if ('notes' in out) out.notes = null;
    return out;
  }

  if (isBoothAgentObject(out) && !nextCtx.inOwnKilaiBooth) {
    out.isMasked = true;
    if ('phone' in out && out.phone) {
      out.phone = maskPhoneValue(out.phone);
    }
    return out;
  }

  return out;
}

export function maskResponseForKilaiScope(data: any, user: any): any {
  if (!isKilaiScopedUser(user) || data === null || data === undefined) {
    return data;
  }
  return maskRecursive(data, { user, inOwnKilaiBooth: false });
}
