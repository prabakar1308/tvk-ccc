'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { getDistrictLabel } from '@/lib/region-config';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Crown,
  PlusCircle,
  Pencil,
  Images,
  Archive,
  Upload,
  Trash2,
  RotateCcw,
  Calendar,
  MapPin,
  Users,
  Award,
  ImagePlus,
  Film,
  X,
  Loader2,
  Star,
} from 'lucide-react';
import {
  CreateJourneyEventPayload,
  JourneyCategory,
  JourneyEvent,
  JourneyEventStatus,
  JourneyMediaItem,
  journeyApi,
} from '@/services/api/journey';
import { STATUS_STYLE_MAP, getLocalizedField } from './journey-helpers';

const CATEGORIES: JourneyCategory[] = [
  'MAJOR_EVENT',
  'WELFARE_ACTIVITY',
  'ADMIN_MEETING',
  'PUBLIC_SERVICE',
  'CAMPAIGN',
  'GENERAL',
];

interface JourneyManagementPanelProps {
  events: JourneyEvent[];
  editingEvent: JourneyEvent | null;
  isFormOpen: boolean;
  onOpenCreate: () => void;
  onOpenEdit: (event: JourneyEvent) => void;
  onCloseForm: () => void;
  onCreateEvent: (payload: CreateJourneyEventPayload) => Promise<void>;
  onUpdateEvent: (id: string, payload: Partial<CreateJourneyEventPayload>) => Promise<void>;
  onChangeStatus: (id: string, status: JourneyEventStatus) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
}

export function JourneyManagementPanel({
  events,
  editingEvent,
  isFormOpen,
  onOpenCreate,
  onOpenEdit,
  onCloseForm,
  onCreateEvent,
  onUpdateEvent,
  onChangeStatus,
  onDeleteEvent,
}: JourneyManagementPanelProps) {
  const t = useTranslations('Journey');
  const locale = useLocale();

  const [isEditListOpen, setIsEditListOpen] = useState(false);
  const [isGalleryModalOpen, setIsGalleryModalOpen] = useState(false);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const [selectedGalleryEventId, setSelectedGalleryEventId] = useState<string>('');

  // Form State
  const [title, setTitle] = useState('');
  const [titleTa, setTitleTa] = useState('');
  const [description, setDescription] = useState('');
  const [descriptionTa, setDescriptionTa] = useState('');
  const [location, setLocation] = useState('');
  const [locationTa, setLocationTa] = useState('');
  const [chiefGuest, setChiefGuest] = useState('');
  const [chiefGuestTa, setChiefGuestTa] = useState('');
  const [eventDate, setEventDate] = useState(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState<JourneyCategory>('MAJOR_EVENT');
  const [participantsCount, setParticipantsCount] = useState(0);
  const [isFeatured, setIsFeatured] = useState(false);
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [media, setMedia] = useState<JourneyMediaItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const syncFormFromEvent = (ev: JourneyEvent | null) => {
    if (!ev) {
      setTitle('');
      setTitleTa('');
      setDescription('');
      setDescriptionTa('');
      setLocation('');
      setLocationTa('');
      setChiefGuest('');
      setChiefGuestTa('');
      setEventDate(new Date().toISOString().split('T')[0]);
      setCategory('MAJOR_EVENT');
      setParticipantsCount(0);
      setIsFeatured(false);
      setCoverImageUrl('');
      setMedia([]);
      return;
    }
    setTitle(ev.title);
    setTitleTa(ev.titleTa || '');
    setDescription(ev.description || '');
    setDescriptionTa(ev.descriptionTa || '');
    setLocation(ev.location || '');
    setLocationTa(ev.locationTa || '');
    setChiefGuest(ev.chiefGuest || '');
    setChiefGuestTa(ev.chiefGuestTa || '');
    setEventDate(new Date(ev.eventDate).toISOString().split('T')[0]);
    setCategory(ev.category);
    setParticipantsCount(ev.participantsCount);
    setIsFeatured(ev.isFeatured);
    setCoverImageUrl(ev.coverImageUrl || '');
    setMedia(Array.isArray(ev.media) ? ev.media : []);
  };

  const handleOpenCreateClick = () => {
    syncFormFromEvent(null);
    onOpenCreate();
  };

  const handleSelectEditEvent = (ev: JourneyEvent) => {
    syncFormFromEvent(ev);
    setIsEditListOpen(false);
    onOpenEdit(ev);
  };

  const handleCoverUpload = async (file: File) => {
    setUploadError(null);
    setIsUploadingCover(true);
    try {
      const { url } = await journeyApi.uploadMedia(file);
      setCoverImageUrl(url);
    } catch (err: any) {
      setUploadError(err?.message || 'Failed to upload cover image.');
    } finally {
      setIsUploadingCover(false);
    }
  };

  const handleMediaUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError(null);
    setIsUploadingMedia(true);
    try {
      const uploaded: JourneyMediaItem[] = [];
      for (const file of Array.from(files)) {
        const { url } = await journeyApi.uploadMedia(file);
        uploaded.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: file.type.startsWith('video/') ? 'VIDEO' : 'IMAGE',
          url,
        });
      }
      setMedia((prev) => [...prev, ...uploaded]);
    } catch (err: any) {
      setUploadError(err?.message || 'Failed to upload media.');
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const handleSubmit = async (targetStatus: JourneyEventStatus) => {
    if (!title.trim()) return;
    setIsSubmitting(true);
    try {
      const payload: CreateJourneyEventPayload = {
        title: title.trim(),
        titleTa: titleTa.trim() || undefined,
        description: description.trim() || undefined,
        descriptionTa: descriptionTa.trim() || undefined,
        location: location.trim() || undefined,
        locationTa: locationTa.trim() || undefined,
        chiefGuest: chiefGuest.trim() || undefined,
        chiefGuestTa: chiefGuestTa.trim() || undefined,
        eventDate: new Date(eventDate).toISOString(),
        category,
        participantsCount: Number(participantsCount) || 0,
        isFeatured,
        coverImageUrl: coverImageUrl || undefined,
        media,
        status: targetStatus,
      };
      if (editingEvent) {
        await onUpdateEvent(editingEvent.id, payload);
      } else {
        await onCreateEvent(payload);
      }
      onCloseForm();
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedGalleryEvent = events.find((e) => e.id === selectedGalleryEventId) || events[0];

  const handleQuickGalleryUpload = async (files: FileList | null) => {
    if (!files || !selectedGalleryEvent) return;
    setIsUploadingMedia(true);
    try {
      const existing = Array.isArray(selectedGalleryEvent.media) ? selectedGalleryEvent.media : [];
      const added: JourneyMediaItem[] = [];
      for (const file of Array.from(files)) {
        const { url } = await journeyApi.uploadMedia(file);
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: file.type.startsWith('video/') ? 'VIDEO' : 'IMAGE',
          url,
        });
      }
      await onUpdateEvent(selectedGalleryEvent.id, {
        media: [...existing, ...added],
      });
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const actionTiles = [
    {
      title: t('addEvent'),
      desc: t('addEventDesc'),
      icon: PlusCircle,
      className: 'bg-[#2a4730] hover:bg-[#144718] text-white',
      onClick: handleOpenCreateClick,
    },
    {
      title: t('editEvents'),
      desc: t('editEventsDesc'),
      icon: Pencil,
      className: 'bg-[#2a3e59] hover:bg-[#103463] text-white',
      onClick: () => setIsEditListOpen(true),
    },
    {
      title: t('manageGallery'),
      desc: t('manageGalleryDesc'),
      icon: Images,
      className: 'bg-[#4d4463] hover:bg-[#3F2285] text-white',
      onClick: () => {
        if (events[0]) setSelectedGalleryEventId(events[0].id);
        setIsGalleryModalOpen(true);
      },
    },
    {
      title: t('archiveEvents'),
      desc: t('archiveEventsDesc'),
      icon: Archive,
      className: 'bg-[#8D6E43] hover:bg-[#735834] text-white',
      onClick: () => setIsArchiveModalOpen(true),
    },
  ];

  const isUploading = isUploadingCover || isUploadingMedia;

  return (
    <>
      <Card className="border-amber-200/70 bg-white dark:bg-zinc-900 shadow-xs overflow-hidden rounded-2xl">
        <CardHeader className="pb-3 border-b border-amber-100 bg-gradient-to-r from-amber-50/80 to-orange-50/40">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-full bg-amber-100 text-amber-700">
                <Crown className="w-4 h-4" />
              </div>
              <CardTitle className="text-base font-heading font-bold text-slate-800 dark:text-zinc-100">
                {t('managementTitle')}
              </CardTitle>
            </div>
            {/* <Badge className="bg-emerald-600 text-white text-[10px] font-bold">
              {t('superAdminBadge')}
            </Badge> */}
          </div>
          <p className="text-xs text-muted-foreground mt-1">{t('managementSubtitle')}</p>
        </CardHeader>

        <CardContent className="p-3.5 grid grid-cols-2 gap-2.5">
          {actionTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.title}
                type="button"
                onClick={tile.onClick}
                className={`p-3 rounded-xl text-left transition-all duration-200 shadow-xs hover:shadow-md active:scale-[0.98] cursor-pointer flex flex-col justify-between gap-2 ${tile.className}`}
              >
                <div className="flex items-center gap-2">
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="text-xs font-bold leading-tight">{tile.title}</span>
                </div>
                <p className="text-[10px] text-white/85 leading-snug line-clamp-2">
                  {tile.desc}
                </p>
              </button>
            );
          })}
        </CardContent>
      </Card>

      {/* Create / Edit Event Dialog */}
      <Dialog
        open={isFormOpen}
        onOpenChange={(open) => {
          if (open && editingEvent) syncFormFromEvent(editingEvent);
          if (!open) onCloseForm();
        }}
      >
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto p-0 gap-0 rounded-2xl border-[#8F0A1B]/25">
          {/* Branded Dialog Header */}
          <DialogHeader className="px-6 py-4 bg-gradient-to-r from-[#5B0510] via-[#8F0A1B] to-[#6B0714] text-white border-b border-[#FFC72C]/30">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#FFC72C]/20 text-[#FFD700] border border-[#FFC72C]/40">
                {editingEvent ? <Pencil className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
              </div>
              <div>
                <DialogTitle className="font-heading text-lg text-white">
                  {editingEvent ? t('form.editTitle') : t('form.createTitle')}
                </DialogTitle>
                <p className="text-xs text-white/75 mt-0.5">{t('managementSubtitle')}</p>
              </div>
            </div>
          </DialogHeader>

          <div className="p-5 sm:p-6 space-y-5 bg-[#FAFAFA] dark:bg-zinc-950">
            {/* Section 1: Core Event Details */}
            <div className="rounded-xl border border-border/80 bg-white dark:bg-zinc-900 p-4 space-y-3.5 shadow-2xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground/85">
                    {t('form.titleEn')} <span className="text-[#8F0A1B]">*</span>
                  </Label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., District-level Public Meeting"
                    className="h-9.5 bg-muted/20 focus-visible:ring-[#8F0A1B]/40"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground/85">
                    {t('form.titleTa')}
                  </Label>
                  <Input
                    value={titleTa}
                    onChange={(e) => setTitleTa(e.target.value)}
                    placeholder="எ.கா., மாவட்ட அளவிலான பொதுக்கூட்டம்"
                    className="h-9.5 bg-muted/20 focus-visible:ring-[#8F0A1B]/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground/85 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#8F0A1B]" />
                    {t('form.eventDate')} <span className="text-[#8F0A1B]">*</span>
                  </Label>
                  <Input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="h-9.5 bg-muted/20 focus-visible:ring-[#8F0A1B]/40"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground/85">
                    {t('form.category')}
                  </Label>
                  <Select
                    value={category}
                    onValueChange={(v) => v && setCategory(v as JourneyCategory)}
                  >
                    <SelectTrigger className="h-9.5 w-full bg-muted/20 focus:ring-[#8F0A1B]/40">
                      <SelectValue>{t(`categories.${category}`)}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {t(`categories.${cat}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground/85 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#8F0A1B]" />
                    {t('form.participants')}
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    value={participantsCount}
                    onChange={(e) => setParticipantsCount(Number(e.target.value))}
                    className="h-9.5 bg-muted/20 focus-visible:ring-[#8F0A1B]/40"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Chief Guest & Location */}
            <div className="rounded-xl border border-border/80 bg-white dark:bg-zinc-900 p-4 space-y-3.5 shadow-2xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground/85 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-[#D99100]" />
                    {t('form.chiefGuestEn')}
                  </Label>
                  <Input
                    value={chiefGuest}
                    onChange={(e) => setChiefGuest(e.target.value)}
                    placeholder={t('form.chiefGuestPlaceholder')}
                    className="h-9.5 bg-muted/20 focus-visible:ring-[#8F0A1B]/40"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground/85 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-[#D99100]" />
                    {t('form.chiefGuestTa')}
                  </Label>
                  <Input
                    value={chiefGuestTa}
                    onChange={(e) => setChiefGuestTa(e.target.value)}
                    placeholder={t('form.chiefGuestPlaceholder')}
                    className="h-9.5 bg-muted/20 focus-visible:ring-[#8F0A1B]/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground/85 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#8F0A1B]" />
                    {t('form.locationEn')}
                  </Label>
                  <Input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder={`e.g., ${getDistrictLabel('en')}`}
                    className="h-9.5 bg-muted/20 focus-visible:ring-[#8F0A1B]/40"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground/85 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#8F0A1B]" />
                    {t('form.locationTa')}
                  </Label>
                  <Input
                    value={locationTa}
                    onChange={(e) => setLocationTa(e.target.value)}
                    placeholder={`எ.கா., ${getDistrictLabel('ta')}`}
                    className="h-9.5 bg-muted/20 focus-visible:ring-[#8F0A1B]/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground/85">
                    {t('form.descriptionEn')}
                  </Label>
                  <Textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="bg-muted/20 focus-visible:ring-[#8F0A1B]/40 resize-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground/85">
                    {t('form.descriptionTa')}
                  </Label>
                  <Textarea
                    rows={3}
                    value={descriptionTa}
                    onChange={(e) => setDescriptionTa(e.target.value)}
                    className="bg-muted/20 focus-visible:ring-[#8F0A1B]/40 resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Attractive Cover & Gallery Upload Cards */}
            {uploadError && (
              <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs font-semibold text-destructive">
                {uploadError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Cover Image Upload Dropzone */}
              <div className="rounded-xl border border-border/80 bg-white dark:bg-zinc-900 p-4 space-y-2.5 shadow-2xs">
                <Label className="text-xs font-bold text-foreground/85 flex items-center gap-1.5">
                  <ImagePlus className="w-3.5 h-3.5 text-[#8F0A1B]" />
                  {t('form.coverImage')}
                </Label>

                {coverImageUrl ? (
                  <div className="relative group rounded-xl overflow-hidden border border-[#8F0A1B]/20 aspect-[16/9] bg-muted">
                    <img
                      src={coverImageUrl}
                      alt="Cover preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setCoverImageUrl('')}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 text-white hover:bg-destructive transition-colors cursor-pointer"
                      aria-label="Remove cover"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#8F0A1B]/25 hover:border-[#8F0A1B]/60 bg-gradient-to-b from-[#8F0A1B]/[0.02] to-[#FFC72C]/[0.04] p-5 text-center cursor-pointer transition-all">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={isUploadingCover}
                      onChange={(e) =>
                        e.target.files?.[0] && handleCoverUpload(e.target.files[0])
                      }
                    />
                    <div className="p-2.5 rounded-full bg-[#8F0A1B]/10 text-[#8F0A1B]">
                      {isUploadingCover ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Upload className="w-5 h-5" />
                      )}
                    </div>
                    <span className="text-xs font-semibold text-foreground">
                      {t('form.uploadCover')}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      JPG, PNG, WEBP
                    </span>
                  </label>
                )}
              </div>

              {/* Event Media Gallery Upload Dropzone */}
              <div className="rounded-xl border border-border/80 bg-white dark:bg-zinc-900 p-4 space-y-2.5 shadow-2xs">
                <Label className="text-xs font-bold text-foreground/85 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <Images className="w-3.5 h-3.5 text-[#8F0A1B]" />
                    {t('form.mediaGallery')}
                  </span>
                  {media.length > 0 && (
                    <Badge variant="secondary" className="text-[10px] font-bold">
                      {media.length}
                    </Badge>
                  )}
                </Label>

                <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#8F0A1B]/25 hover:border-[#8F0A1B]/60 bg-gradient-to-b from-[#8F0A1B]/[0.02] to-[#FFC72C]/[0.04] p-4 text-center cursor-pointer transition-all">
                  <input
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    className="hidden"
                    disabled={isUploadingMedia}
                    onChange={(e) => handleMediaUpload(e.target.files)}
                  />
                  <div className="p-2 rounded-full bg-[#FFC72C]/20 text-[#8F0A1B]">
                    {isUploadingMedia ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Film className="w-4 h-4" />
                    )}
                  </div>
                  <span className="text-xs font-semibold text-foreground">
                    {t('form.uploadMedia')}
                  </span>
                </label>

                {media.length > 0 && (
                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    {media.map((m) => (
                      <div
                        key={m.id}
                        className="relative aspect-square rounded-lg overflow-hidden border bg-muted group"
                      >
                        {m.type === 'VIDEO' ? (
                          <video src={m.url} className="w-full h-full object-cover" />
                        ) : (
                          <img src={m.url} alt="" className="w-full h-full object-cover" />
                        )}
                        <button
                          type="button"
                          onClick={() => setMedia((prev) => prev.filter((x) => x.id !== m.id))}
                          className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-black/75 text-white hover:bg-destructive opacity-90 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Featured Toggle Pill */}
            <label
              htmlFor="featured-event"
              className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#FFC72C]/45 bg-gradient-to-r from-[#FFC72C]/10 to-transparent cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#FFC72C]/25 text-[#8F0A1B]">
                  <Star className="w-4 h-4" />
                </div>
                <span className="text-sm font-semibold text-foreground">
                  {t('form.featured')}
                </span>
              </div>
              <Checkbox
                id="featured-event"
                checked={isFeatured}
                onCheckedChange={(c) => setIsFeatured(Boolean(c))}
              />
            </label>
          </div>

          <DialogFooter className="mx-0 px-6 py-4 bg-white dark:bg-zinc-900 border-t gap-2">
            <Button variant="outline" onClick={onCloseForm}>
              {t('actions.cancel')}
            </Button>
            <Button
              variant="secondary"
              disabled={isSubmitting || isUploading || !title.trim()}
              onClick={() => handleSubmit('DRAFT')}
            >
              {t('form.saveDraft')}
            </Button>
            <Button
              disabled={isSubmitting || isUploading || !title.trim()}
              onClick={() => handleSubmit('PUBLISHED')}
              className="bg-[#8F0A1B] hover:bg-[#700715] text-white font-semibold"
            >
              {t('form.publishNow')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Events Quick-Pick Modal */}
      <Dialog open={isEditListOpen} onOpenChange={setIsEditListOpen}>
        <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('editEvents')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 py-2">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between gap-3 p-3 rounded-lg border bg-card"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {getLocalizedField(ev.title, ev.titleTa, locale)}
                  </p>
                  <Badge
                    variant="outline"
                    className={`mt-1 text-[10px] ${STATUS_STYLE_MAP[ev.status]}`}
                  >
                    {t(`statuses.${ev.status}`)}
                  </Badge>
                </div>
                <Button size="sm" variant="outline" onClick={() => handleSelectEditEvent(ev)}>
                  <Pencil className="w-3.5 h-3.5 mr-1.5" />
                  {t('actions.edit')}
                </Button>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Manage Gallery Modal */}
      <Dialog open={isGalleryModalOpen} onOpenChange={setIsGalleryModalOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('galleryModal.title')}</DialogTitle>
            <p className="text-xs text-muted-foreground">{t('galleryModal.subtitle')}</p>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>{t('galleryModal.selectEvent')}</Label>
              <Select
                value={selectedGalleryEvent?.id || ''}
                onValueChange={(v) => v && setSelectedGalleryEventId(v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>
                    {selectedGalleryEvent
                      ? getLocalizedField(
                          selectedGalleryEvent.title,
                          selectedGalleryEvent.titleTa,
                          locale,
                        )
                      : t('galleryModal.selectEvent')}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {events.map((ev) => (
                    <SelectItem key={ev.id} value={ev.id}>
                      {getLocalizedField(ev.title, ev.titleTa, locale)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedGalleryEvent && (
              <>
                <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#8F0A1B]/25 hover:border-[#8F0A1B]/60 bg-muted/20 p-5 text-center cursor-pointer transition-all">
                  <input
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    className="hidden"
                    disabled={isUploadingMedia}
                    onChange={(e) => handleQuickGalleryUpload(e.target.files)}
                  />
                  <div className="p-2.5 rounded-full bg-[#8F0A1B]/10 text-[#8F0A1B]">
                    {isUploadingMedia ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Upload className="w-5 h-5" />
                    )}
                  </div>
                  <span className="text-xs font-semibold">{t('form.uploadMedia')}</span>
                </label>

                <div className="grid grid-cols-3 gap-2">
                  {(Array.isArray(selectedGalleryEvent.media)
                    ? selectedGalleryEvent.media
                    : []
                  ).map((m) => (
                    <div key={m.id} className="relative aspect-square rounded-lg overflow-hidden border">
                      {m.type === 'VIDEO' ? (
                        <video src={m.url} className="w-full h-full object-cover" />
                      ) : (
                        <img src={m.url} alt="" className="w-full h-full object-cover" />
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const filtered = (selectedGalleryEvent.media || []).filter(
                            (x) => x.id !== m.id,
                          );
                          onUpdateEvent(selectedGalleryEvent.id, { media: filtered });
                        }}
                        className="absolute top-1 right-1 p-1 rounded-full bg-black/70 text-white hover:bg-destructive cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Archive Events Modal */}
      <Dialog open={isArchiveModalOpen} onOpenChange={setIsArchiveModalOpen}>
        <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('archiveModal.title')}</DialogTitle>
            <p className="text-xs text-muted-foreground">{t('archiveModal.subtitle')}</p>
          </DialogHeader>
          <div className="space-y-2 py-2">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between gap-3 p-3 rounded-lg border bg-card"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {getLocalizedField(ev.title, ev.titleTa, locale)}
                  </p>
                  <Badge
                    variant="outline"
                    className={`mt-1 text-[10px] ${STATUS_STYLE_MAP[ev.status]}`}
                  >
                    {t(`statuses.${ev.status}`)}
                  </Badge>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {ev.status === 'ARCHIVED' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onChangeStatus(ev.id, 'DRAFT')}
                    >
                      <RotateCcw className="w-3.5 h-3.5 mr-1" />
                      {t('actions.restore')}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onChangeStatus(ev.id, 'ARCHIVED')}
                    >
                      <Archive className="w-3.5 h-3.5 mr-1" />
                      {t('actions.archive')}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => onDeleteEvent(ev.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
