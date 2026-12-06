import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState([]);
  const [selectedWs, setSelectedWs] = useState(null);
  const [projects, setProjects] = useState([]);
  const [myRole, setMyRole] = useState('member');

  const [wsName, setWsName] = useState('');
  const [wsDesc, setWsDesc] = useState('');
  const [inviteCode, setInviteCode] = useState('');

  const [projName, setProjName] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadWorkspaces = async (preserveId = null) => {
    try {
      const { data } = await api.get('/workspaces');
      const list = data.workspaces || [];
      setWorkspaces(list);
      if (list.length > 0) {
        const chosen =
          list.find((w) => w._id === (preserveId || selectedWs?._id)) || list[0];
        setSelectedWs(chosen);
      } else {
        setSelectedWs(null);
        setProjects([]);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load workspaces');
    } finally {
      setLoading(false);
    }
  };

  const loadProjects = async (workspaceId) => {
    try {
      const { data } = await api.get(`/projects/workspace/${workspaceId}`);
      setProjects(data.projects || []);
      setMyRole(data.role || 'member');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load projects');
    }
  };

  useEffect(() => {
    loadWorkspaces();
  }, []);

  useEffect(() => {
    if (selectedWs?._id) {
      loadProjects(selectedWs._id);
    }
  }, [selectedWs?._id]);

  const handleCreateWorkspace = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.post('/workspaces', {
        name: wsName,
        description: wsDesc,
      });
      setWsName('');
      setWsDesc('');
      await loadWorkspaces(data.workspace._id);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create workspace');
    }
  };

  const handleJoinWorkspace = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.post('/workspaces/join', { inviteCode });
      setInviteCode('');
      await loadWorkspaces(data.workspace._id);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid invite code');
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!selectedWs) return;
    setError('');
    try {
      await api.post(`/projects/workspace/${selectedWs._id}`, {
        name: projName,
        description: projDesc,
      });
      setProjName('');
      setProjDesc('');
      await loadProjects(selectedWs._id);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create project');
    }
  };

  const handleRoleChange = async (memberUserId, role) => {
    try {
      const { data } = await api.patch(
        `/workspaces/${selectedWs._id}/members/${memberUserId}`,
        { role }
      );
      setSelectedWs(data.workspace);
      setWorkspaces((prev) =>
        prev.map((w) => (w._id === data.workspace._id ? data.workspace : w))
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update role');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 text-left">
      <Navbar />

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        {error && (
          <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-rose-300 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Workspaces & Join/Create */}
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <h2 className="text-base font-semibold text-white mb-3">Your Workspaces</h2>
              {loading ? (
                <p className="text-xs text-slate-400">Loading...</p>
              ) : workspaces.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No workspaces yet. Create one or join with invite code SPRINT01.
                </p>
              ) : (
                <div className="space-y-2">
                  {workspaces.map((ws) => (
                    <button
                      key={ws._id}
                      type="button"
                      onClick={() => setSelectedWs(ws)}
                      className={`w-full text-left p-3 rounded-lg border transition cursor-pointer ${
                        selectedWs?._id === ws._id
                          ? 'bg-sky-950/50 border-sky-500 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm">{ws.name}</span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-sky-300">
                          {ws.inviteCode}
                        </span>
                      </div>
                      {ws.description && (
                        <p className="text-xs text-slate-400 mt-1 line-clamp-1">
                          {ws.description}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={handleCreateWorkspace}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3"
            >
              <h3 className="text-sm font-semibold text-white">Create Workspace</h3>
              <input
                type="text"
                required
                placeholder="Workspace name"
                value={wsName}
                onChange={(e) => setWsName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm"
              />
              <input
                type="text"
                placeholder="Short description"
                value={wsDesc}
                onChange={(e) => setWsDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                Create Workspace
              </button>
            </form>

            <form
              onSubmit={handleJoinWorkspace}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3"
            >
              <h3 className="text-sm font-semibold text-white">Join via Invite Code</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="e.g. SPRINT01"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm uppercase"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
                >
                  Join
                </button>
              </div>
            </form>
          </div>

          {/* Right 2 Columns: Projects & Members */}
          <div className="lg:col-span-2 space-y-6">
            {selectedWs ? (
              <>
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h1 className="text-xl font-bold text-white">{selectedWs.name}</h1>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Your Role:{' '}
                        <span className="uppercase font-semibold text-sky-400">
                          {myRole}
                        </span>{' '}
                        • Invite Code:{' '}
                        <span className="font-mono text-slate-200">
                          {selectedWs.inviteCode}
                        </span>
                      </p>
                    </div>
                  </div>

                  {['admin', 'manager'].includes(myRole) && (
                    <form
                      onSubmit={handleCreateProject}
                      className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-6 p-3 rounded-lg bg-slate-950 border border-slate-800"
                    >
                      <input
                        type="text"
                        required
                        placeholder="New project name"
                        value={projName}
                        onChange={(e) => setProjName(e.target.value)}
                        className="px-3 py-2 rounded bg-slate-900 border border-slate-800 text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Project goal / summary"
                        value={projDesc}
                        onChange={(e) => setProjDesc(e.target.value)}
                        className="px-3 py-2 rounded bg-slate-900 border border-slate-800 text-sm"
                      />
                      <button
                        type="submit"
                        className="py-2 px-4 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs cursor-pointer"
                      >
                        + Create Project
                      </button>
                    </form>
                  )}

                  <h2 className="text-sm font-semibold text-slate-200 mb-3">
                    Projects ({projects.length})
                  </h2>
                  {projects.length === 0 ? (
                    <p className="text-xs text-slate-400">No projects in this workspace yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {projects.map((proj) => (
                        <Link
                          key={proj._id}
                          to={`/projects/${proj._id}`}
                          state={{ workspace: selectedWs, myRole, project: proj }}
                          className="block p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-sky-500 transition"
                        >
                          <div className="flex items-center justify-between">
                            <h3 className="font-semibold text-white text-base">
                              {proj.name}
                            </h3>
                            <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                              {proj.status}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1.5 line-clamp-2">
                            {proj.description || 'Open Kanban board to manage tasks'}
                          </p>
                          <p className="text-xs text-sky-400 mt-3 font-medium">
                            Open Kanban Board →
                          </p>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                {/* Team Members & Role Management */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                  <h2 className="text-sm font-semibold text-white mb-3">
                    Workspace Team ({selectedWs.members.length})
                  </h2>
                  <div className="divide-y divide-slate-800">
                    {selectedWs.members.map((m) => {
                      const memberObj = m.userId;
                      const memberId = memberObj?._id || memberObj;
                      const isOwner = selectedWs.ownerId === memberId;
                      return (
                        <div
                          key={memberId}
                          className="py-2.5 flex items-center justify-between text-xs"
                        >
                          <div>
                            <p className="font-medium text-slate-200">
                              {memberObj?.name || 'Member'}{' '}
                              {memberId === user?._id && '(You)'}
                            </p>
                            <p className="text-slate-400">{memberObj?.email}</p>
                          </div>

                          {myRole === 'admin' && !isOwner ? (
                            <select
                              value={m.role}
                              onChange={(e) => handleRoleChange(memberId, e.target.value)}
                              className="px-2.5 py-1 rounded bg-slate-950 border border-slate-700 text-slate-200"
                            >
                              <option value="admin">admin</option>
                              <option value="manager">manager</option>
                              <option value="member">member</option>
                            </select>
                          ) : (
                            <span className="uppercase font-semibold px-2.5 py-1 rounded bg-slate-800 text-slate-300">
                              {m.role}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center text-slate-400 text-sm">
                Select, create, or join a workspace on the left to view projects.
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}