// src/lib/utils.ts
export const generateSessionToken = () => {
    if (typeof window === "undefined") return null;
    let token = localStorage.getItem("steam_session_token");
    if (!token) {
      token = crypto.randomUUID();
      localStorage.setItem("steam_session_token", token);
    }
    return token;
  };
  
  export const formatDate = (timestamp: any) => {
    if (!timestamp || !timestamp.toDate) return "—";
    return timestamp.toDate().toLocaleString();
  };