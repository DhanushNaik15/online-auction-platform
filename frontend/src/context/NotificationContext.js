// frontend/src/context/NotificationContext.js
import "../components/NotificationBar.css";
import React, { createContext, useState, useContext, useEffect } from "react";

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const [notification, setNotification] = useState(null); // { message: string, type: 'success' | 'error' | 'info' }

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null); // Auto-hide notification after 5 seconds
      }, 5000); // 5000 milliseconds = 5 seconds

      return () => clearTimeout(timer); // Clear timeout if notification changes or component unmounts
    }
  }, [notification]);

  return (
    <NotificationContext.Provider value={{ setNotification }}>
      {children}
      {notification && (
        <div className={`notification-bar ${notification.type}`}>
          {notification.message}
        </div>
      )}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => useContext(NotificationContext);
