import { useEffect, useState } from "react";
import api from "./api/axios";

function App() {
  const [message, setMessage] = useState("Connecting...");

  useEffect(() => {
    const checkBackend = async () => {
      try {
        const response = await api.get("/health");
        setMessage(response.data.message);
      } catch (error) {
        setMessage("Backend connection failed!");
        console.error(error);
      }
    };
    checkBackend();
  }, []);

  return (
    <div>
      <h1>SNH26</h1>
      <p>{message}</p>
    </div>
  );
}

export default App;
