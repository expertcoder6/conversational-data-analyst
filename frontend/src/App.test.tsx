import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import * as apiClient from './services/apiClient';
import type { AnalystResponseData, HealthData, SchemaResponseData } from './types/api';

vi.mock('./services/apiClient', async () => {
  const actual = await vi.importActual<typeof import('./services/apiClient')>(
    './services/apiClient',
  );
  return {
    ...actual,
    fetchHealth: vi.fn(),
    fetchSchema: vi.fn(),
    askQuestion: vi.fn(),
  };
});

const mockHealth: HealthData = {
  status: 'ok',
  service: 'conversational-data-analyst-backend',
  environment: 'test',
  aiMode: 'mock',
  timestamp: '2026-12-11T10:00:00Z',
};

const mockSchema: SchemaResponseData = {
  tables: [
    {
      name: 'branches',
      description: 'Bank branch locations',
      rowCount: 6,
      columns: [],
    },
    {
      name: 'onboarding_applications',
      description: 'Customer onboarding applications',
      rowCount: 96,
      columns: [],
    },
  ],
  sampleQuestions: [
    'Show monthly onboarding applications by customer segment.',
    'Which branches have the highest rejection rate?',
    'Compare retail and SME onboarding volumes.',
    'Show the top five customers by transaction value.',
  ],
};

const barChartResponse: AnalystResponseData = {
  answer: 'Westside Commerce has the highest onboarding rejection rate at 68.75%.',
  kpis: [
    { label: 'Highest Rejection Branch', value: 'Westside Commerce', subtitle: '68.75%' },
    { label: 'Total Rejected', value: 30 },
  ],
  table: {
    columns: ['branch_name', 'rejection_rate_pct'],
    rows: [
      { branch_name: 'Westside Commerce', rejection_rate_pct: 68.75 },
      { branch_name: 'Downtown Main', rejection_rate_pct: 12.5 },
    ],
  },
  chart: {
    type: 'bar',
    title: 'Onboarding Rejection Rate (%) by Branch',
    xKey: 'branch_name',
    series: [{ key: 'rejection_rate_pct', label: 'Rejection Rate (%)', color: '#dc2626' }],
    data: [
      { branch_name: 'Westside Commerce', rejection_rate_pct: 68.75 },
      { branch_name: 'Downtown Main', rejection_rate_pct: 12.5 },
    ],
  },
  metadata: {
    intent: 'branch_rejection_rates',
    tablesUsed: ['onboarding_applications', 'branches'],
    rowCount: 2,
    executionMs: 3,
  },
};

const lineChartResponse: AnalystResponseData = {
  answer: 'Across 2 months, there were 32 onboarding applications.',
  kpis: [{ label: 'Total Applications', value: 32 }],
  table: {
    columns: ['month', 'retail_applications', 'sme_applications'],
    rows: [
      { month: '2026-06', retail_applications: 10, sme_applications: 6 },
      { month: '2026-07', retail_applications: 9, sme_applications: 7 },
    ],
  },
  chart: {
    type: 'line',
    title: 'Monthly Onboarding Applications by Segment',
    xKey: 'month',
    series: [
      { key: 'retail_applications', label: 'Retail', color: '#2563eb' },
      { key: 'sme_applications', label: 'SME', color: '#0d9488' },
    ],
    data: [
      { month: '2026-06', retail_applications: 10, sme_applications: 6 },
      { month: '2026-07', retail_applications: 9, sme_applications: 7 },
    ],
  },
  metadata: {
    intent: 'monthly_onboarding_by_segment',
    tablesUsed: ['onboarding_applications'],
    rowCount: 2,
    executionMs: 2,
  },
};

describe('App', () => {
  beforeEach(() => {
    vi.mocked(apiClient.fetchHealth).mockResolvedValue(mockHealth);
    vi.mocked(apiClient.fetchSchema).mockResolvedValue(mockSchema);
    vi.mocked(apiClient.askQuestion).mockResolvedValue(barChartResponse);

    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('renders application title, connected status, and suggested questions', async () => {
    render(<App />);

    expect(screen.getAllByText('Conversational Data Analyst').length).toBeGreaterThan(0);
    await waitFor(() => {
      expect(screen.getByText('Connected (mock)')).toBeInTheDocument();
    });

    expect(
      screen.getAllByText('Which branches have the highest rejection rate?').length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText('Show monthly onboarding applications by customer segment.').length,
    ).toBeGreaterThan(0);
  });

  it('accepts user text, submits to API, and renders answer, KPIs, table, bar chart, and copy action', async () => {
    render(<App />);

    const input = screen.getByLabelText('Ask a banking analytics question');
    fireEvent.change(input, {
      target: { value: 'Which branches have the highest rejection rate?' },
    });
    expect(input).toHaveValue('Which branches have the highest rejection rate?');

    fireEvent.click(screen.getByLabelText('Send question'));

    await waitFor(() => {
      expect(apiClient.askQuestion).toHaveBeenCalledWith(
        'Which branches have the highest rejection rate?',
      );
    });

    await waitFor(() => {
      expect(
        screen.getByText('Westside Commerce has the highest onboarding rejection rate at 68.75%.'),
      ).toBeInTheDocument();
    });

    // KPI cards
    expect(screen.getByTestId('kpi-cards')).toBeInTheDocument();
    expect(screen.getByText('Highest Rejection Branch')).toBeInTheDocument();

    // Table data
    expect(screen.getAllByText('Westside Commerce').length).toBeGreaterThan(0);
    expect(screen.getByText('12.50%')).toBeInTheDocument();

    // Bar chart
    expect(screen.getByTestId('chart-bar')).toBeInTheDocument();

    // Copy answer button
    fireEvent.click(screen.getByRole('button', { name: /Copy Answer/i }));
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(barChartResponse.answer);
    });
  });

  it('renders line charts for monthly trend responses', async () => {
    vi.mocked(apiClient.askQuestion).mockResolvedValueOnce(lineChartResponse);
    render(<App />);

    const buttons = screen.getAllByRole('button', {
      name: 'Show monthly onboarding applications by customer segment.',
    });
    fireEvent.click(buttons[0]!);

    await waitFor(() => {
      expect(screen.getByTestId('chart-line')).toBeInTheDocument();
    });
    expect(screen.getByText('Monthly Onboarding Applications by Segment')).toBeInTheDocument();
  });

  it('displays API errors gracefully with retry option', async () => {
    vi.mocked(apiClient.askQuestion).mockRejectedValueOnce(
      new apiClient.ApiRequestError('Unsupported question', 'UNSUPPORTED_QUESTION', 400),
    );

    render(<App />);
    const input = screen.getByLabelText('Ask a banking analytics question');
    fireEvent.change(input, { target: { value: 'What is the weather?' } });
    fireEvent.click(screen.getByLabelText('Send question'));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
    expect(screen.getByText('Unsupported question')).toBeInTheDocument();
    expect(screen.getByText('UNSUPPORTED_QUESTION')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Retry Question/i })).toBeInTheDocument();
  });
});

