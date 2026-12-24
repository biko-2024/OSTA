"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";

export default function AdminFieldsPage() {
  const router = useRouter();
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  const [fields, setFields] = useState<Array<any>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [quota, setQuota] = useState<number>(0);
  const [startDate, setStartDate] = useState<string>('');
  const [active, setActive] = useState<boolean>(true);

  // Modal state for viewing students
  const [showStudentsModal, setShowStudentsModal] = useState(false);
  const [selectedField, setSelectedField] = useState<any>(null);
  const [fieldStudents, setFieldStudents] = useState<any[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  const load = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await api.get('/fields/admin');
      setFields(res.data?.fields || []);
      setError(null);
    } catch (e: any) {
      setError(e?.response?.data?.error || e.message || 'Failed to load fields');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const addField = async () => {
    try {
      const body = { name, description, quota, startDate: startDate || undefined, active };
      const res = await api.post('/fields', body);
      if (!res || !res.data) throw new Error('Failed to create field');
      setName(''); setDescription(''); setQuota(0); setStartDate(''); setActive(true);
      await load();
    } catch (e: any) { alert(e?.response?.data?.error || e.message || 'Failed'); }
  };

  const updateField = async (id: string, patch: any) => {
    try {
      await api.put(`/fields/${id}`, patch);
      await load();
    } catch (e: any) { alert(e?.response?.data?.error || e.message || 'Failed'); }
  };

  const deleteField = async (id: string) => {
    if (!confirm('Delete this field?')) return;
    try {
      await api.delete(`/fields/${id}`);
      await load();
    } catch (e: any) { alert(e?.response?.data?.error || e.message || 'Failed'); }
  };

  const viewFieldStudents = async (field: any) => {
    setSelectedField(field);
    setLoadingStudents(true);
    setShowStudentsModal(true);
    try {
      const res = await api.get(`/fields/${field._id}/students`);
      setFieldStudents(res.data?.students || []);
    } catch (e: any) {
      alert(e?.response?.data?.error || e.message || 'Failed to load students');
      setFieldStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  };

  const downloadFieldStudents = async (field: any) => {
    if (!token) return;
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const res = await fetch(`${apiBase}/fields/${field._id}/students/download`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Download failed');
      
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${field.name.replace(/[^a-zA-Z0-9]/g, '_')}_students.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      alert(e.message || 'Download failed');
    }
  };

  return (
    <main className="bg-gray-50 dark:bg-gray-900/95 min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Internship Fields</h1>
          <button onClick={()=>router.back()} className="flex items-center gap-2 rounded-lg border border-gray-300 dark:border-gray-700 px-4 py-2 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
            Back
          </button>
        </div>
      {error && <div className="text-sm text-red-600">{error}</div>}

        <section className="bg-white dark:bg-gray-800/50 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700">
          <div className="p-6">
            <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-4">Add New Field</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <label className="block">
                <div className="mb-1.5 text-sm font-semibold text-gray-700 dark:text-gray-300">Name</div>
                <input value={name} onChange={e=>setName(e.target.value)} className="w-full rounded-lg border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 p-3 text-sm focus:ring-blue-500 focus:border-blue-500 transition" />
              </label>
              <label className="block">
                <div className="mb-1.5 text-sm font-semibold text-gray-700 dark:text-gray-300">Quota</div>
                <input type="number" value={quota} onChange={e=>setQuota(parseInt(e.target.value||'0',10))} className="w-full rounded-lg border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 p-3 text-sm focus:ring-blue-500 focus:border-blue-500 transition" />
              </label>
              <label className="block sm:col-span-2">
                <div className="mb-1.5 text-sm font-semibold text-gray-700 dark:text-gray-300">Description</div>
                <textarea value={description} onChange={e=>setDescription(e.target.value)} className="w-full rounded-lg border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 p-3 text-sm focus:ring-blue-500 focus:border-blue-500 transition" rows={3} />
              </label>
              <label className="block">
                <div className="mb-1.5 text-sm font-semibold text-gray-700 dark:text-gray-300">Start Date</div>
                <input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} className="w-full rounded-lg border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 p-3 text-sm focus:ring-blue-500 focus:border-blue-500 transition" />
              </label>
              <label className="flex items-center gap-2 self-end mb-2">
                <input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)} className="h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Active</span>
              </label>
            </div>
            <div className="flex justify-end mt-6">
              <button onClick={addField} className="rounded-lg bg-blue-600 text-white px-5 py-2.5 text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm">Add Field</button>
            </div>
          </div>
        </section>

        <section className="bg-white dark:bg-gray-800/50 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700">
          <div className="p-6">
            <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-4">All Fields</h2>
            {loading && <div className="text-center py-8 text-gray-500 dark:text-gray-400">Loading…</div>}
            {!loading && fields.length === 0 && <div className="text-center py-8 text-gray-500 dark:text-gray-400">No fields found.</div>}
            {!loading && fields.length > 0 && (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-900/40">
                    <tr>
                      <Th>Name</Th>
                      <Th>Description</Th>
                      <Th>Quota</Th>
                      <Th>Assigned</Th>
                      <Th>Active</Th>
                      <Th>Start Date</Th>
                      <Th>Actions</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {fields.map((f:any) => (
                      <tr key={f._id} className="hover:bg-gray-50 dark:hover:bg-gray-900/40 transition-colors">
                        <Td>{f.name}</Td>
                        <Td><span className="line-clamp-2">{f.description || '—'}</span></Td>
                        <Td>{f.quota}</Td>
                        <Td>{f.assignedCount || 0}</Td>
                        <Td><span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${f.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>{f.active ? 'Yes' : 'No'}</span></Td>
                        <Td>{f.startDate ? new Date(f.startDate).toLocaleDateString() : '—'}</Td>
                        <Td>
                          <div className="flex items-center gap-2">
                            <button onClick={()=>viewFieldStudents(f)} className="rounded-md bg-blue-600 text-white px-2 py-1 text-xs font-semibold hover:bg-blue-700 transition-colors shadow-sm">View Students</button>
                            <button onClick={()=>downloadFieldStudents(f)} className="rounded-md bg-green-600 text-white px-2 py-1 text-xs font-semibold hover:bg-green-700 transition-colors shadow-sm" title="Download CSV">📥 CSV</button>
                            <button onClick={()=>updateField(f._id, { active: !f.active })} className="rounded-md bg-white dark:bg-gray-700/80 border border-gray-300 dark:border-gray-600 px-2 py-1 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">{f.active ? 'Deactivate' : 'Activate'}</button>
                            <button onClick={()=>deleteField(f._id)} className="rounded-md bg-red-600 text-white px-2 py-1 text-xs font-semibold hover:bg-red-700 transition-colors shadow-sm">Delete</button>
                          </div>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* Students Modal */}
        {showStudentsModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-4xl w-full max-h-[80vh] overflow-hidden">
              <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">
                    Students for: {selectedField?.name}
                  </h3>
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => selectedField && downloadFieldStudents(selectedField)}
                      className="rounded-lg bg-green-600 text-white px-4 py-2 text-sm font-semibold hover:bg-green-700 transition-colors shadow-sm flex items-center gap-2"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      Download CSV
                    </button>
                    <button 
                      onClick={() => setShowStudentsModal(false)}
                      className="rounded-full p-2 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
              <div className="p-6 overflow-y-auto max-h-[60vh]">
                {loadingStudents ? (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400">Loading students...</div>
                ) : fieldStudents.length === 0 ? (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400">No students have selected this field yet.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead className="bg-gray-50 dark:bg-gray-900/40">
                        <tr>
                          <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Student Name</th>
                          <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Student ID</th>
                          <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Email</th>
                          <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">University</th>
                          <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Department</th>
                          <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Selected At</th>
                          <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {fieldStudents.map((student: any, index: number) => (
                          <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-900/40 transition-colors">
                            <td className="px-4 py-3 text-gray-700 dark:text-gray-200">{student.studentName}</td>
                            <td className="px-4 py-3 text-gray-700 dark:text-gray-200">{student.studentId}</td>
                            <td className="px-4 py-3 text-gray-700 dark:text-gray-200">{student.studentEmail}</td>
                            <td className="px-4 py-3 text-gray-700 dark:text-gray-200">{student.universityName}</td>
                            <td className="px-4 py-3 text-gray-700 dark:text-gray-200">{student.department}</td>
                            <td className="px-4 py-3 text-gray-700 dark:text-gray-200">
                              {student.selectedAt ? new Date(student.selectedAt).toLocaleDateString() : '—'}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                                student.status === 'approved' ? 'bg-green-100 text-green-800' :
                                student.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                                student.status === 'completed' ? 'bg-purple-100 text-purple-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {student.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="text-left px-4 py-3 font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">{children}</th>;
}
function Td({ children }: { children: React.ReactNode }) {
  return <td className="px-4 py-3 text-gray-700 dark:text-gray-200 align-top">{children}</td>;
}
