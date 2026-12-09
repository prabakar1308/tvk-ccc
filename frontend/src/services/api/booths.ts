import { fetchWithAuth } from './client';

export interface BoothElectionResult {
  id: string;
  boothId: string;
  electionYear: string;
  electionName: string;
  totalVotesPolled: number;
  tvkVotes: number;
  tvkPercentage: number;
  topParty1Name?: string | null;
  topParty1Votes: number;
  topParty2Name?: string | null;
  topParty2Votes: number;
  winnerPartyName?: string | null;
  margin?: number | null;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateBoothElectionResultDto {
  electionYear: string;
  electionName: string;
  totalVotesPolled: number;
  tvkVotes: number;
  tvkPercentage?: number;
  topParty1Name?: string;
  topParty1Votes?: number;
  topParty2Name?: string;
  topParty2Votes?: number;
  winnerPartyName?: string;
  margin?: number;
  notes?: string;
}

export interface BoothAgent {
  id: string;
  name: string;
  tamilName?: string | null;
  phone: string;
  unionId?: string | null;
  union?: any;
  panchayat?: string | null;
  panchayatId?: string | null;
  panchayatRel?: any;
  village?: string | null;
  villageId?: string | null;
  villageRel?: any;
  agentType?: 'BOOTH_AGENT';
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateBoothAgentDto {
  name: string;
  tamilName?: string;
  phone: string;
  unionId?: string;
  panchayat?: string;
  panchayatId?: string;
  village?: string;
  villageId?: string;
}

export interface BoothAgentAssignment {
  id: string;
  boothId: string;
  cadreId?: string | null;
  boothAgentId?: string | null;
  electionId: string;
  role?: string;
  blaFormUrl?: string | null;
  notes?: string;
  cadre?: any;
  boothAgent?: BoothAgent | null;
  election?: any;
  createdAt?: string;
}

export interface AgentAssignmentPayload {
  cadreId?: string;
  boothAgentId?: string;
  agentType?: 'CADRE' | 'BOOTH_AGENT';
  role?: string;
  blaFormUrl?: string | null;
  notes?: string;
}

export interface Booth {
  id: string;
  name: string;
  boothNo: string;
  area?: string;
  maleCount: number;
  femaleCount: number;
  thirdGenderCount: number;
  totalCount: number;
  unionId?: string | null;
  panchayatId?: string | null;
  union?: any;
  panchayatRel?: any;
  villages?: any[];
  kilais?: any[];
  agents?: any[];
  agentAssignments?: BoothAgentAssignment[];
  latestElection?: any;
  latestAgents?: any[];
  electionResults?: BoothElectionResult[];
  createdAt: string;
  updatedAt: string;
}

export interface BoothDemographicsItem {
  boothNo: string;
  maleCount?: number;
  femaleCount?: number;
  thirdGenderCount?: number;
  totalCount?: number;
}

export interface UpdateDemographicsResult {
  success: boolean;
  updatedCount: number;
  notFound: string[];
  updatedBooths?: Array<{
    id: string;
    boothNo: string;
    name: string;
    oldMale: number;
    newMale: number;
    oldFemale: number;
    newFemale: number;
    oldThird: number;
    newThird: number;
    oldTotal: number;
    newTotal: number;
  }>;
  totalProcessed: number;
}

export interface BulkElectionResultItem {
  boothNo: string;
  dmkVotes?: number;
  aiadmkVotes?: number;
  tvkVotes?: number;
  totalVotesPolled?: number;
}

export interface BulkUpdateBoothElectionResultsDto {
  electionId?: string;
  electionYear: string;
  electionName: string;
  results: BulkElectionResultItem[];
}

export interface UpdateElectionResultsBulkResult {
  success: boolean;
  updatedCount: number;
  notFound: string[];
  updatedBooths?: Array<{
    boothId: string;
    boothNo: string;
    name: string;
    tvkVotes: number;
    dmkVotes: number;
    aiadmkVotes: number;
    totalVotes: number;
    winner: string | null;
    margin: number | null;
  }>;
  totalProcessed: number;
}

export interface CreateBoothDto {
  name: string;
  boothNo: string;
  area?: string;
  maleCount?: number;
  femaleCount?: number;
  thirdGenderCount?: number;
  totalCount?: number;
  unionId?: string | null;
  panchayatId?: string | null;
  villageIds?: string[];
  kilaiIds?: string[];
  agentIds?: string[];
}

export const boothApi = {
  getAll: async (params?: { unionId?: string; panchayatId?: string; villageId?: string }): Promise<Booth[]> => {
    const query = new URLSearchParams();
    if (params?.unionId) query.append('unionId', params.unionId);
    if (params?.panchayatId) query.append('panchayatId', params.panchayatId);
    if (params?.villageId) query.append('villageId', params.villageId);
    const qs = query.toString();
    const res = await fetchWithAuth(`/api/v1/booths${qs ? `?${qs}` : ''}`);
    return res.json();
  },

  getAreas: async (): Promise<string[]> => {
    const res = await fetchWithAuth('/api/v1/booths/areas');
    return res.json();
  },

  getById: async (id: string): Promise<Booth> => {
    const res = await fetchWithAuth(`/api/v1/booths/${id}`);
    return res.json();
  },

  create: async (data: CreateBoothDto): Promise<Booth> => {
    const res = await fetchWithAuth('/api/v1/booths', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.json();
  },

  update: async (id: string, data: Partial<CreateBoothDto>): Promise<Booth> => {
    const res = await fetchWithAuth(`/api/v1/booths/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return res.json();
  },

  delete: async (id: string): Promise<void> => {
    await fetchWithAuth(`/api/v1/booths/${id}`, {
      method: 'DELETE',
    });
  },

  updateDemographicsBulk: async (
    items: BoothDemographicsItem[]
  ): Promise<UpdateDemographicsResult> => {
    const res = await fetchWithAuth('/api/v1/booths/bulk-demographics', {
      method: 'POST',
      body: JSON.stringify({ demographics: items }),
    });
    return res.json();
  },

  updateElectionResultsBulk: async (
    dto: BulkUpdateBoothElectionResultsDto
  ): Promise<UpdateElectionResultsBulkResult> => {
    const res = await fetchWithAuth('/api/v1/booths/bulk-election-results', {
      method: 'POST',
      body: JSON.stringify(dto),
    });
    return res.json();
  },

  addElectionResult: async (boothId: string, data: CreateBoothElectionResultDto): Promise<BoothElectionResult> => {
    const res = await fetchWithAuth(`/api/v1/booths/${boothId}/election-results`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.json();
  },

  updateElectionResult: async (boothId: string, resultId: string, data: Partial<CreateBoothElectionResultDto>): Promise<BoothElectionResult> => {
    const res = await fetchWithAuth(`/api/v1/booths/${boothId}/election-results/${resultId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return res.json();
  },

  deleteElectionResult: async (boothId: string, resultId: string): Promise<void> => {
    await fetchWithAuth(`/api/v1/booths/${boothId}/election-results/${resultId}`, {
      method: 'DELETE',
    });
  },

  getElectionAgents: async (boothId: string, electionId: string): Promise<BoothAgentAssignment[]> => {
    const res = await fetchWithAuth(`/api/v1/booths/${boothId}/elections/${electionId}/agents`);
    return res.json();
  },

  assignElectionAgents: async (
    boothId: string,
    electionId: string,
    agentsOrCadreIds: string[] | AgentAssignmentPayload[],
    role?: string,
  ): Promise<BoothAgentAssignment[]> => {
    const payload =
      agentsOrCadreIds.length === 0 || typeof agentsOrCadreIds[0] === 'object'
        ? { agents: agentsOrCadreIds as AgentAssignmentPayload[], role }
        : { cadreIds: agentsOrCadreIds as string[], role };
    const res = await fetchWithAuth(
      `/api/v1/booths/${boothId}/elections/${electionId}/agents`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
    return res.json();
  },

  updateElectionAgent: async (
    boothId: string,
    electionId: string,
    agentId: string,
    data: {
      role?: string;
      blaFormUrl?: string | null;
      notes?: string;
      newCadreId?: string;
      newBoothAgentId?: string;
    },
  ): Promise<BoothAgentAssignment> => {
    const res = await fetchWithAuth(
      `/api/v1/booths/${boothId}/elections/${electionId}/agents/${agentId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      },
    );
    return res.json();
  },

  addElectionAgent: async (
    boothId: string,
    electionId: string,
    target: string | { cadreId?: string; boothAgentId?: string },
    role?: string,
  ): Promise<BoothAgentAssignment> => {
    const body =
      typeof target === 'string'
        ? { cadreId: target, role }
        : { ...target, role };
    const res = await fetchWithAuth(`/api/v1/booths/${boothId}/elections/${electionId}/agents/single`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    return res.json();
  },

  removeElectionAgent: async (boothId: string, electionId: string, agentId: string): Promise<void> => {
    await fetchWithAuth(`/api/v1/booths/${boothId}/elections/${electionId}/agents/${agentId}`, {
      method: 'DELETE',
    });
  },
};

export const boothAgentApi = {
  getAll: async (params?: {
    search?: string;
    unionId?: string;
    panchayatId?: string;
    villageId?: string;
    limit?: string | number;
  }): Promise<BoothAgent[]> => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.unionId) query.append('unionId', params.unionId);
    if (params?.panchayatId) query.append('panchayatId', params.panchayatId);
    if (params?.villageId) query.append('villageId', params.villageId);
    if (params?.limit !== undefined) query.append('limit', String(params.limit));
    const qs = query.toString();
    const res = await fetchWithAuth(`/api/v1/booth-agents${qs ? `?${qs}` : ''}`);
    return res.json();
  },

  getById: async (id: string): Promise<BoothAgent> => {
    const res = await fetchWithAuth(`/api/v1/booth-agents/${id}`);
    return res.json();
  },

  create: async (data: CreateBoothAgentDto): Promise<BoothAgent> => {
    const res = await fetchWithAuth('/api/v1/booth-agents', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to create booth agent');
    }
    return res.json();
  },

  update: async (id: string, data: Partial<CreateBoothAgentDto>): Promise<BoothAgent> => {
    const res = await fetchWithAuth(`/api/v1/booth-agents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Failed to update booth agent');
    }
    return res.json();
  },

  delete: async (id: string): Promise<void> => {
    await fetchWithAuth(`/api/v1/booth-agents/${id}`, {
      method: 'DELETE',
    });
  },
};
