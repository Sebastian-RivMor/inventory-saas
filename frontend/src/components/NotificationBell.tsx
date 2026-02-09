"use client";

import { useState, useEffect, useRef } from 'react';
import { Bell, XCircle } from 'lucide-react';
import { Notification, NotificationService } from '@/services/notification.service';

export function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      const fetchedNotifications = await NotificationService.getNotifications(false); // Get all, then filter unread client-side
      setNotifications(fetchedNotifications);
      setUnreadCount(fetchedNotifications.filter(n => !n.isRead).length);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  useEffect(() => {
    fetchNotifications(); // Fetch on mount

    const intervalId = setInterval(fetchNotifications, 60000); // Poll every 60 seconds
    return () => clearInterval(intervalId); // Cleanup on unmount
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [dropdownRef]);

  const handleMarkAsRead = async (id: string) => {
    try {
      await NotificationService.markNotificationAsRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => prev - 1);
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-zinc-700 transition-colors relative"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-gray-200 dark:border-slate-700 z-10 overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-slate-700">
            <h3 className="font-bold text-gray-800 dark:text-gray-100">Notificaciones</h3>
          </div>
          {notifications.length === 0 ? (
            <p className="p-4 text-gray-500 dark:text-gray-400 text-sm">No hay notificaciones.</p>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-slate-700 max-h-60 overflow-y-auto">
              {notifications.map(notification => (
                <li key={notification.id} className={`p-4 flex items-start gap-3 ${!notification.isRead ? 'bg-blue-50 dark:bg-blue-900/20' : ''} hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors`}>
                  <div className="flex-1">
                    <p className={`text-sm ${!notification.isRead ? 'font-semibold text-gray-800 dark:text-gray-100' : 'text-gray-600 dark:text-gray-300'}`}>
                      {notification.message}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {new Date(notification.createdAt).toLocaleString()}
                    </p>
                  </div>
                  {!notification.isRead && (
                    <button onClick={() => handleMarkAsRead(notification.id)} className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-400 hover:text-gray-700 dark:text-gray-500 dark:hover:text-gray-200">
                      <XCircle className="w-4 h-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
           <div className="p-2 border-t border-gray-200 dark:border-slate-700 text-center">
            <button 
              // onClick={handleMarkAllAsRead} // Future: implement mark all as read
              className="text-blue-600 dark:text-blue-400 text-xs hover:underline"
            >
              Ver todas
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
