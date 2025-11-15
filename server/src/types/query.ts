import { Request } from 'express';
import { Types } from 'mongoose';
import { IQuery, QuerySource, QueryStatus, PriorityLevel, QueryCategory } from '../models/Query';

export interface CreateQueryRequest {
  source: QuerySource;
  channel: string;
  content: string;
  subject?: string;
  sender: {
    name: string;
    email?: string;
    phone?: string;
    platformId?: string;
  };
  metadata?: {
    hasAttachments?: boolean;
    attachmentUrls?: string[];
  };
}

export interface UpdateQueryRequest {
  status?: QueryStatus;
  priority?: PriorityLevel;
  category?: QueryCategory;
  tags?: string[];
  assignedTo?: string;
  team?: string;
  note?: string;
}

export interface QueryFilters {
  status?: QueryStatus | QueryStatus[];
  priority?: PriorityLevel | PriorityLevel[];
  source?: QuerySource | QuerySource[];
  category?: QueryCategory | QueryCategory[];
  assignedTo?: string;
  team?: string;
  tags?: string | string[];
  search?: string;
  dateFrom?: string;
  dateTo?: string;
   page?: string;
  limit?: string;
}

export interface QueryListResponse {
  success: boolean;
  data: IQuery[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface QueryResponse {
  success: boolean;
  data: IQuery;
}

export interface QueryRequest extends Request {
  queryData?: IQuery; 
}
