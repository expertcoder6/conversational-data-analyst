export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorDetail {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorDetail;
}

export interface HealthData {
  status: 'ok';
  service: string;
  environment: string;
  aiMode: 'mock' | 'llm';
  timestamp: string;
}

