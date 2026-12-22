import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';

vi.mock('vscode', () => ({
  workspace: {
    getConfiguration: vi.fn(),
  },
  lm: {
    selectChatModels: vi.fn(),
  },
}));

import * as vscode from 'vscode';
import { selectPreferredModel } from '../../packages/vscode/src/modelSelection';

const getConfiguration = vscode.workspace.getConfiguration as Mock;
const selectChatModels = vscode.lm.selectChatModels as Mock;

describe('selectPreferredModel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getConfiguration.mockReturnValue({ get: () => 'custom-family' });
  });

  it('uses gpt-6.2-sol when the configured family is unavailable', async () => {
    const fallbackModel = { family: 'gpt-6.2-sol' };
    selectChatModels.mockResolvedValueOnce([]).mockResolvedValueOnce([fallbackModel]);

    await expect(selectPreferredModel()).resolves.toBe(fallbackModel);
    expect(selectChatModels).toHaveBeenNthCalledWith(1, {
      vendor: 'copilot',
      family: 'custom-family',
    });
    expect(selectChatModels).toHaveBeenNthCalledWith(2, {
      vendor: 'copilot',
      family: 'gpt-6.2-sol',
    });
  });

  it('uses any available model if the configured and default families are unavailable', async () => {
    const availableModel = { family: 'other-model' };
    selectChatModels
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([availableModel]);

    await expect(selectPreferredModel()).resolves.toBe(availableModel);
    expect(selectChatModels).toHaveBeenNthCalledWith(3, { vendor: 'copilot' });
  });

  it('uses any available model when the preference is explicitly blank', async () => {
    const availableModel = { family: 'other-model' };
    getConfiguration.mockReturnValue({ get: () => '' });
    selectChatModels.mockResolvedValueOnce([availableModel]);

    await expect(selectPreferredModel()).resolves.toBe(availableModel);
    expect(selectChatModels).toHaveBeenCalledOnce();
    expect(selectChatModels).toHaveBeenCalledWith({ vendor: 'copilot' });
  });
});
