import NProgress from "nprogress";

NProgress.configure({ showSpinner: false, speed: 200, minimum: 0.08 });

export function startProgress() {
  NProgress.start();
}

export function stopProgress() {
  NProgress.done();
}

/**
 * Wrap any async function with progress bar.
 * Usage: const result = await withProgress(() => fetch(...).then(r => r.json()))
 */
export async function withProgress(fn) {
  NProgress.start();
  try {
    return await fn();
  } finally {
    NProgress.done();
  }
}
