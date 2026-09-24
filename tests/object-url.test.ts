import { afterEach, describe, expect, it, vi } from 'vitest';
import { ObjectUrlController } from '@/lib/browser/object-url';

describe('ObjectUrlController', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('revokes the previous URL before replacing it and when cleared', () => {
    vi.spyOn(URL, 'createObjectURL')
      .mockReturnValueOnce('blob:first')
      .mockReturnValueOnce('blob:second');
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL');
    const controller = new ObjectUrlController();

    controller.replace(new Blob(['first']));
    controller.replace(new Blob(['second']));
    controller.clear();

    expect(revokeObjectURL).toHaveBeenNthCalledWith(1, 'blob:first');
    expect(revokeObjectURL).toHaveBeenNthCalledWith(2, 'blob:second');
    expect(controller.current).toBeNull();
  });
});
