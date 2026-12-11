'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { VoiceInput } from '@/components/ui/voice-input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
import { VillageMultiSelect } from '@/components/shared/village-multi-select';
import { useUpdateKilai } from '@/hooks/use-kilais';
import { useUnions } from '@/hooks/use-unions';
import { usePanchayats } from '@/hooks/use-panchayats';
import { useBooths } from '@/hooks/use-booths';
import { getOrgUnitName } from '@/lib/org-unit-translations';
import { translateAreaToEnglish, translateAreaToTamil } from '@/lib/area-translations';
import { i18nApi } from '@/services/api/i18n';
import { CreateKilaiDto } from '@/services/api/kilais';
import { Check, ChevronsUpDown, Loader2, Sparkles, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface KilaiEditDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  kilai: any;
  locale: string;
  lockUnion?: boolean;
  onSuccess?: () => void;
}

export function KilaiEditDialog({
  isOpen,
  onOpenChange,
  kilai,
  locale,
  lockUnion = false,
  onSuccess,
}: KilaiEditDialogProps) {
  const isTa = locale === 'ta';
  const updateMutation = useUpdateKilai();
  const { data: unions } = useUnions();
  const { data: booths } = useBooths();

  const [isPanchayatOpen, setIsPanchayatOpen] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const translationTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [formData, setFormData] = useState<CreateKilaiDto>({
    name: '',
    tamilName: '',
    secretaryName: '',
    panchayat: '',
    panchayatId: '',
    description: '',
    unionId: '',
    villages: [],
    villageIds: [],
    address: '',
    pincode: '',
    phone: '',
    email: '',
    status: 'ACTIVE',
    linkedBooths: [],
  });

  useEffect(() => {
    if (!kilai || !isOpen) return;
    const taName =
      kilai.nameTa ||
      kilai.tamilName ||
      (kilai.translations as any)?.ta?.name ||
      translateAreaToTamil(kilai.name);
    const enName =
      kilai.nameEn ||
      kilai.englishName ||
      (kilai.translations as any)?.en?.name ||
      (/[\u0B80-\u0BFF]/.test(kilai.name || '')
        ? translateAreaToEnglish(kilai.name)
        : kilai.name);

    setFormData({
      name: enName || '',
      tamilName: taName || '',
      secretaryName: kilai.secretaryName || '',
      panchayat: kilai.panchayat || '',
      panchayatId: kilai.panchayatId || '',
      description: kilai.description || '',
      unionId: kilai.unionId ? String(kilai.unionId) : '',
      villages: Array.from(
        new Set([
          ...(kilai.villages || []),
          ...(kilai.villagesRel ? kilai.villagesRel.map((v: any) => v.name) : []),
        ]),
      ),
      villageIds: kilai.villagesRel
        ? kilai.villagesRel.map((v: any) => v.id)
        : kilai.villageIds || [],
      address: kilai.address || '',
      pincode: kilai.pincode || '',
      phone: kilai.phone || '',
      email: kilai.email || '',
      status: kilai.status || 'ACTIVE',
      linkedBooths: kilai.booths
        ? kilai.booths.map((b: any) => String(b.id || b._id))
        : [],
    });
  }, [kilai, isOpen]);

  const { data: unionPanchayats } = usePanchayats(formData.unionId || undefined);

  const handleNameChange = (val: string) => {
    const isTaText = /[\u0B80-\u0BFF]/.test(val);
    if (isTaText) {
      const localEn = translateAreaToEnglish(val);
      const hasLocalMatch = localEn && localEn !== val;
      setFormData((prev) => ({
        ...prev,
        name: hasLocalMatch ? localEn : prev.name,
        tamilName: val,
      }));
      if (!hasLocalMatch && val.trim().length >= 2) {
        if (translationTimerRef.current) clearTimeout(translationTimerRef.current);
        setIsTranslating(true);
        translationTimerRef.current = setTimeout(async () => {
          const cloudEn = await i18nApi.transliterate(val, 'en', 'ta');
          if (cloudEn) setFormData((prev) => ({ ...prev, name: cloudEn }));
          setIsTranslating(false);
        }, 350);
      }
    } else {
      const localTa = translateAreaToTamil(val);
      const hasLocalMatch = localTa && localTa !== val;
      setFormData((prev) => ({
        ...prev,
        name: val,
        tamilName: hasLocalMatch ? localTa : prev.tamilName || '',
      }));
      if (!hasLocalMatch && val.trim().length >= 3) {
        if (translationTimerRef.current) clearTimeout(translationTimerRef.current);
        setIsTranslating(true);
        translationTimerRef.current = setTimeout(async () => {
          const cloudTa = await i18nApi.transliterate(val, 'ta', 'en');
          if (cloudTa) setFormData((prev) => ({ ...prev, tamilName: cloudTa }));
          setIsTranslating(false);
        }, 350);
      }
    }
  };

  const handleTamilNameChange = (val: string) => {
    const isTaText = /[\u0B80-\u0BFF]/.test(val);
    const localEn = isTaText ? translateAreaToEnglish(val) : '';
    const hasLocalMatch = localEn && localEn !== val;

    setFormData((prev) => {
      const isEnglishDefault =
        !prev.name ||
        prev.name === translateAreaToEnglish(prev.tamilName || '') ||
        /[\u0B80-\u0BFF]/.test(prev.name);
      return {
        ...prev,
        name: hasLocalMatch && isEnglishDefault ? localEn : prev.name,
        tamilName: val,
      };
    });

    if (isTaText && !hasLocalMatch && val.trim().length >= 2) {
      if (translationTimerRef.current) clearTimeout(translationTimerRef.current);
      setIsTranslating(true);
      translationTimerRef.current = setTimeout(async () => {
        const cloudEn = await i18nApi.transliterate(val, 'en', 'ta');
        if (cloudEn) {
          setFormData((prev) => ({
            ...prev,
            name: !prev.name || /[\u0B80-\u0BFF]/.test(prev.name) ? cloudEn : prev.name,
          }));
        }
        setIsTranslating(false);
      }, 350);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!kilai?.id) return;

    const enName = /[\u0B80-\u0BFF]/.test(formData.name)
      ? translateAreaToEnglish(formData.name) || formData.name
      : formData.name;
    const taName =
      formData.tamilName?.trim() ||
      translateAreaToTamil(enName) ||
      formData.name;

    const payload: any = {
      ...formData,
      name: enName,
      tamilName: taName,
      nameTa: taName,
      translations: {
        ...(kilai.translations || {}),
        en: { ...(kilai.translations?.en || {}), name: enName },
        ta: { ...(kilai.translations?.ta || {}), name: taName },
      },
    };

    if (lockUnion) {
      delete payload.unionId;
    }
    if (!payload.email?.trim()) {
      delete payload.email;
    }

    updateMutation.mutate(
      { id: kilai.id, data: payload },
      {
        onSuccess: () => {
          onOpenChange(false);
          onSuccess?.();
        },
      },
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isTa ? 'கிளை விவரங்களைத் திருத்து' : 'Edit Kilai Details'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="edit-kilai-name" required>
                {isTa ? 'கிளையின் பெயர் (ஆங்கிலம்)' : 'Kilai Name (English)'}
              </Label>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-semibold shrink-0">
                EN
              </span>
            </div>
            <VoiceInput
              id="edit-kilai-name"
              value={formData.name}
              onValueChange={handleNameChange}
              speechLang="en-IN"
              enableSpeech={isOpen}
              micLabel={isTa ? 'ஆங்கில கிளை பெயரை பேசவும்' : 'Dictate English kilai name'}
              required
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="edit-kilai-tamil-name" className="flex items-center gap-1.5">
                <span>{isTa ? 'கிளையின் பெயர் (தமிழ்)' : 'Kilai Name (Tamil)'}</span>
                <Sparkles className="w-3 h-3 text-amber-500" />
              </Label>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200 border border-amber-200 dark:border-amber-800 font-semibold shrink-0">
                TA
              </span>
            </div>
            <VoiceInput
              id="edit-kilai-tamil-name"
              value={formData.tamilName || ''}
              onValueChange={handleTamilNameChange}
              speechLang="ta-IN"
              enableSpeech={isOpen}
              micLabel={isTa ? 'தமிழ் கிளை பெயரை பேசவும்' : 'Dictate Tamil kilai name'}
            />
            {isTranslating && (
              <p className="text-[11px] text-primary flex items-center gap-1.5">
                <Loader2 className="w-3 h-3 animate-spin" />
                {isTa ? 'மொழிபெயர்க்கிறது...' : 'Translating...'}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="edit-kilai-sec">{isTa ? 'செயலாளர் பெயர்' : 'Secretary Name'}</Label>
              <Input
                id="edit-kilai-sec"
                value={formData.secretaryName || ''}
                onChange={(e) => setFormData({ ...formData, secretaryName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-kilai-phone">{isTa ? 'தொலைபேசி எண்' : 'Phone Number'}</Label>
              <Input
                id="edit-kilai-phone"
                value={formData.phone || ''}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="edit-kilai-email">{isTa ? 'மின்னஞ்சல்' : 'Email'}</Label>
              <Input
                id="edit-kilai-email"
                type="email"
                value={formData.email || ''}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-kilai-pincode">{isTa ? 'அஞ்சல் குறியீடு' : 'Pincode'}</Label>
              <Input
                id="edit-kilai-pincode"
                value={formData.pincode || ''}
                onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-kilai-address">{isTa ? 'முகவரி' : 'Address'}</Label>
            <Input
              id="edit-kilai-address"
              value={formData.address || ''}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-kilai-desc">{isTa ? 'விளக்கம்' : 'Description'}</Label>
            <Textarea
              id="edit-kilai-desc"
              rows={2}
              value={formData.description || ''}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          {/* Union Selection */}
          <div className="space-y-2">
            <Label required>{isTa ? 'ஒன்றியம்' : 'Union'}</Label>
            <Select
              value={formData.unionId}
              disabled={lockUnion}
              onValueChange={(val) =>
                setFormData({
                  ...formData,
                  unionId: val || '',
                  panchayatId: '',
                  panchayat: '',
                  villageIds: [],
                  villages: [],
                })
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue>
                  {(() => {
                    const matched = unions?.find(
                      (u: any) => String(u.id || u._id) === formData.unionId,
                    );
                    return matched ? getOrgUnitName(matched, locale) : 'Select Union';
                  })()}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {unions?.map((u: any) => (
                  <SelectItem key={u.id || u._id} value={String(u.id || u._id)}>
                    {getOrgUnitName(u, locale)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Panchayat / Ward Selection */}
          <div className="space-y-2 flex flex-col">
            <Label>{isTa ? 'ஊராட்சி / வார்டு' : 'Panchayat / Ward'}</Label>
            <Popover open={isPanchayatOpen} onOpenChange={setIsPanchayatOpen}>
              <PopoverTrigger className="flex h-9 w-full items-center justify-between rounded-lg border border-input bg-zinc-50/75 px-3 py-1.5 text-base sm:text-sm font-medium shadow-[0_1px_2px_0_rgb(0_0_0/0.03)] transition-[color,background-color,border-color,box-shadow] hover:border-zinc-400 focus-visible:border-primary focus-visible:bg-background focus-visible:ring-3 focus-visible:ring-primary/15 dark:bg-zinc-900/50 dark:hover:border-zinc-600 outline-none">
                <span className={formData.panchayatId || formData.panchayat ? 'text-foreground font-medium truncate' : 'font-normal text-muted-foreground/75 truncate'}>
                  {(() => {
                    const matched = unionPanchayats?.find(
                      (p) =>
                        p.id === formData.panchayatId ||
                        p.name.toLowerCase() === (formData.panchayat || '').toLowerCase(),
                    );
                    if (matched) {
                      return isTa && matched.nameTa
                        ? `${matched.nameTa} (${matched.name})`
                        : matched.name;
                    }
                    return formData.panchayat || (isTa ? 'ஊராட்சியைத் தேர்ந்தெடுக்கவும்' : 'Select Panchayat / Ward');
                  })()}
                </span>
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </PopoverTrigger>
              <PopoverContent className="w-[300px] sm:w-[375px] p-0" align="start">
                <Command>
                  <CommandInput placeholder={isTa ? 'ஊராட்சியைத் தேடவும்...' : 'Search panchayat...'} />
                  <CommandList>
                    <CommandEmpty>{isTa ? 'ஊராட்சி கிடைக்கவில்லை' : 'No panchayat found'}</CommandEmpty>
                    <CommandGroup>
                      {unionPanchayats?.map((p: any) => {
                        const isSelected = formData.panchayatId === p.id || formData.panchayat === p.name;
                        return (
                          <CommandItem
                            key={p.id}
                            value={`${p.name} ${p.nameTa || ''}`}
                            onSelect={() => {
                              setFormData({
                                ...formData,
                                panchayatId: p.id,
                                panchayat: p.name,
                                villageIds: [],
                                villages: [],
                              });
                              setIsPanchayatOpen(false);
                            }}
                          >
                            <Check className={cn('mr-2 h-4 w-4', isSelected ? 'opacity-100' : 'opacity-0')} />
                            {isTa && p.nameTa ? `${p.nameTa} (${p.name})` : p.name}
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          {/* Villages */}
          <div className="space-y-2 flex flex-col">
            <Label>{isTa ? 'கிராமங்கள் / குடியிருப்புகள்' : 'Villages / Hamlets'}</Label>
            <VillageMultiSelect
              panchayatId={formData.panchayatId}
              value={formData.villages || []}
              onChange={(newNames, newIds) => {
                setFormData((prev) => ({
                  ...prev,
                  villages: newNames,
                  villageIds: newIds,
                }));
              }}
              disabled={!formData.panchayatId}
            />
          </div>

          {/* Linked Booths */}
          <div className="space-y-2 flex flex-col">
            <Label>{isTa ? 'இணைக்கப்பட்ட சாவடிகள்' : 'Linked Booths'}</Label>
            <Popover>
              <PopoverTrigger className="flex h-auto min-h-9 w-full items-center justify-between rounded-lg border border-input bg-zinc-50/75 px-3 py-1.5 text-base sm:text-sm font-medium shadow-[0_1px_2px_0_rgb(0_0_0/0.03)] transition-[color,background-color,border-color,box-shadow] hover:border-zinc-400 focus-visible:border-primary focus-visible:bg-background focus-visible:ring-3 focus-visible:ring-primary/15 dark:bg-zinc-900/50 dark:hover:border-zinc-600 outline-none">
                <div className="flex flex-wrap gap-1 items-center">
                  {formData.linkedBooths && formData.linkedBooths.length > 0 ? (
                    formData.linkedBooths.map((boothId) => {
                      const booth = booths?.find((b: any) => String(b.id || b._id) === String(boothId));
                      return (
                        <div
                          key={boothId}
                          className="bg-primary/10 text-primary text-xs rounded-md px-2 py-1 flex items-center gap-1"
                        >
                          {booth ? `${booth.boothNo} - ${booth.area || booth.name}` : boothId}
                          <div
                            className="cursor-pointer hover:bg-primary/20 rounded-full p-0.5"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setFormData({
                                ...formData,
                                linkedBooths: formData.linkedBooths?.filter((id) => id !== boothId),
                              });
                            }}
                          >
                            <X className="h-3 w-3" />
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <span className="text-muted-foreground">{isTa ? 'சாவடிகளைத் தேர்ந்தெடுக்கவும்' : 'Select booths'}</span>
                  )}
                </div>
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </PopoverTrigger>
              <PopoverContent className="w-[300px] sm:w-[375px] p-0" align="start">
                <Command>
                  <CommandInput placeholder={isTa ? 'சாவடிகளைத் தேடவும்...' : 'Search booths...'} />
                  <CommandList>
                    <CommandEmpty>{isTa ? 'சாவடி கிடைக்கவில்லை' : 'No booth found'}</CommandEmpty>
                    <CommandGroup>
                      {booths?.map((booth: any) => {
                        const isSelected = formData.linkedBooths?.includes(String(booth.id || booth._id));
                        return (
                          <CommandItem
                            key={booth.id || booth._id}
                            value={`${booth.boothNo} ${booth.name}`}
                            onSelect={() => {
                              const id = String(booth.id || booth._id);
                              const current = formData.linkedBooths || [];
                              setFormData({
                                ...formData,
                                linkedBooths: isSelected
                                  ? current.filter((b) => b !== id)
                                  : [...current, id],
                              });
                            }}
                          >
                            <Check className={cn('mr-2 h-4 w-4', isSelected ? 'opacity-100' : 'opacity-0')} />
                            {booth.boothNo} - {booth.name}
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <Label>{isTa ? 'நிலை' : 'Status'}</Label>
            <Select
              value={formData.status}
              onValueChange={(val: any) => setFormData({ ...formData, status: val })}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVE">{isTa ? 'செயலில்' : 'Active'}</SelectItem>
                <SelectItem value="INACTIVE">{isTa ? 'செயல்படாத' : 'Inactive'}</SelectItem>
                <SelectItem value="PENDING">{isTa ? 'நிலுவையில்' : 'Pending'}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {isTa ? 'ரத்துசெய்' : 'Cancel'}
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? (isTa ? 'சேமிக்கிறது...' : 'Saving...') : (isTa ? 'சேமிக்கவும்' : 'Save Changes')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
