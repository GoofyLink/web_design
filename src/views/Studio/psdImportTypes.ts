export type PsdImportMode = 'layers' | 'composite';
export interface PsdBitmapLayer {
  name: string;
  left: number;
  top: number;
  width: number;
  height: number;
  opacity: number;
  visible: boolean;
  blob: Blob;
}
export interface PsdImportResult {
  width: number;
  height: number;
  layers: PsdBitmapLayer[];
  cover?: Blob;
}
