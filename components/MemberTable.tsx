"use client";

import { useState } from "react";
import { Member } from "@/types/database.types";
import { formatDateOnly, isDateExpired } from "@/lib/utils";
import { toggleMemberStatus, deleteMember } from "@/app/dashboard/actions";
import MemberModal from "./MemberModal";
import QrCodeModal from "./QrCodeModal";
import MemberProfileModal from "./MemberProfileModal";
import CsvImportModal from "./CsvImportModal";
import BulkQrBadgeModal from "./BulkQrBadgeModal";
import {
  Search,
  UserPlus,
  QrCode,
  Edit,
  Trash2,
  Phone,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  User,
  FileSpreadsheet,
  Printer,
} from "lucide-react";

interface MemberTableProps {
  members: Member[];
  tenantName: string;
}

export default function MemberTable({ members, tenantName }: MemberTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [selectedMemberForQr, setSelectedMemberForQr] = useState<Member | null>(null);
  const [selectedMemberForProfile, setSelectedMemberForProfile] = useState<Member | null>(null);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [isBulkQrOpen, setIsBulkQrOpen] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const filteredMembers = members.filter((member) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      member.reg_no.toLowerCase().includes(term) ||
      member.full_name.toLowerCase().includes(term) ||
      (member.phone && member.phone.toLowerCase().includes(term));

    if (!matchesSearch) return false;

    if (statusFilter === "active") return member.is_active;
    if (statusFilter === "inactive") return !member.is_active;
    return true;
  });

  const handleToggle = async (member: Member) => {
    setProcessingId(member.id);
    await toggleMemberStatus(member.id, member.is_active);
    setProcessingId(null);
  };

  const handleDelete = async (member: Member) => {
    if (
      !window.confirm(
        `Are you sure you want to delete "${member.full_name}" (${member.reg_no})? All attendance records will be removed.`
      )
    ) {
      return;
    }

    setProcessingId(member.id);
    await deleteMember(member.id);
    setProcessingId(null);
  };

  return (
    <div className="space-y-4">
      {/* Table Control Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 max-w-xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Reg No, Name, or Phone..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
            />
          </div>

          <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-xl text-xs font-medium text-slate-600 shadow-sm">
            <button
              onClick={() => setStatusFilter("all")}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                statusFilter === "all" ? "bg-indigo-600 text-white shadow-xs" : "hover:bg-slate-100"
              }`}
            >
              All ({members.length})
            </button>
            <button
              onClick={() => setStatusFilter("active")}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                statusFilter === "active" ? "bg-indigo-600 text-white shadow-xs" : "hover:bg-slate-100"
              }`}
            >
              Active
            </button>
            <button
              onClick={() => setStatusFilter("inactive")}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                statusFilter === "inactive" ? "bg-indigo-600 text-white shadow-xs" : "hover:bg-slate-100"
              }`}
            >
              Inactive
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsBulkQrOpen(true)}
            disabled={filteredMembers.length === 0}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-700 border border-slate-200 rounded-xl text-sm font-semibold shadow-xs transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4 text-indigo-600" />
            <span>Bulk Badges</span>
          </button>

          <button
            onClick={() => setIsCsvModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-sm font-semibold shadow-xs transition-all cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Import CSV</span>
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Member</span>
          </button>
        </div>
      </div>

      {/* Member Table Card */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500 tracking-wider">
              <tr>
                <th className="px-6 py-3.5">Registration No</th>
                <th className="px-6 py-3.5">Member Name</th>
                <th className="px-6 py-3.5">Contact Phone</th>
                <th className="px-6 py-3.5">Membership Validity</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400 text-sm">
                    {members.length === 0
                      ? "No members added yet. Click 'Add Member' to create your first member!"
                      : "No members found matching your search criteria."}
                  </td>
                </tr>
              ) : (
                filteredMembers.map((member) => {
                  const isMembershipExpired =
                    member.membership_valid_until && isDateExpired(member.membership_valid_until);

                  return (
                    <tr key={member.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => setSelectedMemberForProfile(member)}
                          className="font-mono font-bold text-xs bg-slate-100 hover:bg-cyan-50 text-indigo-900 hover:text-cyan-800 border border-slate-200 hover:border-cyan-300 px-2.5 py-1 rounded-lg inline-block transition-colors cursor-pointer"
                          title="Click to view student profile summary"
                        >
                          {member.reg_no}
                        </button>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => setSelectedMemberForProfile(member)}
                          className="font-semibold text-slate-900 hover:text-indigo-600 hover:underline transition-colors cursor-pointer text-left flex items-center gap-1.5"
                          title="Click to view student profile summary"
                        >
                          <span>{member.full_name}</span>
                          <span className="text-[10px] text-cyan-600 bg-cyan-50 px-1.5 py-0.2 rounded font-normal">
                            Profile
                          </span>
                        </button>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        {member.phone ? (
                          <div className="flex items-center gap-1.5 text-slate-600 text-xs">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            <span>{member.phone}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">N/A</span>
                        )}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-xs">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {member.membership_valid_until ? (
                            <span>{formatDateOnly(member.membership_valid_until)}</span>
                          ) : (
                            <span className="text-slate-500">Lifetime</span>
                          )}

                          {isMembershipExpired && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                              <AlertCircle className="w-3 h-3" />
                              Expired
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => handleToggle(member)}
                          disabled={processingId === member.id}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                            member.is_active
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                              : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
                          }`}
                          title="Click to toggle member status"
                        >
                          {member.is_active ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Active</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5 text-slate-400" />
                              <span>Inactive</span>
                            </>
                          )}
                        </button>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Student Profile Summary Button */}
                          <button
                            onClick={() => setSelectedMemberForProfile(member)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200/60 text-xs font-semibold transition-colors cursor-pointer"
                            title="View Student Profile & Attendance Rate"
                          >
                            <User className="w-3.5 h-3.5 text-cyan-600" />
                            <span>Profile</span>
                          </button>

                          {/* QR Code Button */}
                          <button
                            onClick={() => setSelectedMemberForQr(member)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/60 text-xs font-semibold transition-colors cursor-pointer"
                            title="View / Print QR Code"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>QR Code</span>
                          </button>

                          {/* Edit Button */}
                          <button
                            onClick={() => setEditingMember(member)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                            title="Edit Member"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          {/* Delete Button */}
                          <button
                            onClick={() => handleDelete(member)}
                            disabled={processingId === member.id}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50 cursor-pointer"
                            title="Delete Member"
                          >
                            {processingId === member.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Profile & Attendance Summary Modal */}
      {selectedMemberForProfile && (
        <MemberProfileModal
          member={selectedMemberForProfile}
          tenantName={tenantName}
          onClose={() => setSelectedMemberForProfile(null)}
        />
      )}

      {/* Add Member Modal */}
      {isAddModalOpen && (
        <MemberModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} />
      )}

      {/* Edit Member Modal */}
      {editingMember && (
        <MemberModal
          member={editingMember}
          isOpen={!!editingMember}
          onClose={() => setEditingMember(null)}
        />
      )}

      {/* QR Code Modal */}
      {selectedMemberForQr && (
        <QrCodeModal
          member={selectedMemberForQr}
          tenantName={tenantName}
          onClose={() => setSelectedMemberForQr(null)}
        />
      )}

      {/* CSV Bulk Import Modal */}
      <CsvImportModal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
      />

      {/* Bulk QR Badge Print Modal */}
      <BulkQrBadgeModal
        isOpen={isBulkQrOpen}
        onClose={() => setIsBulkQrOpen(false)}
        members={filteredMembers}
        tenantName={tenantName}
      />
    </div>
  );
}
