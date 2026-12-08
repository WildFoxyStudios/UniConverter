import { describe, expect, it } from 'vitest';
import { notify, subscribeNotify, dismissNotify, errorMessage, type NotifyItem } from '@/lib/ui/notify';

describe('notify bus', () => {
  it('queues, de-duplicates and dismisses messages', () => {
    let seen: NotifyItem[] = [];
    const off = subscribeNotify((i) => (seen = i));
    notify.error('Boom');
    notify.error('Boom');
    expect(seen.filter((i) => i.message === 'Boom')).toHaveLength(1);
    dismissNotify(seen[seen.length - 1].id);
    expect(seen.some((i) => i.message === 'Boom')).toBe(false);
    off();
  });

  it('turns thrown values into readable text', () => {
    expect(errorMessage(new Error('bad'))).toBe('bad');
    expect(errorMessage('plain')).toBe('plain');
  });
});
