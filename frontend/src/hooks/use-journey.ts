import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  journeyApi,
  JourneyFilter,
  CreateJourneyEventPayload,
  UpdateJourneyEventPayload,
  JourneyEventStatus,
  JourneyHighlightItem,
} from '@/services/api/journey';

export const journeyKeys = {
  all: ['journey'] as const,
  years: ['journey', 'years'] as const,
  events: (filter: JourneyFilter) => ['journey', 'events', filter] as const,
  detail: (id: string) => ['journey', 'detail', id] as const,
  importable: ['journey', 'importable-activities'] as const,
};

export function useJourneyYears() {
  return useQuery({
    queryKey: journeyKeys.years,
    queryFn: () => journeyApi.getYearsSummary(),
  });
}

export function useJourneyEvents(filter: JourneyFilter) {
  return useQuery({
    queryKey: journeyKeys.events(filter),
    queryFn: () => journeyApi.getEvents(filter),
  });
}

export function useImportableActivities(enabled: boolean) {
  return useQuery({
    queryKey: journeyKeys.importable,
    queryFn: () => journeyApi.getImportableActivities(),
    enabled,
  });
}

export function useJourneyMutations() {
  const queryClient = useQueryClient();

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: journeyKeys.all });
  };

  const createEvent = useMutation({
    mutationFn: (payload: CreateJourneyEventPayload) => journeyApi.createEvent(payload),
    onSuccess: invalidateAll,
  });

  const updateEvent = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateJourneyEventPayload }) =>
      journeyApi.updateEvent(id, payload),
    onSuccess: invalidateAll,
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: JourneyEventStatus }) =>
      journeyApi.updateStatus(id, status),
    onSuccess: invalidateAll,
  });

  const upsertYearConfig = useMutation({
    mutationFn: ({
      year,
      payload,
    }: {
      year: number;
      payload: { isUpcoming?: boolean; highlights?: JourneyHighlightItem[] };
    }) => journeyApi.upsertYearConfig(year, payload),
    onSuccess: invalidateAll,
  });

  const deleteEvent = useMutation({
    mutationFn: (id: string) => journeyApi.deleteEvent(id),
    onSuccess: invalidateAll,
  });

  return {
    createEvent,
    updateEvent,
    updateStatus,
    upsertYearConfig,
    deleteEvent,
  };
}
