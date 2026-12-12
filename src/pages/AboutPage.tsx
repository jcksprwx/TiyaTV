import React, { useState } from 'react';
import { ExternalLink, Mail, ShieldAlert } from 'lucide-react';

export const AboutPage: React.FC = () => {
  const [channelName, setChannelName] = useState('');
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleRemovalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!channelName.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="max-w-4xl space-y-8">
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center shrink-0">
          <img src="/logo.png" alt="Tiya TV" className="h-full w-full object-contain drop-shadow" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            About Tiya TV
          </h1>
          <p className="text-sm text-zinc-400">
            Static client-side IPTV web player powered by open community playlists
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-purple/30 bg-accent-purple/10 px-3 py-0.5 text-xs font-semibold text-accent-purple">
              Website designed by Rituraj
            </span>
            <a
              href="https://tiya.pages.dev"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-accent-blue/30 bg-accent-blue/10 px-3 py-0.5 text-xs font-semibold text-accent-blue hover:bg-accent-blue/20 transition-colors"
            >
              For more apps: tiya.pages.dev <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Source Attribution */}
      <section className="rounded-2xl border border-white/10 bg-surface-elevated p-5 space-y-3">
        <h2 className="text-lg font-bold text-white">Source Attribution</h2>
        <p className="text-sm text-zinc-300 leading-relaxed">
          Tiya TV dynamically loads publicly available M3U playlists and metadata from the
          open-source{' '}
          <a
            href="https://github.com/iptv-org/iptv"
            target="_blank"
            rel="noreferrer"
            className="text-accent-purple hover:underline inline-flex items-center gap-1"
          >
            iptv-org/iptv <ExternalLink className="h-3 w-3" />
          </a>{' '}
          directory and companion repositories:
        </p>
        <ul className="list-disc list-inside text-sm text-zinc-300 space-y-1">
          <li>
            <a
              href="https://github.com/iptv-org/database"
              target="_blank"
              rel="noreferrer"
              className="text-accent-blue hover:underline"
            >
              iptv-org/database
            </a>{' '}
            — Channel metadata, countries, and categories
          </li>
          <li>
            <a
              href="https://github.com/iptv-org/epg"
              target="_blank"
              rel="noreferrer"
              className="text-accent-blue hover:underline"
            >
              iptv-org/epg
            </a>{' '}
            — Electronic Program Guide utilities
          </li>
          <li>
            <a
              href="https://github.com/iptv-org/api"
              target="_blank"
              rel="noreferrer"
              className="text-accent-blue hover:underline"
            >
              iptv-org/api
            </a>{' '}
            — JSON channel and guide indexes
          </li>
        </ul>
      </section>

      {/* Legal & Responsible Streaming */}
      <section className="rounded-2xl border border-white/10 bg-surface-elevated p-5 space-y-3">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-accent-purple" />
          Legal & Responsible Streaming Notice
        </h2>
        <div className="text-sm text-zinc-300 space-y-2.5 leading-relaxed">
          <p>
            <strong>Third-Party Streams:</strong> Tiya TV does not host, store, transcode,
            re-upload, or redistribute any video streams or copyrighted media files. All
            streams are played directly in your browser from their original third-party
            broadcaster hosts.
          </p>
          <p>
            <strong>Directory Disclaimer:</strong> The iptv-org repository is a community-maintained
            index of publicly submitted stream links and does not guarantee broadcasting rights
            or stream uptime. Streams may be offline, geo-restricted, or blocked by browser CORS
            policies.
          </p>
          <p>
            <strong>No Proxy / Bypass:</strong> Tiya TV operates as a static frontend on
            Cloudflare Pages and never circumvents DRM, authentication, or geographic
            restrictions.
          </p>
        </div>
      </section>

      {/* Copyright & Channel Removal Request */}
      <section className="rounded-2xl border border-white/10 bg-surface-elevated p-5 space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Mail className="h-5 w-5 text-accent-blue" />
          Copyright Contact & Channel Removal
        </h2>
        <p className="text-sm text-zinc-300">
          If you are a rights holder and wish to request removal of a stream link, please
          submit a removal issue directly to the upstream{' '}
          <a
            href="https://github.com/iptv-org/iptv/issues"
            target="_blank"
            rel="noreferrer"
            className="text-accent-purple hover:underline"
          >
            iptv-org/iptv issue tracker
          </a>{' '}
          or prepare a removal notice below.
        </p>

        {submitted ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
            Removal request prepared for <strong>{channelName}</strong>. Please open an
            upstream issue at{' '}
            <a
              href={`https://github.com/iptv-org/iptv/issues/new?title=${encodeURIComponent(
                `Remove channel: ${channelName}`
              )}&body=${encodeURIComponent(reason)}`}
              target="_blank"
              rel="noreferrer"
              className="underline font-semibold"
            >
              GitHub iptv-org/iptv
            </a>{' '}
            so the listing is removed across all directories.
          </div>
        ) : (
          <form onSubmit={handleRemovalSubmit} className="space-y-3">
            <input
              type="text"
              required
              value={channelName}
              onChange={(e) => setChannelName(e.target.value)}
              placeholder="Channel name or stream URL"
              className="w-full rounded-xl border border-white/10 bg-surface-card px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-accent-purple focus:outline-none"
            />
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Copyright ownership / removal details..."
              className="w-full rounded-xl border border-white/10 bg-surface-card px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-accent-purple focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-accent-purple to-accent-blue px-4 py-2 text-sm font-semibold text-white hover:opacity-95"
            >
              Generate Removal Request
            </button>
          </form>
        )}
      </section>
    </div>
  );
};
