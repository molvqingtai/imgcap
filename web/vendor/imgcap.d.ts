export interface ImgcapOptions {
  targetSize: number
  outputType?: string
}

export declare function imgcap(file: Blob, options: ImgcapOptions): Promise<Blob>

export default imgcap
