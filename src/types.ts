export interface HclEdit {
    startByte: number;
    endByte: number;
    replacement: string;
}