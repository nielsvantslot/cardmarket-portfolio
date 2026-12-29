/**
 * Replaces a CommonJS module before the code under test requires it.
 * Pass an absolute path from require.resolve(), then load the code under test
 * with require() rather than a hoisted import.
 */
export function stubModule(resolvedPath: string, exports: unknown) {
  require.cache[resolvedPath] = {
    id: resolvedPath,
    filename: resolvedPath,
    loaded: true,
    exports,
  } as NodeJS.Module;
}
