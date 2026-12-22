import { useState } from 'react';
import { Check, Copy, Share2, Smartphone } from 'lucide-react';
import { getDefaultPublicUrl, isDevPreviewOrigin, isGithubRepoUrl } from '../lib/appUrl';

interface AndroidInstallCardProps {
  deviceId: string | null;
  deviceName: string;
  onOpenRemote: () => void;
  onCopyToast: (msg: string) => void;
}

export function AndroidInstallCard({
  deviceId,
  deviceName,
  onOpenRemote,
  onCopyToast,
}: AndroidInstallCardProps) {
  const [copied, setCopied] = useState(false);

  const baseUrl = getDefaultPublicUrl();
  const remoteUrl = `${baseUrl}/?mode=remote&install=1`;
  const showWarning = isDevPreviewOrigin() && !remoteUrl.includes('github.io');
  const isRepoUrl = isGithubRepoUrl(baseUrl);

  const whatsappText = encodeURIComponent(
    `Try RingDesk — ring your Windows laptop loudly from your Android phone (your phone stays silent):\n\n` +
      `1. Android: Open in Google Chrome:\n${remoteUrl}\n` +
      `   Tap "Install RingDesk" (or ⋮ → Install app / Add to Home screen).\n\n` +
      `2. Windows Laptop: Download the desktop app (hides in System Tray like WhatsApp):\nhttps://github.com/Masterman20136/RingDesk/releases/latest\n\n` +
      `3. Sign in with the same Google account on both—private to your account only.`
  );
  const whatsappUrl = `https://wa.me/?text=${whatsappText}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(remoteUrl);
      setCopied(true);
      onCopyToast('Android install link copied');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onCopyToast('Could not copy link');
    }
  };

  return (
    <div className="border border-[#222934] bg-[#11151B] rounded-2xl p-6 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-white">
            How to Install on Android
          </h3>
          <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed">
            Share these steps with anyone (or open on your own Android phone). The phone stays completely silent and only rings the laptop.
          </p>
        </div>
        <Smartphone className="w-4 h-4 text-[#FF5A1F] shrink-0 mt-0.5" />
      </div>

      <ol className="space-y-3 text-sm text-[#CBD5E1] leading-relaxed">
        <li className="flex items-start gap-3">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#171C24] border border-[#2A3342] font-mono text-[11px] font-semibold text-[#FF5A1F]">
            1
          </span>
          <span>
            Open the link below in <strong className="text-white">Google Chrome</strong> on Android (if opened inside WhatsApp, tap <strong className="text-white">⋮ → Open in Chrome</strong>).
          </span>
        </li>
        <li className="flex items-start gap-3">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#171C24] border border-[#2A3342] font-mono text-[11px] font-semibold text-[#FF5A1F]">
            2
          </span>
          <span>
            Tap the orange <strong className="text-white">Install RingDesk</strong> button at the top, or tap Chrome&apos;s <strong className="text-white">⋮</strong> menu → <strong className="text-white">Install app</strong> / <strong className="text-white">Add to Home screen</strong>.
          </span>
        </li>
        <li className="flex items-start gap-3">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#171C24] border border-[#2A3342] font-mono text-[11px] font-semibold text-[#FF5A1F]">
            3
          </span>
          <span>
            Sign in once with the <strong className="text-white">same Google account</strong> used on the laptop. It stays paired automatically.
          </span>
        </li>
        <li className="flex items-start gap-3">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#171C24] border border-[#2A3342] font-mono text-[11px] font-semibold text-[#FF5A1F]">
            4
          </span>
          <span>
            Open <strong className="text-white">RingDesk</strong> from the home screen and tap <strong className="text-white">Ring Laptop</strong> anytime.
          </span>
        </li>
      </ol>

      {/* Link display + actions */}
      <div className="space-y-3 pt-1">
        <div className="border border-[#1E2530] bg-[#0D1015] rounded-xl px-3.5 py-2.5 text-xs font-mono text-[#94A3B8] break-all select-all">
          {remoteUrl}
        </div>

        {(showWarning || isRepoUrl) && (
          <p className="text-[11px] text-[#F59E0B] leading-relaxed">
            {isRepoUrl
              ? 'Use the live GitHub Pages link (not github.com repo link) so Android opens the app directly.'
              : 'Share your live GitHub Pages link (https://masterman20136.github.io/RingDesk/) instead of the private preview URL.'}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5A1F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#E04D18] transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied Link' : 'Copy Android Link'}
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#10B981]/50 bg-[#10B981]/12 px-3.5 py-2 text-xs font-semibold text-[#6EE7B7] hover:bg-[#10B981]/20 transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" />
            Send Steps on WhatsApp
          </a>

          <button
            type="button"
            onClick={onOpenRemote}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3342] bg-[#171C24] px-3.5 py-2 text-xs font-semibold text-[#E2E8F0] hover:border-[#FF5A1F]/60 transition-colors cursor-pointer"
          >
            Preview Phone Remote
          </button>
        </div>
      </div>
    </div>
  );
}
