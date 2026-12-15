import * as React from "react"
import { Check, ChevronsUpDown, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

export interface MultiSelectDropdownProps {
  options: any[];
  value: string[];
  onChange: (value: string[]) => void;
  
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  createLabel?: string;
  
  getOptionValue: (option: any) => string;
  getOptionLabel: (option: any) => string;
  getOptionBadgeLabel?: (option: any) => string;
  filterOptions?: (options: any[], search: string) => any[];
  
  displayStyle?: 'badges' | 'comma-separated';
  disabled?: boolean;
  creatable?: boolean;
}

export function MultiSelectDropdown({
  options,
  value = [],
  onChange,
  placeholder = "Select items...",
  searchPlaceholder = "Search...",
  emptyMessage = "No items found.",
  createLabel = "Create:",
  getOptionValue,
  getOptionLabel,
  getOptionBadgeLabel,
  filterOptions,
  displayStyle = 'comma-separated',
  disabled = false,
  creatable = true,
}: MultiSelectDropdownProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [highlightedValue, setHighlightedValue] = React.useState("");
  const listRef = React.useRef<HTMLDivElement>(null);

  const filteredOptions = React.useMemo(() => {
    const trimmed = search.trim();
    if (!trimmed) return options;
    if (filterOptions) {
      return filterOptions(options, search);
    }
    const tokens = trimmed.toLowerCase().split(/\s+/).filter(Boolean);
    return options.filter((option) => {
      const optVal = String(getOptionValue(option) ?? "").toLowerCase();
      const optLabel = String(getOptionLabel(option) ?? "").toLowerCase();
      const altName =
        typeof option === "object" && option !== null && "nameTa" in option && option.nameTa
          ? String(option.nameTa).toLowerCase()
          : "";
      const haystack = `${optVal} ${optLabel} ${altName}`;
      return tokens.every((token) => haystack.includes(token));
    });
  }, [options, search, filterOptions, getOptionValue, getOptionLabel]);

  const firstItemValue = React.useMemo(() => {
    if (filteredOptions.length === 0) return "";
    const first = filteredOptions[0];
    return `${getOptionValue(first)} ${getOptionLabel(first)}`.trim();
  }, [filteredOptions, getOptionValue, getOptionLabel]);

  const activeCommandValue = highlightedValue || firstItemValue;

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    setHighlightedValue("");
    if (!nextOpen) {
      setSearch("");
    }
  };

  const handleSearchChange = (nextSearch: string) => {
    setSearch(nextSearch);
    setHighlightedValue("");
  };

  React.useEffect(() => {
    if (!open) return;
    const resetScroll = () => {
      if (listRef.current) {
        listRef.current.scrollTop = 0;
      }
    };
    resetScroll();
    const rafId = requestAnimationFrame(resetScroll);
    return () => cancelAnimationFrame(rafId);
  }, [open, search]);

  const handleSelect = (currentValue: string) => {
    const opt = options.find((o) => getOptionValue(o) === currentValue);
    const altValue = opt && typeof opt === 'object' && 'nameTa' in opt ? (opt as any).nameTa : null;

    const isSelected = value.includes(currentValue) || (altValue ? value.includes(altValue) : false);
    if (isSelected) {
      onChange(value.filter((v) => v !== currentValue && v !== altValue));
    } else {
      onChange([...value, currentValue]);
    }
  };

  const handleCreate = (currentValue: string) => {
    const trimmed = currentValue.trim();
    if (!trimmed) return;
    if (!value.includes(trimmed)) {
      onChange([...value, trimmed]);
    }
    setSearch("");
  };

  const clearSelection = (e: React.MouseEvent | React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onChange([]);
  };

  const removeSingleSelection = (e: React.MouseEvent, itemValue: string) => {
    e.preventDefault();
    e.stopPropagation();
    const opt = options.find((o) => {
      const v = getOptionValue(o);
      return v === itemValue || (typeof o === 'object' && o !== null && ('nameTa' in o && o.nameTa === itemValue));
    });
    const altValue = opt && typeof opt === 'object' && 'nameTa' in opt ? (opt as any).nameTa : null;
    onChange(value.filter((v) => v !== itemValue && v !== altValue));
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger 
        render={
          <Button 
            variant="outline" 
            role="combobox" 
            aria-expanded={open} 
            disabled={disabled}
            className={cn(
              "w-full justify-between font-medium h-auto min-h-9 rounded-lg border-input bg-zinc-50/75 px-3 py-1.5 text-base sm:text-sm shadow-[0_1px_2px_0_rgb(0_0_0/0.03)] hover:bg-zinc-50 hover:border-zinc-400 focus-visible:border-primary focus-visible:bg-background focus-visible:ring-3 focus-visible:ring-primary/15 dark:bg-zinc-900/50 dark:hover:bg-zinc-900 dark:hover:border-zinc-600 flex items-center",
              value.length === 0 && "font-normal text-muted-foreground/75"
            )} 
          />
        }
      >
        <div className="flex-1 flex flex-wrap gap-1 py-0.5 items-center max-w-[calc(100%-2rem)] text-left">
          {value.length > 0 ? (
            displayStyle === 'badges' ? (
              value.map((val) => {
                const opt = options.find((o) => {
                  const v = getOptionValue(o);
                  return v === val || (typeof o === 'object' && o !== null && ('nameTa' in o && o.nameTa === val));
                });
                const badgeText = opt ? (getOptionBadgeLabel ? getOptionBadgeLabel(opt) : getOptionLabel(opt)) : val;
                return (
                  <span 
                    key={val} 
                    className="inline-flex items-center gap-1 rounded bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground"
                    onClick={(e) => removeSingleSelection(e, val)}
                  >
                    {badgeText}
                    <X className="h-3 w-3 hover:text-destructive cursor-pointer shrink-0" />
                  </span>
                );
              })
            ) : (
              <span className="block truncate w-full pr-2">
                {value.map(val => {
                   const opt = options.find((o) => {
                     const v = getOptionValue(o);
                     return v === val || (typeof o === 'object' && o !== null && ('nameTa' in o && o.nameTa === val));
                   });
                   return opt ? getOptionLabel(opt) : val;
                }).join(', ')}
              </span>
            )
          ) : (
            placeholder
          )}
        </div>
        
        <div className="flex items-center gap-1 ml-2 shrink-0">
          {value.length > 0 && (
            <div 
              role="button"
              tabIndex={0}
              className="p-0.5 rounded-sm hover:bg-muted/50 text-muted-foreground hover:text-destructive cursor-pointer transition-colors"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onClick={clearSelection}
            >
              <X className="h-4 w-4" />
            </div>
          )}
          <ChevronsUpDown className="h-4 w-4 opacity-50" />
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--anchor-width)] min-w-[240px] p-0" align="start">
        <Command
          shouldFilter={false}
          value={activeCommandValue}
          onValueChange={setHighlightedValue}
        >
          <CommandInput 
            placeholder={searchPlaceholder} 
            value={search}
            onValueChange={handleSearchChange}
          />
          <CommandList ref={listRef} className="max-h-60">
            <CommandEmpty>
              {creatable && search.trim().length > 0 ? (
                <div 
                  className="px-2 py-1.5 text-sm cursor-pointer hover:bg-accent hover:text-accent-foreground flex items-center gap-1.5"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onClick={() => {
                    handleCreate(search);
                    handleOpenChange(false);
                  }}
                >
                  <span className="text-muted-foreground mr-1">{createLabel}</span>
                  <span className="font-semibold text-foreground">"{search.trim()}"</span>
                </div>
              ) : (
                emptyMessage
              )}
            </CommandEmpty>
            <CommandGroup>
              {filteredOptions.map((option) => {
                const optionValue = getOptionValue(option);
                const isSelected = value.includes(optionValue) || 
                  (typeof option === 'object' && option !== null && 'nameTa' in option && value.includes(option.nameTa));
                const label = getOptionLabel(option);
                return (
                  <CommandItem
                    key={optionValue}
                    value={`${optionValue} ${label}`.trim()}
                    onSelect={() => handleSelect(optionValue)}
                  >
                    <Check 
                      className={cn(
                        "mr-2 h-4 w-4",
                        isSelected ? "opacity-100" : "opacity-0"
                      )} 
                    />
                    {label}
                  </CommandItem>
                );
              })}
              {creatable && search.trim().length > 0 && !options.some(opt => getOptionLabel(opt).toLowerCase() === search.trim().toLowerCase() || getOptionValue(opt).toLowerCase() === search.trim().toLowerCase()) && (
                <CommandItem
                  value={`create-${search.trim()}`}
                  onSelect={() => {
                    handleCreate(search);
                  }}
                >
                  <span className="text-muted-foreground mr-1">{createLabel}</span>
                  <span className="font-semibold text-foreground">"{search.trim()}"</span>
                </CommandItem>
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
