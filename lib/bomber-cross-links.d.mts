export type BomberCategory = 'home' | 'accessories' | 'tempers' | 'pitchers' | 'scales';
export function bomberUrl(category?: BomberCategory): string;
export function crossLinkParams(input: {hostname:string;type:string;button:number;marker?:string;href:string;placement?:string;page:string}): {brand:string;placement?:string;page:string;destination:string} | null;
