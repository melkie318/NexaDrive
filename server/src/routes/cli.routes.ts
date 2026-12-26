import { Router, Request, Response } from 'express';
import { authenticateUser } from '../middlewares/auth.middleware';

// Commands call the normal REST API as the same user, so all permission checks apply
const router = Router();
router.use(authenticateUser);

type Node = { id: string; name: string; folder: boolean };

const HELP = `ls [path]              list files and folders
cd <path>              open a folder (cd .. goes back)
mkdir <path>           create a folder
mv <source> <dest>     move or rename
cp <file> <folder>     copy a file
rm <path>              move to trash
zip <path>             download as ZIP
unzip <file.zip>       extract a ZIP
clear                  clear the screen
Put names with spaces in quotes: cd "My Photos"`;

const ALIASES: Record<string, string> = {
  'list files': 'ls', 'create folder': 'mkdir', 'move file': 'mv', 'copy file': 'cp',
  'delete file': 'rm', 'compress file': 'zip', 'extract file': 'unzip',
};

async function run(req: Request, input: string, cwd: string) {
  const base = `http://127.0.0.1:${req.socket.localPort}/api/v1`;

  const call = async (method: string, url: string, body?: object): Promise<any> => {
    const res = await fetch(base + url, {
      method,
      headers: { Authorization: req.headers.authorization ?? '', 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message ?? `Request failed (${res.status})`);
    return json.data;
  };
  const rows = (data: any, key: string): any[] => (Array.isArray(data) ? data : (data?.[key] ?? data?.items ?? []));

  const children = async (id: string | null): Promise<Node[]> => {
    const folders = rows(await call('GET', `/folders${id ? `?parentId=${id}` : ''}`), 'folders')
      .filter((f) => (f.parentId ?? null) === id);
    const files = rows(await call('GET', `/files${id ? `?folderId=${id}` : ''}`), 'files')
      .filter((f) => (f.folderId ?? null) === id);
    return [
      ...folders.map((f) => ({ id: f.id, name: f.name, folder: true })),
      ...files.map((f) => ({ id: f.id, name: f.name, folder: false })),
    ];
  };

  const split = (p = '') => {
    const out: string[] = [];
    for (const part of (p.startsWith('/') ? p : `${cwd}/${p}`).split('/')) {
      if (part === '..') out.pop();
      else if (part && part !== '.') out.push(part);
    }
    return out;
  };

  const find = async (parts: string[]): Promise<Node | null> => {
    let node: Node | null = null;
    for (const part of parts) {
      if (node && !node.folder) throw new Error(`${node.name} is not a folder`);
      const matches: Node[] = (await children(node?.id ?? null)).filter((c) => c.name === part);
      if (matches.length > 1) throw new Error(`More than one item is named "${part}". Rename one first.`);
      if (!matches.length) throw new Error(`Not found: ${part}`);
      node = matches[0];
    }
    return node;
  };
  const need = async (p?: string) => {
    if (!p) throw new Error('A path is missing. Type "help".');
    const node = await find(split(p));
    if (!node) throw new Error('You cannot do that to My Drive itself');
    return node;
  };
  const folderId = async (parts: string[]) => {
    const node = await find(parts);
    if (node && !node.folder) throw new Error(`${node.name} is not a folder`);
    return node?.id ?? null;
  };

  let text = input.trim();
  for (const [long, short] of Object.entries(ALIASES)) {
    if (text.toLowerCase().startsWith(long)) text = short + text.slice(long.length);
  }
  const [command, a, b] = (text.match(/"[^"]*"|\S+/g) ?? []).map((t) => t.replace(/"/g, ''));

  switch (command) {
    case 'help':
      return { output: HELP };
    case 'ls': {
      const items = await children(await folderId(split(a)));
      return { output: items.map((i) => (i.folder ? `${i.name}/` : i.name)).join('\n') || '(empty)' };
    }
    case 'cd': {
      const parts = split(a ?? '/');
      await folderId(parts);
      return { output: '', cwd: `/${parts.join('/')}` };
    }
    case 'mkdir': {
      const parts = split(a);
      const name = parts.pop();
      if (!a || !name) throw new Error('Give the folder a name');
      const parent = await folderId(parts);
      await call('POST', '/folders', { name, ...(parent && { parentId: parent }) });
      return { output: `Folder created: ${name}` };
    }
    case 'mv': {
      const source = await need(a);
      const type = source.folder ? 'folders' : 'files';
      if (!b) throw new Error('Where should it go?');
      const dest = split(b);
      const existing = dest.length
        ? (await children(await folderId(dest.slice(0, -1)))).find((c) => c.name === dest[dest.length - 1])
        : null;
      if (existing === undefined) {
        // Nothing has that name, so treat it as a new name in the same folder
        const name = dest.pop()!;
        if (dest.join('/') !== split(a).slice(0, -1).join('/')) throw new Error('Move first, then rename');
        await call('PATCH', `/${type}/${source.id}`, { name });
        return { output: `Renamed to ${name}` };
      }
      if (existing && !existing.folder) throw new Error('The destination already exists');
      const id = existing?.id ?? null;
      await call('PATCH', `/${type}/${source.id}/move`, source.folder ? { parentId: id } : { folderId: id });
      return { output: 'Moved' };
    }
    case 'cp': {
      const source = await need(a);
      if (source.folder) throw new Error('Only files can be copied');
      if (!b) throw new Error('Where should the copy go?');
      const target = await folderId(split(b));
      const sameFolder = !target && split(a).length === 1;
      await call('POST', `/files/${source.id}/copy`, sameFolder ? {} : { folderId: target });
      return { output: 'Copied' };
    }
    case 'rm': {
      const node = await need(a);
      await call('DELETE', `/${node.folder ? 'folders' : 'files'}/${node.id}`);
      return { output: `Moved to trash: ${node.name}` };
    }
    case 'zip': {
      const node = await need(a);
      const download = node.folder
        ? { url: '/zip/folder', body: { folderId: node.id }, name: node.name }
        : { url: '/zip/files', body: { fileIds: [node.id] }, name: node.name };
      return { output: 'Preparing ZIP...', download };
    }
    case 'unzip': {
      const node = await need(a);
      const parent = await folderId(split(a).slice(0, -1));
      await call('POST', '/zip/extract', { fileId: node.id, ...(parent && { targetFolderId: parent }) });
      return { output: 'Extracted' };
    }
    default:
      throw new Error(`Unknown command: ${command ?? ''}. Type "help".`);
  }
}

router.post('/exec', async (req: Request, res: Response) => {
  const { command, cwd } = req.body ?? {};
  if (typeof command !== 'string' || command.length > 500) {
    res.status(400).json({ success: false, message: 'Send a command of up to 500 characters' });
    return;
  }
  try {
    res.json({ success: true, data: await run(req, command, typeof cwd === 'string' ? cwd : '/') });
  } catch (error) {
    res.status(400).json({ success: false, message: (error as Error).message });
  }
});

export default router;
