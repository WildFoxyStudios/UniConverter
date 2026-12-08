'use client';

import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next';

/**
 * Vercel Web Analytics.
 *
 * Page views are collected automatically once Web Analytics is enabled for the
 * project in the Vercel dashboard. Nothing is sent in development.
 *
 * Query strings and hashes are stripped before sending: tool URLs never carry
 * file data, but this keeps the analytics payload to the route alone, in line
 * with the app's local-only processing promise.
 */
export function stripUrlDetails(event: BeforeSendEvent): BeforeSendEvent | null {
  try {
    const url = new URL(event.url);
    url.search = '';
    url.hash = '';
    return { ...event, url: url.toString() };
  } catch {
    return event;
  }
}

export function VercelAnalytics() {
  return <Analytics beforeSend={stripUrlDetails} />;
}
