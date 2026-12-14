'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useUnions } from '@/hooks/use-unions';
import { useKilais } from '@/hooks/use-kilais';
import { useBooths } from '@/hooks/use-booths';
import { useDistricts } from '@/hooks/use-districts';
import { useState } from 'react';
import { useLocale } from 'next-intl';
import { FileText, Printer, X, Lock } from "lucide-react";
import { UserAvatar } from "@/components/ui/user-avatar";
import { translatePersonNameToTamil } from '@/lib/name-translations';
import { formatDesignation } from '@/components/cadre-card';
import { KilaiApplicationPrintDialog } from '@/components/kilai-application-print-dialog';
import { useUser } from '@/contexts/user-context';
import { getPartyDistrictName } from '@/lib/region-config';

export interface CadreViewDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  cadre: any;
}

export function CadreViewDialog({
  isOpen,
  onOpenChange,
  cadre
}: CadreViewDialogProps) {
  const { data: districts = [] } = useDistricts();
  const { data: unions = [] } = useUnions();
  const { data: kilais = [] } = useKilais();
  const { data: booths = [] } = useBooths();
  const locale = useLocale();
  const { user, isKilaiScoped } = useUser();
  const isCadreMasked =
    Boolean(cadre?.isMasked) ||
    (isKilaiScoped && (cadre?.level !== 'KILAI' || cadre?.homeKilaiId !== user?.homeKilaiId));
  const canPrintApplicationForm =
    cadre?.level === 'KILAI' &&
    (!isKilaiScoped || (Boolean(cadre?.homeKilaiId) && cadre.homeKilaiId === user?.homeKilaiId));
  
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>('');
  const [isPrintAppOpen, setIsPrintAppOpen] = useState(false);

  if (!cadre) return null;

  const displayName = cadre.name
    ? (locale === 'ta'
        ? (cadre.nameTa || cadre.tamilName || translatePersonNameToTamil(cadre.name))
        : cadre.name)
    : (locale === 'ta' ? 'நிர்வாகி' : 'Administrator');

  const district = districts.find((d: any) => String(d.id) === cadre.districtId);
  const union = unions.find((u: any) => String(u.id || u._id) === cadre.unionId);
  const kilai = kilais.find((k: any) => String(k.id || k._id) === cadre.homeKilaiId);
  const booth = booths.find((b: any) => b.boothNo === cadre.boothNo);

  const getRoleBadge = (role: string | undefined, level: string) => {
    const displayRole = formatDesignation(role, locale);
    if (level === 'DISTRICT') {
      return <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-[#8F0A1B] text-white border border-[#8F0A1B]/20 shadow-sm">{displayRole}</span>;
    }
    if (level === 'UNION') {
      return <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-amber-500 text-white border border-amber-600/20 shadow-sm">{displayRole}</span>;
    }
    return <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">{displayRole}</span>;
  };

  const openPreview = (url: string, title: string) => {
    setPreviewUrl(url);
    setPreviewTitle(title);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>View Administrator Details</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Administrative credentials, contact information, and organizational assignments.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 pt-4">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 p-4 rounded-2xl bg-gradient-to-br from-primary/5 via-zinc-50 to-primary/10 dark:from-primary/10 dark:via-zinc-900 dark:to-primary/5 border border-primary/15 shadow-sm">
             <div className="flex flex-col items-center gap-1.5 shrink-0">
               <UserAvatar 
                 src={cadre.photoUrl} 
                 name={displayName} 
                 size="2xl" 
                 ring="primary" 
                 elevation="glow" 
                 showZoomOnHover={Boolean(cadre.photoUrl)}
                 onZoomClick={cadre.photoUrl ? () => openPreview(cadre.photoUrl, displayName) : undefined}
               />
               {cadre.photoUrl && (
                 <span className="text-[10px] font-semibold text-primary/70 hover:text-primary cursor-pointer transition-colors">
                   Click to enlarge
                 </span>
               )}
             </div>
             <div className="flex-1 text-center sm:text-left pt-1">
                <h3 className="text-2xl font-black text-gray-900 dark:text-zinc-100 tracking-tight">{displayName}</h3>
                <div className="mt-1.5 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <span className="text-xs font-mono font-bold text-muted-foreground bg-white dark:bg-zinc-800 px-2.5 py-0.5 rounded-full border border-gray-200 dark:border-zinc-700 shadow-2xs">{cadre.memberId || cadre.voterId}</span>
                  <span className="text-gray-300 dark:text-zinc-600">•</span>
                  {getRoleBadge(cadre.role, cadre.level)}
                </div>
                {cadre.wing && (
                  <div className="mt-2 text-xs font-semibold text-primary inline-flex items-center gap-1.5 bg-primary/10 px-2.5 py-1 rounded-md">
                    <span>{cadre.wing.name}</span>
                  </div>
                )}
             </div>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-6">
            {isCadreMasked && (
              <div className="col-span-2 flex items-center gap-2.5 p-3 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-700 dark:text-zinc-300">
                <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  {locale === 'ta'
                    ? 'பிற பிரிவு நிர்வாகிகளின் தனிப்பட்ட விவரங்கள் (தொலைபேசி, ஆதார், வாக்காளர் எண், ஆவணங்கள்) பகுதியாக மறைக்கப்பட்டுள்ளன.'
                    : 'Protected view: Aadhaar, Voter ID, full phone number, and verification documents are partially masked for administrators outside your Kilai.'}
                </span>
              </div>
            )}
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Member ID / Voter ID</Label>
              <div className="font-mono font-bold text-gray-900 dark:text-zinc-100">{cadre.memberId || cadre.voterId || '-'}</div>
            </div>

            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Aadhaar No</Label>
              <div className="font-medium text-gray-900 dark:text-zinc-100">{cadre.aadhaarNumber || '-'}</div>
            </div>

            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Phone No</Label>
              <div className="font-medium text-gray-900 dark:text-zinc-100">{cadre.phone || '-'}</div>
            </div>

            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Level</Label>
              <div className="font-medium text-gray-900 dark:text-zinc-100 capitalize">{cadre.level?.toLowerCase() || '-'}</div>
            </div>

            {cadre.level === 'DISTRICT' && (
              <div className="space-y-1">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">District</Label>
                <div className="font-medium text-gray-900 dark:text-zinc-100">{district?.name || cadre.district?.name || getPartyDistrictName(locale)}</div>
              </div>
            )}

            {(cadre.level === 'UNION' || cadre.level === 'KILAI') && (
              <div className="space-y-1">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">Union</Label>
                <div className="font-medium text-gray-900 dark:text-zinc-100">{union?.name || cadre.union?.name || '-'}</div>
              </div>
            )}

            {cadre.level === 'KILAI' && (
              <div className="space-y-1">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">Kilai</Label>
                <div className="font-medium text-gray-900 dark:text-zinc-100">{kilai?.name || cadre.homeKilai?.name || '-'}</div>
              </div>
            )}

            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Panchayat</Label>
              <div className="font-medium text-gray-900 dark:text-zinc-100">{cadre.panchayat || cadre.area || '-'}</div>
            </div>

            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Village</Label>
              <div className="font-medium text-gray-900 dark:text-zinc-100">{cadre.village || '-'}</div>
            </div>

            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Booth No.</Label>
              <div className="font-medium text-gray-900 dark:text-zinc-100">
                {cadre.boothNo ? (booth ? `${booth.boothNo} - ${booth.area || booth.name}` : cadre.boothNo) : '-'}
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Gender</Label>
              <div className="font-medium text-gray-900 dark:text-zinc-100">
                {locale === 'ta'
                  ? (cadre.gender === 'Female' ? 'பெண்' : cadre.gender === '3rd Gender' ? 'மூன்றாம் பாலினம்' : 'ஆண்')
                  : (cadre.gender || 'Male')}
              </div>
            </div>

            {(cadre.dateOfBirth || cadre.dob) && (
              <div className="space-y-1">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">Date of Birth</Label>
                <div className="font-medium text-gray-900 dark:text-zinc-100">{cadre.dateOfBirth || cadre.dob}</div>
              </div>
            )}

            {cadre.remarks && (
              <div className="col-span-2 space-y-1">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">Remarks</Label>
                <div className="font-medium text-gray-900 dark:text-zinc-100 text-sm whitespace-pre-wrap">{cadre.remarks}</div>
              </div>
            )}
          </div>

          {(cadre.attachments?.membershipCard || cadre.attachments?.aadhaarPhoto || cadre.attachments?.voterIdPhoto) && (
            <div className="pt-4 border-t space-y-4">
              <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Verification Documents</h3>
              <div className="flex flex-wrap gap-4">
                {cadre.attachments?.membershipCard && (
                  <div className="space-y-2">
                    <Label className="text-center block text-xs font-semibold text-red-700 dark:text-red-400">TVK Card</Label>
                    <button type="button" onClick={() => openPreview(cadre.attachments.membershipCard, 'TVK Membership Card')} className="block w-24 h-24 border rounded-xl overflow-hidden hover:opacity-80 transition-opacity bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary shadow-xs">
                      {cadre.attachments.membershipCard.includes('blob:') || cadre.attachments.membershipCard.match(/\.(jpeg|jpg|gif|png|webp)$/i) ? (
                        <img src={cadre.attachments.membershipCard} alt="TVK Membership Card" className="w-full h-full object-cover" />
                      ) : (
                        <div className="flex flex-col items-center justify-center w-full h-full text-muted-foreground">
                          <FileText className="w-8 h-8 mb-1 text-red-500" />
                          <span className="text-[10px] font-bold">Doc</span>
                        </div>
                      )}
                    </button>
                  </div>
                )}
                {cadre.attachments?.aadhaarPhoto && (
                  <div className="space-y-2">
                    <Label className="text-center block text-xs font-semibold">Aadhaar</Label>
                    <button type="button" onClick={() => openPreview(cadre.attachments.aadhaarPhoto, 'Aadhaar Document')} className="block w-24 h-24 border rounded-xl overflow-hidden hover:opacity-80 transition-opacity bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary shadow-xs">
                      {cadre.attachments.aadhaarPhoto.includes('blob:') || cadre.attachments.aadhaarPhoto.match(/\.(jpeg|jpg|gif|png|webp)$/i) ? (
                        <img src={cadre.attachments.aadhaarPhoto} alt="Aadhaar" className="w-full h-full object-cover" />
                      ) : (
                        <div className="flex flex-col items-center justify-center w-full h-full text-muted-foreground">
                          <FileText className="w-8 h-8 mb-1" />
                          <span className="text-[10px] font-bold">Doc</span>
                        </div>
                      )}
                    </button>
                  </div>
                )}
                {cadre.attachments?.voterIdPhoto && (
                  <div className="space-y-2">
                    <Label className="text-center block text-xs font-semibold">Voter ID</Label>
                    <button type="button" onClick={() => openPreview(cadre.attachments.voterIdPhoto, 'Voter ID Document')} className="block w-24 h-24 border rounded-xl overflow-hidden hover:opacity-80 transition-opacity bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary shadow-xs">
                      {cadre.attachments.voterIdPhoto.includes('blob:') || cadre.attachments.voterIdPhoto.match(/\.(jpeg|jpg|gif|png|webp)$/i) ? (
                        <img src={cadre.attachments.voterIdPhoto} alt="Voter ID" className="w-full h-full object-cover" />
                      ) : (
                        <div className="flex flex-col items-center justify-center w-full h-full text-muted-foreground">
                          <FileText className="w-8 h-8 mb-1" />
                          <span className="text-[10px] font-bold">Doc</span>
                        </div>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter className="pt-4 border-t gap-2">
            {canPrintApplicationForm && (
              <Button
                type="button"
                onClick={() => setIsPrintAppOpen(true)}
                className="bg-[#8F0A1B] hover:bg-[#8F0A1B]/90 text-white font-semibold"
              >
                <Printer className="w-4 h-4 mr-2" />
                {locale === 'ta' ? 'விண்ணப்பப் படிவம் (2026)' : 'Application Form (2026)'}
              </Button>
            )}
            <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>

    {canPrintApplicationForm && (
      <KilaiApplicationPrintDialog
        isOpen={isPrintAppOpen}
        onOpenChange={setIsPrintAppOpen}
        cadres={cadre ? [cadre] : []}
        context={{
          districtName: district?.name || cadre?.district?.name,
          districtNameTa: (district as { translations?: { ta?: { name?: string } } } | undefined)?.translations?.ta?.name,
          unionName: union?.name || cadre?.union?.name,
          unionNameTa: (union as { translations?: { ta?: { name?: string } } } | undefined)?.translations?.ta?.name,
          panchayatName: cadre?.panchayat || cadre?.area,
          kilaiName: kilai?.name || cadre?.homeKilai?.name,
          kilaiNameTa:
            (kilai as { tamilName?: string; translations?: { ta?: { name?: string } } } | undefined)?.tamilName ||
            (kilai as { translations?: { ta?: { name?: string } } } | undefined)?.translations?.ta?.name,
          villageName: cadre?.village,
        }}
      />
    )}

    <Dialog open={!!previewUrl} onOpenChange={(open) => !open && setPreviewUrl(null)}>
      <DialogContent className="max-w-[95vw] md:max-w-[80vw] h-[95vh] p-0 flex flex-col border-none overflow-hidden bg-black/95">
        <div className="flex justify-between items-center p-4 text-white z-10 bg-black/50 backdrop-blur-sm shadow-sm absolute top-0 left-0 right-0">
          <h3 className="text-lg font-semibold">{previewTitle}</h3>
        </div>
        <div className="flex-1 w-full h-full flex items-center justify-center p-4 pt-16 pb-12">
          {previewUrl && (
            previewUrl.includes('blob:') || previewUrl.match(/\.(jpeg|jpg|gif|png)$/i) ? (
              <img src={previewUrl} alt={previewTitle} className="max-w-full max-h-full object-contain rounded-md shadow-2xl" />
            ) : (
              <iframe src={previewUrl} className="w-full h-full bg-white rounded-md shadow-2xl" title={previewTitle} />
            )
          )}
        </div>
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
          <Button variant="secondary" className="rounded-full shadow-lg" onClick={() => setPreviewUrl(null)}>Close Preview</Button>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}
