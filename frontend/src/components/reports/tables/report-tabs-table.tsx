'use client';

import React, { useState, useMemo } from 'react';
import { useLocale } from 'next-intl';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  ColumnDef,
  SortingState,
} from '@tanstack/react-table';
import { 
  ArrowUpDown, 
  ChevronLeft, 
  ChevronRight, 
  Download, 
  MoreVertical, 
  Search,
  CheckCircle2
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';

interface ReportTabsTableProps {
  activeTab: 'unions' | 'kilais' | 'wings' | 'activities' | 'booths';
  onChangeTab: (tab: 'unions' | 'kilais' | 'wings' | 'activities' | 'booths') => void;
  data: any[];
  totalRows: number;
  isLoading?: boolean;
  onExport: (format: 'xlsx' | 'csv') => void;
  onSelectRow?: (row: any) => void;
}

export function ReportTabsTable({
  activeTab,
  onChangeTab,
  data = [],
  totalRows = 0,
  isLoading = false,
  onExport,
  onSelectRow,
}: ReportTabsTableProps) {
  const locale = useLocale();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');

  const tabs = [
    { id: 'unions' as const, label: locale === 'ta' ? 'ஒன்றியங்கள்' : 'Unions' },
    { id: 'kilais' as const, label: locale === 'ta' ? 'கிளைகள்' : 'Kilai' },
    { id: 'wings' as const, label: locale === 'ta' ? 'அணிகள்' : 'Wings' },
    { id: 'activities' as const, label: locale === 'ta' ? 'நிகழ்வுகள்' : 'Activities' },
    { id: 'booths' as const, label: locale === 'ta' ? 'வாக்குச்சாவடிகள்' : 'Booths' },
  ];

  // Column definitions dynamically tailored per tab
  const columns = useMemo<ColumnDef<any>[]>(() => {
    switch (activeTab) {
      case 'unions':
        return [
          {
            accessorKey: 'index',
            header: '#',
            cell: (info) => <span className="text-muted-foreground font-semibold">{info.getValue() as number}</span>,
            size: 40,
          },
          {
            accessorKey: 'name',
            header: ({ column }) => (
              <button
                onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
                className="flex items-center gap-1 font-bold text-foreground hover:text-primary transition-colors cursor-pointer"
              >
                <span>{locale === 'ta' ? 'ஒன்றியம் (Ondriyam)' : 'Union (Ondriyam)'}</span>
                <ArrowUpDown className="w-3 h-3 opacity-60" />
              </button>
            ),
            cell: (info) => {
              const row = info.row.original;
              return (
                <div className="font-semibold text-foreground">
                  {locale === 'ta' && row.nameTa ? row.nameTa : row.name}
                </div>
              );
            },
          },
          {
            accessorKey: 'totalKilais',
            header: locale === 'ta' ? 'மொத்த கிளைகள்' : 'Total Kilai',
            cell: (info) => <span className="tabular-nums font-medium">{info.getValue() as number}</span>,
          },
          {
            accessorKey: 'administrators',
            header: locale === 'ta' ? 'நிர்வாகிகள்' : 'Administrators',
            cell: (info) => <span className="tabular-nums font-bold text-foreground">{info.getValue() as number}</span>,
          },
          {
            accessorKey: 'wingsActive',
            header: locale === 'ta' ? 'செயல்பாட்டு அணிகள்' : 'Wings Active',
            cell: (info) => <span className="tabular-nums font-medium">{info.getValue() as number}</span>,
          },
          {
            accessorKey: 'activitiesOct',
            header: locale === 'ta' ? 'நிகழ்வுகள் (Oct)' : 'Activities (Oct)',
            cell: (info) => <span className="tabular-nums font-medium">{info.getValue() as number}</span>,
          },
          {
            accessorKey: 'completion',
            header: locale === 'ta' ? 'நிறைவு நிலை' : 'Completion',
            cell: (info) => {
              const val = info.getValue() as number;
              return (
                <div className="flex items-center gap-2 w-32">
                  <span className="text-xs font-bold tabular-nums w-8">{val}%</span>
                  <div className="h-2 flex-1 bg-muted/60 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-emerald-500 rounded-full" 
                      style={{ width: `${Math.min(100, val)}%` }} 
                    />
                  </div>
                </div>
              );
            },
          },
          {
            accessorKey: 'status',
            header: locale === 'ta' ? 'நிலை' : 'Status',
            cell: () => (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200/50">
                Active
              </span>
            ),
          },
          {
            accessorKey: 'lastActivity',
            header: ({ column }) => (
              <button
                onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
                className="flex items-center gap-1 font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <span>{locale === 'ta' ? 'கடைசி நிகழ்வு' : 'Last Activity'}</span>
                <ArrowUpDown className="w-3 h-3 opacity-60" />
              </button>
            ),
            cell: (info) => (
              <span className="text-muted-foreground text-xs">{info.getValue() as string}</span>
            ),
          },
          {
            id: 'actions',
            cell: () => (
              <DropdownMenu>
                <DropdownMenuTrigger className="p-1 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors outline-none cursor-pointer">
                  <MoreVertical className="w-4 h-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-36">
                  <DropdownMenuItem className="text-xs cursor-pointer">
                    {locale === 'ta' ? 'விவரம் பார்க்க' : 'View Details'}
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-xs cursor-pointer">
                    {locale === 'ta' ? 'அறிக்கை ஏற்றுமதி' : 'Export Union'}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ),
          },
        ];

      case 'kilais':
        return [
          { accessorKey: 'index', header: '#', size: 40 },
          {
            accessorKey: 'name',
            header: locale === 'ta' ? 'கிளை பெயர்' : 'Kilai Name',
            cell: (info) => {
              const row = info.row.original;
              return <span className="font-semibold text-foreground">{locale === 'ta' && row.nameTa ? row.nameTa : row.name}</span>;
            },
          },
          { accessorKey: 'unionName', header: locale === 'ta' ? 'ஒன்றியம்' : 'Union' },
          { accessorKey: 'secretaryName', header: locale === 'ta' ? 'செயலாளர்' : 'Secretary' },
          { accessorKey: 'administrators', header: locale === 'ta' ? 'நிர்வாகிகள்' : 'Administrators' },
          { accessorKey: 'booths', header: locale === 'ta' ? 'வாக்குச்சாவடிகள்' : 'Booths' },
          {
            accessorKey: 'healthScore',
            header: locale === 'ta' ? 'செயல்திறன் புள்ளி' : 'Health Score',
            cell: (info) => (
              <span className="inline-flex px-2 py-0.5 rounded-md text-xs font-bold bg-primary/10 text-primary">
                {info.getValue() as number}/100
              </span>
            ),
          },
          {
            accessorKey: 'status',
            header: locale === 'ta' ? 'நிலை' : 'Status',
            cell: (info) => (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                {info.getValue() as string}
              </span>
            ),
          },
          { accessorKey: 'lastActivity', header: locale === 'ta' ? 'கடைசி நிகழ்வு' : 'Last Activity' },
        ];

      case 'wings':
        return [
          { accessorKey: 'index', header: '#', size: 40 },
          {
            accessorKey: 'name',
            header: locale === 'ta' ? 'அணிப் பெயர்' : 'Wing Name',
            cell: (info) => {
              const row = info.row.original;
              return (
                <div className="flex items-center gap-2 font-semibold text-foreground">
                  <span className={`w-2.5 h-2.5 rounded-full ${row.color || 'bg-primary'}`} />
                  <span>{locale === 'ta' && row.nameTa ? row.nameTa : row.name}</span>
                </div>
              );
            },
          },
          { accessorKey: 'totalCadres', header: locale === 'ta' ? 'உறுப்பினர்கள்' : 'Total Cadres' },
          { accessorKey: 'activitiesCount', header: locale === 'ta' ? 'கள நிகழ்வுகள்' : 'Activities Logged' },
          {
            accessorKey: 'penetration',
            header: locale === 'ta' ? 'ஊடுருவல்' : 'Penetration',
            cell: (info) => (
              <div className="flex items-center gap-2 w-28">
                <span className="text-xs font-bold">{info.getValue() as number}%</span>
                <div className="h-2 flex-1 bg-muted/60 rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${info.getValue() as number}%` }} />
                </div>
              </div>
            ),
          },
        ];

      case 'activities':
        return [
          { accessorKey: 'index', header: '#', size: 40 },
          {
            accessorKey: 'title',
            header: locale === 'ta' ? 'நிகழ்வுத் தலைப்பு' : 'Event Title',
            cell: (info) => {
              const row = info.row.original;
              return <span className="font-semibold text-foreground">{locale === 'ta' && row.titleTa ? row.titleTa : row.title}</span>;
            },
          },
          {
            accessorKey: 'type',
            header: locale === 'ta' ? 'வகை' : 'Type',
            cell: (info) => (
              <Badge variant="outline" className="font-bold text-[10px]">
                {info.getValue() as string}
              </Badge>
            ),
          },
          { accessorKey: 'date', header: locale === 'ta' ? 'தேதி' : 'Date' },
          { accessorKey: 'participants', header: locale === 'ta' ? 'பங்கேற்பாளர்கள்' : 'Participants' },
          { accessorKey: 'location', header: locale === 'ta' ? 'இடம்' : 'Location' },
          { accessorKey: 'unionName', header: locale === 'ta' ? 'ஒன்றியம்' : 'Union' },
        ];

      case 'booths':
        return [
          { accessorKey: 'index', header: '#', size: 40 },
          { accessorKey: 'boothNo', header: locale === 'ta' ? 'சாவடி எண்' : 'Booth No' },
          { accessorKey: 'name', header: locale === 'ta' ? 'சாவடி பெயர்' : 'Booth Name' },
          { accessorKey: 'unionName', header: locale === 'ta' ? 'ஒன்றியம்' : 'Union' },
          { accessorKey: 'totalVoters', header: locale === 'ta' ? 'மொத்த வாக்காளர்கள்' : 'Total Voters' },
          { accessorKey: 'maleVoters', header: locale === 'ta' ? 'ஆண்கள்' : 'Male' },
          { accessorKey: 'femaleVoters', header: locale === 'ta' ? 'பெண்கள்' : 'Female' },
          {
            accessorKey: 'status',
            header: locale === 'ta' ? 'முகவர் நிலை' : 'Agent Status',
            cell: (info) => {
              const st = info.getValue() as string;
              const isCovered = st === 'Covered';
              const isPartial = st === 'Partial';
              return (
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    isCovered
                      ? 'bg-emerald-50 text-emerald-700'
                      : isPartial
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {st}
                </span>
              );
            },
          },
        ];

      default:
        return [];
    }
  }, [activeTab, locale]);

  // Fallback visual data if query returns fewer rows
  const tableData = useMemo(() => {
    if (data.length > 0) return data;
    if (activeTab === 'unions') {
      return [
        { index: 1, id: '1', name: 'Thenkizhakku Ondriyam', nameTa: 'தென்கிழக்கு ஒன்றியம்', totalKilais: 29, administrators: 420, wingsActive: 8, activitiesOct: 64, completion: 92, status: 'Active', lastActivity: 'Oct 30, 2026' },
        { index: 2, id: '2', name: 'Vadakku Ondriyam', nameTa: 'வடக்கு ஒன்றியம்', totalKilais: 27, administrators: 350, wingsActive: 7, activitiesOct: 52, completion: 88, status: 'Active', lastActivity: 'Oct 28, 2026' },
        { index: 3, id: '3', name: 'Merku Ondriyam', nameTa: 'மேற்கு ஒன்றியம்', totalKilais: 31, administrators: 290, wingsActive: 8, activitiesOct: 46, completion: 84, status: 'Active', lastActivity: 'Oct 27, 2026' },
        { index: 4, id: '4', name: 'Therkku Ondriyam', nameTa: 'தெற்கு ஒன்றியம்', totalKilais: 28, administrators: 250, wingsActive: 7, activitiesOct: 38, completion: 80, status: 'Active', lastActivity: 'Oct 25, 2026' },
        { index: 5, id: '5', name: 'Kizhakku Ondriyam', nameTa: 'கிழக்கு ஒன்றியம்', totalKilais: 24, administrators: 210, wingsActive: 6, activitiesOct: 32, completion: 78, status: 'Active', lastActivity: 'Oct 24, 2026' },
      ];
    }
    return [];
  }, [data, activeTab]);

  const table = useReactTable({
    data: tableData,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 8 } },
  });

  return (
    <div className="bg-white dark:bg-zinc-900 border border-border/70 rounded-xl shadow-xs overflow-hidden">
      {/* Tabs Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 sm:px-4 border-b border-border/60 bg-muted/20">
        {/* Tab Buttons */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 custom-scrollbar">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onChangeTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#8F0A1B] text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Right Tools: Search & Export */}
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-48">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={locale === 'ta' ? 'தேடுக...' : 'Filter table...'}
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              className="h-8 pl-8 text-xs bg-white dark:bg-zinc-950 border-border/70 rounded-lg"
            />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-white dark:bg-zinc-950 border border-border/80 text-xs font-semibold hover:border-primary/40 shadow-xs transition-colors cursor-pointer outline-none">
              <Download className="w-3.5 h-3.5 text-muted-foreground" />
              <span>{locale === 'ta' ? 'ஏற்றுமதி' : 'Export'}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem onClick={() => onExport('xlsx')} className="text-xs cursor-pointer">
                Excel (.xlsx)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExport('csv')} className="text-xs cursor-pointer">
                CSV Format (.csv)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Table Surface */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-border/60 bg-muted/30">
                {headerGroup.headers.map((header) => (
                  <th key={header.id} className="py-2.5 px-3.5 font-bold text-muted-foreground text-[11px] uppercase tracking-wider">
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border/40">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="text-center py-8 text-muted-foreground">
                  {locale === 'ta' ? 'தரவு எதுவும் இல்லை' : 'No records found'}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onSelectRow && onSelectRow(row.original)}
                  className="hover:bg-muted/40 transition-colors cursor-pointer"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="py-2.5 px-3.5">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex items-center justify-between p-3 border-t border-border/60 text-xs text-muted-foreground">
        <div>
          Showing {table.getRowModel().rows.length} of {totalRows || tableData.length} entries
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="h-7 px-2 text-xs"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </Button>
          <span className="font-semibold text-foreground px-2">
            Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount() || 1}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="h-7 px-2 text-xs"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
