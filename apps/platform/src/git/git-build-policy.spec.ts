import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import { loadConfig } from '../config';
import type { Db } from '../db';
import type { PublishService } from '../projects/publish.service';
import { GitService } from './git.service';

const config = (value?: string) =>
  loadConfig({ PLATFORM_SECRET: 's'.repeat(40), ENABLE_TRUSTED_GIT_BUILDS: value });

describe('trusted Git build policy', () => {
  it('requires an explicit operator opt-in', () => {
    expect(config().trustedGitBuilds).toBe(false);
    expect(config('false').trustedGitBuilds).toBe(false);
    expect(config('yes').trustedGitBuilds).toBe(false);
    expect(config('true').trustedGitBuilds).toBe(true);
  });

  it('rejects new work before looking up or writing queue records', async () => {
    const insert = vi.fn();
    const git = new GitService({ insert } as unknown as Db, config(), {} as PublishService);

    await expect(
      git.enqueue({} as Parameters<GitService['enqueue']>[0], {
        kind: 'production',
        branch: 'main',
        commit: 'a'.repeat(40),
        trigger: 'test',
      }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(insert).not.toHaveBeenCalled();
  });

  it.each([
    ['Push Hook', { ref: 'refs/heads/main', after: 'a'.repeat(40) }],
    [
      'Merge Request Hook',
      {
        object_attributes: {
          action: 'open',
          iid: 3,
          source_branch: 'feature',
          last_commit: { id: 'a'.repeat(40) },
        },
      },
    ],
  ])('acknowledges a disabled %s without adding work', async (type, payload) => {
    const insert = vi.fn();
    const project = {
      id: 'project-1',
      git: { provider: 'gitlab', webhookSecret: 'secret', branch: 'main' },
    };
    const select = vi.fn().mockReturnValue({ from: () => ({ where: async () => [project] }) });
    const git = new GitService({ insert, select } as unknown as Db, config(), {} as PublishService);
    const headers = { 'x-gitlab-token': 'secret', 'x-gitlab-event': type };
    const raw = Buffer.from(JSON.stringify(payload));

    await expect(git.webhook(project.id, headers, raw)).resolves.toMatchObject({
      ok: true,
      ignored: expect.stringContaining('Build in your CI runner'),
    });
    await expect(
      git.webhook(project.id, { ...headers, 'x-gitlab-token': 'sécret' }, raw),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(insert).not.toHaveBeenCalled();
  });

  it('still cleans up an existing preview when its merge request closes', async () => {
    const whereResult = (result: object[]) => ({ from: () => ({ where: async () => result }) });
    const project = {
      id: 'project-1',
      git: { provider: 'gitlab', webhookSecret: 'secret', branch: 'main' },
    };
    const select = vi
      .fn()
      .mockReturnValueOnce(whereResult([project]))
      .mockReturnValueOnce(whereResult([]))
      .mockReturnValueOnce(whereResult([{ id: 'preview-1' }]));
    const remove = vi.fn().mockResolvedValue(undefined);
    const git = new GitService({ select } as unknown as Db, config(), {
      remove,
    } as unknown as PublishService);

    await expect(
      git.webhook(
        project.id,
        { 'x-gitlab-token': 'secret', 'x-gitlab-event': 'Merge Request Hook' },
        Buffer.from(
          JSON.stringify({
            object_attributes: { action: 'close', iid: 3 },
          }),
        ),
      ),
    ).resolves.toEqual({ ok: true, removed: 1 });
    expect(remove).toHaveBeenCalledWith('preview-1');
  });

  it.each([
    { status: 'queued', attempt: 0 },
    { status: 'running', attempt: 1 },
  ])('marks $status work as failed before accessing the project', async ({ status, attempt }) => {
    const select = vi.fn().mockReturnValue({
      from: () => ({ where: async () => [{ id: 'build-1', status }] }),
    });
    const set = vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) });
    const git = new GitService(
      { select, update: () => ({ set }) } as unknown as Db,
      config(),
      {} as PublishService,
    );

    await git['run']('build-1', attempt);

    expect(select).toHaveBeenCalledTimes(1);
    expect(set).toHaveBeenCalledWith({
      status: 'failed',
      finishedAt: expect.any(Date),
      log: expect.stringContaining('Build in your CI runner'),
    });
  });
});
