'use client';

import { useState, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Trophy, CheckCircle2, Pencil, Plus, Trash2 } from 'lucide-react';
import { JourneyHighlightItem, JourneyYearSummary } from '@/services/api/journey';
import { getLocalizedField } from './journey-helpers';

interface YearlyHighlightsProps {
  year: number;
  summary?: JourneyYearSummary;
  isSuperAdmin: boolean;
  onSaveHighlights: (payload: {
    year: number;
    isUpcoming?: boolean;
    highlights: JourneyHighlightItem[];
  }) => Promise<void>;
}

export function YearlyHighlights({
  year,
  summary,
  isSuperAdmin,
  onSaveHighlights,
}: YearlyHighlightsProps) {
  const t = useTranslations('Journey');
  const locale = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const [isUpcoming, setIsUpcoming] = useState(false);
  const [items, setItems] = useState<JourneyHighlightItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const highlights = summary?.highlights ?? [];

  useEffect(() => {
    if (isOpen) {
      setIsUpcoming(summary?.isUpcoming ?? false);
      setItems(highlights.length > 0 ? highlights : [{ text: '', textTa: '' }]);
    }
  }, [isOpen, summary, highlights]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const cleaned = items.filter((item) => item.text.trim() || item.textTa?.trim());
      await onSaveHighlights({ year, isUpcoming, highlights: cleaned });
      setIsOpen(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <Card className="border-amber-200/70 bg-white dark:bg-zinc-900 shadow-xs overflow-hidden rounded-2xl">
        <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2 border-b border-amber-100 bg-gradient-to-r from-amber-50/80 to-orange-50/40">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-100 text-amber-700">
              <Trophy className="w-4 h-4" />
            </div>
            <CardTitle className="text-base font-heading font-bold text-slate-800 dark:text-zinc-100">
              {t('yearlyHighlightsTitle', { year })}
            </CardTitle>
          </div>
          {isSuperAdmin && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-amber-700 hover:bg-amber-100/70"
              onClick={() => setIsOpen(true)}
            >
              <Pencil className="w-3.5 h-3.5 mr-1" />
              {t('editHighlights')}
            </Button>
          )}
        </CardHeader>

        <CardContent className="p-4">
          {highlights.length > 0 ? (
            <ul className="space-y-2.5">
              {highlights.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="text-foreground/90 leading-snug">
                    {getLocalizedField(item.text, item.textTa, locale)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted-foreground py-2">
              {t('noHighlights', { year })}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Super Admin Edit Highlights Modal */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('highlightsForm.title', { year })}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="flex items-center gap-2.5 p-3 rounded-lg bg-muted/50 border">
              <Checkbox
                id="upcoming-toggle"
                checked={isUpcoming}
                onCheckedChange={(checked) => setIsUpcoming(Boolean(checked))}
              />
              <Label htmlFor="upcoming-toggle" className="text-sm font-medium cursor-pointer">
                {t('highlightsForm.upcomingToggle', { year })}
              </Label>
            </div>

            <div className="space-y-3">
              {items.map((item, idx) => (
                <div key={idx} className="p-3 rounded-lg border bg-card space-y-2 relative">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">
                      #{idx + 1}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                      onClick={() => setItems(items.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  <Input
                    placeholder={t('highlightsForm.textEn')}
                    value={item.text}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], text: e.target.value };
                      setItems(next);
                    }}
                  />
                  <Input
                    placeholder={t('highlightsForm.textTa')}
                    value={item.textTa || ''}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], textTa: e.target.value };
                      setItems(next);
                    }}
                  />
                </div>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => setItems([...items, { text: '', textTa: '' }])}
            >
              <Plus className="w-4 h-4 mr-1.5" />
              {t('highlightsForm.addHighlight')}
            </Button>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              {t('actions.cancel')}
            </Button>
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="bg-[#8F0A1B] hover:bg-[#700715] text-white"
            >
              {isSaving ? t('actions.saving') : t('actions.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
