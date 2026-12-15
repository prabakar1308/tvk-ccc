'use client';

import { useParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import { useKilai } from '@/hooks/use-kilais';
import { useUser } from '@/contexts/user-context';
import { getOrgUnitName, getUnitTypeLabel, getUnionSlug } from '@/lib/org-unit-translations';
import { createAreaSlug } from '@/lib/area-translations';
import { isMaskedValue } from '@/lib/utils';
import { ArrowLeft, MapPin, Building2, Users, Tent, Upload, Plus, Edit2, ShieldCheck, Lock, ListChecks, ChevronDown, SlidersHorizontal, FileText } from 'lucide-react';
import { Link, useRouter } from '@/i18n/routing';
import { useState, useEffect, useMemo } from 'react';
import { CadreFormDialog } from '@/components/cadre-form-dialog';
import { CadreViewDialog } from '@/components/cadre-view-dialog';
import { CadreMoveSwapDialog } from '@/components/cadre-move-swap-dialog';
import { KilaiSecretaryAccessDialog } from '../components/kilai-secretary-access-dialog';
import { KilaiEditDialog } from '../components/kilai-edit-dialog';
import { KilaiBulkUpdateCadresDialog } from '../components/kilai-bulk-update-cadres-dialog';
import { KilaiApplicationPrintDialog } from '@/components/kilai-application-print-dialog';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { useQueryClient } from '@tanstack/react-query';
import { CallConfirmationDialog } from '@/components/shared/call-confirmation-dialog';
import { CadreRosterTable } from '@/components/cadres/cadre-roster-table';
import { resolveUnionSecretaryName } from '@/lib/cadre-print';
import { getPartyDistrictName, getConstituencyName } from '@/lib/region-config';
import { useDeleteCadre } from '@/hooks/use-cadres';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export default function KilaiDetailsPage() {
  const { id } = useParams();
  const locale = useLocale();
  const router = useRouter();
  const { isSuperAdmin, isKilaiScoped, canEditKilai, canEditKilaiCadres, canDeleteKilaiCadres, canPrintKilaiPdf } = useUser();
  const rawId = decodeURIComponent((id as string) || '');
  const { data: kilai, isLoading } = useKilai(id as string);

  // Canonicalize URL to direct UUID /kilais/[id] so duplicate names across panchayats never collide
  useEffect(() => {
    if (!kilai?.id) return;
    if (rawId !== kilai.id) {
      router.replace(`/kilais/${kilai.id}`);
    }
  }, [kilai?.id, rawId, router]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState<string | null>(null);
  const [callConfirmation, setCallConfirmation] = useState<{name: string, phone: string} | null>(null);
  const [viewingCadre, setViewingCadre] = useState<any | null>(null);
  const [isMoveSwapOpen, setIsMoveSwapOpen] = useState(false);
  const [moveSwapCadre, setMoveSwapCadre] = useState<any | null>(null);
  const [isSecretaryAccessOpen, setIsSecretaryAccessOpen] = useState(false);
  const [isEditKilaiOpen, setIsEditKilaiOpen] = useState(false);
  const [isBulkUpdateOpen, setIsBulkUpdateOpen] = useState(false);
  const [isApplicationPrintOpen, setIsApplicationPrintOpen] = useState(false);

  const activeSecretaryAccessCount = useMemo(() => {
    const cadres = (kilai as any)?.kilaiCadres || [];
    return cadres.filter(
      (c: any) =>
        c.user?.role?.name === 'KILAI_SECRETARY' || c.user?.role?.name === 'KILAI_LEADER',
    ).length;
  }, [kilai]);

  const handleOpenMoveSwap = (cadre?: any) => {
    setMoveSwapCadre(cadre || null);
    setIsMoveSwapOpen(true);
  };
  const queryClient = useQueryClient();
  const deleteMutation = useDeleteCadre();

  const handleOpenEdit = (e: React.MouseEvent, cadre: any) => {
    e.stopPropagation();
    setEditingId(cadre.id);
    setIsModalOpen(true);
  };

  const handleDelete = (e: React.MouseEvent, cadreId: string) => {
    e.stopPropagation();
    setDeleteConfirmation(cadreId);
  };

  if (isLoading) return <div className="p-8 text-center text-gray-500 font-medium">{locale === 'ta' ? 'கிளை விவரங்கள் ஏற்றப்படுகின்றன...' : 'Loading kilai details...'}</div>;
  if (!kilai) return <div className="p-8 text-center text-red-500 font-bold">{locale === 'ta' ? 'கிளை கிடைக்கவில்லை' : 'Kilai not found'}</div>;

  const kilaiData: any = kilai;
  const canEditThisKilai = canEditKilai(kilaiData.id);
  const canEditThisKilaiCadres = canEditKilaiCadres(kilaiData.id);
  const canDeleteThisKilaiCadres = canDeleteKilaiCadres(kilaiData.id);
  const canMoveSwapCadres = canEditKilaiCadres(kilaiData.id);
  const canPrintThisKilai = canPrintKilaiPdf(kilaiData.id);

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both">
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0 flex-1">
          <Link
            href="/kilais"
            className="p-2 bg-white rounded-full border shadow-sm hover:bg-gray-50 transition-colors shrink-0 mt-0.5 sm:mt-0"
          >
            <ArrowLeft className="w-5 h-5 text-gray-700" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-heading font-bold text-gray-900">
                {kilaiData.name} {kilaiData.tamilName && <span className="text-lg sm:text-xl font-normal text-muted-foreground">({kilaiData.tamilName})</span>}
              </h1>
              {!canEditThisKilai && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-zinc-100 text-zinc-600 border border-zinc-200">
                  <Lock className="w-3 h-3" />
                  {locale === 'ta' ? 'பார்வை மட்டும்' : 'Read Only'}
                </span>
              )}
            </div>
            <p className="text-muted-foreground font-medium mt-1 flex flex-wrap items-center gap-2 text-sm">
              {kilaiData.union ? (
                <Link
                  href={`/unions/${getUnionSlug(kilaiData.union) || kilaiData.union?.id}`}
                  className="flex items-center gap-1.5 hover:text-primary transition-colors"
                >
                  <Building2 className="w-4 h-4 shrink-0" />
                  <span>
                    {locale === 'ta' ? 'அமைப்பு அலகு' : 'Union'}: {getOrgUnitName(kilaiData.union, locale)}
                  </span>
                </Link>
              ) : (
                <span className="flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 shrink-0" />
                  {locale === 'ta' ? 'அமைப்பு அலகு' : 'Union'}: {locale === 'ta' ? 'தெரியவில்லை' : 'Unknown'}
                </span>
              )}
              {(kilaiData.panchayatRel || kilaiData.panchayat) && (
                <Link
                  href={`/panchayats/${kilaiData.panchayatRel?.code || createAreaSlug(kilaiData.panchayatRel?.nameEn || kilaiData.panchayatRel?.englishName || kilaiData.panchayatRel?.name || kilaiData.panchayat) || kilaiData.panchayatRel?.id || 'all'}`}
                  className="flex items-center gap-1 text-primary font-semibold hover:underline"
                >
                  • <MapPin className="w-3.5 h-3.5 shrink-0" />
                  {locale === 'ta' ? 'ஊராட்சி' : 'Panchayat'}:{' '}
                  {kilaiData.panchayatRel
                    ? locale === 'ta' && kilaiData.panchayatRel.nameTa
                      ? kilaiData.panchayatRel.nameTa
                      : kilaiData.panchayatRel.name
                    : kilaiData.panchayat}
                </Link>
              )}
            </p>
          </div>
        </div>
        {/* Button actions */}
        {(canEditThisKilai || canEditThisKilaiCadres || canPrintThisKilai) && (() => {
          const dropdownItemsCount =
            (canEditThisKilaiCadres ? 2 : 0) +
            (canPrintThisKilai ? 1 : 0) +
            (canEditThisKilai ? 1 : 0);
          const hasKilaiCadres = Boolean(kilaiData.kilaiCadres && kilaiData.kilaiCadres.length > 0);

          return (
            <div className="flex flex-wrap sm:flex-nowrap items-center justify-end gap-2.5 w-full xl:w-auto xl:shrink-0">
              {dropdownItemsCount === 1 && canEditThisKilai && (
                <Button
                  variant="outline"
                  onClick={() => setIsEditKilaiOpen(true)}
                  className="flex-1 sm:flex-none justify-center border-zinc-300 text-zinc-800 hover:bg-zinc-100 font-semibold shadow-sm h-10 sm:h-11 px-4 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Edit2 className="mr-2 h-4 w-4 shrink-0 text-primary" />
                  <span>{locale === 'ta' ? 'கிளை விவரத்தைத் திருத்து' : 'Edit Kilai Details'}</span>
                </Button>
              )}

              {dropdownItemsCount === 1 && canPrintThisKilai && (
                <Button
                  variant="outline"
                  disabled={!hasKilaiCadres}
                  onClick={() => setIsApplicationPrintOpen(true)}
                  className="flex-1 sm:flex-none justify-center border-[#8F0A1B]/30 text-[#8F0A1B] hover:bg-[#8F0A1B]/5 font-semibold shadow-sm h-10 sm:h-11 px-4 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <FileText className="mr-2 h-4 w-4 shrink-0 text-[#8F0A1B]" />
                  <span>{locale === 'ta' ? 'விண்ணப்பப் படிவங்கள்' : 'Application Forms'}</span>
                </Button>
              )}

              {dropdownItemsCount >= 2 && (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    type="button"
                    className="inline-flex items-center justify-center gap-2 flex-1 sm:flex-none h-10 sm:h-11 px-4 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 font-semibold text-sm shadow-sm transition-colors cursor-pointer whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                  >
                    <SlidersHorizontal className="w-4 h-4 text-primary shrink-0" />
                    <span>{locale === 'ta' ? 'நிர்வாக செயல்கள்' : 'Manage'}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  </DropdownMenuTrigger>

                  <DropdownMenuContent
                    align="end"
                    sideOffset={6}
                    className="w-72 p-1.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-xl z-50"
                  >
                    {(canEditThisKilaiCadres || canPrintThisKilai) && (
                      <DropdownMenuGroup>
                        <DropdownMenuLabel className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          {locale === 'ta' ? 'நிர்வாகிகள்' : 'Administrators'}
                        </DropdownMenuLabel>
                        {canEditThisKilaiCadres && (
                          <>
                            <DropdownMenuItem
                              onClick={() => setIsModalOpen(true)}
                              className="flex items-start gap-2.5 px-2.5 py-2 rounded-lg cursor-pointer"
                            >
                              <Plus className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                                  {locale === 'ta' ? 'நிர்வாகியை பதிவு செய்' : 'Register Administrator'}
                                </p>
                                <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
                                  {locale === 'ta'
                                    ? 'புதிய கிளை நிர்வாகியை சேர்க்க'
                                    : 'Add a single administrator to this kilai'}
                                </p>
                              </div>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              disabled={!hasKilaiCadres}
                              onClick={() => setIsBulkUpdateOpen(true)}
                              className="flex items-start gap-2.5 px-2.5 py-2 rounded-lg cursor-pointer"
                            >
                              <ListChecks className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                                  {locale === 'ta' ? 'மொத்த திருத்தம்' : 'Bulk Update Fields'}
                                </p>
                                <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
                                  {locale === 'ta'
                                    ? 'சாவடி, ஊராட்சி, கிராமம் ஒரே நேரத்தில்'
                                    : 'Update booth, panchayat, or village at once'}
                                </p>
                              </div>
                            </DropdownMenuItem>
                          </>
                        )}
                        {canPrintThisKilai && (
                          <DropdownMenuItem
                            disabled={!hasKilaiCadres}
                            onClick={() => setIsApplicationPrintOpen(true)}
                            className="flex items-start gap-2.5 px-2.5 py-2 rounded-lg cursor-pointer"
                          >
                            <FileText className="w-4 h-4 text-[#8F0A1B] shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#8F0A1B]">
                                {locale === 'ta' ? 'விண்ணப்பப் படிவங்கள்' : 'Application Forms'}
                              </p>
                              <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
                                {locale === 'ta'
                                  ? 'கிளைக் கழக விண்ணப்பப் படிவங்கள் (2026) அச்சிடு'
                                  : 'Print Kilai Application Forms (2026)'}
                              </p>
                            </div>
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuGroup>
                    )}

                    {(canEditThisKilaiCadres || canPrintThisKilai) && canEditThisKilai && (
                      <DropdownMenuSeparator className="my-1.5" />
                    )}

                    {canEditThisKilai && (
                      <DropdownMenuGroup>
                        <DropdownMenuLabel className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          {locale === 'ta' ? 'கிளை அமைப்புகள்' : 'Kilai Settings'}
                        </DropdownMenuLabel>
                        <DropdownMenuItem
                          onClick={() => setIsEditKilaiOpen(true)}
                          className="flex items-start gap-2.5 px-2.5 py-2 rounded-lg cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4 text-zinc-600 dark:text-zinc-300 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                              {locale === 'ta' ? 'கிளை விவரத்தைத் திருத்து' : 'Edit Kilai Details'}
                            </p>
                            <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
                              {locale === 'ta'
                                ? 'பெயர், ஊராட்சி, சாவடிகள், கிராமங்கள்'
                                : 'Name, panchayat, linked booths & villages'}
                            </p>
                          </div>
                        </DropdownMenuItem>
                      </DropdownMenuGroup>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              {canEditThisKilaiCadres && (
                <Link href={`/cadres/import?kilaiId=${kilaiData.id}`} className="flex-1 sm:flex-none">
                  <Button
                    className="w-full justify-center bg-primary hover:bg-primary/90 text-white font-semibold shadow-md h-10 sm:h-11 px-5 rounded-lg transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="mr-2 h-4 w-4 shrink-0" />
                    <span>{locale === 'ta' ? 'நிர்வாகிகளை இறக்குமதி செய்' : 'Import Administrators'}</span>
                  </Button>
                </Link>
              )}
            </div>
          );
        })()}
      </div>

      {/* Kilai Contact & Office Details Summary */}
      {/* {(kilaiData.secretaryName || kilaiData.phone || kilaiData.email || kilaiData.address || kilaiData.description) && (
        <div className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.08)] border border-gray-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            {kilaiData.secretaryName && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {locale === 'ta' ? 'செயலாளர்' : 'Secretary'}:
                </span>
                <span className="font-bold text-gray-900">{kilaiData.secretaryName}</span>
              </div>
            )}
            {kilaiData.phone && (
              isMaskedValue(kilaiData.phone) || kilaiData.isMasked ? (
                <span className="inline-flex items-center gap-1.5 text-zinc-600 font-mono text-sm">
                  <Lock className="w-3.5 h-3.5 text-zinc-400" />
                  <span>{kilaiData.phone}</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setCallConfirmation({ name: kilaiData.secretaryName || kilaiData.name, phone: kilaiData.phone })}
                  className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold hover:underline cursor-pointer"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span className="font-mono">{kilaiData.phone}</span>
                </button>
              )
            )}
            {kilaiData.email && (
              <div className="flex items-center gap-1.5 text-gray-600">
                <Mail className="w-3.5 h-3.5" />
                <span>{kilaiData.email}</span>
              </div>
            )}
            {(kilaiData.address || kilaiData.pincode) && (
              <div className="flex items-center gap-1.5 text-gray-600">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {[kilaiData.address, kilaiData.pincode].filter(Boolean).join(' - ')}
                </span>
              </div>
            )}
          </div>
          {kilaiData.description && (
            <p className="text-xs text-muted-foreground max-w-2xl">{kilaiData.description}</p>
          )}
        </div>
      )} */}

      {/* Kilai Info */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* Linked Booths */}
        <div className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-gray-100 flex items-start gap-3 sm:gap-4">
          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-orange-50 flex items-center justify-center shrink-0">
            <Tent className="w-6 h-6 sm:w-8 sm:h-8 text-orange-500" />
          </div>
          <div className="flex-1">
            <p className="text-[12px] sm:text-[13px] font-semibold text-gray-800">
              {locale === 'ta' ? 'இணைக்கப்பட்ட சாவடிகள்' : 'Linked Booths'}
            </p>
            {kilaiData.booths && kilaiData.booths.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {kilaiData.booths.map((booth: any) => (
                  <span key={booth.id || booth._id} className="text-orange-700 text-xs px-2 py-0.5 rounded-full font-medium">
                    {booth.boothNo} {booth.name && `- ${booth.name}`}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 mt-1">
                {locale === 'ta' ? 'சாவடிகள் இணைக்கப்படவில்லை' : 'No booths linked'}
              </p>
            )}
          </div>
        </div>

        {/* Linked Villages & Hamlets */}
        <div className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-gray-100 flex items-start gap-3 sm:gap-4">
          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-green-50 flex items-center justify-center shrink-0">
            <MapPin className="w-6 h-6 sm:w-8 sm:h-8 text-green-500" />
          </div>
          <div className="flex-1">
            <p className="text-[12px] sm:text-[13px] font-semibold text-gray-800">
              {locale === 'ta' ? 'இணைக்கப்பட்ட கிராமங்கள் / பகுதிகள்' : 'Linked Villages / Areas'}
            </p>
            {((kilaiData.villagesRel && kilaiData.villagesRel.length > 0) || (kilaiData.villages && kilaiData.villages.length > 0)) ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {kilaiData.villagesRel && kilaiData.villagesRel.length > 0 ? (
                  kilaiData.villagesRel.map((v: any) => (
                    <span key={v.id} className="bg-green-100 text-green-800 text-xs px-2.5 py-0.5 rounded-full font-medium">
                      {locale === 'ta' && v.nameTa ? v.nameTa : v.name}
                    </span>
                  ))
                ) : (
                  kilaiData.villages.map((area: string) => (
                    <span key={area} className="bg-green-100 text-green-800 text-xs px-2.5 py-0.5 rounded-full font-medium">
                      {area}
                    </span>
                  ))
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-500 mt-1">
                {locale === 'ta' ? 'கிராமங்கள் இணைக்கப்படவில்லை' : 'No villages linked'}
              </p>
            )}
          </div>
        </div>

        {/* Total Administrators */}
        <div className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-gray-100 flex items-center gap-3 sm:gap-4">
          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-purple-50 flex items-center justify-center shrink-0">
            <Users className="w-6 h-6 sm:w-8 sm:h-8 text-purple-500" />
          </div>
          <div className="flex-1">
            <p className="text-[12px] sm:text-[13px] font-semibold text-gray-800">
              {locale === 'ta' ? 'மொத்த நிர்வாகிகள்' : 'Total Administrators'}
            </p>
            <h3 className="text-[22px] sm:text-[28px] font-bold text-gray-900 leading-tight">{(kilaiData.kilaiCadres?.length || 0).toLocaleString()}</h3>
            <p className="text-[10px] sm:text-[11px] font-medium text-gray-500 mt-0.5 sm:mt-1">
              {locale === 'ta' ? 'இந்த கிளையில் செயலில் உள்ளனர்' : 'Active in this kilai'}
            </p>
          </div>
        </div>
      </div>

      {/* Kilai Cadres Table / Roster with PDF Generator */}
      <CadreRosterTable
        cadres={kilaiData.kilaiCadres || []}
        title={locale === 'ta' ? 'கிளை நிர்வாகிகள்' : 'Kilai Administrators'}
        unionName={getOrgUnitName(kilaiData.union, locale) || kilaiData.union?.name || (locale === 'ta' ? 'ஒன்றியம்' : 'Union')}
        unitName={getOrgUnitName(kilaiData.union, locale) || kilaiData.union?.name || (locale === 'ta' ? 'ஒன்றியம்' : 'Union')}
        unionSecretaryName={resolveUnionSecretaryName(kilaiData.union, locale)}
        unitType={getUnitTypeLabel(kilaiData.union?.unitType, locale) || (locale === 'ta' ? 'ஒன்றியம்' : 'Union')}
        districtName={kilaiData.union?.district?.name || kilaiData.district?.name || getPartyDistrictName(locale)}
        divisionName={kilaiData.union?.division?.name || kilaiData?.division?.name || getConstituencyName(locale)}
        panchayatName={
          kilaiData.panchayatRel
            ? (locale === 'ta' && kilaiData.panchayatRel.nameTa ? kilaiData.panchayatRel.nameTa : kilaiData.panchayatRel.name)
            : (kilaiData.panchayat || '-')
        }
        kilaiName={
          locale === 'ta' && kilaiData.tamilName
            ? `${kilaiData.name} (${kilaiData.tamilName})`
            : kilaiData.name
        }
        boothDetails={
          kilaiData.booths && kilaiData.booths.length > 0
            ? kilaiData.booths.map((b: any) => `#${b.boothNo}${b.name ? ` (${b.name})` : ''}`).join(', ')
            : (kilaiData.boothNo ? `#${kilaiData.boothNo}` : '-')
        }
        defaultView="table"
        allowReorder={canEditThisKilaiCadres}
        allowPrintPdf={canPrintThisKilai}
        allowPrintApplication={canPrintThisKilai}
        showToolbarApplicationButton={false}
        toolbarActionsAfterPrint={
          isSuperAdmin ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsSecretaryAccessOpen(true)}
              className="h-9 px-3.5 rounded-xl text-xs font-bold border-[#8F0A1B]/30 text-[#8F0A1B] hover:bg-[#8F0A1B]/10 shadow-xs transition-transform active:scale-95 shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 mr-1.5 text-[#8F0A1B]" />
              <span>{locale === 'ta' ? 'செயலாளர் அணுகல்' : 'Secretary Access'}</span>
              {activeSecretaryAccessCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-600 text-white leading-none">
                  {activeSecretaryAccessCount}
                </span>
              )}
            </Button>
          ) : undefined
        }
        onView={(c) => setViewingCadre(c)}
        onEdit={canEditThisKilaiCadres ? (e, c) => handleOpenEdit(e, c) : undefined}
        onDelete={canDeleteThisKilaiCadres ? (e, cadreId) => handleDelete(e, cadreId) : undefined}
        onMoveSwap={canMoveSwapCadres ? (c) => handleOpenMoveSwap(c) : undefined}
        onCall={(person) => setCallConfirmation(person)}
      />

      <CadreFormDialog 
        isOpen={isModalOpen}
        onOpenChange={(open) => {
          setIsModalOpen(open);
          if (!open) setEditingId(null);
        }}
        editingId={editingId}
        cadres={kilaiData.kilaiCadres}
        defaultLevel="KILAI"
        lockLevel={true}
        defaultKilaiId={kilaiData.id}
        defaultUnionId={kilaiData.unionId}
        defaultBoothNo={kilaiData.booths?.[0]?.boothNo}
        defaultPanchayat={kilaiData.panchayatRel?.name || kilaiData.panchayat || ''}
        defaultVillage={kilaiData.villages?.[0] || ''}
        defaultArea={kilaiData.villages?.[0]}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['kilais'] });
        }}
      />

      <CadreViewDialog
        isOpen={!!viewingCadre}
        onOpenChange={(open) => !open && setViewingCadre(null)}
        cadre={viewingCadre}
      />

      <CallConfirmationDialog 
        person={callConfirmation} 
        onOpenChange={(open) => !open && setCallConfirmation(null)} 
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteConfirmation} onOpenChange={(open) => !open && setDeleteConfirmation(null)}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>{locale === 'ta' ? 'நிர்வாகியை நீக்கு' : 'Delete Administrator'}</DialogTitle>
            <DialogDescription className="pt-2">
              {locale === 'ta' 
                ? 'இந்த நிர்வாகியை நிச்சயமாக நீக்க விரும்புகிறீர்களா? இந்த செயலை மாற்ற முடியாது.' 
                : 'Are you sure you want to delete this administrator? This action cannot be undone.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDeleteConfirmation(null)}>
              {locale === 'ta' ? 'ரத்துசெய்' : 'Cancel'}
            </Button>
            <Button 
              variant="destructive"
              onClick={() => {
                if (deleteConfirmation) {
                  deleteMutation.mutate(deleteConfirmation, {
                    onSuccess: () => {
                      setDeleteConfirmation(null);
                      queryClient.invalidateQueries({ queryKey: ['kilais'] });
                    }
                  });
                }
              }}
            >
              {locale === 'ta' ? 'நீக்கு' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CadreMoveSwapDialog
        isOpen={isMoveSwapOpen}
        onOpenChange={setIsMoveSwapOpen}
        initialCadre={moveSwapCadre}
        contextScope={{ level: 'KILAI', kilaiId: kilaiData?.id, unionId: kilaiData?.unionId }}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['kilais'] });
          queryClient.invalidateQueries({ queryKey: ['cadres'] });
        }}
      />

      {isSuperAdmin && (
        <KilaiSecretaryAccessDialog
          isOpen={isSecretaryAccessOpen}
          onOpenChange={setIsSecretaryAccessOpen}
          kilai={kilaiData}
          locale={locale}
        />
      )}

      {canEditThisKilai && (
        <KilaiEditDialog
          isOpen={isEditKilaiOpen}
          onOpenChange={setIsEditKilaiOpen}
          kilai={kilaiData}
          locale={locale}
          lockUnion={isKilaiScoped}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['kilais'] });
            queryClient.invalidateQueries({ queryKey: ['kilais', kilaiData.id] });
          }}
        />
      )}

      {canEditThisKilaiCadres && (
        <KilaiBulkUpdateCadresDialog
          isOpen={isBulkUpdateOpen}
          onOpenChange={setIsBulkUpdateOpen}
          kilai={kilaiData}
          locale={locale}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['kilais'] });
            queryClient.invalidateQueries({ queryKey: ['kilais', kilaiData.id] });
            queryClient.invalidateQueries({ queryKey: ['cadres'] });
          }}
        />
      )}

      {canPrintThisKilai && (
        <KilaiApplicationPrintDialog
          isOpen={isApplicationPrintOpen}
          onOpenChange={setIsApplicationPrintOpen}
          cadres={kilaiData.kilaiCadres || []}
          context={{
            districtName: kilaiData.union?.district?.name || kilaiData.district?.name || getPartyDistrictName(locale),
            unionName: getOrgUnitName(kilaiData.union, locale) || kilaiData.union?.name || (locale === 'ta' ? 'ஒன்றியம்' : 'Union'),
            panchayatName: kilaiData.panchayatRel
              ? (locale === 'ta' && kilaiData.panchayatRel.nameTa ? kilaiData.panchayatRel.nameTa : kilaiData.panchayatRel.name)
              : (kilaiData.panchayat && kilaiData.panchayat !== '-' ? kilaiData.panchayat : undefined),
            kilaiName:
              locale === 'ta' && kilaiData.tamilName
                ? `${kilaiData.name} (${kilaiData.tamilName})`
                : kilaiData.name,
          }}
        />
      )}
    </div>
  );
}
