export type HclEdit = {
    startByte: number;
    endByte: number;
    replacement: string;
}

export type TFQueryOperation =
    | { type: "local" }
    | { type: "property"; name: string }
    | { type: "tuple"; index: number };