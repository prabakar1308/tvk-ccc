'use client';

import React, { useMemo, useState } from 'react';
import { useLocale } from 'next-intl';
import { getPartyDistrictName } from '@/lib/region-config';
import { Printer, FileText, ChevronDown, ChevronUp, Image as ImageIcon } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { UserAvatar } from '@/components/ui/user-avatar';
import {
  KILAI_POSTS_TA,
  KilaiApplicationFormValues,
  KilaiCadreInput,
  KilaiContextInfo,
  buildDefaultKilaiFormValues,
  printKilaiApplicationFormsPdf,
} from '@/lib/kilai-application-print';

export interface KilaiApplicationPrintDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  cadres: KilaiCadreInput[];
  context?: KilaiContextInfo;
}

interface EditableRowState extends KilaiApplicationFormValues {
  selected: boolean;
  rawName: string;
}

export function KilaiApplicationPrintDialog({
  isOpen,
  onOpenChange,
  cadres,
  context,
}: KilaiApplicationPrintDialogProps) {
  const locale = useLocale();
  const isTa = locale === 'ta';

  const [overrides, setOverrides] = useState<Record<string, Partial<EditableRowState>>>({});
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [prevOpen, setPrevOpen] = useState(isOpen);
  const [cachedCadres, setCachedCadres] = useState<KilaiCadreInput[]>(cadres);

  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setOverrides({});
      setExpandedRowId(null);
      if (cadres.length > 0) {
        setCachedCadres(cadres);
      }
    }
  } else if (isOpen && cadres.length > 0 && cadres !== cachedCadres) {
    setCachedCadres(cadres);
  }

  const effectiveCadres = isOpen && cadres.length > 0 ? cadres : cachedCadres;

  const baseRows = useMemo<EditableRowState[]>(() => {
    return (effectiveCadres || []).map((cadre) => ({
      ...buildDefaultKilaiFormValues(cadre, context),
      selected: true,
      rawName: cadre?.name || '',
    }));
  }, [effectiveCadres, context]);

  const rows = useMemo<EditableRowState[]>(() => {
    return baseRows.map((row) => ({
      ...row,
      ...(overrides[row.id] || {}),
    }));
  }, [baseRows, overrides]);

  const handleOpenChange = (open: boolean) => {
    onOpenChange(open);
  };

  const isSingle = rows.length === 1;
  const selectedRows = useMemo(() => rows.filter((r) => r.selected), [rows]);
  const allSelected = rows.length > 0 && selectedRows.length === rows.length;

  const updateRow = (id: string, patch: Partial<EditableRowState>) => {
    setOverrides((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), ...patch },
    }));
  };

  const toggleAll = (checked: boolean) => {
    setOverrides((prev) => {
      const next = { ...prev };
      for (const row of baseRows) {
        next[row.id] = { ...(next[row.id] || {}), selected: checked };
      }
      return next;
    });
  };

  const handlePrint = () => {
    const toPrint = isSingle ? rows : selectedRows;
    if (toPrint.length === 0) return;
    printKilaiApplicationFormsPdf(toPrint);
  };

  const singleRow = isSingle ? rows[0] : null;

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        className={
          isSingle
            ? 'sm:max-w-[660px] max-h-[92vh] overflow-y-auto'
            : 'sm:max-w-[920px] max-h-[92vh] flex flex-col overflow-hidden'
        }
      >
        <DialogHeader className="pb-3 border-b border-zinc-200/70 dark:border-zinc-800">
          <DialogTitle className="flex items-center gap-2 text-lg font-heading font-bold">
            <FileText className="w-5 h-5 text-[#8F0A1B]" />
            <span>
              {isTa
                ? 'கிளைக் கழக விண்ணப்பப் படிவம் (2026) - அச்சிடு'
                : 'Kilai Application Form (2026) — Review & Print'}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            {isTa
              ? 'அச்சிடுவதற்கு முன் முகவரி, DD எண் மற்றும் விவரங்களை சரிபார்த்து திருத்தலாம்.'
              : 'Review or fill missing fields like Address (முகவரி) and DD No before generating the A4 PDF.'}
          </DialogDescription>
        </DialogHeader>

        {isSingle && singleRow ? (
          <div className="space-y-4 py-2">
            {/* Photo & Header summary */}
            <div className="flex items-center gap-4 p-3.5 rounded-xl bg-amber-50/60 dark:bg-zinc-900 border border-amber-200/70 dark:border-zinc-800">
              <UserAvatar
                src={singleRow.includePhoto ? singleRow.photoUrl : null}
                name={singleRow.nameTa || singleRow.rawName}
                size="lg"
                shape="rounded"
                ring="primary"
              />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm text-zinc-900 dark:text-zinc-100 truncate">
                  {singleRow.nameTa || singleRow.rawName}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {singleRow.postTa || (isTa ? 'பதவி குறிப்பிடப்படவில்லை' : 'No role specified')}
                </p>
                {singleRow.photoUrl ? (
                  <label className="mt-2 inline-flex items-center gap-2 text-xs font-medium cursor-pointer select-none">
                    <Checkbox
                      checked={Boolean(singleRow.includePhoto)}
                      onCheckedChange={(checked) =>
                        updateRow(singleRow.id, { includePhoto: Boolean(checked) })
                      }
                    />
                    <span>
                      {isTa ? 'படிவத்தில் புகைப்படத்தை இணை' : 'Attach photo on printed form'}
                    </span>
                  </label>
                ) : (
                  <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                    <ImageIcon className="w-3.5 h-3.5" />
                    {isTa
                      ? 'புகைப்படம் இல்லை — புகைப்படப் பெட்டி காலியாக அச்சிடப்படும்'
                      : 'No photo uploaded — photo box will print blank'}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">கழக மாவட்டம் (District)</Label>
                <Input
                  value={singleRow.districtTa}
                  onChange={(e) => updateRow(singleRow.id, { districtTa: e.target.value })}
                  placeholder={`எ.கா. ${getPartyDistrictName('ta')}`}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">போட்டியிடும் பதவி (Post)</Label>
                <Input
                  value={singleRow.postTa}
                  onChange={(e) => updateRow(singleRow.id, { postTa: e.target.value })}
                  placeholder="எ.கா. செயலாளர்"
                />
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {KILAI_POSTS_TA.map((post) => (
                    <button
                      key={post}
                      type="button"
                      onClick={() => updateRow(singleRow.id, { postTa: post })}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-colors ${
                        singleRow.postTa === post
                          ? 'bg-[#8F0A1B] text-white border-[#8F0A1B]'
                          : 'bg-zinc-50 hover:bg-zinc-100 text-zinc-700 border-zinc-200'
                      }`}
                    >
                      {post}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-semibold">பெயர் (Name)</Label>
                <Input
                  value={singleRow.nameTa}
                  onChange={(e) => updateRow(singleRow.id, { nameTa: e.target.value })}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-semibold">முகவரி (Address)</Label>
                <Textarea
                  rows={2}
                  value={singleRow.addressTa}
                  onChange={(e) => updateRow(singleRow.id, { addressTa: e.target.value })}
                  placeholder="கதவு எண், தெரு, கிராமம் / வார்டு, ஊராட்சி, ஒன்றியம், மாவட்டம்"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">அலைபேசி எண் (Phone)</Label>
                <Input
                  value={singleRow.phone}
                  onChange={(e) => updateRow(singleRow.id, { phone: e.target.value })}
                  className="font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">உறுப்பினர் அட்டை எண் (Member ID)</Label>
                <Input
                  value={singleRow.memberId}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    updateRow(singleRow.id, { memberId: val, voterId: val });
                  }}
                  className="font-mono uppercase"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  வாக்காளர் அடையாள அட்டை எண் (Voter ID)
                </Label>
                <Input
                  value={singleRow.voterId}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    updateRow(singleRow.id, { voterId: val, memberId: val });
                  }}
                  className="font-mono uppercase"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">ஆதார் எண் (Aadhaar 12 digits)</Label>
                <Input
                  value={singleRow.aadhaarNumber}
                  onChange={(e) =>
                    updateRow(singleRow.id, {
                      aadhaarNumber: e.target.value.replace(/\D/g, '').slice(0, 12),
                    })
                  }
                  maxLength={12}
                  className="font-mono"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-semibold text-[#8F0A1B]">
                  DD எண் (DD Number)
                </Label>
                <Input
                  value={singleRow.ddNumber}
                  onChange={(e) => updateRow(singleRow.id, { ddNumber: e.target.value })}
                  placeholder={
                    isTa ? 'DD எண் (விருப்பமானால் உள்ளிடவும்)' : 'Enter DD Number (optional)'
                  }
                  className="font-mono border-amber-300 focus-visible:ring-[#8F0A1B]/30"
                />
              </div>
            </div>
          </div>
        ) : (
          /* Batch Mode */
          <div className="flex-1 overflow-y-auto py-2 space-y-3 pr-1">
            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={(checked) => toggleAll(Boolean(checked))}
                />
                <span>
                  {isTa
                    ? `அனைத்தையும் தேர்ந்தெடு (${selectedRows.length} / ${rows.length})`
                    : `Select All (${selectedRows.length} / ${rows.length} selected)`}
                </span>
              </label>
              <span className="text-[11px] font-semibold text-muted-foreground">
                {isTa
                  ? `${selectedRows.length} A4 பக்கங்கள் உருவாக்கப்படும்`
                  : `${selectedRows.length} A4 page(s) will be generated`}
              </span>
            </div>

            <div className="space-y-2.5">
              {rows.map((row, idx) => {
                const isExpanded = expandedRowId === row.id;
                return (
                  <div
                    key={row.id}
                    className={`rounded-xl border p-3 transition-colors ${
                      row.selected
                        ? 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900'
                        : 'border-zinc-200/60 bg-zinc-50/70 opacity-60'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex items-center gap-2.5 min-w-[200px]">
                        <Checkbox
                          checked={row.selected}
                          onCheckedChange={(checked) =>
                            updateRow(row.id, { selected: Boolean(checked) })
                          }
                        />
                        <span className="text-xs font-mono font-bold text-muted-foreground w-5">
                          {idx + 1}.
                        </span>
                        <UserAvatar
                          src={row.includePhoto ? row.photoUrl : null}
                          name={row.nameTa || row.rawName}
                          size="sm"
                          shape="rounded"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                            {row.nameTa || row.rawName}
                          </p>
                          <p className="text-[10px] text-muted-foreground truncate">
                            {row.memberId || row.voterId || '-'}
                          </p>
                        </div>
                      </div>

                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <Input
                          value={row.postTa}
                          onChange={(e) => updateRow(row.id, { postTa: e.target.value })}
                          placeholder="பதவி"
                          className="h-8 text-xs"
                        />
                        <Input
                          value={row.addressTa}
                          onChange={(e) => updateRow(row.id, { addressTa: e.target.value })}
                          placeholder="முகவரி"
                          className="h-8 text-xs"
                        />
                        <div className="flex items-center gap-1.5">
                          <Input
                            value={row.ddNumber}
                            onChange={(e) => updateRow(row.id, { ddNumber: e.target.value })}
                            placeholder="DD எண்"
                            className="h-8 text-xs font-mono"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 shrink-0"
                            onClick={() => setExpandedRowId(isExpanded ? null : row.id)}
                            title={isTa ? 'மேலும் திருத்து' : 'Edit all fields'}
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="space-y-1">
                          <Label className="text-[11px]">கழக மாவட்டம்</Label>
                          <Input
                            value={row.districtTa}
                            onChange={(e) => updateRow(row.id, { districtTa: e.target.value })}
                            className="h-8 text-xs"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px]">பெயர்</Label>
                          <Input
                            value={row.nameTa}
                            onChange={(e) => updateRow(row.id, { nameTa: e.target.value })}
                            className="h-8 text-xs"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px]">அலைபேசி எண்</Label>
                          <Input
                            value={row.phone}
                            onChange={(e) => updateRow(row.id, { phone: e.target.value })}
                            className="h-8 text-xs font-mono"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px]">உறுப்பினர் அட்டை எண்</Label>
                          <Input
                            value={row.memberId}
                            onChange={(e) => {
                              const val = e.target.value.toUpperCase();
                              updateRow(row.id, { memberId: val, voterId: val });
                            }}
                            className="h-8 text-xs font-mono uppercase"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px]">வாக்காளர் எண்</Label>
                          <Input
                            value={row.voterId}
                            onChange={(e) => {
                              const val = e.target.value.toUpperCase();
                              updateRow(row.id, { voterId: val, memberId: val });
                            }}
                            className="h-8 text-xs font-mono uppercase"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px]">ஆதார் எண்</Label>
                          <Input
                            value={row.aadhaarNumber}
                            onChange={(e) =>
                              updateRow(row.id, {
                                aadhaarNumber: e.target.value.replace(/\D/g, '').slice(0, 12),
                              })
                            }
                            maxLength={12}
                            className="h-8 text-xs font-mono"
                          />
                        </div>
                        {row.photoUrl && (
                          <label className="sm:col-span-3 inline-flex items-center gap-2 text-xs cursor-pointer">
                            <Checkbox
                              checked={Boolean(row.includePhoto)}
                              onCheckedChange={(checked) =>
                                updateRow(row.id, { includePhoto: Boolean(checked) })
                              }
                            />
                            <span>{isTa ? 'புகைப்படத்தை இணை' : 'Attach photo'}</span>
                          </label>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <DialogFooter className="pt-3 border-t border-zinc-200/70 dark:border-zinc-800 gap-2">
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
            {isTa ? 'ரத்துசெய்' : 'Cancel'}
          </Button>
          <Button
            type="button"
            onClick={handlePrint}
            disabled={isSingle ? !singleRow : selectedRows.length === 0}
            className="bg-[#8F0A1B] hover:bg-[#8F0A1B]/90 text-white font-semibold"
          >
            <Printer className="w-4 h-4 mr-2" />
            {isSingle
              ? isTa
                ? 'விண்ணப்பத்தை அச்சிடு / PDF'
                : 'Print / Save PDF'
              : isTa
              ? `${selectedRows.length} விண்ணப்பங்களை அச்சிடு / PDF`
              : `Print ${selectedRows.length} Forms / PDF`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
