import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ReportDetail } from '../schemas/report-detail';
import { runDevAutofill } from './report-dev-autofill-runner';

const mockCompleteReportStep = vi.fn();
const mockSaveReportStepDraft = vi.fn();
const mockSubmitReport = vi.fn();

vi.mock('../api/report-steps.api', () => ({
  completeReportStep: (...args: unknown[]) => mockCompleteReportStep(...args),
  saveReportStepDraft: (...args: unknown[]) => mockSaveReportStepDraft(...args),
  submitReport: (...args: unknown[]) => mockSubmitReport(...args),
}));

function makeDetail(
  version: number,
  emissionsStatus: 'draft' | 'completed' = 'draft',
): ReportDetail {
  return {
    id: 55,
    version,
    status: 'draft',
    completedSteps: [],
    progress: {
      'general-production': { status: 'completed' },
      'environment-eco-industrial': { status: 'completed' },
      'wastewater-reuse': { status: 'completed' },
      'solid-waste': { status: 'completed' },
      'byproduct-exchange': { status: 'completed' },
      emissions: { status: emissionsStatus },
    },
    sections: {
      'general-production': null,
      'environment-eco-industrial': null,
      'wastewater-reuse': null,
      'solid-waste': null,
      'byproduct-exchange': null,
      emissions: null,
    },
  } as unknown as ReportDetail;
}

describe('runDevAutofill', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('completes steps 1..5 and saves a step 6 draft in to-step-6 mode', async () => {
    let version = 1;
    mockCompleteReportStep.mockImplementation(async () => {
      version += 1;
      return makeDetail(version, 'draft');
    });
    mockSaveReportStepDraft.mockImplementation(async () => {
      version += 1;
      return makeDetail(version, 'draft');
    });

    const syncedVersions: number[] = [];
    const result = await runDevAutofill({
      reportId: 55,
      currentStep: 'general-production',
      version: 1,
      mode: 'to-step-6',
      onVersionChange: (next) => syncedVersions.push(next),
    });

    expect(mockCompleteReportStep).toHaveBeenCalledTimes(5);
    expect(
      mockCompleteReportStep.mock.calls.map(([arg]) => [
        (arg as { stepKey: string }).stepKey,
        (arg as { version: number }).version,
      ]),
    ).toEqual([
      ['general-production', 1],
      ['environment-eco-industrial', 2],
      ['wastewater-reuse', 3],
      ['solid-waste', 4],
      ['byproduct-exchange', 5],
    ]);
    expect(mockSaveReportStepDraft).toHaveBeenCalledTimes(1);
    expect(mockSaveReportStepDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        reportId: 55,
        stepKey: 'emissions',
        version: 6,
      }),
    );
    expect(mockSubmitReport).not.toHaveBeenCalled();
    expect(syncedVersions).toEqual([2, 3, 4, 5, 6, 7]);
    expect(result).toEqual({ version: 7, submitted: false });
  });

  it('skips saving step 6 draft when step 6 is already completed', async () => {
    mockCompleteReportStep.mockResolvedValueOnce(makeDetail(10, 'completed'));

    const result = await runDevAutofill({
      reportId: 55,
      currentStep: 'byproduct-exchange',
      version: 9,
      mode: 'to-step-6',
    });

    expect(mockCompleteReportStep).toHaveBeenCalledTimes(1);
    expect(mockSaveReportStepDraft).not.toHaveBeenCalled();
    expect(result).toEqual({ version: 10, submitted: false });
  });

  it('completes remaining steps through step 6 and submits in submit mode', async () => {
    let version = 3;
    mockCompleteReportStep.mockImplementation(async () => {
      version += 1;
      return makeDetail(version, 'draft');
    });
    mockSubmitReport.mockImplementation(async () => {
      version += 1;
      return makeDetail(version, 'completed');
    });

    const result = await runDevAutofill({
      reportId: 55,
      currentStep: 'wastewater-reuse',
      version: 3,
      mode: 'submit',
    });

    expect(
      mockCompleteReportStep.mock.calls.map(([arg]) => [
        (arg as { stepKey: string }).stepKey,
        (arg as { version: number }).version,
      ]),
    ).toEqual([
      ['wastewater-reuse', 3],
      ['solid-waste', 4],
      ['byproduct-exchange', 5],
      ['emissions', 6],
    ]);
    expect(mockSubmitReport).toHaveBeenCalledWith({
      reportId: 55,
      version: 7,
    });
    expect(result).toEqual({ version: 8, submitted: true });
  });
});
