import { fetchWithAuth } from './client';

export type JourneyEventStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export type JourneyCategory =
  | 'MAJOR_EVENT'
  | 'WELFARE_ACTIVITY'
  | 'ADMIN_MEETING'
  | 'PUBLIC_SERVICE'
  | 'CAMPAIGN'
  | 'GENERAL';

export interface JourneyMediaItem {
  id: string;
  type: 'IMAGE' | 'VIDEO';
  url: string;
  thumbnailUrl?: string;
  caption?: string;
  captionTa?: string;
}

export interface JourneyHighlightItem {
  text: string;
  textTa?: string;
}

export interface JourneyEvent {
  id: string;
  year: number;
  eventDate: string;
  title: string;
  titleTa?: string | null;
  description?: string | null;
  descriptionTa?: string | null;
  location?: string | null;
  locationTa?: string | null;
  chiefGuest?: string | null;
  chiefGuestTa?: string | null;
  category: JourneyCategory;
  participantsCount: number;
  isFeatured: boolean;
  sortOrder: number;
  coverImageUrl?: string | null;
  media?: JourneyMediaItem[] | null;
  status: JourneyEventStatus;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface JourneyYearSummary {
  year: number;
  eventCount: number;
  totalRecordsCount: number;
  participation: number;
  locationsCovered: number;
  photosArchived: number;
  isUpcoming: boolean;
  highlights: JourneyHighlightItem[];
}

export interface JourneyFilter {
  year?: number;
  category?: JourneyCategory;
  status?: JourneyEventStatus;
  search?: string;
}

export interface CreateJourneyEventPayload {
  title: string;
  titleTa?: string;
  description?: string;
  descriptionTa?: string;
  location?: string;
  locationTa?: string;
  chiefGuest?: string;
  chiefGuestTa?: string;
  eventDate: string;
  year?: number;
  category?: JourneyCategory;
  participantsCount?: number;
  isFeatured?: boolean;
  sortOrder?: number;
  coverImageUrl?: string;
  media?: JourneyMediaItem[];
  status?: JourneyEventStatus;
}

export type UpdateJourneyEventPayload = Partial<CreateJourneyEventPayload>;

export interface ImportableActivity {
  id: string;
  title: string;
  titleTa?: string | null;
  type: string;
  date: string;
  participants: number;
  location?: string | null;
  description?: string | null;
  photos?: any;
}

function buildQuery(params: Record<string, any>): string {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  });
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_IMAGE_DIMENSION = 1920;

async function compressImageUnder2MB(file: File): Promise<File> {
  if (file.size <= MAX_IMAGE_BYTES) return file;
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error('Image must be 15 MB or smaller.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to load image for compression.'));
      image.src = objectUrl;
    });

    let { width, height } = img;
    if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
      const scale = Math.min(MAX_IMAGE_DIMENSION / width, MAX_IMAGE_DIMENSION / height);
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, width, height);

    const outputType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
    const ext = outputType === 'image/webp' ? 'webp' : 'jpg';
    const baseName = file.name.replace(/\.[^/.]+$/, '');

    for (const quality of [0.85, 0.72, 0.58, 0.45]) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, outputType, quality),
      );
      if (blob && blob.size <= MAX_IMAGE_BYTES) {
        return new File([blob], `${baseName}.${ext}`, { type: outputType });
      }
    }

    throw new Error('Could not shrink image below 2 MB. Please choose a smaller file.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function prepareMediaFile(file: File): Promise<File> {
  if (file.type.startsWith('video/')) {
    if (file.size > MAX_VIDEO_BYTES) {
      throw new Error('Video file must be 25 MB or smaller.');
    }
    return file;
  }
  if (file.type.startsWith('image/')) {
    return compressImageUnder2MB(file);
  }
  throw new Error('Unsupported file type. Please upload an image or video.');
}

export const journeyApi = {
  getEvents: async (filter: JourneyFilter = {}): Promise<JourneyEvent[]> => {
    const res = await fetchWithAuth(`/api/v1/journey${buildQuery(filter)}`);
    return res.json();
  },

  getYearsSummary: async (): Promise<{ years: JourneyYearSummary[] }> => {
    const res = await fetchWithAuth('/api/v1/journey/years');
    return res.json();
  },

  getEventById: async (id: string): Promise<JourneyEvent> => {
    const res = await fetchWithAuth(`/api/v1/journey/${id}`);
    return res.json();
  },

  createEvent: async (payload: CreateJourneyEventPayload): Promise<JourneyEvent> => {
    const res = await fetchWithAuth('/api/v1/journey', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  updateEvent: async (id: string, payload: UpdateJourneyEventPayload): Promise<JourneyEvent> => {
    const res = await fetchWithAuth(`/api/v1/journey/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  updateStatus: async (id: string, status: JourneyEventStatus): Promise<JourneyEvent> => {
    const res = await fetchWithAuth(`/api/v1/journey/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return res.json();
  },

  upsertYearConfig: async (
    year: number,
    payload: { isUpcoming?: boolean; highlights?: JourneyHighlightItem[] },
  ) => {
    const res = await fetchWithAuth(`/api/v1/journey/years/${year}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  deleteEvent: async (id: string): Promise<void> => {
    await fetchWithAuth(`/api/v1/journey/${id}`, {
      method: 'DELETE',
    });
  },

  getImportableActivities: async (): Promise<ImportableActivity[]> => {
    const res = await fetchWithAuth('/api/v1/journey/importable-activities');
    return res.json();
  },

  uploadMedia: async (file: File): Promise<{ url: string }> => {
    const preparedFile = await prepareMediaFile(file);
    const formData = new FormData();
    formData.append('file', preparedFile);
    const token =
      typeof document !== 'undefined'
        ? document.cookie
            .split('; ')
            .find((row) => row.startsWith('tcc_auth_token='))
            ?.split('=')[1]
        : null;

    const res = await fetch('/api/v1/upload', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    if (!res.ok) {
      throw new Error('Failed to upload file');
    }
    return res.json();
  },
};
