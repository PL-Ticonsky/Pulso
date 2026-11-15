import { beforeAll, beforeEach, describe, expect, it, jest } from '@jest/globals';

let mockActive: { id: string; status: 'running' | 'paused' } | null;
const mockPause = jest.fn(async () => {
  if (mockActive) mockActive = { ...mockActive, status: 'paused' };
});
const mockResume = jest.fn(async () => {
  if (mockActive) mockActive = { ...mockActive, status: 'running' };
});
const mockFinish = jest.fn(async () => {
  mockActive = null;
});
const mockRefresh = jest.fn(async () => undefined);
const mockSync = jest.fn(async () => undefined);

jest.mock('@/database/repositories/sessionRepository', () => ({
  getActiveSession: jest.fn(async () => mockActive),
  pauseSession: mockPause,
  resumeSession: mockResume,
  finishSession: mockFinish,
}));
jest.mock('@/services/timerProjection', () => ({
  __esModule: true,
  syncTimerProjections: mockSync,
  syncTimerProjectionsNow: mockSync,
}));
jest.mock('@/store/appStore', () => ({
  useAppStore: { getState: () => ({ refreshActive: mockRefresh }) },
}));

let handleTimerDeepLink: typeof import('@/services/timerDeepLinks').handleTimerDeepLink;

describe('acciones del widget por deep link', () => {
  beforeAll(() => {
    ({ handleTimerDeepLink } = require('@/services/timerDeepLinks'));
  });
  beforeEach(() => {
    mockActive = { id: 's1', status: 'running' };
    jest.clearAllMocks();
  });

  it('pausa y reanuda mediante el repositorio existente', async () => {
    await handleTimerDeepLink('pulso:///timer?action=pause&sessionId=s1&source=widget');
    await handleTimerDeepLink('pulso:///timer?action=resume&sessionId=s1&source=widget');
    expect(mockPause).toHaveBeenCalledTimes(1);
    expect(mockResume).toHaveBeenCalledTimes(1);
    expect(mockSync).toHaveBeenCalledTimes(2);
  });

  it('dos finalizaciones rápidas son idempotentes', async () => {
    const url = 'pulso:///timer?action=finish&sessionId=s1&source=widget';
    await Promise.all([handleTimerDeepLink(url), handleTimerDeepLink(url)]);
    expect(mockFinish).toHaveBeenCalledTimes(1);
  });

  it('ignora sesiones ajenas y acciones no autorizadas', async () => {
    await handleTimerDeepLink('pulso:///timer?action=finish&sessionId=other&source=widget');
    await handleTimerDeepLink('pulso:///timer?action=finish&sessionId=s1&source=external');
    expect(mockFinish).not.toHaveBeenCalled();
  });
});
