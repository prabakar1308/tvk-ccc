import React from 'react';
import { useLocale } from 'next-intl';
import { MultiSelectDropdown } from '@/components/ui/multi-select';
import { useBooths } from '@/hooks/use-booths';
import { shortenBoothName } from '@/lib/booth-utils';
import { Booth } from '@/services/api/booths';

const PINCODE_REGEX = /[\s\-,]*\b\d{6}\b/g;

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function compareBoothNo(a: Booth, b: Booth): number {
  return String(a.boothNo || '').localeCompare(String(b.boothNo || ''), undefined, {
    numeric: true,
    sensitivity: 'base',
  });
}

function getBoothTokenRank(booth: Booth, rawToken: string): number | null {
  const token = rawToken.replace(/^#/, '').trim().toLowerCase();
  if (!token) return 0;

  const rawNo = String(booth.boothNo || '').trim().toLowerCase();
  const normNo = rawNo.replace(/^0+(?=\d)/, '');
  const normToken = token.replace(/^0+(?=\d)/, '');

  // 1. Exact booth number match (e.g. "22" -> booth "22" or "022")
  if (rawNo === token || (normToken !== '' && normNo === normToken)) {
    return 0;
  }

  // 2. Booth number prefix match (e.g. "22" -> "22A", "220".."229")
  if (rawNo.startsWith(token) || (normToken !== '' && normNo.startsWith(normToken))) {
    return 1;
  }

  // 3. Booth number substring match (e.g. "22" -> "122", "322")
  if (rawNo.includes(token) || (normToken !== '' && normNo.includes(normToken))) {
    return 2;
  }

  // 4. Area / Panchayat / Name match (strip 6-digit pincodes to avoid false digit matches)
  const rawName = String(booth.name || '');
  const cleanArea = String(booth.area || '').replace(PINCODE_REGEX, ' ').toLowerCase();
  const cleanPanchayat = String(booth.panchayatRel?.name || '').toLowerCase();
  const cleanName = rawName.replace(PINCODE_REGEX, ' ').toLowerCase();
  const shortName = shortenBoothName(rawName).toLowerCase();

  const isNumericLike = /^\d+[a-z]?$/i.test(token);
  if (isNumericLike) {
    // Allow full 5-6 digit pincode searches to match rawName, while short numbers (like "22")
    // only match standalone numbers in area/name (e.g. "Ward 22"), not partial numbers/pincodes.
    const boundaryRegex = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(token)}(?=$|[^a-z0-9])`, 'i');
    if (
      boundaryRegex.test(cleanArea) ||
      boundaryRegex.test(cleanPanchayat) ||
      boundaryRegex.test(cleanName) ||
      boundaryRegex.test(shortName)
    ) {
      return 3;
    }
    if (token.length >= 5 && rawName.toLowerCase().includes(token)) {
      return 5;
    }
    return null;
  }

  if (cleanArea.includes(token) || cleanPanchayat.includes(token)) {
    return 3;
  }
  if (cleanName.includes(token) || shortName.includes(token)) {
    return 4;
  }
  return null;
}

export function filterAndSortBooths(booths: Booth[], search: string): Booth[] {
  const q = search.trim().toLowerCase();
  if (!q) {
    return [...booths].sort(compareBoothNo);
  }

  const rawTokens = q.split(/\s+/).filter(Boolean);
  const tokens = rawTokens.filter((t) => t !== 'booth' && t !== 'சாவடி');
  const effectiveTokens = tokens.length > 0 ? tokens : rawTokens;

  const matched: Array<{ booth: Booth; bestRank: number; rankSum: number }> = [];

  for (const booth of booths) {
    let bestRank = Infinity;
    let rankSum = 0;
    let allMatch = true;

    for (const token of effectiveTokens) {
      const rank = getBoothTokenRank(booth, token);
      if (rank === null) {
        allMatch = false;
        break;
      }
      if (rank < bestRank) bestRank = rank;
      rankSum += rank;
    }

    if (allMatch) {
      matched.push({ booth, bestRank, rankSum });
    }
  }

  matched.sort((a, b) => {
    if (a.bestRank !== b.bestRank) return a.bestRank - b.bestRank;
    if (a.rankSum !== b.rankSum) return a.rankSum - b.rankSum;
    return compareBoothNo(a.booth, b.booth);
  });

  return matched.map((m) => m.booth);
}

export interface BoothMultiSelectProps {
  value: string[];
  onChange: (value: string[]) => void;
  valueField?: 'boothNo' | 'id';
  displayStyle?: 'badges' | 'comma-separated';
  disabled?: boolean;
  creatable?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
}

export function BoothMultiSelect({
  value,
  onChange,
  valueField = 'boothNo',
  displayStyle = 'comma-separated',
  disabled = false,
  creatable,
  placeholder,
  searchPlaceholder,
  emptyMessage,
}: BoothMultiSelectProps) {
  const locale = useLocale();
  const isTa = locale === 'ta';
  const { data: booths = [], isLoading } = useBooths();

  const sortedBooths = React.useMemo(
    () => [...booths].sort(compareBoothNo),
    [booths],
  );

  const resolvedCreatable = creatable ?? valueField === 'boothNo';

  return (
    <MultiSelectDropdown
      options={sortedBooths}
      value={value}
      onChange={onChange}
      placeholder={
        isLoading
          ? isTa
            ? 'ஏற்றுகிறது...'
            : 'Loading...'
          : placeholder || (isTa ? 'சாவடிகளைத் தேர்ந்தெடுக்கவும்...' : 'Select Booths...')
      }
      searchPlaceholder={
        searchPlaceholder ||
        (isTa ? 'சாவடி எண் அல்லது பெயரைத் தேடவும்...' : 'Search by booth no or name...')
      }
      emptyMessage={emptyMessage || (isTa ? 'சாவடி கிடைக்கவில்லை.' : 'No booth found.')}
      getOptionValue={(booth: Booth & { _id?: string }) =>
        valueField === 'id' ? String(booth.id || booth._id || '') : booth.boothNo
      }
      getOptionLabel={(booth: Booth) =>
        booth.boothNo + (booth.name ? ` - ${booth.name}` : '')
      }
      getOptionBadgeLabel={(booth: Booth) =>
        booth.boothNo +
        (booth.area
          ? ` - ${booth.area}`
          : valueField === 'id' && booth.name
          ? ` - ${booth.name}`
          : '')
      }
      filterOptions={filterAndSortBooths}
      displayStyle={displayStyle}
      disabled={disabled || isLoading}
      creatable={resolvedCreatable}
    />
  );
}
