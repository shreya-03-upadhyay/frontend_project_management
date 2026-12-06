
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);

  // Fetch notifications
  useEffect(() => {
    if (!user) return;

    let active = true;

    const loadNotifications = async () => {
      try {
        const { data } = await api.get('/notifications');

        if (active) {
          setNotifications(data.notifications || []);
        }
      } catch (error) {
        console.error('Failed to fetch notifications:', error);
      }
    };

    loadNotifications();

    return () => {
      active = false;
    };
  }, [user]);

  // Calculate unread notifications
  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  // Mark notification as read
  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification._id === id
            ? { ...notification, read: true }
            : notification
        )
      );
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  // Logout
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 px-6 py-3.5 flex items-center justify-between text-left">

      <div className="flex items-center gap-6">
        <Link
          to="/dashboard"
          className="text-lg font-bold tracking-tight text-white"
        >
          SprintFlow <span className="text-sky-400">PM</span>
        </Link>

        <Link
          to="/dashboard"
          className="text-sm text-slate-300 hover:text-sky-400 transition"
        >
          Workspaces
        </Link>
      </div>

      <div className="flex items-center gap-4 relative">

        <button
          type="button"
          onClick={() => setShowNotifs(!showNotifs)}
          className="relative px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
        >
          Notifications

          {unreadCount > 0 && (
            <span className="ml-2 px-1.5 py-0.5 rounded-full bg-sky-500 text-slate-950 font-bold text-[10px]">
              {unreadCount}
            </span>
          )}
        </button>

        {showNotifs && (
          <div className="absolute right-24 top-11 w-80 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-3 z-50">

            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
              <span className="text-xs font-semibold text-slate-200">
                Notifications
              </span>

              <button
                type="button"
                onClick={() => setShowNotifs(false)}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>

            {notifications.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 text-center">
                No notifications yet
              </p>
            ) : (
              <div className="max-h-60 overflow-y-auto space-y-2">

                {notifications.map((notification) => (
                  <div
                    key={notification._id}
                    onClick={() =>
                      !notification.read && markRead(notification._id)
                    }
                    className={`p-2 rounded-lg text-xs cursor-pointer ${
                      notification.read
                        ? 'bg-slate-950/60 text-slate-400'
                        : 'bg-sky-950/40 border border-sky-800/60 text-slate-100'
                    }`}
                  >
                    <p>{notification.message}</p>
                  </div>
                ))}

              </div>
            )}

          </div>
        )}

        <div className="text-right hidden sm:block">
          <p className="text-xs font-medium text-slate-200">
            {user?.name}
          </p>

          <p className="text-[11px] text-slate-400">
            {user?.email}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="px-3 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/40 hover:bg-rose-500/20 text-rose-300 text-xs font-medium cursor-pointer"
        >
          Logout
        </button>

      </div>
    </header>
  );
}
