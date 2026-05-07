import { useEffect, useState } from "react";
import { getAdminUsers, updateUserStatus, updateUserVerification } from "../../api/adminAPI";
import { toast } from "react-toastify";
import {
  CheckCircle, XCircle, Clock, Ban, RefreshCw,
  Search, User, Crown, Mail, FileText, Car,
  ChevronDown, ChevronUp,
} from "lucide-react";

// ── helpers ───────────────────────────────────────────────────────────────────

const VerificationBadge = ({ status }) => {
  const map = {
    pending:  "bg-yellow-100 text-yellow-700",
    verified: "bg-green-100 text-green-700",
    rejected: "bg-red-100 text-red-700",
  };
  const icons = { pending: Clock, verified: CheckCircle, rejected: XCircle };
  const Icon = icons[status] || Clock;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${map[status] || map.pending}`}>
      <Icon className="w-3 h-3" /> {status}
    </span>
  );
};

// ── component ─────────────────────────────────────────────────────────────────

const ManageUsers = () => {
  const [users, setUsers]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState("");
  const [filterV, setFilterV]     = useState("all"); // all | pending | verified | rejected
  const [expanded, setExpanded]   = useState(null);  // userId with open doc panel
  const [rejectNote, setRejectNote] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const res = await getAdminUsers();
      setUsers(res.data.users || []);
    } catch {
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    const matchSearch =
      u.name.first.toLowerCase().includes(q) ||
      (u.name.last || "").toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q);
    const matchV =
      filterV === "all" || (u.verificationStatus || "pending") === filterV;
    return matchSearch && matchV;
  });

  // ── actions ──────────────────────────────────────────────────────────────────

  const verifyAction = async (userId, action, note = "") => {
    try {
      await updateUserVerification(userId, { action, note });
      toast.success(action === "approve" ? "✅ User approved" : "❌ User rejected");
      setExpanded(null);
      setRejectNote("");
      load();
    } catch (e) {
      toast.error(e.message || "Action failed");
    }
  };

  const toggleBan = async (userId, ban) => {
    try {
      await updateUserStatus(userId, { ban });
      toast.success(ban ? "User banned" : "User unbanned");
      load();
    } catch {
      toast.error("Action failed");
    }
  };

  // ── stats ─────────────────────────────────────────────────────────────────────

  const pending  = users.filter((u) => (u.verificationStatus || "pending") === "pending").length;
  const verified = users.filter((u) => u.verificationStatus === "verified").length;
  const rejected = users.filter((u) => u.verificationStatus === "rejected").length;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Manage Users</h1>
          <button onClick={load} className="flex items-center gap-2 px-4 py-2 bg-white border rounded-xl text-sm hover:bg-gray-50">
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Total",    value: users.length, color: "text-gray-900" },
            { label: "Pending",  value: pending,      color: "text-yellow-600" },
            { label: "Verified", value: verified,     color: "text-green-600" },
            { label: "Rejected", value: rejected,     color: "text-red-600" },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-2xl p-5 shadow-sm border">
              <p className="text-xs text-gray-500 mb-1">{s.label}</p>
              <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 border rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <select
            value={filterV}
            onChange={(e) => setFilterV(e.target.value)}
            className="px-4 py-2.5 border rounded-xl text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 text-gray-400">No users found</div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50 border-b text-xs text-gray-500 uppercase tracking-wide">
                <tr>
                  <th className="py-3 px-5 text-left">User</th>
                  <th className="py-3 px-5 text-left">Verification</th>
                  <th className="py-3 px-5 text-left">Docs</th>
                  <th className="py-3 px-5 text-left">Payment</th>
                  <th className="py-3 px-5 text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((u) => {
                  const isOpen = expanded === u._id;
                  const vStatus = u.verificationStatus || "pending";
                  // studentIdUrl is now a full Cloudinary HTTPS URL — use directly

                  return (
                    <>
                      <tr key={u._id} className="hover:bg-gray-50 transition-colors">
                        {/* User */}
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
                              {u.name.first[0]}{(u.name.last || "")[0]}
                            </div>
                            <div>
                              <p className="font-medium text-gray-900 text-sm">
                                {u.name.first} {u.name.last}
                                {u.role === "admin" && <Crown className="inline w-3 h-3 ml-1 text-purple-500" />}
                              </p>
                              <p className="text-xs text-gray-500 flex items-center gap-1">
                                <Mail className="w-3 h-3" /> {u.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Verification status */}
                        <td className="py-4 px-5">
                          <VerificationBadge status={vStatus} />
                          {u.isBanned && (
                            <span className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-red-100 text-red-700">
                              <Ban className="w-3 h-3" /> Banned
                            </span>
                          )}
                        </td>

                        {/* Docs uploaded */}
                        <td className="py-4 px-5">
                          <div className="flex gap-2 text-xs">
                            <span className={`flex items-center gap-1 ${u.studentIdUrl ? "text-green-600" : "text-gray-400"}`}>
                              <FileText className="w-3 h-3" /> ID
                            </span>
                            <span className={`flex items-center gap-1 ${u.hasValidVehicleDocs ? "text-green-600" : "text-gray-400"}`}>
                              <Car className="w-3 h-3" /> Vehicle
                            </span>
                          </div>
                        </td>

                        {/* Payment */}
                        <td className="py-4 px-5">
                          <span className={`text-xs font-medium ${u.isPaymentProfileComplete ? "text-green-600" : "text-gray-400"}`}>
                            {u.isPaymentProfileComplete
                              ? (u.paymentMethod === "upi" ? `UPI: ${u.upiId}` : "Cash")
                              : "Not set"}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-2">
                            {/* Expand to see doc + approve/reject */}
                            {u.studentIdUrl && vStatus !== "verified" && (
                              <button
                                onClick={() => setExpanded(isOpen ? null : u._id)}
                                className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-medium hover:bg-blue-100 transition"
                              >
                                Review {isOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                              </button>
                            )}
                            {vStatus === "verified" && (
                              <span className="text-xs text-green-600 font-medium flex items-center gap-1">
                                <CheckCircle className="w-3 h-3" /> Approved
                              </span>
                            )}
                            <button
                              onClick={() => toggleBan(u._id, !u.isBanned)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition
                                ${u.isBanned ? "bg-green-50 text-green-700 hover:bg-green-100" : "bg-red-50 text-red-700 hover:bg-red-100"}`}
                            >
                              {u.isBanned ? "Unban" : "Ban"}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expandable doc review panel */}
                      {isOpen && (
                        <tr key={`${u._id}-panel`}>
                          <td colSpan={5} className="bg-blue-50 px-5 py-4 border-b">
                            <div className="flex flex-col lg:flex-row gap-6">
                              {/* Student ID preview */}
                              <div className="flex-1">
                                <p className="text-xs font-semibold text-gray-600 mb-2">Student ID Document</p>
                                {u.studentIdUrl?.match(/\.(jpg|jpeg|png)$/i) || u.studentIdUrl?.includes("cloudinary") ? (
                                  <img
                                    src={u.studentIdUrl}
                                    alt="Student ID"
                                    className="max-h-48 rounded-xl border shadow object-contain bg-white"
                                  />
                                ) : (
                                  <a
                                    href={u.studentIdUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-blue-600 underline text-sm"
                                  >
                                    View Document (PDF)
                                  </a>
                                )}
                              </div>

                              {/* Approve / Reject controls */}
                              <div className="flex flex-col gap-3 min-w-[220px]">
                                <button
                                  onClick={() => verifyAction(u._id, "approve")}
                                  className="flex items-center justify-center gap-2 bg-green-600 text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-green-700 transition"
                                >
                                  <CheckCircle className="w-4 h-4" /> Approve
                                </button>

                                <div>
                                  <textarea
                                    rows={2}
                                    placeholder="Rejection reason (optional)"
                                    value={rejectNote}
                                    onChange={(e) => setRejectNote(e.target.value)}
                                    className="w-full p-2 border rounded-xl text-sm resize-none focus:ring-2 focus:ring-red-400 outline-none mb-2"
                                  />
                                  <button
                                    onClick={() => verifyAction(u._id, "reject", rejectNote)}
                                    className="w-full flex items-center justify-center gap-2 bg-red-600 text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-red-700 transition"
                                  >
                                    <XCircle className="w-4 h-4" /> Reject
                                  </button>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {!loading && (
          <p className="text-center text-sm text-gray-500 mt-4">
            Showing {filtered.length} of {users.length} users
          </p>
        )}
      </div>
    </div>
  );
};

export default ManageUsers;
