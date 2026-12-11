'use client';

import React, { useState, useMemo, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Users,
  Vote,
  FileText,
  Eye,
  X,
  Loader2,
  Paperclip,
  Phone,
  CreditCard,
  Building2,
  Landmark,
  Store,
  Trash2,
  UserPlus,
  ArrowLeft,
  Sparkles,
  Check,
  ChevronsUpDown,
  MapPin,
  AlertCircle,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { MultiAutocomplete } from '@/components/ui/autocomplete';
import { cadreApi } from '@/services/api/cadres';
import { boothAgentApi } from '@/services/api/booths';
import { uploadApi } from '@/services/api/upload';
import { i18nApi } from '@/services/api/i18n';
import { useCreateBoothAgent } from '@/hooks/use-booths';
import { useUnions } from '@/hooks/use-unions';
import { usePanchayats } from '@/hooks/use-panchayats';
import { useVillages } from '@/hooks/use-villages';
import { translatePersonNameToTamil } from '@/lib/name-translations';
import { getCadreOrgUnitDisplay, getOrgUnitName } from '@/lib/org-unit-translations';
import { cn } from '@/lib/utils';

export interface AssignAgentsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  booth: any;
  election: any;
  selectedCadres: any[];
  onSelectedCadresChange: (cadres: any[]) => void;
  onSave: (e: React.FormEvent) => Promise<void>;
  isPending: boolean;
  onPreviewImage: (url: string) => void;
}

interface NewBoothAgentFormState {
  name: string;
  tamilName: string;
  phone: string;
  unionId: string;
  panchayat: string;
  panchayatId: string;
  village: string;
  villageId: string;
}

const getAgentKey = (agent: any) =>
  `${agent?.agentType || (agent?.boothAgentId && !agent?.cadreId ? 'BOOTH_AGENT' : 'CADRE')}:${agent?.id}`;

export function AssignAgentsDialog({
  open,
  onOpenChange,
  booth,
  election,
  selectedCadres,
  onSelectedCadresChange,
  onSave,
  isPending,
  onPreviewImage,
}: AssignAgentsDialogProps) {
  const locale = useLocale();
  const t = useTranslations('Booths');
  const tCommon = useTranslations('Common');
  const [uploadingAgentKey, setUploadingAgentKey] = useState<string | null>(null);

  // Add Booth Agent sub-form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [agentForm, setAgentForm] = useState<NewBoothAgentFormState>({
    name: '',
    tamilName: '',
    phone: '',
    unionId: '',
    panchayat: '',
    panchayatId: '',
    village: '',
    villageId: '',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const isTamilManuallyEditedRef = useRef(false);
  const translationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isPanchayatOpen, setIsPanchayatOpen] = useState(false);
  const [panchayatSearch, setPanchayatSearch] = useState('');
  const [isVillageOpen, setIsVillageOpen] = useState(false);
  const [villageSearch, setVillageSearch] = useState('');

  const createBoothAgent = useCreateBoothAgent();
  const { data: unions = [] } = useUnions();
  const { data: allPanchayats = [] } = usePanchayats(
    agentForm.unionId || undefined,
    undefined,
    { enabled: open && showAddForm }
  );
  const { data: panchayatVillages = [] } = useVillages(
    agentForm.panchayatId || undefined,
    undefined,
    { enabled: open && showAddForm }
  );

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setShowAddForm(false);
      setFormError(null);
      isTamilManuallyEditedRef.current = false;
    }
    onOpenChange(nextOpen);
  };

  const boothUnionId = booth?.unionId;
  const availablePanchayats = useMemo(() => {
    const list = (allPanchayats || []).map((p: any) => ({
      id: p.id,
      name: p.name,
      nameTa: p.nameTa,
      unionId: p.unionId,
    }));
    // Prioritize booth's union panchayats first if booth has unionId
    if (boothUnionId) {
      return [...list].sort((a, b) => {
        const aMatch = a.unionId === boothUnionId ? 0 : 1;
        const bMatch = b.unionId === boothUnionId ? 0 : 1;
        if (aMatch !== bMatch) return aMatch - bMatch;
        return (a.name || '').localeCompare(b.name || '');
      });
    }
    return list;
  }, [allPanchayats, boothUnionId]);

  const boothPanchayatId = booth?.panchayatRel?.id || booth?.panchayatId || '';
  const boothVillages = booth?.villages;
  const availableVillages = useMemo(() => {
    const map = new Map<string, { id?: string; name: string; nameTa?: string }>();
    // Include booth's own linked villages first only if viewing the booth's panchayat (or no panchayat selected)
    if (!agentForm.panchayatId || agentForm.panchayatId === boothPanchayatId) {
      (boothVillages || []).forEach((v: any) => {
        if (v?.name) {
          map.set(v.name.trim().toLowerCase(), {
            id: v.id,
            name: v.name.trim(),
            nameTa: v.nameTa?.trim(),
          });
        }
      });
    }
    (panchayatVillages || []).forEach((v: any) => {
      if (v?.name) {
        const key = v.name.trim().toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            id: v.id,
            name: v.name.trim(),
            nameTa: v.nameTa?.trim(),
          });
        }
      }
    });
    return Array.from(map.values());
  }, [panchayatVillages, boothVillages, agentForm.panchayatId, boothPanchayatId]);

  const transliterateEnToTa = (enText: string) => {
    const trimmed = enText.trim();
    if (!trimmed || /[\u0B80-\u0BFF]/.test(trimmed)) return;
    if (translationTimerRef.current) clearTimeout(translationTimerRef.current);
    setIsTranslating(true);
    translationTimerRef.current = setTimeout(async () => {
      const taResult = await i18nApi.transliterate(trimmed, 'ta', 'en');
      if (taResult && !isTamilManuallyEditedRef.current) {
        setAgentForm((prev) => ({ ...prev, tamilName: taResult }));
      }
      setIsTranslating(false);
    }, 350);
  };

  const handleAgentNameChange = (val: string) => {
    const isTa = /[\u0B80-\u0BFF]/.test(val);
    if (isTa) {
      isTamilManuallyEditedRef.current = true;
      setAgentForm((prev) => ({ ...prev, tamilName: val }));
      if (val.trim().length >= 2) {
        if (translationTimerRef.current) clearTimeout(translationTimerRef.current);
        setIsTranslating(true);
        translationTimerRef.current = setTimeout(async () => {
          const enResult = await i18nApi.transliterate(val, 'en', 'ta');
          if (enResult) {
            setAgentForm((prev) => ({ ...prev, name: enResult }));
          }
          setIsTranslating(false);
        }, 350);
      }
      return;
    }

    setAgentForm((prev) => ({ ...prev, name: val }));
    if (!val.trim()) {
      isTamilManuallyEditedRef.current = false;
      setAgentForm((prev) => ({ ...prev, tamilName: '' }));
      return;
    }
    if (!isTamilManuallyEditedRef.current) {
      transliterateEnToTa(val);
    }
  };

  const handleAgentTamilNameChange = (val: string) => {
    isTamilManuallyEditedRef.current = Boolean(val.trim());
    setAgentForm((prev) => ({ ...prev, tamilName: val }));
  };

  const openAddAgentForm = (prefillSearch?: string) => {
    const clean = (prefillSearch || '').trim();
    const isPhoneLike = /^[+\d\s\-()]{3,}$/.test(clean) && /\d{3,}/.test(clean);
    const isTamil = /[\u0B80-\u0BFF]/.test(clean);

    const defaultUnionId = booth?.unionId || booth?.panchayatRel?.unionId || '';
    const defaultPanchayatName = booth?.panchayatRel?.name || booth?.area || '';
    const defaultPanchayatId = booth?.panchayatRel?.id || booth?.panchayatId || '';
    const defaultVillageObj =
      booth?.villages && booth.villages.length === 1 ? booth.villages[0] : null;

    isTamilManuallyEditedRef.current = isTamil;
    setFormError(null);
    setAgentForm({
      name: !isPhoneLike && !isTamil ? clean : '',
      tamilName: isTamil ? clean : '',
      phone: isPhoneLike ? clean : '',
      unionId: defaultUnionId,
      panchayat: defaultPanchayatName,
      panchayatId: defaultPanchayatId,
      village: defaultVillageObj?.name || '',
      villageId: defaultVillageObj?.id || '',
    });
    setShowAddForm(true);

    if (clean && !isPhoneLike && !isTamil) {
      transliterateEnToTa(clean);
    } else if (isTamil && clean.length >= 2) {
      setIsTranslating(true);
      i18nApi.transliterate(clean, 'en', 'ta').then((enResult) => {
        if (enResult) {
          setAgentForm((prev) => ({ ...prev, name: enResult }));
        }
        setIsTranslating(false);
      });
    }
  };

  const handleCreateBoothAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = agentForm.name.trim();
    const cleanTamil = agentForm.tamilName.trim();
    const cleanPhone = agentForm.phone.trim();

    if (!cleanName && !cleanTamil) {
      setFormError(
        locale === 'ta'
          ? 'பெயர் உள்ளிடவும்'
          : 'Please enter the booth agent name.'
      );
      return;
    }
    if (!cleanPhone) {
      setFormError(
        locale === 'ta'
          ? 'மொபைல் எண் உள்ளிடவும்'
          : 'Please enter the mobile number.'
      );
      return;
    }

    try {
      const created = await createBoothAgent.mutateAsync({
        name: cleanName || cleanTamil,
        tamilName: cleanTamil || undefined,
        phone: cleanPhone,
        unionId: agentForm.unionId || undefined,
        panchayat: agentForm.panchayat.trim() || undefined,
        panchayatId: agentForm.panchayatId || undefined,
        village: agentForm.village.trim() || undefined,
        villageId: agentForm.villageId || undefined,
      });

      const newSelectionItem = {
        ...created,
        agentType: 'BOOTH_AGENT' as const,
        boothAgentId: created.id,
        cadreId: null,
        role: 'Booth Agent',
        blaFormUrl: null,
        notes: '',
      };

      const exists = selectedCadres.some(
        (c) => getAgentKey(c) === getAgentKey(newSelectionItem)
      );
      if (!exists) {
        onSelectedCadresChange([...selectedCadres, newSelectionItem]);
      }

      setShowAddForm(false);
      isTamilManuallyEditedRef.current = false;
    } catch (err: any) {
      setFormError(
        err?.message ||
          (locale === 'ta'
            ? 'வாக்குச்சாவடி முகவரைச் சேமிக்க முடியவில்லை'
            : 'Failed to add booth agent.')
      );
    }
  };

  const getDisplayName = (agent: any) => {
    if (locale === 'ta') {
      return (
        agent?.tamilName ||
        agent?.nameTa ||
        translatePersonNameToTamil(agent?.name) ||
        agent?.name
      );
    }
    return agent?.name;
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="sm:max-w-[580px] w-[95vw] max-h-[90vh] overflow-y-auto !p-6 sm:!p-7 rounded-2xl shadow-2xl border border-primary/20 bg-background space-y-5">
        <DialogHeader className="space-y-3 pb-3 border-b border-primary/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              {showAddForm ? (
                <UserPlus className="w-5 h-5" />
              ) : (
                <Users className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <DialogTitle className="text-lg sm:text-xl font-black text-gray-900 dark:text-white">
                {showAddForm
                  ? locale === 'ta'
                    ? 'புதிய வாக்குச்சாவடி முகவர் சேர்'
                    : 'Add New Booth Agent'
                  : locale === 'ta'
                  ? 'வாக்குச்சாவடி முகவர்கள் நியமனம்'
                  : 'Manage Booth Agents'}
              </DialogTitle>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-primary text-white">
                  #{booth?.boothNo}
                </span>
                <span className="text-xs font-medium text-muted-foreground truncate max-w-[280px]">
                  {booth?.name}
                </span>
              </div>
            </div>
          </div>

          {election && (
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-500/10 dark:bg-amber-950/30 border border-amber-500/20 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Vote className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="font-bold text-amber-950 dark:text-amber-200 truncate">
                  {election.year} - {election.name}
                </span>
              </div>
              {election.isCurrent && (
                <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-[#FFC72C] text-[#8F0A1B] shrink-0 shadow-2xs">
                  Active Election
                </span>
              )}
            </div>
          )}
        </DialogHeader>

        {showAddForm ? (
          <form onSubmit={handleCreateBoothAgent} className="space-y-4 pt-1">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>
                  {locale === 'ta'
                    ? 'முகவர் தேடலுக்குத் திரும்பு'
                    : 'Back to Booth Agents Search'}
                </span>
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="font-medium">{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="ba-name" required>
                  {locale === 'ta' ? 'பெயர் (ஆங்கிலம்)' : 'Name'}
                </Label>
                <Input
                  id="ba-name"
                  placeholder={locale === 'ta' ? 'முழு பெயர்' : 'Enter full name'}
                  value={agentForm.name}
                  onChange={(e) => handleAgentNameChange(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="ba-tamil-name" className="text-xs font-bold flex items-center gap-1.5">
                    <span>{locale === 'ta' ? 'தமிழ் பெயர்' : 'Tamil Name'}</span>
                    {isTranslating ? (
                      <Loader2 className="w-3 h-3 text-primary animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3 text-amber-500" />
                    )}
                  </Label>
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200 border border-amber-200 dark:border-amber-800 font-semibold">
                    TA
                  </span>
                </div>
                <Input
                  id="ba-tamil-name"
                  placeholder="தமிழ் பெயர்"
                  value={agentForm.tamilName}
                  onChange={(e) => handleAgentTamilNameChange(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ba-phone" required>
                {locale === 'ta' ? 'மொபைல் எண்' : 'Mobile No'}
              </Label>
              <Input
                id="ba-phone"
                type="tel"
                placeholder={locale === 'ta' ? '10 இலக்க மொபைல் எண்' : 'e.g. 9876543210'}
                value={agentForm.phone}
                onChange={(e) => setAgentForm((prev) => ({ ...prev, phone: e.target.value }))}
                required
              />
            </div>

            {/* Union / Org Unit Selection before Panchayat & Village */}
            <div className="space-y-1.5">
              <Label htmlFor="ba-union" className="text-xs font-bold">
                {locale === 'ta'
                  ? 'அமைப்பு அலகு (ஒன்றியம் / நகரம்)'
                  : 'Union / Org Unit'}
              </Label>
              <Select
                value={agentForm.unionId || '__NONE__'}
                onValueChange={(val) => {
                  const nextUnionId = !val || val === '__NONE__' ? '' : val;
                  setAgentForm((prev) => ({
                    ...prev,
                    unionId: nextUnionId,
                    panchayat: prev.unionId === nextUnionId ? prev.panchayat : '',
                    panchayatId: prev.unionId === nextUnionId ? prev.panchayatId : '',
                    village: prev.unionId === nextUnionId ? prev.village : '',
                    villageId: prev.unionId === nextUnionId ? prev.villageId : '',
                  }));
                }}
              >
                <SelectTrigger id="ba-union" className="w-full h-9 text-sm">
                  <SelectValue
                    placeholder={
                      locale === 'ta'
                        ? 'அமைப்பு அலகைத் தேர்ந்தெடுக்கவும்'
                        : 'Select Union / Org Unit'
                    }
                  >
                    {agentForm.unionId && agentForm.unionId !== '__NONE__'
                      ? getOrgUnitName(
                          unions?.find(
                            (u: any) => String(u.id || u._id) === agentForm.unionId
                          ),
                          locale
                        )
                      : locale === 'ta'
                      ? 'அனைத்து / தேர்ந்தெடுக்கப்படவில்லை'
                      : 'All / None selected'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__NONE__">
                    {locale === 'ta'
                      ? 'அனைத்து / தேர்ந்தெடுக்கப்படவில்லை'
                      : 'All / None selected'}
                  </SelectItem>
                  {unions?.map((u: any) => (
                    <SelectItem key={u.id || u._id} value={String(u.id || u._id)}>
                      {getOrgUnitName(u, locale)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"> */}
              {/* Panchayat Combobox */}
              <div className="space-y-1.5 flex flex-col">
                <Label className="text-xs font-bold">
                  {locale === 'ta' ? 'ஊராட்சி' : 'Panchayat'}
                </Label>
                <Popover open={isPanchayatOpen} onOpenChange={setIsPanchayatOpen}>
                  <PopoverTrigger className="flex h-9 w-full items-center justify-between rounded-lg border border-input bg-zinc-50/75 px-3 py-1.5 text-base sm:text-sm font-medium shadow-[0_1px_2px_0_rgb(0_0_0/0.03)] transition-[color,background-color,border-color,box-shadow] hover:border-zinc-400 focus-visible:border-primary focus-visible:bg-background focus-visible:ring-3 focus-visible:ring-primary/15 dark:bg-zinc-900/50 dark:hover:border-zinc-600 outline-none">
                    <span
                      className={
                        agentForm.panchayat
                          ? 'text-foreground font-medium truncate'
                          : 'font-normal text-muted-foreground/75 truncate'
                      }
                    >
                      {agentForm.panchayat
                        ? locale === 'ta'
                          ? availablePanchayats.find(
                              (p) =>
                                p.id === agentForm.panchayatId ||
                                p.name.toLowerCase() === agentForm.panchayat.toLowerCase()
                            )?.nameTa || agentForm.panchayat
                          : agentForm.panchayat
                        : locale === 'ta'
                        ? 'ஊராட்சியைத் தேர்ந்தெடுக்கவும்'
                        : 'Select or enter panchayat'}
                    </span>
                    <div className="flex items-center gap-1 shrink-0 ml-1">
                      {agentForm.panchayat && (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            setAgentForm((prev) => ({
                              ...prev,
                              panchayat: '',
                              panchayatId: '',
                              village: '',
                              villageId: '',
                            }));
                          }}
                          className="p-0.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </span>
                      )}
                      <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
                    </div>
                  </PopoverTrigger>
                  <PopoverContent className="w-[280px] p-0" align="start">
                    <Command>
                      <CommandInput
                        placeholder={
                          locale === 'ta' ? 'ஊராட்சியைத் தேடு...' : 'Search or type panchayat...'
                        }
                        value={panchayatSearch}
                        onValueChange={setPanchayatSearch}
                      />
                      <CommandList className="max-h-52">
                        <CommandEmpty>
                          <div className="p-2 text-center text-xs">
                            {panchayatSearch ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="w-full text-xs"
                                onClick={() => {
                                  setAgentForm((prev) => ({
                                    ...prev,
                                    panchayat: panchayatSearch.trim(),
                                    panchayatId: '',
                                  }));
                                  setIsPanchayatOpen(false);
                                  setPanchayatSearch('');
                                }}
                              >
                                Use &ldquo;{panchayatSearch}&rdquo;
                              </Button>
                            ) : (
                              <span className="text-muted-foreground">
                                Type to enter a panchayat.
                              </span>
                            )}
                          </div>
                        </CommandEmpty>
                        <CommandGroup>
                          {panchayatSearch &&
                            !availablePanchayats.some(
                              (p) =>
                                p.name.toLowerCase() === panchayatSearch.trim().toLowerCase()
                            ) && (
                              <CommandItem
                                value={`custom-${panchayatSearch}`}
                                onSelect={() => {
                                  setAgentForm((prev) => ({
                                    ...prev,
                                    panchayat: panchayatSearch.trim(),
                                    panchayatId: '',
                                  }));
                                  setIsPanchayatOpen(false);
                                  setPanchayatSearch('');
                                }}
                                className="text-primary font-medium"
                              >
                                + Use &ldquo;{panchayatSearch}&rdquo;
                              </CommandItem>
                            )}
                          {availablePanchayats.map((p) => {
                            const isSelected =
                              agentForm.panchayatId === p.id ||
                              agentForm.panchayat?.toLowerCase() === p.name.toLowerCase();
                            return (
                              <CommandItem
                                key={p.id}
                                value={`${p.name} ${p.nameTa || ''}`}
                                onSelect={() => {
                                  setAgentForm((prev) => ({
                                    ...prev,
                                    unionId: prev.unionId || p.unionId || '',
                                    panchayat: p.name,
                                    panchayatId: p.id,
                                    village: prev.panchayatId === p.id ? prev.village : '',
                                    villageId: prev.panchayatId === p.id ? prev.villageId : '',
                                  }));
                                  setIsPanchayatOpen(false);
                                  setPanchayatSearch('');
                                }}
                              >
                                <Check
                                  className={cn(
                                    'mr-2 h-4 w-4 shrink-0',
                                    isSelected ? 'opacity-100' : 'opacity-0'
                                  )}
                                />
                                <span className="truncate">{p.name}</span>
                                {p.nameTa && (
                                  <span className="ml-1.5 text-xs text-muted-foreground truncate">
                                    ({p.nameTa})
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
              </div>

              {/* Village Combobox */}
              <div className="space-y-1.5 flex flex-col">
                <Label className="text-xs font-bold">
                  {locale === 'ta' ? 'கிராமம்' : 'Village'}
                </Label>
                <Popover open={isVillageOpen} onOpenChange={setIsVillageOpen}>
                  <PopoverTrigger className="flex h-9 w-full items-center justify-between rounded-lg border border-input bg-zinc-50/75 px-3 py-1.5 text-base sm:text-sm font-medium shadow-[0_1px_2px_0_rgb(0_0_0/0.03)] transition-[color,background-color,border-color,box-shadow] hover:border-zinc-400 focus-visible:border-primary focus-visible:bg-background focus-visible:ring-3 focus-visible:ring-primary/15 dark:bg-zinc-900/50 dark:hover:border-zinc-600 outline-none">
                    <span
                      className={
                        agentForm.village
                          ? 'text-foreground font-medium truncate'
                          : 'font-normal text-muted-foreground/75 truncate'
                      }
                    >
                      {agentForm.village
                        ? locale === 'ta'
                          ? availableVillages.find(
                              (v) =>
                                v.id === agentForm.villageId ||
                                v.name.toLowerCase() === agentForm.village.toLowerCase()
                            )?.nameTa || agentForm.village
                          : agentForm.village
                        : locale === 'ta'
                        ? 'கிராமத்தைத் தேர்ந்தெடுக்கவும்'
                        : 'Select or enter village'}
                    </span>
                    <div className="flex items-center gap-1 shrink-0 ml-1">
                      {agentForm.village && (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            setAgentForm((prev) => ({
                              ...prev,
                              village: '',
                              villageId: '',
                            }));
                          }}
                          className="p-0.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </span>
                      )}
                      <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
                    </div>
                  </PopoverTrigger>
                  <PopoverContent className="w-[280px] p-0" align="start">
                    <Command>
                      <CommandInput
                        placeholder={
                          locale === 'ta' ? 'கிராமத்தைத் தேடு...' : 'Search or type village...'
                        }
                        value={villageSearch}
                        onValueChange={setVillageSearch}
                      />
                      <CommandList className="max-h-52">
                        <CommandEmpty>
                          <div className="p-2 text-center text-xs">
                            {villageSearch ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="w-full text-xs"
                                onClick={() => {
                                  setAgentForm((prev) => ({
                                    ...prev,
                                    village: villageSearch.trim(),
                                    villageId: '',
                                  }));
                                  setIsVillageOpen(false);
                                  setVillageSearch('');
                                }}
                              >
                                Use &ldquo;{villageSearch}&rdquo;
                              </Button>
                            ) : (
                              <span className="text-muted-foreground">
                                Type to enter a village.
                              </span>
                            )}
                          </div>
                        </CommandEmpty>
                        <CommandGroup>
                          {villageSearch &&
                            !availableVillages.some(
                              (v) =>
                                v.name.toLowerCase() === villageSearch.trim().toLowerCase()
                            ) && (
                              <CommandItem
                                value={`custom-${villageSearch}`}
                                onSelect={() => {
                                  setAgentForm((prev) => ({
                                    ...prev,
                                    village: villageSearch.trim(),
                                    villageId: '',
                                  }));
                                  setIsVillageOpen(false);
                                  setVillageSearch('');
                                }}
                                className="text-primary font-medium"
                              >
                                + Use &ldquo;{villageSearch}&rdquo;
                              </CommandItem>
                            )}
                          {availableVillages.map((v) => {
                            const isSelected =
                              (v.id && agentForm.villageId === v.id) ||
                              agentForm.village?.toLowerCase() === v.name.toLowerCase();
                            return (
                              <CommandItem
                                key={v.id || v.name}
                                value={`${v.name} ${v.nameTa || ''}`}
                                onSelect={() => {
                                  setAgentForm((prev) => ({
                                    ...prev,
                                    village: v.name,
                                    villageId: v.id || '',
                                  }));
                                  setIsVillageOpen(false);
                                  setVillageSearch('');
                                }}
                              >
                                <Check
                                  className={cn(
                                    'mr-2 h-4 w-4 shrink-0',
                                    isSelected ? 'opacity-100' : 'opacity-0'
                                  )}
                                />
                                <span className="truncate">{v.name}</span>
                                {v.nameTa && (
                                  <span className="ml-1.5 text-xs text-muted-foreground truncate">
                                    ({v.nameTa})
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
              </div>
            {/* </div> */}

            <DialogFooter className="pt-4 border-t border-primary/10 gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAddForm(false)}
                className="h-10 px-5 text-xs font-semibold rounded-xl cursor-pointer"
              >
                {tCommon('cancel')}
              </Button>
              <Button
                type="submit"
                disabled={createBoothAgent.isPending}
                className="bg-primary hover:bg-primary/90 text-white font-bold h-10 px-6 text-xs rounded-xl shadow-sm cursor-pointer"
              >
                {createBoothAgent.isPending
                  ? locale === 'ta'
                    ? 'சேமிக்கிறது...'
                    : 'Adding...'
                  : locale === 'ta'
                  ? 'முகவரைச் சேர்த்துத் தேர்ந்தெடு'
                  : 'Add & Select Booth Agent'}
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <form onSubmit={onSave} className="space-y-5 pt-1">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Label className="text-xs font-bold text-gray-800 dark:text-zinc-200 uppercase tracking-wider">
                  {t('boothAgents')}
                </Label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openAddAgentForm()}
                    className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors cursor-pointer"
                  >
                    <UserPlus className="w-3 h-3" />
                    <span>
                      {locale === 'ta' ? 'புதிய முகவர் சேர்' : 'Add Booth Agent'}
                    </span>
                  </button>
                  {selectedCadres.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onSelectedCadresChange([])}
                      className="text-[11px] font-bold text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors flex items-center gap-1 cursor-pointer hover:underline"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>{locale === 'ta' ? 'அனைத்தையும் நீக்கு' : 'Clear All'}</span>
                    </button>
                  )}
                  <span className="text-xs font-bold font-mono px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                    {selectedCadres.length} selected
                  </span>
                </div>
              </div>

              <MultiAutocomplete
                value={selectedCadres}
                onChange={(val) => onSelectedCadresChange(val)}
                fetchOptions={async (search) => {
                  const [cadresRes, boothAgentsRes] = await Promise.all([
                    cadreApi.getAll({ search, limit: '20' }, locale).catch(() => []),
                    boothAgentApi.getAll({ search, limit: '20' }).catch(() => []),
                  ]);
                  const normalizedCadres = (cadresRes || []).map((c: any) => ({
                    ...c,
                    agentType: 'CADRE' as const,
                    cadreId: c.id,
                  }));
                  const normalizedBoothAgents = (boothAgentsRes || []).map((ba: any) => ({
                    ...ba,
                    agentType: 'BOOTH_AGENT' as const,
                    boothAgentId: ba.id,
                  }));
                  return [...normalizedCadres, ...normalizedBoothAgents];
                }}
                getOptionLabel={(option) => getDisplayName(option)}
                getOptionValue={(option) => getAgentKey(option)}
                minChars={2}
                placeholder={
                  locale === 'ta'
                    ? 'பெயர், மொபைல் அல்லது வாக்காளர் அட்டை எண் மூலம் தேடவும்...'
                    : 'Search by name, mobile, or voter ID...'
                }
                renderEmpty={(searchTerm, closeDropdown) => (
                  <div className="p-4 text-center space-y-2.5">
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      {locale === 'ta'
                        ? `"${searchTerm}" என்பதற்கான நிர்வாகிகள் அல்லது முகவர்கள் கிடைக்கவில்லை.`
                        : `No cadres or booth agents found for "${searchTerm}".`}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        closeDropdown();
                        openAddAgentForm(searchTerm);
                      }}
                      className="bg-primary hover:bg-primary/90 text-white font-bold text-xs rounded-lg gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>
                        {locale === 'ta'
                          ? 'புதிய வாக்குச்சாவடி முகவராகச் சேர்'
                          : 'Add as New Booth Agent'}
                      </span>
                    </Button>
                  </div>
                )}
                renderFooter={(searchTerm, closeDropdown) => (
                  <div className="border-t border-border mt-1 pt-1 px-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        closeDropdown();
                        openAddAgentForm(searchTerm);
                      }}
                      className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>
                        {locale === 'ta'
                          ? 'பட்டியலில் இல்லையா? புதிய வாக்குச்சாவடி முகவர் சேர்'
                          : 'Not in list? Add New Booth Agent'}
                      </span>
                    </button>
                  </div>
                )}
                renderOption={(agent: any) => {
                  const isBoothAgent = agent.agentType === 'BOOTH_AGENT';
                  const aName = getDisplayName(agent);
                  const secondaryName =
                    locale === 'ta'
                      ? agent.name && aName !== agent.name
                        ? agent.name
                        : null
                      : agent.tamilName || null;

                  if (isBoothAgent) {
                    const uLabel = agent.union ? getOrgUnitName(agent.union, locale) : null;
                    const pLabel =
                      locale === 'ta' && agent.panchayatRel?.nameTa
                        ? agent.panchayatRel.nameTa
                        : agent.panchayatRel?.name || agent.panchayat;
                    const vLabel =
                      locale === 'ta' && agent.villageRel?.nameTa
                        ? agent.villageRel.nameTa
                        : agent.villageRel?.name || agent.village;

                    return (
                      <div className="flex items-center gap-3 py-1.5 min-w-0 w-full">
                        <div className="w-8 h-8 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold text-xs flex items-center justify-center shrink-0">
                          {agent.name?.charAt(0)?.toUpperCase() || 'B'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-xs sm:text-sm text-foreground truncate">
                              {aName}
                            </span>
                            {secondaryName && (
                              <span className="text-[11px] text-muted-foreground font-normal">
                                ({secondaryName})
                              </span>
                            )}
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800 uppercase">
                              {locale === 'ta' ? 'வாக்குச்சாவடி முகவர்' : 'Booth Agent'}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-[11px] text-muted-foreground flex-wrap">
                            <span className="inline-flex items-center gap-1 font-mono">
                              <Phone className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span>{agent.phone || (locale === 'ta' ? 'மொபைல் இல்லை' : 'No mobile')}</span>
                            </span>
                            {uLabel && (
                              <span className="inline-flex items-center gap-1">
                                <Store className="w-3 h-3 text-purple-600 dark:text-purple-400 shrink-0" />
                                <span>{uLabel}</span>
                              </span>
                            )}
                            {pLabel && (
                              <span className="inline-flex items-center gap-1">
                                <Landmark className="w-3 h-3 text-indigo-600 dark:text-indigo-400 shrink-0" />
                                <span>{pLabel}</span>
                              </span>
                            )}
                            {vLabel && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                                <span>{vLabel}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  }

                  const voterIdDisplay =
                    agent.voterId ||
                    (!agent.memberId?.startsWith('TVK-') ? agent.memberId : null);
                  const orgUnit = getCadreOrgUnitDisplay(agent, locale);
                  const OrgIcon =
                    orgUnit.level === 'DISTRICT' || orgUnit.level === 'GROUP'
                      ? Landmark
                      : orgUnit.level === 'UNION'
                      ? Store
                      : Building2;
                  const iconColor =
                    orgUnit.level === 'DISTRICT' || orgUnit.level === 'GROUP'
                      ? 'text-purple-600 dark:text-purple-400'
                      : orgUnit.level === 'UNION'
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : 'text-amber-600 dark:text-amber-400';

                  return (
                    <div className="flex items-center gap-3 py-1.5 min-w-0 w-full">
                      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                        {agent.name?.charAt(0)?.toUpperCase() || 'A'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-xs sm:text-sm text-foreground truncate">
                            {aName}
                          </span>
                          {agent.name && aName !== agent.name && (
                            <span className="text-[11px] text-muted-foreground font-normal">
                              ({agent.name})
                            </span>
                          )}
                          {agent.level && (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-muted text-muted-foreground uppercase">
                              {agent.level}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-[11px] text-muted-foreground flex-wrap">
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Phone className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>{agent.phone || (locale === 'ta' ? 'மொபைல் இல்லை' : 'No mobile')}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono">
                            <CreditCard className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                            <span>
                              {voterIdDisplay ? (
                                <span>{locale === 'ta' ? 'வாக்காளர் எண்: ' : 'Voter ID: '}{voterIdDisplay}</span>
                              ) : (
                                <span className="italic opacity-70">{locale === 'ta' ? 'வாக்காளர் எண் இல்லை' : 'No voter ID'}</span>
                              )}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <OrgIcon className={`w-3 h-3 ${iconColor} shrink-0`} />
                            <span>
                              {orgUnit.name ? (
                                <span>{orgUnit.typeLabel}: {orgUnit.name}</span>
                              ) : (
                                <span className="italic opacity-70">
                                  {locale === 'ta'
                                    ? `${orgUnit.typeLabel} இல்லை`
                                    : `No ${orgUnit.typeLabel}`}
                                </span>
                              )}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <p className="text-xs text-muted-foreground leading-relaxed">
                {locale === 'ta'
                  ? 'இத்தேர்தலுக்கு நியமிக்கப்பட வேண்டிய நிர்வாகிகள் அல்லது வாக்குச்சாவடி முகவர்களை மேலே தேடித் தேர்ந்தெடுக்கவும். பட்டியலில் இல்லையெனில் புதிய முகவராகச் சேர்க்கலாம்.'
                  : 'Search and select TVK cadres or booth agents above to assign them to this booth. If not found, click Add Booth Agent to create and assign one.'}
              </p>
            </div>

            {/* Show chips/list of selected agents with phone & BLA upload & remove button */}
            {selectedCadres.length > 0 && (
              <div className="space-y-2 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-primary/10">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                    {locale === 'ta' ? 'நியமிக்கப்பட்ட முகவர்கள் பட்டியல்' : 'Assigned Agents List'}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectedCadresChange([])}
                    className="text-[11px] font-bold text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors flex items-center gap-1 cursor-pointer hover:underline"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{locale === 'ta' ? 'அனைத்தையும் நீக்கு' : 'Clear All'}</span>
                  </button>
                </div>
                <div className="divide-y divide-gray-100 dark:divide-zinc-800 max-h-56 overflow-y-auto pr-1">
                  {selectedCadres.map((agent: any, idx: number) => {
                    const agentKey = getAgentKey(agent);
                    const isBoothAgent =
                      agent.agentType === 'BOOTH_AGENT' ||
                      Boolean(agent.boothAgentId && !agent.cadreId);
                    const cName = getDisplayName(agent);
                    const isUploading = uploadingAgentKey === agentKey;
                    const uLabel = agent.union ? getOrgUnitName(agent.union, locale) : null;
                    const pLabel =
                      locale === 'ta' && agent.panchayatRel?.nameTa
                        ? agent.panchayatRel.nameTa
                        : agent.panchayatRel?.name || agent.panchayat;
                    const vLabel =
                      locale === 'ta' && agent.villageRel?.nameTa
                        ? agent.villageRel.nameTa
                        : agent.villageRel?.name || agent.village;

                    return (
                      <div
                        key={agentKey || idx}
                        className="py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div
                            className={cn(
                              'w-7 h-7 rounded-full font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs',
                              isBoothAgent
                                ? 'bg-amber-600 text-white'
                                : 'bg-primary text-white'
                            )}
                          >
                            {agent.name?.charAt(0) || 'A'}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="text-xs font-bold text-gray-900 dark:text-white truncate">
                                {cName}
                              </p>
                              {isBoothAgent && (
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                  {locale === 'ta' ? 'முகவர்' : 'Booth Agent'}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2.5 text-[11px] font-mono text-muted-foreground flex-wrap">
                              {agent.phone && (
                                <span className="inline-flex items-center gap-1">
                                  <Phone className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" />
                                  <span>{agent.phone}</span>
                                </span>
                              )}
                              {isBoothAgent ? (
                                <>
                                  {(uLabel || pLabel || vLabel) && (
                                    <span className="inline-flex items-center gap-1 font-sans">
                                      <MapPin className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400" />
                                      <span>{[vLabel, pLabel, uLabel].filter(Boolean).join(', ')}</span>
                                    </span>
                                  )}
                                </>
                              ) : (
                                <>
                                  {(agent.voterId || (!agent.memberId?.startsWith('TVK-') ? agent.memberId : null)) && (
                                    <span className="inline-flex items-center gap-1">
                                      <CreditCard className="w-2.5 h-2.5 text-blue-600 dark:text-blue-400" />
                                      <span>{agent.voterId || agent.memberId}</span>
                                    </span>
                                  )}
                                  {(() => {
                                    const orgUnit = getCadreOrgUnitDisplay(agent, locale);
                                    if (!orgUnit.name) return null;
                                    const OrgIcon =
                                      orgUnit.level === 'DISTRICT' || orgUnit.level === 'GROUP'
                                        ? Landmark
                                        : orgUnit.level === 'UNION'
                                        ? Store
                                        : Building2;
                                    const iconColor =
                                      orgUnit.level === 'DISTRICT' || orgUnit.level === 'GROUP'
                                        ? 'text-purple-600 dark:text-purple-400'
                                        : orgUnit.level === 'UNION'
                                        ? 'text-indigo-600 dark:text-indigo-400'
                                        : 'text-amber-600 dark:text-amber-400';
                                    return (
                                      <span className="inline-flex items-center gap-1 font-sans">
                                        <OrgIcon className={`w-2.5 h-2.5 ${iconColor}`} />
                                        <span>{orgUnit.typeLabel}: {orgUnit.name}</span>
                                      </span>
                                    );
                                  })()}
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* BLA Form Upload / Preview Controls */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          {agent.blaFormUrl ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onPreviewImage(agent.blaFormUrl)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[11px] font-bold hover:bg-blue-100 transition-colors cursor-pointer"
                                title="View BLA Form"
                              >
                                <FileText className="w-3 h-3 text-blue-600" />
                                <span>BLA Form</span>
                                <Eye className="w-2.5 h-2.5 opacity-70" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onSelectedCadresChange(
                                    selectedCadres.map((c) =>
                                      getAgentKey(c) === agentKey
                                        ? { ...c, blaFormUrl: null }
                                        : c
                                    )
                                  )
                                }
                                className="text-muted-foreground hover:text-destructive p-1 rounded hover:bg-destructive/10 cursor-pointer"
                                title="Remove attached form"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <label className="cursor-pointer inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border border-dashed border-primary/30 text-primary hover:bg-primary/5 transition-colors">
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                disabled={isUploading}
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  try {
                                    setUploadingAgentKey(agentKey);
                                    const res = await uploadApi.uploadFile(file);
                                    onSelectedCadresChange(
                                      selectedCadres.map((c) =>
                                        getAgentKey(c) === agentKey
                                          ? { ...c, blaFormUrl: res.url }
                                          : c
                                      )
                                    );
                                  } catch (err: any) {
                                    alert(err.message || 'Failed to upload BLA form image');
                                  } finally {
                                    setUploadingAgentKey(null);
                                  }
                                }}
                              />
                              {isUploading ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Paperclip className="w-3 h-3" />
                              )}
                              <span>{isUploading ? t('uploadingForm') : t('attachBlaForm')}</span>
                            </label>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              onSelectedCadresChange(
                                selectedCadres.filter((c) => getAgentKey(c) !== agentKey)
                              )
                            }
                            className="p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors cursor-pointer"
                            title="Remove Agent"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <DialogFooter className="pt-4 border-t border-primary/10 gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="h-10 px-5 text-xs font-semibold rounded-xl cursor-pointer"
              >
                {tCommon('cancel')}
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="bg-primary hover:bg-primary/90 text-white font-bold h-10 px-6 text-xs rounded-xl shadow-sm cursor-pointer"
              >
                {isPending
                  ? locale === 'ta'
                    ? 'சேமிக்கிறது...'
                    : 'Saving...'
                  : locale === 'ta'
                  ? 'சேமி'
                  : 'Save'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
