import { useEffect, useMemo } from "react";

/** A preview URL for a File/Blob that is revoked when the file changes or the component unmounts. */
export const useObjectUrl = (file: Blob | null | undefined): string | null => {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);
  return url;
};
