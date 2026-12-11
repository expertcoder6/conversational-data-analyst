import axios from 'axios';
import type {
  AnalystResponseData,
  ApiErrorResponse,
  ApiSuccessResponse,
  HealthData,
  SchemaResponseData,
} from '../types/api';

const baseURL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api';

export const apiClient = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export class ApiRequestError extends Error {
  public readonly code: string;
  public readonly status?: number;

  constructor(message: string, code = 'REQUEST_FAILED', status?: number) {
    super(message);
    this.name = 'ApiRequestError';
    this.code = code;
    this.status = status;
  }
}

function toApiRequestError(error: unknown): ApiRequestError {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const status = error.response?.status;
    const payload = error.response?.data;

    if (payload && payload.success === false && payload.error) {
      return new ApiRequestError(payload.error.message, payload.error.code, status);
    }

    if (!error.response) {
      return new ApiRequestError(
        'Unable to reach the analytics server. Please check that the backend is running.',
        'NETWORK_ERROR',
      );
    }

    if (status && status >= 500) {
      return new ApiRequestError(
        'The analytics server encountered an unexpected error. Please try again.',
        'SERVER_ERROR',
        status,
      );
    }

    return new ApiRequestError(error.message || 'Request failed', 'HTTP_ERROR', status);
  }

  if (error instanceof Error) {
    return new ApiRequestError(error.message, 'UNKNOWN_ERROR');
  }

  return new ApiRequestError('An unexpected error occurred', 'UNKNOWN_ERROR');
}

export async function fetchHealth(): Promise<HealthData> {
  try {
    const response = await apiClient.get<ApiSuccessResponse<HealthData>>('/health');
    return response.data.data;
  } catch (err) {
    throw toApiRequestError(err);
  }
}

export async function fetchSchema(): Promise<SchemaResponseData> {
  try {
    const response = await apiClient.get<ApiSuccessResponse<SchemaResponseData>>('/schema');
    return response.data.data;
  } catch (err) {
    throw toApiRequestError(err);
  }
}

export async function askQuestion(question: string): Promise<AnalystResponseData> {
  try {
    const response = await apiClient.post<ApiSuccessResponse<AnalystResponseData>>('/chat', {
      question,
    });
    if (!response.data?.success || !response.data.data) {
      throw new ApiRequestError('Received an empty response from the server.', 'EMPTY_RESPONSE');
    }
    return response.data.data;
  } catch (err) {
    if (err instanceof ApiRequestError) throw err;
    throw toApiRequestError(err);
  }
}
