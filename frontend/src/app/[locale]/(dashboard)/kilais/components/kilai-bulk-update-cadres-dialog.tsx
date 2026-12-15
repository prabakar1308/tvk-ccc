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
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { UserAvatar } from '@/components/ui/user-avatar';
import { BoothMultiSelect } from '@/components/shared/booth-multi-select';
import { formatDesignation } from '@/components/cadre-card';
import { translatePersonNameToTamil } from '@/lib/name-translations';
import { useBulkUpdateKilaiCadres } from '@/hooks/use-kilais';
import { useUnions } from '@/hooks/use-unions';
import { usePanchayats } from '@/hooks/use-panchayats';
import { useVillages } from '@/hooks/use-villages';
import { toast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import {
  AlertCircle,
  Check,
  ChevronsUpDown,
  ListChecks,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Tent,
  X,
} from 'lucide-react';

export interface BulkKilaiCadre {
  id: string;
  name: string;
  nameEn?: string | null;
  englishName?: string | null;
  nameTa?: string | null;
  tamilName?: string | null;
  photoUrl?: string | null;
  role?: string | null;
  boothNo?: string | null;
  panchayat?: string | null;
  village?: string | null;
  remarks?: string | null;
  officeBearerRoles?: Array<{ role?: string | null }>;
}

export interface BulkKilaiData {
  id: string;
  name: string;
  unionId?: string | null;
  panchayat?: string | null;
  panchayatId?: string | null;
  panchayatRel?: { id?: string; name?: string; nameTa?: string | null } | null;
  villages?: string[];
  villagesRel?: Array<{ id?: string; name: string; nameTa?: string | null }>;
  booths?: Array<{ id?: string; _id?: string; boothNo?: string }>;
  kilaiCadres?: BulkKilaiCadre[];
}

export interface KilaiBulkUpdateCadresDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  kilai: BulkKilaiData;
  locale: string;
  onSuccess?: () => void;
}

type BulkFieldKey = 'boothNo' | 'panchayat' | 'village' | 'remarks';

interface LocationOption {
  id?: string;
  name: string;
  nameTa?: string;
}

interface UnionOption {
  id?: string;
  _id?: string;
  areasCovered?: string[];
}

interface AreaOption {
  id?: string;
  name?: string;
  nameTa?: string | null;
}

interface LocationFieldPickerProps {
  value: string;
  onChange: (value: string) => void;
  options: LocationOption[];
  placeholder: string;
  searchPlaceholder: string;
  emptyHint: string;
  locale: string;
  disabled?: boolean;
}

function LocationFieldPicker({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyHint,
  locale,
  disabled = false,
}: LocationFieldPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const isTa = locale === 'ta';

  const matchedOption = useMemo(() => {
    const valNorm = (value || '').trim().toLowerCase();
    if (!valNorm) return null;
    return options.find(
      (o) =>
        o.name.toLowerCase() === valNorm ||
        (o.nameTa && o.nameTa.toLowerCase() === valNorm),
    );
  }, [options, value]);

  const displayValue = useMemo(() => {
    if (!value) return '';
    if (matchedOption && isTa && matchedOption.nameTa) {
      return `${matchedOption.nameTa} (${matchedOption.name})`;
    }
    return value;
  }, [value, matchedOption, isTa]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabled}
        className="flex h-9 w-full items-center justify-between rounded-lg border border-input bg-zinc-50/75 px-3 py-1.5 text-left text-sm font-medium shadow-[0_1px_2px_0_rgb(0_0_0/0.03)] transition-[color,background-color,border-color,box-shadow] hover:border-zinc-400 focus-visible:border-primary focus-visible:bg-background focus-visible:ring-3 focus-visible:ring-primary/15 dark:bg-zinc-900/50 dark:hover:border-zinc-600 outline-none disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span
          className={cn(
            'truncate',
            value ? 'text-foreground font-medium' : 'font-normal text-muted-foreground/75',
          )}
        >
          {displayValue || placeholder}
        </span>
        <div className="flex items-center gap-1 shrink-0 ml-1">
          {value && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation();
                  onChange('');
                }
              }}
              className="p-0.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
              title={isTa ? 'நீக்கு' : 'Clear'}
            >
              <X className="h-3 w-3" />
            </span>
          )}
          <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--anchor-width)] min-w-[230px] p-0" align="start">
        <Command>
          <CommandInput
            placeholder={searchPlaceholder}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList className="max-h-52">
            <CommandEmpty>
              <div className="p-2 text-center text-xs">
                {search.trim() ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full text-xs"
                    onClick={() => {
                      onChange(search.trim());
                      setOpen(false);
                      setSearch('');
                    }}
                  >
                    {isTa ? `"${search.trim()}" பயன்படுத்து` : `Use "${search.trim()}"`}
                  </Button>
                ) : (
                  <span className="text-muted-foreground">{emptyHint}</span>
                )}
              </div>
            </CommandEmpty>
            <CommandGroup>
              {search.trim() &&
                !options.some(
                  (o) => o.name.toLowerCase() === search.trim().toLowerCase(),
                ) && (
                  <CommandItem
                    value={`custom-${search.trim()}`}
                    onSelect={() => {
                      onChange(search.trim());
                      setOpen(false);
                      setSearch('');
                    }}
                    className="text-primary font-medium"
                  >
                    + {isTa ? `"${search.trim()}" பயன்படுத்து` : `Use "${search.trim()}"`}
                  </CommandItem>
                )}
              {options.map((opt) => {
                const isSelected = value.trim().toLowerCase() === opt.name.toLowerCase();
                return (
                  <CommandItem
                    key={opt.id || opt.name}
                    value={`${opt.name} ${opt.nameTa || ''}`}
                    onSelect={() => {
                      onChange(opt.name);
                      setOpen(false);
                      setSearch('');
                    }}
                  >
                    <Check
                      className={cn(
                        'mr-2 h-3.5 w-3.5 shrink-0',
                        isSelected ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                    <span className="truncate">{opt.name}</span>
                    {opt.nameTa && (
                      <span className="ml-1.5 text-xs text-muted-foreground truncate">
                        ({opt.nameTa})
                      </span>
                    )}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function normalizeStr(val?: string | null): string {
  return (val || '').trim();
}

function parseBoothList(boothNo?: string | null): string[] {
  return (boothNo || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function filterCadreList(cadres: BulkKilaiCadre[], query: string, locale: string) {
  const q = query.trim().toLowerCase();
  if (!q) return cadres;
  return cadres.filter((c) => {
    const name = (c.name || '').toLowerCase();
    const nameTa = (
      c.nameTa ||
      c.tamilName ||
      translatePersonNameToTamil(c.name || '')
    ).toLowerCase();
    const rawRole = c.officeBearerRoles?.[0]?.role || c.role || '';
    const roleText = formatDesignation(rawRole, locale).toLowerCase();
    const booth = (c.boothNo || '').toLowerCase();
    const panchayat = (c.panchayat || '').toLowerCase();
    const village = (c.village || '').toLowerCase();
    return (
      name.includes(q) ||
      nameTa.includes(q) ||
      roleText.includes(q) ||
      booth.includes(q) ||
      panchayat.includes(q) ||
      village.includes(q)
    );
  });
}

function getApiErrorMessage(err: unknown, fallback: string): string {
  if (typeof err === 'object' && err !== null) {
    const maybeErr = err as {
      response?: { data?: { message?: string | string[] } };
      message?: string;
    };
    const serverMsg = maybeErr.response?.data?.message || maybeErr.message;
    if (Array.isArray(serverMsg)) return serverMsg.join(', ');
    if (typeof serverMsg === 'string' && serverMsg.trim()) return serverMsg;
  }
  return fallback;
}

export function KilaiBulkUpdateCadresDialog({
  isOpen,
  onOpenChange,
  kilai,
  locale,
  onSuccess,
}: KilaiBulkUpdateCadresDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[740px] max-h-[92vh] flex flex-col overflow-hidden p-0">
        {isOpen && (
          <KilaiBulkUpdateCadresContent
            key={kilai?.id || 'bulk-update'}
            onOpenChange={onOpenChange}
            kilai={kilai}
            locale={locale}
            onSuccess={onSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function KilaiBulkUpdateCadresContent({
  onOpenChange,
  kilai,
  locale,
  onSuccess,
}: Omit<KilaiBulkUpdateCadresDialogProps, 'isOpen'>) {
  const isTa = locale === 'ta';
  const bulkUpdateMutation = useBulkUpdateKilaiCadres();
  const { data: unions = [] } = useUnions();
  const { data: dbPanchayats = [] } = usePanchayats(kilai?.unionId || undefined);

  const cadres: BulkKilaiCadre[] = useMemo(
    () => kilai?.kilaiCadres || [],
    [kilai?.kilaiCadres],
  );

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [enabledFields, setEnabledFields] = useState<Record<BulkFieldKey, boolean>>({
    boothNo: false,
    panchayat: false,
    village: false,
    remarks: false,
  });
  const [bulkValues, setBulkValues] = useState<Record<BulkFieldKey, string>>({
    boothNo: '',
    panchayat: '',
    village: '',
    remarks: '',
  });
  const [selectedCadreIds, setSelectedCadreIds] = useState<Set<string>>(
    () => new Set((kilai?.kilaiCadres || []).map((c) => c.id)),
  );
  const [cadreSearch, setCadreSearch] = useState('');

  const availablePanchayats = useMemo<LocationOption[]>(() => {
    const map = new Map<string, LocationOption>();
    (dbPanchayats as AreaOption[]).forEach((p) => {
      if (p?.name) {
        map.set(p.name.trim().toLowerCase(), {
          id: p.id,
          name: p.name.trim(),
          nameTa: p.nameTa?.trim() || undefined,
        });
      }
    });

    const currentUnion = (unions as UnionOption[]).find(
      (u) => String(u.id || u._id) === String(kilai?.unionId || ''),
    );
    (currentUnion?.areasCovered || []).forEach((a) => {
      const key = a.trim().toLowerCase();
      if (key && !map.has(key)) {
        map.set(key, { name: a.trim() });
      }
    });

    const kilaiPanchayatName = kilai?.panchayatRel?.name || kilai?.panchayat;
    if (kilaiPanchayatName) {
      const key = kilaiPanchayatName.trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          id: kilai?.panchayatRel?.id,
          name: kilaiPanchayatName.trim(),
          nameTa: kilai?.panchayatRel?.nameTa?.trim() || undefined,
        });
      }
    }

    return Array.from(map.values());
  }, [dbPanchayats, unions, kilai]);

  const matchedBulkPanchayatId = useMemo(() => {
    const target =
      normalizeStr(bulkValues.panchayat) ||
      normalizeStr(kilai?.panchayatRel?.name || kilai?.panchayat);
    if (!target) return kilai?.panchayatId || undefined;
    const match = availablePanchayats.find(
      (p) => p.name.toLowerCase() === target.toLowerCase(),
    );
    return match?.id || kilai?.panchayatId || undefined;
  }, [availablePanchayats, bulkValues.panchayat, kilai]);

  const { data: dbVillages = [] } = useVillages(matchedBulkPanchayatId);

  const availableVillages = useMemo<LocationOption[]>(() => {
    const map = new Map<string, LocationOption>();
    (dbVillages as AreaOption[]).forEach((v) => {
      if (v?.name) {
        map.set(v.name.trim().toLowerCase(), {
          id: v.id,
          name: v.name.trim(),
          nameTa: v.nameTa?.trim() || undefined,
        });
      }
    });

    (kilai?.villagesRel || []).forEach((v) => {
      if (v?.name) {
        const key = v.name.trim().toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            id: v.id,
            name: v.name.trim(),
            nameTa: v.nameTa?.trim() || undefined,
          });
        }
      }
    });

    (kilai?.villages || []).forEach((vName) => {
      const key = (vName || '').trim().toLowerCase();
      if (key && !map.has(key)) {
        map.set(key, { name: vName.trim() });
      }
    });

    return Array.from(map.values());
  }, [dbVillages, kilai]);

  const kilaiDefaults = useMemo(() => {
    const defaultBoothNo = (kilai?.booths || [])
      .map((b) => b.boothNo)
      .filter(Boolean)
      .join(', ');
    const defaultPanchayat =
      kilai?.panchayatRel?.name || kilai?.panchayat || '';
    const defaultVillage =
      kilai?.villagesRel?.[0]?.name || kilai?.villages?.[0] || '';
    return {
      boothNo: defaultBoothNo,
      panchayat: defaultPanchayat,
      village: defaultVillage,
    };
  }, [kilai]);

  const hasKilaiDefaults = Boolean(
    kilaiDefaults.boothNo || kilaiDefaults.panchayat || kilaiDefaults.village,
  );

  const handleApplyKilaiDefaults = () => {
    setEnabledFields((prev) => ({
      ...prev,
      ...(kilaiDefaults.boothNo ? { boothNo: true } : {}),
      ...(kilaiDefaults.panchayat ? { panchayat: true } : {}),
      ...(kilaiDefaults.village ? { village: true } : {}),
    }));
    setBulkValues((prev) => ({
      ...prev,
      ...(kilaiDefaults.boothNo ? { boothNo: kilaiDefaults.boothNo } : {}),
      ...(kilaiDefaults.panchayat ? { panchayat: kilaiDefaults.panchayat } : {}),
      ...(kilaiDefaults.village ? { village: kilaiDefaults.village } : {}),
    }));
  };

  const filteredCadres = useMemo(
    () => filterCadreList(cadres, cadreSearch, locale),
    [cadres, cadreSearch, locale],
  );

  const toggleCadreSelection = (id: string) => {
    setSelectedCadreIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allFilteredSelected =
    filteredCadres.length > 0 &&
    filteredCadres.every((c) => selectedCadreIds.has(c.id));

  const toggleSelectAllFiltered = () => {
    setSelectedCadreIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        filteredCadres.forEach((c) => next.delete(c.id));
      } else {
        filteredCadres.forEach((c) => next.add(c.id));
      }
      return next;
    });
  };

  const anyBulkFieldEnabled = Object.values(enabledFields).some(Boolean);

  const handleSubmit = async () => {
    setErrorMessage(null);
    if (!kilai?.id) return;

    if (!anyBulkFieldEnabled) {
      setErrorMessage(
        isTa
          ? 'புதுப்பிக்க குறைந்தது ஒரு புலத்தையாவது தேர்ந்தெடுக்கவும்.'
          : 'Please enable at least one field to update.',
      );
      return;
    }
    if (selectedCadreIds.size === 0) {
      setErrorMessage(
        isTa
          ? 'குறைந்தது ஒரு நிர்வாகியையாவது தேர்ந்தெடுக்கவும்.'
          : 'Please select at least one administrator to update.',
      );
      return;
    }

    try {
      const fields: Record<string, string | null> = {};
      if (enabledFields.boothNo) fields.boothNo = normalizeStr(bulkValues.boothNo) || null;
      if (enabledFields.panchayat) fields.panchayat = normalizeStr(bulkValues.panchayat) || null;
      if (enabledFields.village) fields.village = normalizeStr(bulkValues.village) || null;
      if (enabledFields.remarks) fields.remarks = normalizeStr(bulkValues.remarks) || null;

      const res = await bulkUpdateMutation.mutateAsync({
        kilaiId: kilai.id,
        data: {
          cadreIds: Array.from(selectedCadreIds),
          fields,
        },
      });

      toast.add({
        type: 'success',
        title: isTa ? 'மொத்த திருத்தம் முடிந்தது' : 'Bulk Update Successful',
        description: isTa
          ? `${res.updatedCount} நிர்வாகிகளின் விவரங்கள் புதுப்பிக்கப்பட்டன.`
          : `Updated ${res.updatedCount} administrator${res.updatedCount === 1 ? '' : 's'} successfully.`,
      });

      onOpenChange(false);
      onSuccess?.();
    } catch (err: unknown) {
      setErrorMessage(
        getApiErrorMessage(
          err,
          isTa
            ? 'நிர்வாகிகளை புதுப்பிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
            : 'Failed to update administrators. Please try again.',
        ),
      );
    }
  };

  const fieldLabelMap: Record<BulkFieldKey, string> = {
    boothNo: isTa ? 'சாவடி எண் (Booth)' : 'Booth',
    panchayat: isTa ? 'ஊராட்சி (Panchayat)' : 'Panchayat',
    village: isTa ? 'கிராமம் / பகுதி (Village)' : 'Village',
    remarks: isTa ? 'குறிப்புகள் (Remarks)' : 'Remarks',
  };

  return (
    <>
      <DialogHeader className="px-5 pt-5 pb-3 border-b border-zinc-200/80 dark:border-zinc-800 shrink-0">
        <div className="flex items-center gap-3 pr-8">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
            <ListChecks className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <DialogTitle className="text-base sm:text-lg font-heading font-bold">
              {isTa
                ? 'கிளை நிர்வாகிகள் — மொத்த திருத்தம்'
                : 'Bulk Update Kilai Administrators'}
            </DialogTitle>
            <DialogDescription className="text-xs mt-0.5 truncate">
              {isTa
                ? `${kilai?.name || ''} (${cadres.length} நிர்வாகிகள்) — சாவடி, ஊராட்சி, கிராமம் போன்ற புலங்களை ஒரே நேரத்தில் புதுப்பிக்கவும்.`
                : `${kilai?.name || ''} (${cadres.length} administrators) — Update fields like Booth, Panchayat, or Village at once.`}
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      {errorMessage && (
        <div className="mx-5 mt-3 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs sm:text-sm flex items-start gap-2 shrink-0">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="font-medium">{errorMessage}</span>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 min-h-0">
        {hasKilaiDefaults && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/60">
            <div className="flex items-start sm:items-center gap-2 text-xs text-amber-900 dark:text-amber-200 min-w-0">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
              <div className="min-w-0">
                <span className="font-bold">
                  {isTa ? 'கிளை இயல்புநிலை விவரங்கள்:' : 'Kilai Linked Values:'}{' '}
                </span>
                <span className="text-amber-800/90 dark:text-amber-300/90">
                  {[
                    kilaiDefaults.panchayat &&
                      `${isTa ? 'ஊராட்சி' : 'Panchayat'}: ${kilaiDefaults.panchayat}`,
                    kilaiDefaults.village &&
                      `${isTa ? 'கிராமம்' : 'Village'}: ${kilaiDefaults.village}`,
                    kilaiDefaults.boothNo &&
                      `${isTa ? 'சாவடி' : 'Booth'}: #${kilaiDefaults.boothNo}`,
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </span>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleApplyKilaiDefaults}
              className="h-7 text-xs font-bold border-amber-400/70 bg-white dark:bg-zinc-900 text-amber-900 dark:text-amber-200 hover:bg-amber-100/70 shrink-0 cursor-pointer"
            >
              {isTa ? 'கிளை விவரங்களை நிரப்பு' : 'Use Kilai Defaults'}
            </Button>
          </div>
        )}

        {/* Fields Grid */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {isTa
                ? '1. புதுப்பிக்க வேண்டிய புலங்களைத் தேர்ந்தெடுக்கவும்'
                : '1. Select Fields & Values to Apply'}
            </Label>
            <span className="text-[11px] text-muted-foreground">
              {isTa
                ? 'தேர்ந்தெடுத்த புலங்கள் மட்டுமே புதுப்பிக்கப்படும்'
                : 'Only checked fields will be updated'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Booth */}
            <div
              className={cn(
                'rounded-xl border p-3 space-y-2 transition-colors',
                enabledFields.boothNo
                  ? 'border-primary/40 bg-primary/[0.02]'
                  : 'border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-900/30',
              )}
            >
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <Checkbox
                  checked={enabledFields.boothNo}
                  onCheckedChange={(checked) =>
                    setEnabledFields((prev) => ({
                      ...prev,
                      boothNo: Boolean(checked),
                    }))
                  }
                />
                <Tent className="w-3.5 h-3.5 text-orange-500" />
                <span className="text-xs font-bold">{fieldLabelMap.boothNo}</span>
              </label>
              <BoothMultiSelect
                value={parseBoothList(bulkValues.boothNo)}
                onChange={(vals) => {
                  setEnabledFields((prev) => ({ ...prev, boothNo: true }));
                  setBulkValues((prev) => ({ ...prev, boothNo: vals.join(', ') }));
                }}
                displayStyle="badges"
                disabled={!enabledFields.boothNo}
              />
              {enabledFields.boothNo && !bulkValues.boothNo && (
                <p className="text-[10px] text-muted-foreground">
                  {isTa
                    ? 'காலியாக விட்டால் சாவடி எண் நீக்கப்படும்.'
                    : 'Leave empty to clear existing booth value.'}
                </p>
              )}
            </div>

            {/* Panchayat */}
            <div
              className={cn(
                'rounded-xl border p-3 space-y-2 transition-colors',
                enabledFields.panchayat
                  ? 'border-primary/40 bg-primary/[0.02]'
                  : 'border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-900/30',
              )}
            >
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <Checkbox
                  checked={enabledFields.panchayat}
                  onCheckedChange={(checked) =>
                    setEnabledFields((prev) => ({
                      ...prev,
                      panchayat: Boolean(checked),
                    }))
                  }
                />
                <MapPin className="w-3.5 h-3.5 text-primary" />
                <span className="text-xs font-bold">{fieldLabelMap.panchayat}</span>
              </label>
              <LocationFieldPicker
                value={bulkValues.panchayat}
                onChange={(val) => {
                  setEnabledFields((prev) => ({ ...prev, panchayat: true }));
                  setBulkValues((prev) => ({ ...prev, panchayat: val }));
                }}
                options={availablePanchayats}
                placeholder={
                  isTa ? 'ஊராட்சியைத் தேர்ந்தெடு அல்லது உள்ளிடு' : 'Select or enter panchayat'
                }
                searchPlaceholder={
                  isTa ? 'ஊராட்சியைத் தேடு...' : 'Search or type panchayat...'
                }
                emptyHint={
                  isTa ? 'புதிய ஊராட்சி பெயரை உள்ளிடவும்' : 'Type to enter a custom panchayat'
                }
                locale={locale}
                disabled={!enabledFields.panchayat}
              />
              {enabledFields.panchayat && !bulkValues.panchayat && (
                <p className="text-[10px] text-muted-foreground">
                  {isTa
                    ? 'காலியாக விட்டால் ஊராட்சி மதிப்பு நீக்கப்படும்.'
                    : 'Leave empty to clear existing panchayat value.'}
                </p>
              )}
            </div>

            {/* Village */}
            <div
              className={cn(
                'rounded-xl border p-3 space-y-2 transition-colors',
                enabledFields.village
                  ? 'border-primary/40 bg-primary/[0.02]'
                  : 'border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-900/30',
              )}
            >
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <Checkbox
                  checked={enabledFields.village}
                  onCheckedChange={(checked) =>
                    setEnabledFields((prev) => ({
                      ...prev,
                      village: Boolean(checked),
                    }))
                  }
                />
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-xs font-bold">{fieldLabelMap.village}</span>
              </label>
              <LocationFieldPicker
                value={bulkValues.village}
                onChange={(val) => {
                  setEnabledFields((prev) => ({ ...prev, village: true }));
                  setBulkValues((prev) => ({ ...prev, village: val }));
                }}
                options={availableVillages}
                placeholder={
                  isTa ? 'கிராமத்தைத் தேர்ந்தெடு அல்லது உள்ளிடு' : 'Select or enter village'
                }
                searchPlaceholder={
                  isTa ? 'கிராமத்தைத் தேடு...' : 'Search or type village...'
                }
                emptyHint={
                  isTa ? 'புதிய கிராமம் பெயரை உள்ளிடவும்' : 'Type to enter a custom village'
                }
                locale={locale}
                disabled={!enabledFields.village}
              />
              {enabledFields.village && !bulkValues.village && (
                <p className="text-[10px] text-muted-foreground">
                  {isTa
                    ? 'காலியாக விட்டால் கிராமம் மதிப்பு நீக்கப்படும்.'
                    : 'Leave empty to clear existing village value.'}
                </p>
              )}
            </div>

            {/* Remarks */}
            <div
              className={cn(
                'rounded-xl border p-3 space-y-2 transition-colors',
                enabledFields.remarks
                  ? 'border-primary/40 bg-primary/[0.02]'
                  : 'border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-900/30',
              )}
            >
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <Checkbox
                  checked={enabledFields.remarks}
                  onCheckedChange={(checked) =>
                    setEnabledFields((prev) => ({
                      ...prev,
                      remarks: Boolean(checked),
                    }))
                  }
                />
                <span className="text-xs font-bold">{fieldLabelMap.remarks}</span>
              </label>
              <Input
                value={bulkValues.remarks}
                onChange={(e) => {
                  setEnabledFields((prev) => ({ ...prev, remarks: true }));
                  setBulkValues((prev) => ({ ...prev, remarks: e.target.value }));
                }}
                placeholder={isTa ? 'குறிப்புகளை உள்ளிடவும்...' : 'Enter remarks...'}
                disabled={!enabledFields.remarks}
                className="h-9 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Target Cadres Checklist */}
        <div className="space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {isTa ? '2. இலக்கு நிர்வாகிகள்' : '2. Target Administrators'}
              </Label>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-primary/10 text-primary">
                {selectedCadreIds.size} / {cadres.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-52">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={cadreSearch}
                  onChange={(e) => setCadreSearch(e.target.value)}
                  placeholder={isTa ? 'நிர்வாகியைத் தேடு...' : 'Filter cadres...'}
                  className="h-8 text-xs pl-8"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={toggleSelectAllFiltered}
                className="h-8 text-xs font-semibold shrink-0 cursor-pointer"
              >
                {allFilteredSelected
                  ? isTa
                    ? 'அனைத்தையும் நீக்கு'
                    : 'Deselect All'
                  : isTa
                  ? 'அனைத்தையும் தேர்ந்தெடு'
                  : 'Select All'}
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800 max-h-60 overflow-y-auto">
            {filteredCadres.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                {isTa ? 'நிர்வாகிகள் கிடைக்கவில்லை.' : 'No administrators match your search.'}
              </div>
            ) : (
              filteredCadres.map((cadre) => {
                const checked = selectedCadreIds.has(cadre.id);
                const enName = cadre.nameEn || cadre.englishName || cadre.name;
                const primaryName = isTa
                  ? cadre.nameTa || cadre.tamilName || translatePersonNameToTamil(enName)
                  : enName;
                const rawRole = cadre.officeBearerRoles?.[0]?.role || cadre.role || '';
                const roleText = formatDesignation(rawRole, locale);

                return (
                  <div
                    key={cadre.id}
                    onClick={() => toggleCadreSelection(cadre.id)}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors',
                      checked
                        ? 'bg-primary/[0.03] hover:bg-primary/[0.06]'
                        : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40 opacity-70',
                    )}
                  >
                    <div onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => toggleCadreSelection(cadre.id)}
                      />
                    </div>
                    <UserAvatar
                      name={cadre.name}
                      src={cadre.photoUrl}
                      size="sm"
                      shape="rounded"
                      className="w-8 h-8 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
                          {primaryName}
                        </span>
                        {roleText && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                            {roleText}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground mt-0.5">
                        <span>
                          {isTa ? 'சாவடி' : 'Booth'}:{' '}
                          <strong className="text-zinc-700 dark:text-zinc-300">
                            {cadre.boothNo || '-'}
                          </strong>
                        </span>
                        <span>
                          {isTa ? 'ஊராட்சி' : 'Panchayat'}:{' '}
                          <strong className="text-zinc-700 dark:text-zinc-300">
                            {cadre.panchayat || '-'}
                          </strong>
                        </span>
                        <span>
                          {isTa ? 'கிராமம்' : 'Village'}:{' '}
                          <strong className="text-zinc-700 dark:text-zinc-300">
                            {cadre.village || '-'}
                          </strong>
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <DialogFooter className="px-5 py-3.5 mx-1 mb-1 border-t border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 shrink-0 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {anyBulkFieldEnabled && selectedCadreIds.size > 0 ? (
            <span>
              {isTa
                ? `${selectedCadreIds.size} நிர்வாகிகளுக்கு தேர்ந்தெடுத்த புலங்கள் புதுப்பிக்கப்படும்.`
                : `Will update ${selectedCadreIds.size} administrator${selectedCadreIds.size === 1 ? '' : 's'}.`}
            </span>
          ) : (
            <span>
              {isTa
                ? 'புலத்தையும் நிர்வாகிகளையும் தேர்ந்தெடுக்கவும்.'
                : 'Select at least one field and one administrator.'}
            </span>
          )}
        </p>

        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={bulkUpdateMutation.isPending}
            className="cursor-pointer"
          >
            {isTa ? 'ரத்துசெய்' : 'Cancel'}
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={
              bulkUpdateMutation.isPending ||
              !anyBulkFieldEnabled ||
              selectedCadreIds.size === 0
            }
            className="bg-primary hover:bg-primary/90 text-white font-semibold cursor-pointer min-w-[140px]"
          >
            {bulkUpdateMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                <span>{isTa ? 'புதுப்பிக்கிறது...' : 'Updating...'}</span>
              </>
            ) : (
              <span>
                {isTa
                  ? `${selectedCadreIds.size} பேரைப் புதுப்பி`
                  : `Update ${selectedCadreIds.size} Cadre${selectedCadreIds.size === 1 ? '' : 's'}`}
              </span>
            )}
          </Button>
        </div>
      </DialogFooter>
    </>
  );
}
