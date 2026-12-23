declare module 'y-websocket/bin/utils' {
  export function setupWSConnection(ws: any, req: any, opts?: any): void;
  export function setPersistence(persistence: {
    bindState: (docName: string, ydoc: any) => Promise<void> | void;
    writeState: (docName: string, ydoc: any) => Promise<void> | void;
    provider?: any;
  }): void;
}
