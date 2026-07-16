import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { AIAPI } from "../api/endpoints";

const AiContext = createContext<{ enabled: boolean }>({ enabled: false });

export function AiProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    AIAPI.config()
      .then((c) => setEnabled(c.enabled))
      .catch(() => setEnabled(false));
  }, []);

  return <AiContext.Provider value={{ enabled }}>{children}</AiContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAi() {
  return useContext(AiContext);
}
