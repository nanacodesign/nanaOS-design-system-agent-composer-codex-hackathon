import * as React from "react";
export declare const useHostLayoutEffect: typeof React.useEffect;
export declare function useElementHost(define: () => void, forwardedRef: React.ForwardedRef<HTMLElement>): {
    host: React.RefObject<HTMLElement | null>;
    ref: (node: HTMLElement | null) => void;
};
