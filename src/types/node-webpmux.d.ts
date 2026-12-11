declare module 'node-webpmux' {
  /** Minimal typing for the parts of node-webpmux we use. */
  class WebPMuxImage {
    constructor();
    load(source: string | Buffer | Uint8Array): Promise<void>;
    /** Raw EXIF bytes. */
    exif: Buffer | undefined;
    readonly width: number;
    readonly height: number;
    readonly hasAnim: boolean;
    save(path: string | null, options?: { exif?: boolean }): Promise<Buffer>;
  }

  const WebPMux: { Image: typeof WebPMuxImage };
  export default WebPMux;
}
