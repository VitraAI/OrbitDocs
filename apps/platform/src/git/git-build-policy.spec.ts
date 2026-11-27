import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { PgDialect } from 'drizzle-orm/pg-core';
import { describe, expect, it, vi } from 'vitest';

import { loadConfig } from '../config';
import type { Db } from '../db';
import type { PublishService } from '../projects/publish.service';
import { BUILD_QUEUE, GitService } from './git.service';

const config = (value?: string) =>
  loadConfig({ PLATFORM_SECRET: 's'.repeat(40), ENABLE_TRUSTED_GIT_BUILDS: value });

describe('trusted Git build policy', () => {
  it('requires an explicit operator opt-in', () => {
    expect(config().trustedGitBuilds).toBe(false);
    expect(config('false').trustedGitBuilds).toBe(false);
    expect(config('yes').trustedGitBuilds).toBe(false);
    expect(config('true').trustedGitBuilds).toBe(true);
  });

  it('requests queue metadata and passes the retry count through', async () => {
    const git = new GitService({} as Db, config(), {} as PublishService);
    const boss = git['boss'];
    vi.spyOn(boss, 'start').mockResolvedValue(boss);
    vi.spyOn(boss, 'createQueue').mockResolvedValue(undefined);
    const work = vi.spyOn(boss, 'work').mockResolvedValue('worker');
    const run = vi
      .spyOn(git as unknown as { run(id: string, attempt: number): Promise<void> }, 'run')
      .mockResolvedValue(undefined);

    await git.onApplicationBootstrap();

    expect(work).toHaveBeenCalledWith(
      BUILD_QUEUE,
      expect.objectContaining({ includeMetadata: true }),
      expect.any(Function),
    );
    const [, , handler] = work.mock.calls[0] as unknown as [
      string,
      unknown,
      (jobs: { data: { buildId: string }; retryCount: number }[]) => Promise<void>,
    ];
    await handler([{ data: { buildId: 'build-1' }, retryCount: 1 }]);
    expect(run).toHaveBeenCalledWith('build-1', 1);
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
    const where = vi.fn().mockResolvedValue(undefined);
    const set = vi.fn().mockReturnValue({ where });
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
    const condition = new PgDialect().sqlToQuery(where.mock.calls[0]![0]);
    expect(condition.sql).toContain('"builds"."status"');
    expect(condition.params).toEqual(['build-1', status]);
  });
});
