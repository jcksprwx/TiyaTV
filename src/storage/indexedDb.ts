import { openDB, IDBPDatabase } from 'idb';
import { Channel, CustomPlaylist, EpgProgram, PlaylistMetadata } from '@/types';

const DB_NAME = 'tiya-tv-db';
const DB_VERSION = 1;

interface TiyaDBSchema {
  channels: {
    key: string; // sourceId
    value: {
      sourceId: string;
      channels: Channel[];
      updatedAt: number;
    };
  };
  customPlaylists: {
    key: string;
    value: CustomPlaylist;
  };
  metadata: {
    key: string;
    value: PlaylistMetadata;
  };
  epg: {
    key: string; // channelId
    value: {
      channelId: string;
      programs: EpgProgram[];
      updatedAt: number;
    };
  };
}

let dbPromise: Promise<IDBPDatabase<TiyaDBSchema>> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<TiyaDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('channels')) {
          db.createObjectStore('channels', { keyPath: 'sourceId' });
        }
        if (!db.objectStoreNames.contains('customPlaylists')) {
          db.createObjectStore('customPlaylists', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('metadata')) {
          db.createObjectStore('metadata');
        }
        if (!db.objectStoreNames.contains('epg')) {
          db.createObjectStore('epg', { keyPath: 'channelId' });
        }
      },
    });
  }
  return dbPromise;
}

export async function saveChannelsForSource(
  sourceId: string,
  channels: Channel[]
): Promise<void> {
  const db = await getDb();
  await db.put('channels', {
    sourceId,
    channels,
    updatedAt: Date.now(),
  });
}

export async function getChannelsForSource(
  sourceId: string
): Promise<{ channels: Channel[]; updatedAt: number } | undefined> {
  const db = await getDb();
  return db.get('channels', sourceId);
}

export async function getAllCachedChannels(): Promise<Channel[]> {
  const db = await getDb();
  const all = await db.getAll('channels');
  return all.flatMap((entry) => entry.channels);
}

export async function deleteChannelsForSource(sourceId: string): Promise<void> {
  const db = await getDb();
  await db.delete('channels', sourceId);
}

export async function savePlaylistMetadata(meta: PlaylistMetadata): Promise<void> {
  const db = await getDb();
  await db.put('metadata', meta, 'primary');
}

export async function getPlaylistMetadata(): Promise<PlaylistMetadata | undefined> {
  const db = await getDb();
  return db.get('metadata', 'primary');
}

export async function saveCustomPlaylist(playlist: CustomPlaylist): Promise<void> {
  const db = await getDb();
  await db.put('customPlaylists', playlist);
}

export async function getCustomPlaylists(): Promise<CustomPlaylist[]> {
  const db = await getDb();
  return db.getAll('customPlaylists');
}

export async function deleteCustomPlaylist(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('customPlaylists', id);
  await db.delete('channels', id);
}

export async function saveEpgBatch(programsByChannel: Map<string, EpgProgram[]>): Promise<void> {
  const db = await getDb();
  const tx = db.transaction('epg', 'readwrite');
  const now = Date.now();
  for (const [channelId, programs] of programsByChannel.entries()) {
    await tx.store.put({ channelId, programs, updatedAt: now });
  }
  await tx.done;
}

export async function getEpgForChannel(channelId: string): Promise<EpgProgram[]> {
  const db = await getDb();
  const entry = await db.get('epg', channelId);
  return entry?.programs ?? [];
}

export async function clearAllCachedData(): Promise<void> {
  const db = await getDb();
  await Promise.all([
    db.clear('channels'),
    db.clear('metadata'),
    db.clear('epg'),
  ]);
}
