export class ObjectUrlController {
  current: string | null = null;

  replace(blob: Blob): string {
    this.clear();
    this.current = URL.createObjectURL(blob);
    return this.current;
  }

  clear(): void {
    if (this.current) {
      URL.revokeObjectURL(this.current);
      this.current = null;
    }
  }
}
