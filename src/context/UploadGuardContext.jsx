import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import ConfirmModal from "../components/ConfirmModal";

const UploadGuardContext = createContext(null);

export function UploadGuardProvider({ children }) {
  const [isUploading, setIsUploading] = useState(false);
  const [pendingPath, setPendingPath] = useState(null);
  const abortControllerRef = useRef(null);
  const navigate = useNavigate();

  // Browser tab close / page refresh guard
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (!isUploading) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isUploading]);

  const startUploadGuard = (abortController = null) => {
    abortControllerRef.current = abortController;
    setIsUploading(true);
  };

  const stopUploadGuard = () => {
    abortControllerRef.current = null;
    setIsUploading(false);
    setPendingPath(null);
  };

  const attemptNavigate = (targetPath) => {
    if (!isUploading) {
      navigate(targetPath);
      return;
    }
    setPendingPath(targetPath);
  };

  const handleConfirmLeave = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const target = pendingPath;
    stopUploadGuard();
    if (target) {
      navigate(target);
    }
  };

  return (
    <UploadGuardContext.Provider
      value={{
        isUploading,
        startUploadGuard,
        stopUploadGuard,
        attemptNavigate,
      }}
    >
      {children}

      <ConfirmModal
        open={Boolean(pendingPath)}
        title="Document Upload in Progress"
        message="Your document is still uploading and generating vector embeddings. If you leave this page now, the upload will be cancelled."
        confirmLabel="Leave & Cancel Upload"
        cancelLabel="Stay on Page"
        onConfirm={handleConfirmLeave}
        onCancel={() => setPendingPath(null)}
      />
    </UploadGuardContext.Provider>
  );
}

export function useUploadGuard() {
  return useContext(UploadGuardContext);
}