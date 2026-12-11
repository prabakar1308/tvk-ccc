'use client';

import React, { useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { UserAvatar } from '@/components/ui/user-avatar';
import {
  useKilai,
  useGrantKilaiSecretaryAccess,
  useRevokeKilaiSecretaryAccess,
} from '@/hooks/use-kilais';
import {
  ShieldCheck,
  KeyRound,
  Search,
  Phone,
  CheckCircle2,
  AlertCircle,
  UserX,
  Loader2,
  Lock,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface KilaiSecretaryAccessDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  kilai: any;
  locale: string;
}

function isSecretaryDesignation(cadre: any): boolean {
  const raw = (cadre?.officeBearerRoles?.[0]?.role || cadre?.role || '').trim();
  if (!raw) return false;
  const upper = raw.toUpperCase();
  if (upper.includes('JOINT') || upper.includes('DEPUTY')) return false;
  if (raw.includes('இணை') || raw.includes('துணை')) return false;
  return upper.includes('SECRETARY') || raw.includes('செயலாளர்');
}

export function KilaiSecretaryAccessDialog({
  isOpen,
  onOpenChange,
  kilai,
  locale,
}: KilaiSecretaryAccessDialogProps) {
  const isTa = locale === 'ta';
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    credentials?: { userId: string; password?: string };
  } | null>(null);

  const grantMutation = useGrantKilaiSecretaryAccess();
  const revokeMutation = useRevokeKilaiSecretaryAccess();

  const { data: fetchedKilai, isLoading: isLoadingKilai } = useKilai(
    isOpen && kilai?.id ? String(kilai.id) : '',
  );
  const resolvedKilai = fetchedKilai || kilai;

  const cadres: any[] = useMemo(
    () => resolvedKilai?.kilaiCadres || [],
    [resolvedKilai?.kilaiCadres],
  );

  const activeSecretaries = useMemo(() => {
    return cadres.filter((c) => {
      const roleName = c.user?.role?.name;
      return roleName === 'KILAI_SECRETARY' || roleName === 'KILAI_LEADER';
    });
  }, [cadres]);

  const filteredCandidates = useMemo(() => {
    const q = search.toLowerCase().trim();
    const list = cadres.filter((c) => {
      if (!q) return true;
      return (
        (c.name || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q) ||
        (c.memberId || '').toLowerCase().includes(q) ||
        (c.role || '').toLowerCase().includes(q) ||
        (c.village || '').toLowerCase().includes(q)
      );
    });

    // Put primary Secretaries first, then others
    return [...list].sort((a, b) => {
      const aActive =
        a.user?.role?.name === 'KILAI_SECRETARY' || a.user?.role?.name === 'KILAI_LEADER' ? 1 : 0;
      const bActive =
        b.user?.role?.name === 'KILAI_SECRETARY' || b.user?.role?.name === 'KILAI_LEADER' ? 1 : 0;
      if (aActive !== bActive) return bActive - aActive;

      const aSec = isSecretaryDesignation(a) ? 1 : 0;
      const bSec = isSecretaryDesignation(b) ? 1 : 0;
      if (aSec !== bSec) return bSec - aSec;

      return (a.name || '').localeCompare(b.name || '');
    });
  }, [cadres, search]);

  const secretaryCandidates = useMemo(
    () => filteredCandidates.filter((c) => isSecretaryDesignation(c)),
    [filteredCandidates],
  );
  const otherCandidates = useMemo(
    () => filteredCandidates.filter((c) => !isSecretaryDesignation(c)),
    [filteredCandidates],
  );

  const handleGrant = async (cadre: any) => {
    setFeedback(null);
    try {
      const res = await grantMutation.mutateAsync({
        kilaiId: kilai.id,
        cadreId: cadre.id,
      });
      setFeedback({
        type: 'success',
        message: isTa
          ? `${cadre.name} அவர்களுக்கு கிளை செயலாளர் அணுகல் வழங்கப்பட்டது.`
          : `Kilai Secretary access granted to ${cadre.name}.`,
        credentials: {
          userId: res.userId,
          password: res.defaultPasswordCreated ? 'admin123' : undefined,
        },
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to grant Kilai Secretary access.',
      });
    }
  };

  const handleRevoke = async (cadre: any) => {
    setFeedback(null);
    try {
      await revokeMutation.mutateAsync({
        kilaiId: kilai.id,
        cadreId: cadre.id,
      });
      setFeedback({
        type: 'success',
        message: isTa
          ? `${cadre.name} அவர்களின் கிளை செயலாளர் அணுகல் ரத்து செய்யப்பட்டது.`
          : `Kilai Secretary access revoked for ${cadre.name}.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to revoke access.',
      });
    }
  };

  const renderCandidateRow = (cadre: any) => {
    const roleName = cadre.user?.role?.name;
    const isKilaiSecRole = roleName === 'KILAI_SECRETARY' || roleName === 'KILAI_LEADER';
    const isHigherRole =
      roleName && ['SUPER_ADMIN', 'DISTRICT_LEADER', 'UNION_LEADER'].includes(roleName);
    const hasPhone = Boolean(cadre.phone && String(cadre.phone).trim());
    const isBusy =
      (grantMutation.isPending && grantMutation.variables?.cadreId === cadre.id) ||
      (revokeMutation.isPending && revokeMutation.variables?.cadreId === cadre.id);

    return (
      <div
        key={cadre.id}
        className={cn(
          'flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border transition-colors',
          isKilaiSecRole
            ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
            : 'bg-white dark:bg-zinc-900 border-zinc-200/80 dark:border-zinc-800',
        )}
      >
        <div className="flex items-center gap-3 min-w-0">
          <UserAvatar
            src={cadre.photoUrl}
            name={cadre.name}
            size="sm"
            shape="square"
            ring={isKilaiSecRole ? 'primary' : 'none'}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-bold text-sm text-zinc-900 dark:text-zinc-100 truncate">
                {cadre.name}
              </p>
              {cadre.role && (
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                  {cadre.role}
                </span>
              )}
              {isKilaiSecRole && (
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                  <CheckCircle2 className="w-3 h-3" />
                  {isTa ? 'செயலாளர் அணுகல் உள்ளது' : 'Active Access'}
                </span>
              )}
              {isHigherRole && (
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                  <Lock className="w-3 h-3" />
                  {roleName}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 flex-wrap">
              <span className="font-mono">{cadre.memberId}</span>
              {cadre.village && (
                <>
                  <span>•</span>
                  <span>{cadre.village}</span>
                </>
              )}
              <span>•</span>
              {hasPhone ? (
                <span className="inline-flex items-center gap-1 font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                  <Phone className="w-3 h-3" />
                  {cadre.phone}
                </span>
              ) : (
                <span className="text-rose-600 font-semibold">
                  {isTa ? 'தொலைபேசி எண் இல்லை' : 'No phone number'}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end shrink-0">
          {isKilaiSecRole ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBusy}
              onClick={() => handleRevoke(cadre)}
              className="h-8 text-xs font-bold text-rose-600 border-rose-200 hover:bg-rose-50 dark:border-rose-900 dark:hover:bg-rose-950/30 cursor-pointer"
            >
              {isBusy ? (
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
              ) : (
                <UserX className="w-3.5 h-3.5 mr-1.5" />
              )}
              {isTa ? 'அணுகலை நீக்கு' : 'Revoke Access'}
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={!hasPhone || isHigherRole || isBusy}
              onClick={() => handleGrant(cadre)}
              className="h-8 text-xs font-bold bg-[#8F0A1B] hover:bg-[#8F0A1B]/90 text-white cursor-pointer"
              title={
                !hasPhone
                  ? 'Add a mobile number to this administrator first'
                  : isHigherRole
                  ? 'Already holds a higher administrative role'
                  : 'Grant Kilai Secretary access (edit this Kilai only; read-only elsewhere)'
              }
            >
              {isBusy ? (
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
              ) : (
                <KeyRound className="w-3.5 h-3.5 mr-1.5 text-[#FFC72C]" />
              )}
              {isTa ? 'அணுகல் வழங்கு' : 'Grant Access'}
            </Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) setFeedback(null);
        onOpenChange(open);
      }}
    >
      <DialogContent className="sm:max-w-[640px] max-h-[88vh] flex flex-col p-0 overflow-hidden rounded-2xl">
        <DialogHeader className="p-5 pb-4 border-b border-zinc-200/80 dark:border-zinc-800 bg-gradient-to-r from-[#8F0A1B]/10 via-amber-50/40 to-transparent shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#8F0A1B] text-white flex items-center justify-center shrink-0 shadow-xs">
              <ShieldCheck className="w-5 h-5 text-[#FFC72C]" />
            </div>
            <div>
              <DialogTitle className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                {isTa
                  ? 'கிளை செயலாளர் அணுகல் மேலாண்மை'
                  : 'Kilai Secretary Access Provision'}
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm mt-0.5">
                {isTa
                  ? `${resolvedKilai?.name} கிளையை மட்டும் திருத்தவும், மற்ற அனைத்தையும் பார்வையிடவும் அனுமதி வழங்கவும்.`
                  : `Grant login access for ${resolvedKilai?.name} Secretary (can edit only this Kilai; read-only everywhere else).`}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Feedback Banner */}
          {feedback && (
            <div
              className={cn(
                'p-3.5 rounded-xl border text-xs sm:text-sm space-y-1.5',
                feedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200',
              )}
            >
              <div className="flex items-center gap-2 font-bold">
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{feedback.message}</span>
              </div>
              {feedback.credentials && (
                <div className="pl-6 text-xs font-mono text-emerald-800 dark:text-emerald-300">
                  Login ID: <strong>{feedback.credentials.userId}</strong>
                  {feedback.credentials.password && (
                    <>
                      {' '}
                      • Default Password: <strong>{feedback.credentials.password}</strong>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Active Access Summary */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                {isTa ? 'தற்போதைய செயலாளர் அணுகல்' : 'Active Secretary Access'}
              </h4>
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                {activeSecretaries.length} {isTa ? 'செயலில்' : 'active'}
              </span>
            </div>

            {activeSecretaries.length === 0 ? (
              <div className="p-3.5 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 text-xs text-muted-foreground">
                {isTa
                  ? 'இந்த கிளைக்கு இதுவரை யாருக்கும் செயலாளர் அணுகல் வழங்கப்படவில்லை.'
                  : 'No Kilai Secretary has been granted dashboard access for this Kilai yet.'}
              </div>
            ) : (
              <div className="space-y-2">{activeSecretaries.map(renderCandidateRow)}</div>
            )}
          </div>

          {/* Search Candidates */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isTa
                    ? 'பெயர், தொலைபேசி எண், உறுப்பினர் எண் மூலம் தேடவும்...'
                    : 'Search administrators in this Kilai by name, phone, member ID...'
                }
                className="pl-9 h-10 rounded-xl text-sm"
              />
            </div>

            {isLoadingKilai && !resolvedKilai?.kilaiCadres ? (
              <div className="p-8 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground rounded-xl border border-dashed">
                <Loader2 className="w-5 h-5 animate-spin text-[#8F0A1B]" />
                <span>{isTa ? 'நிர்வாகிகள் விவரங்கள் ஏற்றப்படுகின்றன...' : 'Loading Kilai administrators...'}</span>
              </div>
            ) : cadres.length === 0 ? (
              <div className="p-6 text-center rounded-xl border border-dashed text-xs text-muted-foreground">
                {isTa
                  ? 'இந்த கிளையில் நிர்வாகிகள் யாரும் இல்லை. முதலில் செயலாளரைப் பதிவு செய்யவும்.'
                  : 'No administrators registered in this Kilai yet. Register a Kilai Secretary first.'}
              </div>
            ) : (
              <div className="space-y-4">
                {secretaryCandidates.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#8F0A1B] dark:text-red-400">
                      {isTa ? 'கிளை செயலாளர்கள்' : 'Kilai Secretaries'} ({secretaryCandidates.length})
                    </h4>
                    <div className="space-y-2">
                      {secretaryCandidates
                        .filter(
                          (c) =>
                            c.user?.role?.name !== 'KILAI_SECRETARY' &&
                            c.user?.role?.name !== 'KILAI_LEADER',
                        )
                        .map(renderCandidateRow)}
                    </div>
                  </div>
                )}

                {otherCandidates.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
                      {isTa ? 'பிற கிளை நிர்வாகிகள்' : 'Other Kilai Administrators'} ({otherCandidates.length})
                    </h4>
                    <div className="space-y-2">
                      {otherCandidates
                        .filter(
                          (c) =>
                            c.user?.role?.name !== 'KILAI_SECRETARY' &&
                            c.user?.role?.name !== 'KILAI_LEADER',
                        )
                        .map(renderCandidateRow)}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="p-4 border-t border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 shrink-0">
          <p className="text-[11px] text-muted-foreground mr-auto">
            {isTa
              ? 'குறிப்பு: புதிய கணக்குகளுக்கு இயல்புநிலை கடவுச்சொல்: admin123'
              : 'Note: Login User ID is Mobile Number; default password for new accounts is admin123.'}
          </p>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {isTa ? 'மூடு' : 'Close'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
