import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { Logger } from '@nestjs/common';
import { create, WriteEntry } from 'tar';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PublishService } from './publish.service';

describe('uploads (`orbitdocs publish`)', () => {
  let dir: string;
  let service: PublishService;
  /** What reached `fromDirectory`: every unpacked path, with the text of each file. */
  let unpacked: Record<string, string>;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'orbitdocs-upload-'));
    unpacked = {};
    service = new PublishService(null as never, { dataDir: dir } as never, null as never);
    vi.spyOn(service, 'fromDirectory').mockImplementation(async (_project, from) => {
      const staging = join(from.site, '..');
      for (const e of readdirSync(staging, { recursive: true, withFileTypes: true }))
        if (!e.isDirectory()) unpacked[join(e.parentPath, e.name).slice(staging.length + 1)] = e.isSymbolicLink() ? 'link' : readFileSync(join(e.parentPath, e.name), 'utf8');
      return {} as never;
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    rmSync(dir, { recursive: true, force: true });
  });

  const site = [
    new WriteEntry({ path: 'publish.json' }, '{"kind":"production","basePath":""}'),
    new WriteEntry({ path: 'site/index.html' }, '<h1>Docs</h1>'),
    new WriteEntry({ path: 'specs/travel.json' }, '{}'),
  ];
  const upload = async (entries: WriteEntry[]) => {
    const file = join(dir, 'upload.tar.gz');
    await create({ file, gzip: true, preservePaths: true }, entries);
    return service.fromArchive({} as never, file, {} as never);
  };

  it('unpacks the site, the specs and publish.json, and clears its staging folder', async () => {
    await upload(site);
    expect(unpacked).toEqual({ 'publish.json': '{"kind":"production","basePath":""}', 'site/index.html': '<h1>Docs</h1>', 'specs/travel.json': '{}' });
    expect(service.fromDirectory).toHaveBeenCalledWith({}, expect.anything(), { kind: 'production', basePath: '' }, {});
    expect(readdirSync(join(dir, 'staging'))).toEqual([]);
  });

  it('skips links, paths outside the upload and macOS files', async () => {
    await upload([
      ...site,
      new WriteEntry({ path: 'site/passwd', type: 'SymbolicLink', linkpath: '/etc/passwd' }),
      new WriteEntry({ path: 'site/copy.html', type: 'Link', linkpath: 'site/index.html' }),
      new WriteEntry({ path: '../../escaped.txt' }, 'outside'),
      new WriteEntry({ path: 'site/._index.html' }, 'mac'),
      new WriteEntry({ path: 'site/.DS_Store' }, 'mac'),
    ]);
    expect(Object.keys(unpacked).sort()).toEqual(['publish.json', 'site/index.html', 'specs/travel.json']);
    expect(existsSync(join(dir, 'escaped.txt'))).toBe(false);
  });

  it('refuses the whole upload when one file cannot be saved, without naming server paths', async () => {
    const logged = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const saving = upload([...site, new WriteEntry({ path: `site/${'n'.repeat(300)}.html` }, 'too long for the disk')]);
    await expect(saving).rejects.toMatchObject({ status: 500, message: 'The upload could not be saved (ENAMETOOLONG). The platform log has the details.' });
    expect(logged).toHaveBeenCalledWith(expect.stringContaining('ENAMETOOLONG'));
    expect(service.fromDirectory).not.toHaveBeenCalled();
    expect(readdirSync(join(dir, 'staging'))).toEqual([]);
  });

  it('answers a broken or incomplete upload with the reason', async () => {
    const file = join(dir, 'broken.tar.gz');
    const publish = () => service.fromArchive({} as never, file, {} as never);
    writeFileSync(file, 'not an archive');
    await expect(publish()).rejects.toThrow(/not a valid \.tar\.gz archive/);
    await create({ file, gzip: true }, site);
    writeFileSync(file, readFileSync(file).subarray(0, 60));
    await expect(publish()).rejects.toThrow(/not a valid \.tar\.gz archive/);
    await expect(upload(site.slice(1))).rejects.toThrow(/needs publish\.json and site\//);
    await expect(upload([site[0]!, site[2]!])).rejects.toThrow(/needs publish\.json and site\//);
    await expect(upload([new WriteEntry({ path: 'publish.json' }, '{"kind":'), site[1]!])).rejects.toThrow('publish.json is not valid JSON.');
    expect(service.fromDirectory).not.toHaveBeenCalled();
    expect(readdirSync(join(dir, 'staging'))).toEqual([]);
  });
});
