import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const COLUMNS = [
  { id: 'todo', label: 'To Do' },
  { id: 'in-progress', label: 'In Progress' },
  { id: 'review', label: 'Review' },
  { id: 'done', label: 'Done' },
];

export default function ProjectBoardPage() {
  const { projectId } = useParams();
  const location = useLocation();
  const { user } = useAuth();

  const workspace = location.state?.workspace || null;
  const project = location.state?.project || null;

  const [tasks, setTasks] = useState([]);
  const [priorityFilter, setPriorityFilter] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [status, setStatus] = useState('todo');
  const [error, setError] = useState('');

  const [activeTask, setActiveTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');

  const loadTasks = async () => {
    try {
      const params = {};
      if (priorityFilter) params.priority = priorityFilter;
      if (onlyMine && user?._id) params.assignee = user._id;

      const { data } = await api.get(`/tasks/project/${projectId}`, { params });
      setTasks(data.tasks || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tasks');
    }
  };

  useEffect(() => {
    loadTasks();
  }, [projectId, priorityFilter, onlyMine]);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.post(`/tasks/project/${projectId}`, {
        title,
        description,
        priority,
        status,
        assignees: user?._id ? [user._id] : [],
      });
      setTitle('');
      setDescription('');
      setTasks((prev) => [data.task, ...prev]);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create task');
    }
  };

  const handleMoveTask = async (taskId, nextStatus) => {
    try {
      const { data } = await api.patch(`/tasks/${taskId}`, { status: nextStatus });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? data.task : t)));
      if (activeTask?._id === taskId) setActiveTask(data.task);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to move task');
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await api.delete(`/tasks/${taskId}`);
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
      if (activeTask?._id === taskId) setActiveTask(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete task');
    }
  };

  const openTaskModal = async (task) => {
    setActiveTask(task);
    setCommentText('');
    try {
      const { data } = await api.get(`/tasks/${task._id}/comments`);
      setComments(data.comments || []);
    } catch {
      setComments([]);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || !activeTask) return;
    try {
      const { data } = await api.post(`/tasks/${activeTask._id}/comments`, {
        body: commentText,
      });
      setComments((prev) => [...prev, data.comment]);
      setCommentText('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add comment');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 text-left">
      <Navbar />

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/dashboard"
              className="text-xs text-sky-400 hover:underline inline-block mb-1"
            >
              ← Back to Workspaces
            </Link>
            <h1 className="text-2xl font-bold text-white">
              {project?.name || 'Kanban Board'}
            </h1>
            {workspace && (
              <p className="text-xs text-slate-400">Workspace: {workspace.name}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs"
            >
              <option value="">All Priorities</option>
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>

            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyMine}
                onChange={(e) => setOnlyMine(e.target.checked)}
                className="rounded border-slate-700"
              />
              Assigned to me
            </label>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-rose-300 text-sm">
            {error}
          </div>
        )}

        {/* Quick Add Task Bar */}
        <form
          onSubmit={handleCreateTask}
          className="bg-slate-900 border border-slate-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-5 gap-3"
        >
          <input
            type="text"
            required
            placeholder="Task title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="md:col-span-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm"
          />
          <input
            type="text"
            placeholder="Brief description..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm"
          />
          <div className="flex gap-2">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="flex-1 px-2 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs"
            >
              {COLUMNS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="px-2 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs"
            >
              <option value="low">Low</option>
              <option value="medium">Med</option>
              <option value="high">High</option>
            </select>
          </div>
          <button
            type="submit"
            className="py-2 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs cursor-pointer"
          >
            + Add Task
          </button>
        </form>

        {/* 4-Column Kanban Board */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {COLUMNS.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.id);
            return (
              <div
                key={col.id}
                className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex flex-col min-h-[420px]"
              >
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-slate-200">{col.label}</h2>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-3 flex-1">
                  {colTasks.map((task) => (
                    <div
                      key={task._id}
                      className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => openTaskModal(task)}
                          className="text-left font-medium text-sm text-white hover:text-sky-400 cursor-pointer"
                        >
                          {task.title}
                        </button>
                        <span
                          className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                            task.priority === 'high'
                              ? 'bg-rose-950 text-rose-300 border border-rose-800'
                              : task.priority === 'medium'
                              ? 'bg-amber-950 text-amber-300 border border-amber-800'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {task.priority}
                        </span>
                      </div>

                      {task.description && (
                        <p className="text-xs text-slate-400 line-clamp-2">
                          {task.description}
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 gap-2">
                        <select
                          value={task.status}
                          onChange={(e) => handleMoveTask(task._id, e.target.value)}
                          className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-[11px] text-slate-300"
                        >
                          {COLUMNS.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openTaskModal(task)}
                            className="text-[11px] text-sky-400 hover:underline cursor-pointer"
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(task._id)}
                            className="text-[11px] text-rose-400 hover:underline cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Task Details & Comments Drawer/Modal */}
        {activeTask && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
            <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] uppercase text-sky-400 font-semibold">
                    {activeTask.status} • {activeTask.priority} priority
                  </span>
                  <h3 className="text-lg font-bold text-white mt-0.5">
                    {activeTask.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTask(null)}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Close ✕
                </button>
              </div>

              <p className="text-sm text-slate-300">
                {activeTask.description || 'No description provided.'}
              </p>

              <div className="border-t border-slate-800 pt-4 space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Comments ({comments.length})
                </h4>

                <div className="max-h-48 overflow-y-auto space-y-2">
                  {comments.length === 0 ? (
                    <p className="text-xs text-slate-500">No comments yet.</p>
                  ) : (
                    comments.map((c) => (
                      <div
                        key={c._id}
                        className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs"
                      >
                        <div className="flex justify-between text-slate-400 mb-1">
                          <span className="font-semibold text-slate-200">
                            {c.authorId?.name || 'User'}
                          </span>
                          <span>{new Date(c.createdAt).toLocaleString()}</span>
                        </div>
                        <p className="text-slate-300">{c.body}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Write a comment..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs cursor-pointer"
                  >
                    Post
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
