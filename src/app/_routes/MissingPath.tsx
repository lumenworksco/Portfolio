"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

// The path the visitor asked for. The 404 is one static file served for every unknown
// path, so it is only known in the browser; without JavaScript it reads "this address".
export default function MissingPath() {
  const path = useSyncExternalStore(
    noop,
    () => decodeURI(window.location.pathname),
    () => null,
  );
  return path ? <em>{path}</em> : <>this address</>;
}
