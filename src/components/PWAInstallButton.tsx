import { useState } from 'react';
import { Download, Laptop, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { downloadAndroidHtmlLauncher, downloadDesktopLauncher, getDefaultPublicUrl } from '../lib/appUrl';

interface PWAInstallButtonProps {
  label?: string;
  variant?: 'default' | 'subtle';
  onToast?: (msg: string) => void;
}

export function PWAInstallButton({
  label = 'Install App',
  variant = 'default',
  onToast,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled && variant === 'default') {
    return null;
  }

  const publicUrl = getDefaultPublicUrl();

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        onToast?.('RingDesk installed!');
        return;
      }
    }
    setShowGuide(true);
  };

  const handleLauncherDownload = (os: 'mac' | 'linux') => {
    const file = downloadDesktopLauncher(os, publicUrl);
    onToast?.(`Downloaded ${file}`);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'default'
            ? 'inline-flex items-center gap-2 rounded-lg border border-[#FF5A1F]/50 bg-[#FF5A1F]/12 px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#FF5A1F]/22 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : 'inline-flex items-center gap-1.5 rounded-lg border border-[#2A3342] bg-[#171C24] px-3 py-2 text-xs font-semibold text-[#E2E8F0] hover:border-[#FF5A1F]/60 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        <Download className="w-3.5 h-3.5 text-[#FF5A1F]" />
        {label}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto border border-[#222934] bg-[#11151B] rounded-2xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-xl font-semibold text-white">
                  Install RingDesk App
                </h3>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  Because RingDesk is a Progressive Web App, you install it straight from Chrome or Edge with zero app-store wait.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="p-1 text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isInstallable && (
              <button
                type="button"
                onClick={async () => {
                  const ok = await install();
                  if (ok) setShowGuide(false);
                }}
                className="w-full min-h-[44px] rounded-xl bg-[#FF5A1F] text-sm font-semibold text-white hover:bg-[#E04D18] transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                Install Now (One Click)
              </button>
            )}

            {/* Desktop steps */}
            <div className="border border-[#1E2530] bg-[#0D1015] rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Laptop className="w-4 h-4 text-[#FF5A1F]" />
                On Laptop / Desktop (Windows, Mac, Linux)
              </div>
              <ol className="space-y-1.5 text-xs text-[#CBD5E1] leading-relaxed list-decimal list-inside">
                <li>
                  Click <strong className="text-white">Windows App (.exe)</strong> below and download{' '}
                  <strong className="text-white">RingDesk-Setup.exe</strong> under <em>Assets</em> (or install directly from Chrome/Edge address bar).
                </li>
                <li>
                  Open the downloaded file. If Windows shows <strong className="text-white">&ldquo;Windows protected your PC&rdquo;</strong>, click <strong className="text-white">More info → Run anyway</strong> (do not click <em>Don&apos;t run</em>).
                </li>
                <li>
                  Sign in once with your <strong className="text-white">Google account</strong>. Closing the window (<strong className="text-white">×</strong>) hides RingDesk in the <strong className="text-white">System Tray</strong> with no taskbar icon—right-click the tray icon to toggle Stay Awake, Start with Windows, or Quit.
                </li>
              </ol>

              <div className="pt-2 border-t border-[#1D2430] space-y-2">
                <div className="text-[11px] text-[#94A3B8]">
                  Or download a standalone window launcher (opens RingDesk as a desktop app without browser bars):
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href="https://github.com/Masterman20136/RingDesk/releases/latest"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5A1F] px-3 py-2 text-xs font-semibold text-white hover:bg-[#E04D18] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Windows App (.exe)
                  </a>
                  <button
                    type="button"
                    onClick={() => handleLauncherDownload('mac')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3342] bg-[#171C24] px-3 py-2 text-xs font-semibold text-white hover:border-[#FF5A1F]/60 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#FF5A1F]" />
                    macOS App (.command)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLauncherDownload('linux')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3342] bg-[#171C24] px-3 py-2 text-xs font-semibold text-white hover:border-[#FF5A1F]/60 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#FF5A1F]" />
                    Linux (.desktop)
                  </button>
                </div>
              </div>
            </div>

            {/* Android / iOS steps */}
            <div className="border border-[#1E2530] bg-[#0D1015] rounded-xl p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Smartphone className="w-4 h-4 text-[#FF5A1F]" />
                {isIOS ? 'On iPhone / iPad (Safari)' : 'On Android Phone (Chrome)'}
              </div>
              {isIOS ? (
                <ol className="space-y-1.5 text-xs text-[#CBD5E1] leading-relaxed list-decimal list-inside">
                  <li>Tap the <strong className="text-white">Share</strong> icon in Safari.</li>
                  <li>Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.</li>
                  <li>Tap <strong className="text-white">Add</strong>.</li>
                </ol>
              ) : (
                <>
                  <ol className="space-y-1.5 text-xs text-[#CBD5E1] leading-relaxed list-decimal list-inside">
                    <li>
                      Tap <strong className="text-white">Install RingDesk</strong> at the top, or Chrome's <strong className="text-white">⋮</strong> menu →{' '}
                      <strong className="text-white">Install app</strong> / <strong className="text-white">Add to Home screen</strong>.
                    </li>
                    <li>Sign in once with the same Gmail used on your laptop—it stays paired forever.</li>
                  </ol>
                  <div className="pt-2 border-t border-[#1D2430] space-y-2">
                    <div className="text-[11px] text-[#94A3B8]">
                      Need to share the Android link on WhatsApp? Download this quick launcher:
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const file = downloadAndroidHtmlLauncher(publicUrl);
                        onToast?.(`Downloaded ${file}`);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3342] bg-[#171C24] px-3 py-2 text-xs font-semibold text-white hover:border-[#FF5A1F]/60 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#FF5A1F]" />
                      Download Android Launcher (.html)
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <a
                href={publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-[#FF5A1F] hover:text-[#FF7847] transition-colors truncate"
              >
                Open standalone link to install ↗
              </a>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded-lg bg-[#171C24] border border-[#2A3342] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1F2632] transition-colors cursor-pointer shrink-0"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
