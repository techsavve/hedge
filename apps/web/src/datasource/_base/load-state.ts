/** The shape every loaded collection in a store takes: drives loading / empty / error views. */
export interface Loadable<T> {
  status: "idle" | "loading" | "ready" | "error";
  data: T;
  error: string | null;
}

export const idle = <T>(data: T): Loadable<T> => ({ status: "idle", data, error: null });
