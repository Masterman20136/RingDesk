import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, ExternalLink, MessageCircle, Pencil, Smartphone } from 'lucide-react';
import {
  downloadAndroidHtmlLauncher,
  getDefaultPublicUrl,
  hasCustomPublicUrl,
  isDevPreviewOrigin,
  isGithubRepoUrl,
  resetCustomPublicUrl,
  saveCustomPublicUrl,
} from '../lib/appUrl';

interface QRCodeCardProps {
  deviceId: string | null;
  deviceName: string;
  onOpenRemote: () => void;
  onCopyToast: (msg: string) => void;
}

export function QRCodeCard({
  deviceId,
  deviceName,
  onOpenRemote,
  onCopyToast,
}: QRCodeCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [baseUrl, setBaseUrl] = useState<string>(() => getDefaultPublicUrl());
  const [editingUrl, setEditingUrl] = useState(false);
  const [urlDraft, setUrlDraft] = useState<string>(baseUrl);

  const separator = baseUrl.includes('?') ? '&' : '?';
  const targetUrl = deviceId
    ? `${baseUrl}${separator}mode=remote&device=${encodeURIComponent(deviceId)}&install=1`
    : `${baseUrl}${separator}mode=remote&install=1`;

  const pastedGithubRepo = isGithubRepoUrl(baseUrl);

  useEffect(() => {
    if (!canvasRef.current) return;
    QRCode.toCanvas(
      canvasRef.current,
      targetUrl,
      {
        width: 220,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#090B0E',
          light: '#F8FAFC',
        },
      },
      (err) => {
        if (err) {
          console.error('QR generation failed:', err);
        }
      }
    );
  }, [targetUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      onCopyToast('Android pairing & install link copied');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onCopyToast('Could not copy automatically');
    }
  };

  const handleSaveUrl = () => {
    const updated = saveCustomPublicUrl(urlDraft);
    setBaseUrl(updated);
    setUrlDraft(updated);
    setEditingUrl(false);
    if (isGithubRepoUrl(updated)) {
      onCopyToast('Use your live hosted URL (Vercel/Netlify/GitHub Pages), not github.com');
    } else {
      onCopyToast('QR link updated');
    }
  };

  const handleResetUrl = () => {
    const reset = resetCustomPublicUrl();
    setBaseUrl(reset);
    setUrlDraft(reset);
    setEditingUrl(false);
    onCopyToast('Reset to current site URL');
  };

  const handleDownloadQR = () => {
    if (!canvasRef.current) return;
    const dataUrl = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'ringdesk-android-qr.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onCopyToast('QR image saved');
  };

  return (
    <div className="border border-[#222934] bg-[#11151B] rounded-2xl p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-white">
            Scan on Android to Install & Pair
          </h3>
          <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed">
            Uses your shareable public app link so it opens directly on your Android phone, prompts you to install the app, and binds forever.
          </p>
        </div>
        <Smartphone className="w-4 h-4 text-[#FF5A1F] shrink-0 mt-0.5" />
      </div>

      <div className="mt-5 flex flex-col sm:flex-row items-center gap-5">
        <div className="bg-[#F8FAFC] p-2.5 rounded-xl shrink-0">
          <canvas
            ref={canvasRef}
            width={220}
            height={220}
            aria-label={`QR code to install and pair Android phone with ${deviceName}`}
            className="w-[164px] h-[164px] block"
          />
        </div>

        <div className="flex-1 w-full min-w-0 space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-xs text-[#94A3B8]">Android Install & Pairing Link</span>
              {!editingUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setUrlDraft(baseUrl);
                    setEditingUrl(true);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8] hover:text-white cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  Edit URL
                </button>
              )}
            </div>

            {editingUrl ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSaveUrl();
                }}
                className="flex flex-wrap items-center gap-2"
              >
                <input
                  type="url"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  placeholder="https://your-app.vercel.app"
                  className="flex-1 min-w-[160px] font-mono text-[11px] text-white bg-[#0B0E13] border border-[#FF5A1F]/60 rounded-lg px-3 py-2 outline-none"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-[#FF5A1F] text-xs font-semibold text-white hover:bg-[#E04D18] cursor-pointer shrink-0"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={handleResetUrl}
                  className="px-2.5 py-2 rounded-lg border border-[#2A3342] text-xs font-medium text-[#CBD5E1] hover:text-white cursor-pointer shrink-0"
                >
                  Reset
                </button>
              </form>
            ) : (
              <div className="font-mono text-[11px] text-[#CBD5E1] bg-[#0B0E13] border border-[#1E2530] rounded-lg px-3 py-2 truncate">
                {targetUrl}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3342] bg-[#171C24] px-3 py-2 text-xs font-semibold text-[#F1F5F9] hover:border-[#FF5A1F]/60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#10B981]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Link
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadQR}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3342] bg-[#171C24] px-3 py-2 text-xs font-semibold text-[#F1F5F9] hover:border-[#FF5A1F]/60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Save QR
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Open RingDesk on Android to ring my laptop: ${targetUrl}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#10B981]/50 bg-[#10B981]/10 px-3 py-2 text-xs font-semibold text-[#6EE7B7] hover:bg-[#10B981]/20 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp
            </a>
            <button
              type="button"
              onClick={() => {
                const file = downloadAndroidHtmlLauncher(baseUrl);
                onCopyToast(`Downloaded ${file}`);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3342] bg-[#171C24] px-3 py-2 text-xs font-semibold text-[#F1F5F9] hover:border-[#FF5A1F]/60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#FF5A1F]" />
              Android File (.html)
            </button>
            <button
              type="button"
              onClick={onOpenRemote}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#FF5A1F] hover:text-[#FF7847] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Preview Remote
            </button>
          </div>

          <p className="text-[11px] leading-relaxed text-[#FCD34D]">
            {pastedGithubRepo
              ? 'That looks like a GitHub repository URL. Deploy your repo (Vercel, Netlify, or GitHub Pages) and paste the live HTTPS site URL here instead.'
              : isDevPreviewOrigin() && !hasCustomPublicUrl()
                ? 'Warning: Android phones get HTTP 403 on this private preview URL. Deploy your GitHub repo (or publish in AI Studio) and paste the public HTTPS link via Edit URL above.'
                : 'On Android, open the scanned link in Chrome to see the instant Install RingDesk button.'}
          </p>
        </div>
      </div>
    </div>
  );
}
