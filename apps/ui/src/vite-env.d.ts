declare module '*?worker' {
  const WorkerConstructor: {
    new (): Worker;
  };
  export default WorkerConstructor;
}

declare module 'monaco-editor/language/json/monaco.contribution' {
  import type * as monaco from 'monaco-editor';
  export const jsonDefaults: typeof monaco.json.jsonDefaults;
}
