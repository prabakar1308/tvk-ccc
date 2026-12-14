'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useUser } from '@/contexts/user-context';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VoiceInput } from "@/components/ui/voice-input";
import { Search, Eye, Building2, Plus, Edit2, Trash2, Check, ChevronsUpDown, X, Download, Upload, PhoneCall, LayoutGrid, List, MapPin, Store, Users, Layers, ShieldCheck, Sparkles, Loader2, Lock } from "lucide-react";
import { UserAvatar } from '@/components/ui/user-avatar';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { cn, isMaskedValue } from "@/lib/utils";
import { Link } from '@/i18n/routing';
import { useTranslations, useLocale } from 'next-intl';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useKilais, useCreateKilai, useUpdateKilai, useDeleteKilai } from '@/hooks/use-kilais';
import { useUnions } from '@/hooks/use-unions';
import { useBooths, useBoothAreas } from '@/hooks/use-booths';
import { usePanchayats } from '@/hooks/use-panchayats';
import { useVillages } from '@/hooks/use-villages';
import { useSessionStorage } from '@/hooks/use-session-storage';
import { CreateKilaiDto } from '@/services/api/kilais';
import { CallConfirmationDialog } from '@/components/shared/call-confirmation-dialog';
import { VillageMultiSelect } from '@/components/shared/village-multi-select';
import { getOrgUnitName, getUnionSlug } from '@/lib/org-unit-translations';
import { translatePersonNameToTamil } from '@/lib/name-translations';
import { translateAreaToTamil, translateAreaToEnglish } from '@/lib/area-translations';
import { i18nApi } from '@/services/api/i18n';
import { KilaisFilters } from './components/kilais-filters';
import { KilaiSecretaryAccessDialog } from './components/kilai-secretary-access-dialog';

function getKilaiCadreStatus(count: number, locale: string) {
  if (count >= 15) {
    return {
      key: 'ACTIVE',
      label: locale === 'ta' ? 'செயல்படும்' : 'Active',
      bg: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200/60 dark:border-emerald-900/40',
      dot: 'bg-emerald-500',
    };
  }
  if (count >= 7) {
    return {
      key: 'PENDING',
      label: locale === 'ta' ? 'நிலுவையில்' : 'Pending',
      bg: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200/60 dark:border-amber-900/40',
      dot: 'bg-amber-500',
    };
  }
  if (count >= 1) {
    return {
      key: 'INACTIVE',
      label: locale === 'ta' ? 'செயல்படாத' : 'Inactive',
      bg: 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-200/60 dark:border-red-900/40',
      dot: 'bg-red-500',
    };
  }
  return {
    key: 'EMPTY',
    label: locale === 'ta' ? 'காலியாக' : 'Empty',
    bg: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300 border-zinc-200/80 dark:border-zinc-700/80',
    dot: 'bg-zinc-400 dark:bg-zinc-500',
  };
}

export default function KilaisPage() {
  const locale = useLocale();
  const t = useTranslations('Kilais');
  const tCommon = useTranslations('Common');
  const tForms = useTranslations('Forms');
  const { data: kilais, isLoading } = useKilais();
  const { data: unions } = useUnions();
  const { data: allPanchayats } = usePanchayats();
  const { data: allVillages } = useVillages();
  const { data: booths } = useBooths();
  const { data: areas } = useBoothAreas();

  const createMutation = useCreateKilai();
  const updateMutation = useUpdateKilai();
  const deleteMutation = useDeleteKilai();

  const { user, activeUnionId, isSuperAdmin, isKilaiScoped: isContextKilaiScoped, canEditKilai, hasPermission } = useUser();
  const canCreateKilai = isSuperAdmin || (hasPermission('kilais:write') && !isContextKilaiScoped);
  const canDeleteKilai = isSuperAdmin || (hasPermission('kilais:delete') && !isContextKilaiScoped);
  const searchParams = useSearchParams();
  const queryUnion = searchParams.get('union') || searchParams.get('unionId');
  const queryPanchayat = searchParams.get('panchayat') || searchParams.get('panchayatId');
  const queryVillage = searchParams.get('village') || searchParams.get('villageId');

  const [selectedUnion, setSelectedUnion, isMountedUnion] = useSessionStorage<string>(
    'kilais_filter_union',
    queryUnion || ''
  );
  const [selectedPanchayat, setSelectedPanchayat, isMountedPanchayat] = useSessionStorage<string>(
    'kilais_filter_panchayat',
    queryPanchayat || 'all'
  );
  const [selectedVillage, setSelectedVillage, isMountedVillage] = useSessionStorage<string>(
    'kilais_filter_village',
    queryVillage || 'all'
  );
  const [isAdvancedOpen, setIsAdvancedOpen, isMountedAdvanced] = useSessionStorage<boolean>(
    'kilais_filter_advanced_open',
    Boolean(queryPanchayat || queryVillage)
  );
  const [isUserInteracted, setIsUserInteracted, isMountedInteracted] = useSessionStorage<boolean>(
    'kilais_filter_interacted',
    Boolean(queryUnion || queryPanchayat || queryVillage)
  );
  const [searchQuery, setSearchQuery, isMountedSearch] = useSessionStorage<string>(
    'kilais_filter_search',
    ''
  );
  const [viewMode, setViewMode, isMountedView] = useSessionStorage<'table' | 'tile'>(
    'kilais_view_mode',
    'tile'
  );

  const isStorageMounted =
    isMountedUnion &&
    isMountedPanchayat &&
    isMountedVillage &&
    isMountedAdvanced &&
    isMountedInteracted &&
    isMountedSearch &&
    isMountedView;

  const userRole = (user?.role || '').toUpperCase();
  const userLevel = (user?.level || user?.cadre?.level || '').toUpperCase();
  const scopeLevel = (user?.scopeLevel || user?.cadre?.role?.scopeLevel || '').toUpperCase();

  const isKilaiOrUnion = useMemo(() => {
    return (
      userLevel === 'UNION' ||
      userLevel === 'KILAI' ||
      userRole === 'UNION_LEADER' ||
      userRole === 'KILAI_LEADER' ||
      scopeLevel === 'UNION' ||
      scopeLevel === 'KILAI' ||
      Boolean(
        user?.unionId ||
        user?.cadre?.unionId ||
        user?.cadre?.homeKilai?.unionId ||
        (activeUnionId && userRole !== 'SUPER_ADMIN' && userRole !== 'DISTRICT_LEADER')
      )
    );
  }, [userLevel, userRole, scopeLevel, user?.unionId, user?.cadre, activeUnionId]);

  const personUnionId = useMemo(() => {
    return (
      user?.unionId ||
      user?.cadre?.unionId ||
      user?.cadre?.homeKilai?.unionId ||
      (isKilaiOrUnion ? activeUnionId : null)
    );
  }, [user?.unionId, user?.cadre, isKilaiOrUnion, activeUnionId]);

  // Priority: URL query parameters override SessionStorage
  useEffect(() => {
    if (!isStorageMounted) return;

    if (queryUnion) {
      setSelectedUnion(queryUnion);
      setIsUserInteracted(true);
    }
    if (queryPanchayat) {
      setSelectedPanchayat(queryPanchayat);
      setIsAdvancedOpen(true);
      setIsUserInteracted(true);
    }
    if (queryVillage) {
      setSelectedVillage(queryVillage);
      setIsAdvancedOpen(true);
      setIsUserInteracted(true);
    }
  }, [queryUnion, queryPanchayat, queryVillage, isStorageMounted]);

  useEffect(() => {
    if (!isStorageMounted) return;
    if (isUserInteracted) return;

    if (queryUnion || queryPanchayat || queryVillage) return;

    if (!unions || unions.length === 0) return;

    // Rule 1: If person belongs to Kilai/Union, the respective Org Unit should be selected by default
    if (isKilaiOrUnion && personUnionId) {
      const match = unions.find((u: any) => String(u.id) === String(personUnionId));
      if (match) {
        setSelectedUnion(String(match.id));
        return;
      }
      setSelectedUnion(String(personUnionId));
      return;
    }

    // Rule 2: If person belongs to District (or fallback), the first entry of Org units should be selected by default
    if (unions.length > 0) {
      setSelectedUnion(String(unions[0].id));
    }
  }, [unions, queryUnion, queryPanchayat, queryVillage, isUserInteracted, isKilaiOrUnion, personUnionId, isStorageMounted]);

  // Resolve URL query parameters once master lists are loaded
  useEffect(() => {
    if (queryUnion && unions && unions.length > 0) {
      const match = unions.find(
        (u: any) =>
          String(u.id || (u as any)._id) === queryUnion ||
          getUnionSlug(u) === queryUnion ||
          u.name?.toLowerCase() === queryUnion.toLowerCase()
      );
      if (match) {
        setSelectedUnion(String(match.id || (match as any)._id));
        setIsUserInteracted(true);
      }
    }
  }, [queryUnion, unions]);

  useEffect(() => {
    if (queryPanchayat && allPanchayats && allPanchayats.length > 0) {
      const match = allPanchayats.find(
        (p: any) =>
          String(p.id) === queryPanchayat ||
          p.code?.toLowerCase() === queryPanchayat.toLowerCase() ||
          p.name?.toLowerCase() === queryPanchayat.toLowerCase() ||
          p.nameTa?.toLowerCase() === queryPanchayat.toLowerCase()
      );
      if (match) {
        setSelectedPanchayat(String(match.id));
        setIsAdvancedOpen(true);
        setIsUserInteracted(true);
        if (!queryUnion && match.unionId) {
          setSelectedUnion(String(match.unionId));
        }
      }
    }
  }, [queryPanchayat, allPanchayats, queryUnion]);

  useEffect(() => {
    if (queryVillage && allVillages && allVillages.length > 0) {
      const match = allVillages.find(
        (v: any) =>
          String(v.id) === queryVillage ||
          v.code?.toLowerCase() === queryVillage.toLowerCase() ||
          v.name?.toLowerCase() === queryVillage.toLowerCase() ||
          v.nameTa?.toLowerCase() === queryVillage.toLowerCase()
      );
      if (match) {
        setSelectedVillage(String(match.id));
        setIsAdvancedOpen(true);
        setIsUserInteracted(true);
        if (!queryPanchayat && match.panchayatId) {
          setSelectedPanchayat(String(match.panchayatId));
          const parentP = allPanchayats?.find(
            (p: any) => String(p.id) === String(match.panchayatId)
          );
          if (!queryUnion && parentP?.unionId) {
            setSelectedUnion(String(parentP.unionId));
          }
        }
      }
    }
  }, [queryVillage, allVillages, queryPanchayat, queryUnion, allPanchayats]);

  const availablePanchayats = useMemo(() => {
    if (!allPanchayats) return [];
    if (!selectedUnion || selectedUnion === 'all') return allPanchayats;
    return allPanchayats.filter(
      (p: any) => String(p.unionId) === String(selectedUnion)
    );
  }, [allPanchayats, selectedUnion]);

  const availableVillages = useMemo(() => {
    if (!allVillages) return [];
    if (selectedPanchayat && selectedPanchayat !== 'all') {
      return allVillages.filter(
        (v: any) => String(v.panchayatId) === String(selectedPanchayat)
      );
    }
    if (selectedUnion && selectedUnion !== 'all') {
      const unionPanchayatIds = new Set(
        availablePanchayats.map((p: any) => String(p.id))
      );
      return allVillages.filter((v: any) =>
        unionPanchayatIds.has(String(v.panchayatId))
      );
    }
    return allVillages;
  }, [allVillages, selectedPanchayat, selectedUnion, availablePanchayats]);

  const handleUnionChange = (val: string) => {
    setSelectedUnion(val);
    setIsUserInteracted(true);
    if (val !== 'all' && selectedPanchayat !== 'all') {
      const isValid = allPanchayats?.some(
        (p: any) => String(p.id) === selectedPanchayat && String(p.unionId) === val
      );
      if (!isValid) {
        setSelectedPanchayat('all');
        setSelectedVillage('all');
      }
    }
  };

  const handlePanchayatChange = (val: string) => {
    setSelectedPanchayat(val);
    setIsUserInteracted(true);
    if (val !== 'all') {
      const p = allPanchayats?.find((item: any) => String(item.id) === val);
      if (p?.unionId && (!selectedUnion || selectedUnion === 'all')) {
        setSelectedUnion(String(p.unionId));
      }
      if (selectedVillage !== 'all') {
        const isValid = allVillages?.some(
          (v: any) => String(v.id) === selectedVillage && String(v.panchayatId) === val
        );
        if (!isValid) setSelectedVillage('all');
      }
    }
  };

  const handleVillageChange = (val: string) => {
    setSelectedVillage(val);
    setIsUserInteracted(true);
    if (val !== 'all') {
      const v = allVillages?.find((item: any) => String(item.id) === val);
      if (v?.panchayatId) {
        setSelectedPanchayat(String(v.panchayatId));
        const p = allPanchayats?.find(
          (item: any) => String(item.id) === String(v.panchayatId)
        );
        if (p?.unionId && (!selectedUnion || selectedUnion === 'all')) {
          setSelectedUnion(String(p.unionId));
        }
      }
    }
  };

  const handleClearFilters = () => {
    setSelectedUnion('all');
    setSelectedPanchayat('all');
    setSelectedVillage('all');
    setSearchQuery('');
    setIsUserInteracted(true);
  };
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [secretaryAccessKilai, setSecretaryAccessKilai] = useState<any | null>(null);
  const [callConfirmation, setCallConfirmation] = useState<{name: string, phone: string} | null>(null);
  const [isPanchayatOpen, setIsPanchayatOpen] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const translationTimerRef = useRef<NodeJS.Timeout | null>(null);

  const initialFormData: CreateKilaiDto = {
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
    linkedBooths: []
  };

  const [formData, setFormData] = useState<CreateKilaiDto>(initialFormData);

  const { data: unionPanchayats } = usePanchayats(formData.unionId || undefined);

  const handleOpenCreate = () => {
    setEditingId(null);

    // Auto-load Org Unit from active filter/search
    let activeUnionId = '';
    if (selectedUnion && selectedUnion !== 'all') {
      const matchUnion = unions?.find(
        (u: any) =>
          String(u.id || (u as any)._id) === String(selectedUnion) ||
          getUnionSlug(u) === selectedUnion ||
          u.name?.toLowerCase() === selectedUnion.toLowerCase()
      );
      activeUnionId = matchUnion ? String(matchUnion.id || (matchUnion as any)._id) : String(selectedUnion);
    }

    // Auto-load Panchayat if selected in search and belongs to the selected Org Unit
    let matchedPanchayatId = '';
    let matchedPanchayatName = '';
    if (selectedPanchayat && selectedPanchayat !== 'all') {
      const pMatch = allPanchayats?.find(
        (p: any) =>
          String(p.id) === String(selectedPanchayat) &&
          (!activeUnionId || String(p.unionId) === String(activeUnionId))
      );
      if (pMatch) {
        matchedPanchayatId = String(pMatch.id);
        matchedPanchayatName = pMatch.name;
      }
    }

    setFormData({
      ...initialFormData,
      unionId: activeUnionId,
      panchayatId: matchedPanchayatId,
      panchayat: matchedPanchayatName,
    });
    setIsPanchayatOpen(false);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (kilai: any) => {
    setEditingId(kilai.id);
    setIsPanchayatOpen(false);
    const taName =
      kilai.nameTa ||
      kilai.tamilName ||
      (kilai.translations as any)?.ta?.name ||
      translateAreaToTamil(kilai.name);
    const enName =
      kilai.nameEn ||
      kilai.englishName ||
      (kilai.translations as any)?.en?.name ||
      (/[\u0B80-\u0BFF]/.test(kilai.name)
        ? translateAreaToEnglish(kilai.name)
        : kilai.name);

    setFormData({
      name: enName,
      tamilName: taName,
      secretaryName: kilai.secretaryName || '',
      panchayat: kilai.panchayat || '',
      panchayatId: kilai.panchayatId || '',
      description: kilai.description || '',
      unionId: kilai.unionId ? String(kilai.unionId) : '',
      villages: Array.from(new Set([
        ...(kilai.villages || []),
        ...(kilai.villagesRel ? kilai.villagesRel.map((v: any) => v.name) : [])
      ])),
      villageIds: kilai.villagesRel ? kilai.villagesRel.map((v: any) => v.id) : (kilai.villageIds || []),
      address: kilai.address || '',
      pincode: kilai.pincode || '',
      phone: kilai.phone || '',
      email: kilai.email || '',
      status: kilai.status || 'ACTIVE',
      linkedBooths: kilai.booths ? kilai.booths.map((b: any) => String(b.id || b._id)) : []
    });
    setIsModalOpen(true);
  };

  // Auto-translation handlers with Google Cloud API integration
  const handleNameChange = (val: string) => {
    const isTa = /[\u0B80-\u0BFF]/.test(val);
    if (isTa) {
      // User pasted or typed Tamil into the primary Name field
      const localEn = translateAreaToEnglish(val);
      const hasLocalMatch = localEn && localEn !== val;

      setFormData((prev) => ({
        ...prev,
        name: hasLocalMatch ? localEn : prev.name,
        tamilName: val,
      }));

      // If local master data didn't have translation, transliterate via backend
      if (!hasLocalMatch && val.trim().length >= 2) {
        if (translationTimerRef.current) clearTimeout(translationTimerRef.current);
        setIsTranslating(true);
        translationTimerRef.current = setTimeout(async () => {
          const cloudEn = await i18nApi.transliterate(val, 'en', 'ta');
          if (cloudEn) {
            setFormData((prev) => ({
              ...prev,
              name: cloudEn,
            }));
          }
          setIsTranslating(false);
        }, 350);
      }
    } else {
      // User typed or pasted English
      const localTa = translateAreaToTamil(val);
      const hasLocalMatch = localTa && localTa !== val;

      setFormData((prev) => ({
        ...prev,
        name: val,
        tamilName: hasLocalMatch ? localTa : prev.tamilName || '',
      }));

      // If local master data didn't have translation, transliterate via Google Input Tools
      if (!hasLocalMatch && val.trim().length >= 3) {
        if (translationTimerRef.current) clearTimeout(translationTimerRef.current);
        setIsTranslating(true);
        translationTimerRef.current = setTimeout(async () => {
          const cloudTa = await i18nApi.transliterate(val, 'ta', 'en');
          if (cloudTa) {
            setFormData((prev) => ({
              ...prev,
              tamilName: cloudTa,
            }));
          }
          setIsTranslating(false);
        }, 350);
      }
    }
  };

  const handleTamilNameChange = (val: string) => {
    const isTa = /[\u0B80-\u0BFF]/.test(val);
    const localEn = isTa ? translateAreaToEnglish(val) : '';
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

    if (isTa && !hasLocalMatch && val.trim().length >= 2) {
      if (translationTimerRef.current) clearTimeout(translationTimerRef.current);
      setIsTranslating(true);
      translationTimerRef.current = setTimeout(async () => {
        const cloudEn = await i18nApi.transliterate(val, 'en', 'ta');
        if (cloudEn) {
          setFormData((prev) => ({
            ...prev,
            name: (!prev.name || /[\u0B80-\u0BFF]/.test(prev.name)) ? cloudEn : prev.name,
          }));
        }
        setIsTranslating(false);
      }, 350);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.unionId) {
      alert(t('selectUnionAlert'));
      return;
    }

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
        en: { name: enName },
        ta: { name: taName },
      },
    };
    
    if (editingId) {
      if (isContextKilaiScoped) {
        delete payload.unionId;
      }
      updateMutation.mutate({ id: editingId, data: payload }, {
        onSuccess: () => setIsModalOpen(false)
      });
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => setIsModalOpen(false)
      });
    }
  };

  const handleDelete = (id: string) => {
    if (confirm(t('deleteConfirm'))) {
      deleteMutation.mutate(id);
    }
  };

  const filteredKilais = useMemo(() => {
    if (!kilais) return [];

    const selectedPanchayatObj = allPanchayats?.find(
      (p: any) => String(p.id) === selectedPanchayat
    );
    const selectedVillageObj = allVillages?.find(
      (v: any) => String(v.id) === selectedVillage
    );

    const filtered = kilais.filter((kilai: any) => {
      // 1. Search Query
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (kilai.name && kilai.name.toLowerCase().includes(q)) ||
        (kilai.tamilName && kilai.tamilName.toLowerCase().includes(q)) ||
        (kilai.translations?.ta?.name &&
          kilai.translations.ta.name.toLowerCase().includes(q)) ||
        (kilai.secretaryName &&
          kilai.secretaryName.toLowerCase().includes(q)) ||
        (kilai.secretary?.name &&
          kilai.secretary.name.toLowerCase().includes(q)) ||
        (kilai.code && kilai.code.toLowerCase().includes(q)) ||
        (kilai.phone && kilai.phone.includes(q));

      // 2. Org Unit (Union) Filter
      const matchesUnion =
        !selectedUnion ||
        selectedUnion === 'all' ||
        String(kilai.unionId) === String(selectedUnion);

      // 3. Panchayat Filter
      const matchesPanchayat =
        !selectedPanchayat ||
        selectedPanchayat === 'all' ||
        String(kilai.panchayatId) === String(selectedPanchayat) ||
        String(kilai.panchayatRel?.id) === String(selectedPanchayat) ||
        (selectedPanchayatObj &&
          ((kilai.panchayat &&
            kilai.panchayat.toLowerCase() ===
              selectedPanchayatObj.name?.toLowerCase()) ||
            (kilai.panchayatRel?.name &&
              kilai.panchayatRel.name.toLowerCase() ===
                selectedPanchayatObj.name?.toLowerCase())));

      // 4. Village Filter
      const matchesVillage =
        !selectedVillage ||
        selectedVillage === 'all' ||
        (kilai.villageIds &&
          kilai.villageIds.some(
            (vid: string) => String(vid) === String(selectedVillage)
          )) ||
        (kilai.villagesRel &&
          kilai.villagesRel.some(
            (v: any) =>
              String(v.id) === String(selectedVillage) ||
              (selectedVillageObj &&
                (v.name?.toLowerCase() ===
                  selectedVillageObj.name?.toLowerCase() ||
                  v.code?.toLowerCase() ===
                    selectedVillageObj.code?.toLowerCase()))
          )) ||
        (selectedVillageObj &&
          kilai.villages &&
          kilai.villages.some(
            (vn: string) =>
              vn?.toLowerCase() === selectedVillageObj.name?.toLowerCase() ||
              vn?.toLowerCase() === selectedVillageObj.nameTa?.toLowerCase()
          ));

      return matchesSearch && matchesUnion && matchesPanchayat && matchesVillage;
    });

    return filtered.sort((a, b) => {
      const pA = (a.panchayatRel?.name || a.panchayat || '').toLowerCase();
      const pB = (b.panchayatRel?.name || b.panchayat || '').toLowerCase();
      const panchayatCompare = pA.localeCompare(pB, 'ta');

      if (panchayatCompare !== 0) return panchayatCompare;

      const nA = (a.name || '').toLowerCase();
      const nB = (b.name || '').toLowerCase();
      return nA.localeCompare(nB, 'ta');
    });
  }, [
    kilais,
    searchQuery,
    selectedUnion,
    selectedPanchayat,
    selectedVillage,
    allPanchayats,
    allVillages,
  ]);

  if (!isStorageMounted) {
    return (
      <div className="flex items-center justify-center p-12 min-h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl md:text-2xl lg:text-3xl font-heading font-bold uppercase tracking-wide text-primary">{t('title')}</h1>
          <p className="text-muted-foreground mt-1 text-lg font-medium">{t('description')}</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {canCreateKilai && (
            <Button variant="outline" className="border-primary text-primary hover:bg-primary/10 h-11 px-6 rounded-lg" asChild>
              <Link href="/kilais/import">
                <Upload className="mr-2 h-4 w-4" /> Import Kilai List
              </Link>
            </Button>
          )}
          <Dialog
            open={isModalOpen}
            onOpenChange={(open) => {
              if (open) {
                if (!editingId) {
                  if (canCreateKilai) handleOpenCreate();
                } else {
                  setIsModalOpen(true);
                }
              } else {
                setIsModalOpen(false);
              }
            }}
          >
            {canCreateKilai && (
              <DialogTrigger 
                render={
                  <Button 
                    onClick={handleOpenCreate} 
                    className="bg-primary hover:bg-primary/90 text-white font-semibold shadow-md h-11 px-6 rounded-lg transition-transform active:scale-95" 
                  />
                }
              >
                <Plus className="mr-2 h-5 w-5" /> {t('addNew')}
              </DialogTrigger>
            )}
          <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingId ? t('editKilai') : t('addNew')}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              {/* Bilingual Kilai Name Inputs */}
              {/* <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"> */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="name" required>
                      <span>{locale === 'ta' ? 'கிளையின் பெயர் (ஆங்கிலம்)' : 'Kilai Name (English)'}</span>
                    </Label>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-semibold shrink-0">
                      EN
                    </span>
                  </div>
                  <VoiceInput
                    id="name"
                    value={formData.name}
                    onValueChange={handleNameChange}
                    placeholder="e.g. Sethakuppam"
                    speechLang="en-IN"
                    enableSpeech={isModalOpen}
                    micLabel={locale === 'ta' ? 'ஆங்கில கிளை பெயரை பேசவும்' : 'Dictate English kilai name'}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="tamilName" className="flex items-center gap-1.5">
                      <span>{locale === 'ta' ? 'கிளையின் பெயர் (தமிழ்)' : 'Kilai Name (Tamil)'}</span>
                      <Sparkles className="w-3 h-3 text-amber-500" />
                    </Label>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200 border border-amber-200 dark:border-amber-800 font-semibold shrink-0">
                      TA
                    </span>
                  </div>
                  <VoiceInput
                    id="tamilName"
                    value={formData.tamilName || ''}
                    onValueChange={handleTamilNameChange}
                    placeholder="எ.கா. சீதக்குப்பம்"
                    speechLang="ta-IN"
                    enableSpeech={isModalOpen}
                    micLabel={locale === 'ta' ? 'தமிழ் கிளை பெயரை பேசவும்' : 'Dictate Tamil kilai name'}
                  />
                </div>

                {/* Auto-translation Status Indicator */}
                <div className="col-span-1 sm:col-span-2 -mt-1 flex items-center justify-between text-[11px] text-muted-foreground px-0.5">
                  <span className="flex items-center gap-1.5">
                    {isTranslating ? (
                      <>
                        <Loader2 className="w-3 h-3 text-primary animate-spin" />
                        <span className="text-primary font-semibold">{locale === 'ta' ? 'Google Cloud மொழிபெயர்க்கிறது...' : 'Translating via Google Cloud...'}</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3 h-3 text-amber-500" />
                        <span>{locale === 'ta' ? 'தானியங்கி இருமொழி மொழிபெயர்ப்பு இயக்கத்தில் உள்ளது' : 'Auto bilingual translation active'}</span>
                      </>
                    )}
                  </span>
                </div>
              {/* </div> */}
              {/* 1. Union Selection */}
              <div className="space-y-2">
                <Label htmlFor="unionId" required>{t('union')}</Label>
                <Select 
                  value={formData.unionId} 
                  disabled={isContextKilaiScoped}
                  onValueChange={(val) => setFormData({
                    ...formData, 
                    unionId: val || '',
                    panchayatId: '',
                    panchayat: '',
                    villageIds: [],
                    villages: []
                  })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t('selectUnion')}>
                      {(() => {
                        const matched = unions?.find((u: any) => String(u.id || u._id) === formData.unionId);
                        return matched ? getOrgUnitName(matched, locale) : t('selectUnion');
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

              {/* 2. Panchayat / Ward Selection */}
              <div className="space-y-2 flex flex-col">
                <Label htmlFor="panchayat" required>{locale === 'ta' ? 'ஊராட்சி / வார்டு' : 'Panchayat / Ward'}</Label>
                <Popover open={isPanchayatOpen} onOpenChange={setIsPanchayatOpen}>
                  <PopoverTrigger className="flex h-9 w-full items-center justify-between rounded-lg border border-input bg-zinc-50/75 px-3 py-1.5 text-base sm:text-sm font-medium shadow-[0_1px_2px_0_rgb(0_0_0/0.03)] transition-[color,background-color,border-color,box-shadow] hover:border-zinc-400 focus-visible:border-primary focus-visible:bg-background focus-visible:ring-3 focus-visible:ring-primary/15 dark:bg-zinc-900/50 dark:hover:border-zinc-600 outline-none">
                    <span className={formData.panchayatId || formData.panchayat ? "text-foreground font-medium truncate" : "font-normal text-muted-foreground/75 truncate"}>
                      {(() => {
                        const matched = unionPanchayats?.find(p => p.id === formData.panchayatId || p.name.toLowerCase() === (formData.panchayat || '').toLowerCase());
                        if (matched) {
                          return locale === 'ta' && matched.nameTa ? `${matched.nameTa} (${matched.name})` : matched.name;
                        }
                        return formData.panchayat || (locale === 'ta' ? 'ஊராட்சியைத் தேர்ந்தெடுக்கவும்' : 'Select Panchayat / Ward');
                      })()}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] sm:w-[375px] p-0" align="start">
                    <Command>
                      <CommandInput placeholder={locale === 'ta' ? 'ஊராட்சியைத் தேடவும்...' : 'Search panchayat...'} />
                      <CommandList>
                        <CommandEmpty>{locale === 'ta' ? 'ஊராட்சி கிடைக்கவில்லை' : 'No panchayat found'}</CommandEmpty>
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
                                    villages: []
                                  });
                                  setIsPanchayatOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    isSelected ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {locale === 'ta' && p.nameTa ? `${p.nameTa} (${p.name})` : p.name}
                              </CommandItem>
                            );
                          })}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>

              {/* 3. Villages / Hamlets Selection (Many-to-Many Multi-Select with Custom Add) */}
              <div className="space-y-2 flex flex-col">
                <Label htmlFor="villages">{locale === 'ta' ? 'கிராமங்கள் / குடியிருப்புகள்' : 'Villages / Hamlets'}</Label>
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

              {/* 4. Linked Booths */}
              <div className="space-y-2 flex flex-col">
                <Label>{t('linkedBooths')}</Label>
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
                                      linkedBooths: formData.linkedBooths?.filter((id) => id !== boothId)
                                    });
                                  }}
                                >
                                  <X className="h-3 w-3" />
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <span className="text-muted-foreground">{t('selectBooths')}</span>
                        )}
                      </div>
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] sm:w-[375px] p-0" align="start">
                    <Command>
                      <CommandInput placeholder={t('searchBooths')} />
                      <CommandList>
                        <CommandEmpty>{t('noBoothFound')}</CommandEmpty>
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
                                      : [...current, id]
                                  });
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    isSelected ? "opacity-100" : "opacity-0"
                                  )}
                                />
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
                <Label htmlFor="status">{t('status')}</Label>
                <Select 
                  value={formData.status} 
                  onValueChange={(val: any) => setFormData({...formData, status: val})}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t('selectStatus')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">{t('active')}</SelectItem>
                    <SelectItem value="INACTIVE">{t('inactive')}</SelectItem>
                    <SelectItem value="PENDING">{t('pending')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>{tCommon('cancel')}</Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingId ? tCommon('saveChanges') : t('createKilai')}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        </div>
      </div>
      
      {/* Filters & Action Bar */}
      <KilaisFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        isAdvancedOpen={isAdvancedOpen}
        onToggleAdvanced={() => setIsAdvancedOpen((prev) => !prev)}
        selectedUnion={selectedUnion}
        onUnionChange={handleUnionChange}
        unions={unions}
        selectedPanchayat={selectedPanchayat}
        onPanchayatChange={handlePanchayatChange}
        panchayats={availablePanchayats}
        selectedVillage={selectedVillage}
        onVillageChange={handleVillageChange}
        villages={availableVillages}
        onClearFilters={handleClearFilters}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        totalResults={filteredKilais.length}
      />

      {/* Data Table */}
      <div className="space-y-8">
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground bg-card rounded-lg border border-primary/20 shadow-sm">{t('loading')}</div>
        ) : !filteredKilais || filteredKilais.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground bg-card rounded-lg border border-primary/20 shadow-sm">{t('noKilais')}</div>
        ) : (
          <div className="w-full">
            {viewMode === 'table' ? (
              <div className="rounded-lg border border-primary/20 bg-card shadow-sm overflow-hidden">
                <Table>
                  <TableHeader className="bg-primary/5">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="font-semibold text-primary py-4">{t('kilaiName')}</TableHead>
                      <TableHead className="font-semibold text-primary py-4">{locale === 'ta' ? 'ஊராட்சி / பஞ்சாயத்து' : 'Panchayat'}</TableHead>
                      <TableHead className="font-semibold text-primary py-4">{locale === 'ta' ? 'செயலாளர் விவரங்கள்' : 'Secretary Details'}</TableHead>
                      <TableHead className="font-semibold text-primary py-4">{t('union')}</TableHead>
                      <TableHead className="font-semibold text-primary py-4">{t('status')}</TableHead>
                      <TableHead className="font-semibold text-primary py-4 text-right">{tCommon('actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredKilais.map((kilai) => {
                      const kilaiUnion = unions?.find((u: any) => String(u.id || u._id) === kilai.unionId);
                      const cadresCount = typeof kilai._count?.cadres === 'number'
                        ? kilai._count.cadres
                        : typeof (kilai as any).cadresCount === 'number'
                        ? (kilai as any).cadresCount
                        : Array.isArray((kilai as any).cadres)
                        ? (kilai as any).cadres.length
                        : 0;
                      const statusConfig = getKilaiCadreStatus(cadresCount, locale);
                      
                      return (
                        <TableRow key={kilai.id} className="hover:bg-primary/5 transition-colors group border-b-primary/10">
                          <TableCell className="font-bold text-base py-4 text-foreground">
                            <Link href={`/kilais/${kilai.id}`} className="flex items-center gap-2 hover:text-[#8F0A1B] transition-colors cursor-pointer">
                              <Building2 className="h-4 w-4 text-[#8F0A1B]" />
                              {kilai.name} {kilai.tamilName && <span className="text-sm font-normal text-muted-foreground">({kilai.tamilName})</span>}
                            </Link>
                          </TableCell>
                          <TableCell className="py-4">
                            <span className="inline-flex items-center text-sm font-medium">
                              {kilai.panchayatRel 
                                ? (locale === 'ta' && kilai.panchayatRel.nameTa ? kilai.panchayatRel.nameTa : kilai.panchayatRel.name)
                                : (kilai.panchayat || '-')}
                            </span>
                          </TableCell>
                          <TableCell className="py-4">
                            {kilai.secretaryName ? (
                              <div className="flex flex-col gap-1.5">
                                <span className="font-medium text-sm text-foreground">
                                  {locale === 'ta' ? translatePersonNameToTamil(kilai.secretaryName) : kilai.secretaryName}
                                </span>
                                {kilai.phone && (
                                  isMaskedValue(kilai.phone) || (kilai as any).isMasked ? (
                                    <span className="text-xs font-mono text-zinc-500 flex items-center gap-1.5 w-fit">
                                      <Lock className="h-3 w-3 text-zinc-400" />
                                      {kilai.phone}
                                    </span>
                                  ) : (
                                    <button 
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        setCallConfirmation({ 
                                          name: locale === 'ta' && kilai.secretaryName ? translatePersonNameToTamil(kilai.secretaryName) : (kilai.secretaryName ?? ''), 
                                          phone: kilai.phone ?? '' 
                                        });
                                      }} 
                                      className="text-xs text-primary hover:text-primary/80 cursor-pointer hover:underline text-left flex items-center gap-1.5 transition-colors w-fit focus:outline-none"
                                    >
                                      <PhoneCall className="h-3 w-3" />
                                      {kilai.phone}
                                    </button>
                                  )
                                )}
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-sm">-</span>
                            )}
                          </TableCell>
                          <TableCell className="py-4">
                            <span className="inline-flex items-center px-3 py-1 rounded-md text-xs font-bold bg-secondary text-secondary-foreground shadow-sm">
                              {getOrgUnitName(kilaiUnion, locale) || '-'}
                            </span>
                          </TableCell>
                          <TableCell className="py-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border shadow-2xs ${statusConfig.bg}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`} />
                              {statusConfig.label}
                            </span>
                          </TableCell>
                          <TableCell className="text-right py-4">
                            <div className="flex justify-end gap-1.5 transition-opacity">
                              {canEditKilai(kilai.id) && (
                                <Button onClick={() => handleOpenEdit(kilai)} variant="ghost" size="icon" className="h-8 w-8 text-primary hover:text-primary hover:bg-primary/10 rounded-full" title={tCommon('edit')}>
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                              )}
                              {canDeleteKilai && (
                                <Button onClick={() => handleDelete(kilai.id)} variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10 rounded-full" title={tCommon('delete')}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                              {/* <Button render={<Link href={`/kilais/${kilai.id}`} />} nativeButton={false} variant="ghost" size="icon" className="h-8 w-8 text-primary hover:text-primary hover:bg-primary/10 rounded-full" title={locale === 'ta' ? 'காண்க' : 'View'}>
                                <Eye className="h-4 w-4" />
                              </Button> */}
                              {isSuperAdmin && (
                                <Button
                                  onClick={() => setSecretaryAccessKilai(kilai)}
                                  variant="ghost"
                                  size="icon"
                                  title={locale === 'ta' ? 'செயலாளர் அணுகல்' : 'Secretary Access'}
                                  aria-label={locale === 'ta' ? 'செயலாளர் அணுகல்' : 'Secretary Access'}
                                  className={cn(
                                    'relative h-8 w-8 rounded-full cursor-pointer',
                                    ((kilai as any).secretaryAccessCount || 0) > 0
                                      ? 'text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40'
                                      : 'text-[#8F0A1B] hover:text-[#8F0A1B] hover:bg-[#8F0A1B]/10',
                                  )}
                                >
                                  <ShieldCheck className="h-4 w-4" />
                                  {((kilai as any).secretaryAccessCount || 0) > 0 && (
                                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500 ring-1 ring-white dark:ring-zinc-900" />
                                  )}
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-5">
                {filteredKilais.map((kilai) => {
                  const kilaiUnion = unions?.find((u: any) => String(u.id || u._id) === kilai.unionId);
                  const cadresCount = typeof kilai._count?.cadres === 'number'
                    ? kilai._count.cadres
                    : typeof (kilai as any).cadresCount === 'number'
                    ? (kilai as any).cadresCount
                    : Array.isArray((kilai as any).cadres)
                    ? (kilai as any).cadres.length
                    : 0;
                  const statusConfig = getKilaiCadreStatus(cadresCount, locale);

                  const secretary = kilai.secretary;
                  const rawSecretaryName = secretary?.name || kilai.secretaryName;
                  const secretaryName = locale === 'ta' && rawSecretaryName 
                    ? translatePersonNameToTamil(rawSecretaryName) 
                    : rawSecretaryName;
                  const secretaryPhone = secretary?.phone || kilai.phone;
                  const secretaryPhoto = secretary?.photoUrl || kilai.secretaryPhoto;

                  return (
                    <div 
                      key={kilai.id} 
                      className="group relative flex flex-col h-full rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 hover:border-[#8F0A1B]/40 dark:hover:border-[#8F0A1B]/60 bg-gradient-to-b from-white via-white to-zinc-50/50 dark:from-zinc-900/90 dark:via-zinc-900/80 dark:to-zinc-950/90 shadow-sm hover:shadow-xl hover:shadow-[#8F0A1B]/6 dark:hover:shadow-[0_8px_30px_rgba(0,0,0,0.45)] transition-all duration-300 overflow-hidden hover:-translate-y-1"
                    >
                      {/* Ambient Accent Glow & Top Line */}
                      <div className="absolute -top-16 -right-16 w-32 h-32 bg-gradient-to-br from-[#8F0A1B]/10 via-[#FFC72C]/10 to-transparent rounded-full blur-2xl group-hover:scale-150 group-hover:opacity-100 opacity-30 transition-all duration-500 pointer-events-none" />
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#8F0A1B] via-[#D97706] to-[#FFC72C] opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                      {/* Desktop Action Buttons Overlay (Top-Right) */}
                      {(isSuperAdmin || canEditKilai(kilai.id) || canDeleteKilai) && (
                        <div className="hidden md:flex absolute top-3.5 right-3.5 items-center gap-1.5 z-10">
                          
                          {canEditKilai(kilai.id) && (
                            <Button 
                              onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleOpenEdit(kilai); }} 
                              variant="ghost" 
                              size="icon" 
                              title={tCommon('edit')}
                              className="h-8 w-8 text-zinc-500 hover:text-[#8F0A1B] hover:bg-[#8F0A1B]/10 rounded-full transition-all bg-white/80 dark:bg-zinc-800/80 shadow-xs border border-zinc-200/50 dark:border-zinc-700/50 opacity-0 group-hover:opacity-100"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          {canDeleteKilai && (
                            <Button 
                              onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDelete(kilai.id); }} 
                              variant="ghost" 
                              size="icon" 
                              title={tCommon('delete')}
                              className="h-8 w-8 text-zinc-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-full transition-all bg-white/80 dark:bg-zinc-800/80 shadow-xs border border-zinc-200/50 dark:border-zinc-700/50 opacity-0 group-hover:opacity-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          {isSuperAdmin && (
                            <Button
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setSecretaryAccessKilai(kilai);
                              }}
                              variant="ghost"
                              size="icon"
                              title={locale === 'ta' ? 'செயலாளர் அணுகல்' : 'Secretary Access'}
                              aria-label={locale === 'ta' ? 'செயலாளர் அணுகல்' : 'Secretary Access'}
                              className={cn(
                                'relative h-8 w-8 rounded-full transition-colors bg-white/90 dark:bg-zinc-800/90 shadow-xs border cursor-pointer',
                                ((kilai as any).secretaryAccessCount || 0) > 0
                                  ? 'text-emerald-700 border-emerald-200 hover:bg-emerald-50 dark:text-emerald-400 dark:border-emerald-800'
                                  : 'text-[#8F0A1B] border-zinc-200/70 hover:bg-[#8F0A1B]/10 dark:border-zinc-700/70',
                              )}
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                              {((kilai as any).secretaryAccessCount || 0) > 0 && (
                                <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-1 ring-white dark:ring-zinc-900" />
                              )}
                            </Button>
                          )}
                        </div>
                      )}

                      <Link href={`/kilais/${kilai.id}`} className="flex-1 flex flex-col cursor-pointer p-5 pb-4 md:pb-5">
                        {/* Header Section */}
                        <div className={cn('flex items-center gap-3 mb-3.5 pr-0', (isSuperAdmin || canEditKilai(kilai.id) || canDeleteKilai) && 'md:pr-28')}>
                          <div className="w-11 h-11 rounded-xl shadow-xs shrink-0 flex items-center justify-center border bg-red-50 text-[#8F0A1B] border-red-100 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900/40 transition-transform group-hover:scale-105 duration-300 mt-0.5">
                            <Building2 className="h-5 w-5" />
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-extrabold text-[16px] sm:text-[17px] text-zinc-900 dark:text-zinc-50 leading-tight group-hover:text-[#8F0A1B] dark:group-hover:text-red-400 transition-colors break-words">
                                {kilai.name}
                              </h3>
                              {/* {kilai.tamilName && (
                                <span className="text-xs font-normal text-muted-foreground">
                                  ({kilai.tamilName})
                                </span>
                              )} */}
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold border shadow-2xs shrink-0 ${statusConfig.bg}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`} />
                                {statusConfig.label}
                              </span>
                              {isContextKilaiScoped && user?.homeKilaiId === kilai.id && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-[#8F0A1B] text-white shadow-2xs shrink-0">
                                  {locale === 'ta' ? 'என் கிளை' : 'My Kilai'}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Leader / Secretary Executive Badge */}
                        <div className="flex-1 flex flex-col justify-center my-2">
                          {(secretaryName || secretaryPhone) ? (
                            <div className="flex items-center justify-between gap-3.5 bg-gradient-to-br from-zinc-50/90 to-white dark:from-zinc-900/90 dark:to-zinc-950/80 p-3.5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 group-hover:border-[#8F0A1B]/25 dark:group-hover:border-[#8F0A1B]/40 transition-colors shadow-xs">
                              <div className="flex flex-col flex-1 min-w-0 pr-1">
                                <div className="flex items-center gap-1 mb-1">
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wider uppercase bg-[#8F0A1B]/10 text-[#8F0A1B] dark:bg-[#8F0A1B]/25 dark:text-red-300">
                                    <ShieldCheck className="w-3 h-3 text-[#8F0A1B] dark:text-red-400" />
                                    {locale === 'ta' ? 'செயலாளர்' : 'Secretary'}
                                  </span>
                                </div>
                                <h4 className="text-[14px] sm:text-[15px] font-bold text-zinc-900 dark:text-zinc-100 truncate leading-snug mb-1.5 group-hover:text-[#8F0A1B] transition-colors">
                                  {secretaryName || (locale === 'ta' ? 'கிளை செயலாளர்' : 'Kilai Secretary')}
                                </h4>
                                {secretaryPhone ? (
                                  isMaskedValue(secretaryPhone) || (kilai as any).isMasked || secretary?.isMasked ? (
                                    <span
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                      }}
                                      className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700/60 px-2.5 py-1 rounded-lg w-max cursor-default"
                                      title={locale === 'ta' ? 'பாதுகாக்கப்பட்ட எண்' : 'Protected phone number'}
                                    >
                                      <Lock className="w-3 h-3 text-zinc-400" />
                                      <span>{secretaryPhone}</span>
                                    </span>
                                  ) : (
                                    <button 
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        setCallConfirmation({ name: secretaryName ?? '', phone: secretaryPhone });
                                      }} 
                                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 hover:bg-emerald-100/90 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 border border-emerald-200/80 dark:border-emerald-800/60 px-2.5 py-1 rounded-lg transition-all active:scale-95 shadow-xs w-max group/phone"
                                    >
                                      <PhoneCall className="w-3 h-3 group-hover/phone:animate-bounce" />
                                      <span>{secretaryPhone}</span>
                                    </button>
                                  )
                                ) : (
                                  <span className="text-xs text-zinc-400 italic">{locale === 'ta' ? 'தொலைபேசி எண் இல்லை' : 'No phone provided'}</span>
                                )}
                              </div>
                              <div className="relative group-hover:scale-105 transition-transform duration-300 shrink-0">
                                <UserAvatar 
                                  src={secretaryPhoto} 
                                  name={secretaryName || (locale === 'ta' ? 'செயலாளர்' : 'Secretary')} 
                                  size="xl" 
                                  shape="square" 
                                  ring="primary" 
                                  elevation="md" 
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between p-3.5 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40">
                              <div className="flex flex-col">
                                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">{locale === 'ta' ? 'தலைமை' : 'Leadership'}</span>
                                <span className="text-xs font-semibold text-zinc-500 italic mt-0.5">{locale === 'ta' ? 'நியமிக்கப்படவில்லை' : 'Not assigned'}</span>
                              </div>
                              <div className="w-14 h-14 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400">
                                <Users className="w-6 h-6" />
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Panchayat & Union Badges */}
                        <div className="flex flex-wrap items-center gap-1.5 my-2 justify-between">
                          {(kilai.panchayatRel || kilai.panchayat) && (
                            <div 
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-white shadow-xs"
                              style={{ backgroundColor: '#6d9188ff', color: 'white' }}
                            >
                              <MapPin className="w-3 h-3 text-white" />
                              <span className="truncate max-w-[140px] text-white">
                                {kilai.panchayatRel 
                                  ? (locale === 'ta' && kilai.panchayatRel.nameTa ? kilai.panchayatRel.nameTa : kilai.panchayatRel.name)
                                  : kilai.panchayat}
                              </span>
                            </div>
                          )}
                          {kilaiUnion?.name && (
                            <div 
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-white shadow-xs"
                              style={{ backgroundColor: '#6d9188ff', color: 'white' }}
                            >
                              <Store className="w-3 h-3 text-white" />
                              <span className="truncate max-w-[120px] text-white">{getOrgUnitName(kilaiUnion, locale)}</span>
                            </div>
                          )}
                        </div>

                        {/* Quick Stats Footer */}
                        <div 
                          className="mt-2 flex items-center justify-between text-xs text-zinc-800 p-2"
                          style={{
                            background: '#e9edec',
                            borderRadius: '15px',
                            padding: '5px',
                            fontWeight: 'bold',
                          }}
                        >
                          <div className="flex items-center gap-1.5 px-2 font-bold">
                            <Layers className="w-3.5 h-3.5 text-[#8F0A1B]" />
                            <span><strong className="text-zinc-900 font-bold">{kilai.booths?.length || kilai.linkedBooths?.length || 0}</strong> {locale === 'ta' ? 'சாவடிகள்' : 'Booths'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 px-2 font-bold">
                            <MapPin className="w-3.5 h-3.5 text-[#8F0A1B]" />
                            <span><strong className="text-zinc-900 font-bold">{kilai.villagesRel?.length || kilai.villages?.length || 0}</strong> {locale === 'ta' ? 'கிராமங்கள்' : 'Villages'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 px-2 font-bold">
                            <Users className="w-3.5 h-3.5 text-[#8F0A1B]" />
                            <span><strong className="text-zinc-900 font-bold">{kilai._count?.cadres || 0}</strong> {locale === 'ta' ? 'நிர்வாகிகள்' : 'Cadres'}</span>
                          </div>
                        </div>
                      </Link>

                      {/* Mobile Actions Footer */}
                      {(isSuperAdmin || canEditKilai(kilai.id) || canDeleteKilai) && (
                        <div className="flex md:hidden items-center justify-center gap-2 px-4 py-2.5 border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-900/60 mt-auto">
                          {/* <span className="text-[11px] font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                            {tCommon('actions')}
                          </span> */}
                          <div className="flex items-center gap-2 flex-wrap justify-end">
                            {isSuperAdmin && (
                              <Button
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setSecretaryAccessKilai(kilai);
                                }}
                                variant="outline"
                                size="sm"
                                title={locale === 'ta' ? 'செயலாளர் அணுகல்' : 'Secretary Access'}
                                className={cn(
                                  'h-8 px-2.5 text-xs font-semibold rounded-lg transition-colors bg-white dark:bg-zinc-800 shadow-2xs gap-1.5',
                                  ((kilai as any).secretaryAccessCount || 0) > 0
                                    ? 'text-emerald-700 border-emerald-200 hover:bg-emerald-50 dark:text-emerald-400 dark:border-emerald-800'
                                    : 'text-[#8F0A1B] border-[#8F0A1B]/30 hover:bg-[#8F0A1B]/5',
                                )}
                              >
                                <ShieldCheck className="h-3.5 w-3.5" />
                                <span>{locale === 'ta' ? 'அணுகல்' : 'Access'}</span>
                              </Button>
                            )}
                            {canEditKilai(kilai.id) && (
                              <Button 
                                onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleOpenEdit(kilai); }} 
                                variant="outline" 
                                size="sm" 
                                className="h-8 px-2.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-[#8F0A1B] hover:border-[#8F0A1B]/40 hover:bg-[#8F0A1B]/5 rounded-lg transition-colors border-zinc-200/80 dark:border-zinc-700/80 bg-white dark:bg-zinc-800 shadow-2xs gap-1.5"
                              >
                                <Edit2 className="h-3.5 w-3.5 text-[#8F0A1B]" />
                                <span>{tCommon('edit')}</span>
                              </Button>
                            )}
                            {canDeleteKilai && (
                              <Button 
                                onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDelete(kilai.id); }} 
                                variant="outline" 
                                size="sm" 
                                className="h-8 px-2.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-red-600 hover:border-red-300 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors border-zinc-200/80 dark:border-zinc-700/80 bg-white dark:bg-zinc-800 shadow-2xs gap-1.5"
                              >
                                <Trash2 className="h-3.5 w-3.5 text-red-600" />
                                <span>{tCommon('delete')}</span>
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <CallConfirmationDialog 
        person={callConfirmation} 
        onOpenChange={(open) => !open && setCallConfirmation(null)} 
      />

      {isSuperAdmin && secretaryAccessKilai && (
        <KilaiSecretaryAccessDialog
          isOpen={Boolean(secretaryAccessKilai)}
          onOpenChange={(open) => {
            if (!open) setSecretaryAccessKilai(null);
          }}
          kilai={secretaryAccessKilai}
          locale={locale}
        />
      )}
    </div>
  );
}
