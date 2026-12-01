'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import {
  MoreVertical,
  Eye,
  FileText,
  ArrowLeftRight,
  Edit2,
  Trash2,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export interface CadreActionsMenuProps<T extends { id: string }> {
  cadre: T;
  variant?: 'table' | 'card';
  onView?: (cadre: T) => void;
  onPrintApplication?: (cadre: T) => void;
  onMoveSwap?: (cadre: T) => void;
  onEdit?: (e: React.MouseEvent, cadre: T) => void;
  onDelete?: (e: React.MouseEvent, id: string) => void;
}

/**
 * Shared dropdown menu consolidating administrator row/tile actions
 * into clear labeled options.
 */
export function CadreActionsMenu<T extends { id: string }>({
  cadre,
  variant = 'table',
  onView,
  onPrintApplication,
  onMoveSwap,
  onEdit,
  onDelete,
}: CadreActionsMenuProps<T>) {
  const locale = useLocale();
  const isTa = locale === 'ta';

  const hasAnyAction = Boolean(
    onView || onPrintApplication || onMoveSwap || onEdit || onDelete
  );
  if (!hasAnyAction) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        type="button"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        aria-label={isTa ? 'செயல்கள்' : 'Actions'}
        title={isTa ? 'செயல்கள்' : 'Actions'}
        className={cn(
          'inline-flex items-center justify-center transition-colors outline-none cursor-pointer',
          variant === 'card'
            ? 'h-7 w-7 rounded-full text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800'
            : 'h-8 w-8 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 border border-transparent hover:border-zinc-200/80 dark:hover:border-zinc-700'
        )}
      >
        <MoreVertical className="w-4 h-4" />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={6}
        className="w-56 p-1.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-xl z-50"
        onClick={(e) => e.stopPropagation()}
      >
        {onView && (
          <DropdownMenuItem
            onClick={(e) => {
              e.stopPropagation();
              onView(cadre);
            }}
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
          >
            <Eye className="w-4 h-4 text-zinc-500" />
            <span>{isTa ? 'விவரங்களை காண்க' : 'View Details'}</span>
          </DropdownMenuItem>
        )}

        {onPrintApplication && (
          <DropdownMenuItem
            onClick={(e) => {
              e.stopPropagation();
              onPrintApplication(cadre);
            }}
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-[#8F0A1B] focus:text-[#8F0A1B] focus:bg-red-50 dark:focus:bg-red-950/30 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#8F0A1B]" />
            <span>
              {isTa ? 'விண்ணப்பப் படிவம் (2026)' : 'Application Form (2026)'}
            </span>
          </DropdownMenuItem>
        )}

        {onMoveSwap && (
          <DropdownMenuItem
            onClick={(e) => {
              e.stopPropagation();
              onMoveSwap(cadre);
            }}
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4 text-amber-600" />
            <span>
              {isTa ? 'பணி மாறுதல் / பரிமாற்றம்' : 'Move / Swap Role'}
            </span>
          </DropdownMenuItem>
        )}

        {onEdit && (
          <DropdownMenuItem
            onClick={(e) => {
              e.stopPropagation();
              onEdit(e, cadre);
            }}
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
          >
            <Edit2 className="w-4 h-4 text-blue-600" />
            <span>{isTa ? 'திருத்து' : 'Edit'}</span>
          </DropdownMenuItem>
        )}

        {onDelete && (
          <>
            {(onView || onPrintApplication || onMoveSwap || onEdit) && (
              <DropdownMenuSeparator className="my-1" />
            )}
            <DropdownMenuItem
              variant="destructive"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(e, cadre.id);
              }}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>{isTa ? 'நீக்கு' : 'Delete'}</span>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
