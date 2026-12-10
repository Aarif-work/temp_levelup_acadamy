import { useState, useEffect, useMemo } from 'react';
import { Mail, Send, Users, Search, Eye, RefreshCw, Monitor, Smartphone, Link2, CheckCircle, Download, Image as ImageIcon } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Textarea } from '../../../components/ui/Textarea';
import { useDataStore } from '../../../store/useDataStore';
import api from '../../../utils/api';

export default function ShareWeeklyReportModal({
  open,
  onClose,
  campId,
  weeklyReportId,
  weeklyReport,
  targetClass,
  triggerNotification,
  onSendInBackground,
  isSending = false,
}) {
  const { parents, sendWeeklyReportEmail } = useDataStore();
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Preview & Test email states
  const [showEmailPreviewModal, setShowEmailPreviewModal] = useState(false);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isDownloadingPng, setIsDownloadingPng] = useState(false);
  const [emailPreviewHtml, setEmailPreviewHtml] = useState('');
  const [previewDeviceMode, setPreviewDeviceMode] = useState('desktop');
  const [copiedLink, setCopiedLink] = useState(false);
  const [showTestEmailModal, setShowTestEmailModal] = useState(false);
  const [testEmailAddress, setTestEmailAddress] = useState('');
  const [isSendingTestEmail, setIsSendingTestEmail] = useState(false);

  const portalLink = `${window.location.origin}/teacher/weekly-report/${campId}`;

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (open && isSending) {
      onClose();
    }
  }, [open, isSending, onClose]);

  useEffect(() => {
    if (open) {
      const subjectName = targetClass?.subject || targetClass?.name || 'Science discovery Lab';
      setEmailSubject(`LevelUp Academy Weekly Report - ${subjectName}`);
      
      const summaryText = weeklyReport?.summary
        ? `Summary of Activities:\n-----------------------------------------\n${weeklyReport.summary}\n-----------------------------------------\n`
        : '';
        
      setEmailBody(
        `${summaryText}Interactive Camp Report Link: ${portalLink}`
      );
    }
  }, [open, weeklyReport, targetClass, campId, portalLink]);

  useEffect(() => {
    if (open && campId) {
      setLoadingStudents(true);
      Promise.all([
        api.get(`/teacher/camps/${campId}/students`),
        api.get(`/teacher/camps/${campId}/parent-credentials`).catch(() => ({ data: [] }))
      ])
        .then(([studentsRes, credentialsRes]) => {
          const studentsData = studentsRes.data || [];
          const credentialsData = credentialsRes.data || [];

          const parentEmailMap = {};
          credentialsData.forEach(c => {
            if (c.parent_id) {
              parentEmailMap[String(c.parent_id)] = c.parent_email;
            }
          });

          const mappedStudents = studentsData.map(s => {
            const parentObj = parents.find(p => String(p.id) === String(s.parent_id || s.parentId));
            const emailText = parentObj?.email || parentEmailMap[String(s.parent_id)] || s.parent_email || s.parent?.email || 'No email registered';
            return {
              ...s,
              parent_email: emailText
            };
          });

          setStudents(mappedStudents);
        })
        .catch(err => {
          console.warn("Failed to fetch camp students or credentials:", err);
        })
        .finally(() => {
          setLoadingStudents(false);
        });
    }
  }, [open, campId, parents]);

  const handleSendEmail = async () => {
    if (isSending || isSendingEmail) return;
    if (onSendInBackground) {
      onSendInBackground({
        weeklyReportId,
        subject: emailSubject,
        body: emailBody,
        studentsCount: students.length,
      });
      onClose();
      return;
    }

    setIsSendingEmail(true);
    try {
      await sendWeeklyReportEmail(weeklyReportId, {
        subject: emailSubject,
        body: emailBody
      });
      triggerNotification('Weekly report emails sent successfully!', 'success');
      onClose();
    } catch (err) {
      console.error('Failed to send weekly report email:', err);
      alert('Failed to send weekly report email: ' + (err?.response?.data?.detail || err.message || err));
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(portalLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleOpenEmailPreview = async () => {
    setShowEmailPreviewModal(true);
    setIsLoadingPreview(true);
    try {
      const res = await api.post('/teacher/preview-weekly-report-email', {
        weekly_report_id: String(weeklyReportId),
        subject: emailSubject,
        body_content: emailBody,
      });
      if (res.data?.html_content) {
        setEmailPreviewHtml(res.data.html_content);
      }
    } catch (err) {
      console.error("Failed to load email preview:", err);
      const fallbackHtml = `
        <div style="font-family: sans-serif; padding: 20px; line-height: 1.6; color: #1e293b;">
          <h2 style="color: #1865F2;">${emailSubject}</h2>
          <div style="white-space: pre-wrap; margin-top: 20px;">${emailBody}</div>
        </div>
      `;
      setEmailPreviewHtml(fallbackHtml);
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleSendTestEmail = async (e) => {
    e.preventDefault();
    if (!testEmailAddress.trim()) return;
    setIsSendingTestEmail(true);
    try {
      await sendWeeklyReportEmail(weeklyReportId, {
        subject: `[TEST] ${emailSubject}`,
        body: emailBody,
        target_emails: [testEmailAddress.trim()]
      });
      if (triggerNotification) {
        triggerNotification(`Test email sent successfully to ${testEmailAddress}!`, 'success');
      } else {
        alert(`Test email sent successfully to ${testEmailAddress}!`);
      }
      setShowTestEmailModal(false);
      setTestEmailAddress('');
    } catch (err) {
      const errMsg = err.response?.data?.detail || err.message || 'Failed to send test email';
      if (triggerNotification) {
        triggerNotification(errMsg, 'error');
      } else {
        alert(errMsg);
      }
    } finally {
      setIsSendingTestEmail(false);
    }
  };

  const filteredStudents = useMemo(() => {
    if (!searchQuery.trim()) return students;
    const query = searchQuery.toLowerCase();
    return students.filter(
      s => 
        s.first_name?.toLowerCase().includes(query) || 
        s.last_name?.toLowerCase().includes(query) || 
        s.parent?.email?.toLowerCase().includes(query)
    );
  }, [students, searchQuery]);

  if (isSendingEmail) {
    return (
      <Modal open={true} closable={false} onClose={() => {}} size="sm" title="Sending Weekly Report">
        <div className="flex flex-col items-center justify-center py-6 space-y-4">
          <div className="relative flex items-center justify-center">
            <div className="w-14 h-14 border-4 border-blue-100 border-t-[#1865F2] rounded-full animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Mail className="w-5 h-5 text-[#1865F2] animate-pulse" />
            </div>
          </div>
          <div className="text-center space-y-1">
            <h3 className="text-base font-black text-slate-800">Sending weekly reports...</h3>
            {students.length > 0 && (
              <p className="text-xs font-bold text-[#1865F2]">
                Delivering to {students.length} student {students.length === 1 ? 'family' : 'families'}
              </p>
            )}
          </div>
          <p className="text-xs font-medium text-slate-500 text-center px-4 leading-relaxed">
            Please wait while each parent email is personalized and delivered. This window will automatically close as soon as all parents receive their report.
          </p>
        </div>
      </Modal>
    );
  }

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 select-none">
            <span className="text-[17px] sm:text-lg font-bold text-slate-900">Publish Weekly Camp Report</span>
            <div className="flex flex-wrap items-center gap-2 bg-[#1865F2]/8 border border-[#1865F2]/15 px-3.5 py-1.5 rounded-xl text-slate-800 shrink-0">
              <span className="text-xs font-black tracking-tight">{targetClass?.name}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#1865F2]/20" />
              <div className="flex items-center gap-1 text-[11px] font-extrabold text-slate-700">
                <Users className="w-3.5 h-3.5 text-[#1865F2]/75 mr-0.5 shrink-0" />
                <span>{students.length} Students</span>
              </div>
            </div>
          </div>
        }
        size="full"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch h-full min-h-[480px]">
          {/* Left Column: Camp Info & Recipients list (5 Columns) */}
          <div className="lg:col-span-5 flex flex-col gap-4 overflow-y-auto pr-1 text-left">
            {/* Informational Callout Card */}
            <div className="p-4 bg-blue-50/70 border border-blue-100 rounded-2xl flex gap-3">
              <Mail className="w-5 h-5 text-[#1865F2] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-xs font-black text-blue-900 uppercase tracking-wide">
                  Weekly Email Broadcast
                </h4>
                <p className="text-xs text-blue-700 leading-relaxed font-semibold">
                  This will send a personalized weekly progress report directly to the parents of all active students enrolled in this camp.
                </p>
              </div>
            </div>

            {/* Recipients List panel */}
            <div className="flex-1 min-h-[160px] bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col overflow-hidden">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2.5">
                Recipients ({filteredStudents.length} Students & Families)
              </span>

              {/* Recipient Search */}
              <div className="relative mb-3">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search students or parents..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-1.5 text-xs font-bold text-slate-700 placeholder-slate-400 focus:outline-none focus:border-[#1865F2] transition-colors"
                />
              </div>

              {/* Scrollable list */}
              <div className="flex-1 overflow-y-auto space-y-1.5 max-h-[220px] lg:max-h-[320px] pr-1">
                {loadingStudents ? (
                  <div className="py-12 text-center text-xs text-slate-400 font-bold">
                    Loading recipient list...
                  </div>
                ) : filteredStudents.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400 font-bold">
                    No matching student records found.
                  </div>
                ) : (
                  filteredStudents.map((s) => {
                    const studentName = `${s.first_name || ''} ${s.last_name || ''}`.trim();
                    const parentEmail = s.parent?.email || s.parent_email || 'No email registered';
                    return (
                      <div
                        key={s.student_id}
                        className="flex items-center justify-between p-3 bg-white border border-slate-150/50 rounded-xl hover:border-slate-200 transition-colors shadow-2xs gap-3"
                      >
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-extrabold text-slate-800 truncate">
                            {studentName}
                          </span>
                          <span className="text-[10px] font-medium text-slate-450 truncate mt-0.5">
                            Parent: {parentEmail}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Quick Actions Card */}
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 shrink-0 space-y-3">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                Quick Actions
              </span>
              <div className="grid grid-cols-3 gap-2">
                <Button
                  onClick={handleCopyLink}
                  variant="ghost"
                  icon={copiedLink ? CheckCircle : Link2}
                  className={`text-xs border border-slate-200 hover:bg-slate-100 h-10 rounded-xl font-bold gap-1.5 flex items-center justify-center shrink-0 cursor-pointer ${copiedLink ? 'text-emerald-600 border-emerald-200 bg-emerald-50/20' : 'text-slate-655'}`}
                >
                  {copiedLink ? 'Copied!' : 'Copy Link'}
                </Button>
                <Button
                  onClick={handleOpenEmailPreview}
                  variant="ghost"
                  icon={Eye}
                  className="text-xs border border-blue-200 bg-blue-50/50 hover:bg-blue-100/70 h-10 rounded-xl font-bold text-blue-700 gap-1.5 flex items-center justify-center shrink-0 cursor-pointer shadow-sm"
                >
                  Preview Mail
                </Button>
                <Button
                  onClick={() => setShowTestEmailModal(true)}
                  variant="ghost"
                  icon={Mail}
                  className="text-xs border border-slate-200 hover:bg-slate-100 h-10 rounded-xl font-bold text-slate-655 gap-1.5 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  Test Email
                </Button>
              </div>
            </div>
          </div>

          {/* Right Column: Email Composer (7 Columns) */}
          <div className="lg:col-span-7 flex flex-col gap-4 text-left">
            <div className="flex-1 bg-slate-50 border border-slate-100 rounded-2xl p-5 space-y-4 shadow-[inset_0_1px_2px_rgba(0,0,0,0.01)] flex flex-col justify-start min-h-[360px]">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block shrink-0">
                Email Content Editor
              </span>

              {/* Email Subject Input */}
              <Input
                label="Subject"
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                required
                disabled
                placeholder="Enter email subject"
                className="w-full !rounded-xl font-bold text-slate-700 shrink-0"
              />

              {/* Email Body Textarea */}
              <div className="flex-1 flex flex-col min-h-0">
                <Textarea
                  label="Body Message"
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  required
                  disabled
                  rows={12}
                  className="w-full flex-1 min-h-[280px] !rounded-xl font-semibold text-slate-600 text-xs leading-relaxed"
                />
              </div>
            </div>

            {/* Action Footer */}
            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 shrink-0">
              <Button
                variant="ghost"
                onClick={onClose}
                disabled={isSendingEmail}
                className="!rounded-xl px-5 font-bold"
              >
                Cancel
              </Button>
              <Button
                variant="accent"
                onClick={handleSendEmail}
                disabled={isSending || isSendingEmail || !emailSubject.trim() || !emailBody.trim()}
                className="!rounded-xl px-5 font-bold flex flex-row items-center justify-center gap-2 whitespace-nowrap"
              >
                {isSending || isSendingEmail ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin flex-shrink-0" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <div className="flex flex-row items-center justify-center gap-2">
                    <Send className="w-4 h-4 flex-shrink-0" />
                    <span>Send Email</span>
                  </div>
                )}
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Test Email Modal */}
      <Modal
        open={showTestEmailModal}
        onClose={() => setShowTestEmailModal(false)}
        title="Send Test Email"
        size="sm"
      >
        <form onSubmit={handleSendTestEmail} className="space-y-4 p-1">
          <p className="text-xs text-gray-500 font-semibold leading-relaxed">
            Enter the recipient email address below to send a sample/test of this weekly camp report.
          </p>
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">
              Recipient Email
            </label>
            <input
              type="email"
              placeholder="e.g. parent@example.com"
              value={testEmailAddress}
              onChange={(e) => setTestEmailAddress(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-200 focus:border-[#1865F2]/45 focus:outline-none transition-all text-xs text-slate-750 rounded-xl placeholder-gray-450 h-9 font-semibold"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowTestEmailModal(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="accent"
              loading={isSendingTestEmail}
              className="text-xs px-4"
            >
              Send Test
            </Button>
          </div>
        </form>
      </Modal>

      {/* Email Design Preview Modal */}
      <Modal
        open={showEmailPreviewModal}
        onClose={() => setShowEmailPreviewModal(false)}
        title="Email Design Preview"
        subtitle={`Live HTML preview of the outgoing Weekly Report email for ${targetClass?.name || 'Camp'}`}
        size="2xl"
        headerRight={
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setPreviewDeviceMode('desktop')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                previewDeviceMode === 'desktop'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewDeviceMode('mobile')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                previewDeviceMode === 'mobile'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile</span>
            </button>
          </div>
        }
      >
        <div className="flex flex-col items-center bg-slate-100/70 p-4 sm:p-6 rounded-2xl min-h-[500px]">
          {isLoadingPreview ? (
            <div className="flex flex-col items-center justify-center h-80 space-y-3">
              <div className="w-10 h-10 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
              <p className="text-xs font-bold text-slate-500">Generating live email preview...</p>
            </div>
          ) : (
            <div
              className={`w-full transition-all duration-300 flex justify-center ${
                previewDeviceMode === 'mobile' ? 'max-w-[400px]' : 'max-w-[680px]'
              }`}
            >
              <div className="w-full bg-white rounded-2xl shadow-xl border border-slate-200/80 overflow-hidden">
                {/* Simulated Email Client Top Bar */}
                <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 text-xs space-y-1.5 text-left">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-700">From: <span className="font-normal text-slate-600">LevelUp Academy &lt;support@levelUpschool.com&gt;</span></span>
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-md border border-emerald-200">Sample Preview</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-700">To: <span className="font-normal text-slate-600">Sarah &lt;parent.sample@example.com&gt;</span></span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-700">Subject: <span className="font-bold text-slate-900">{emailSubject}</span></span>
                  </div>
                </div>

                {/* Email HTML Container */}
                <iframe
                  title="Weekly Report Email Preview"
                  srcDoc={emailPreviewHtml}
                  className="w-full h-[540px] border-none bg-white"
                  sandbox="allow-same-origin allow-popups"
                />
              </div>
            </div>
          )}

          <div className="w-full flex items-center justify-between mt-4 pt-3 border-t border-slate-200/60 text-xs">
            <Button
              type="button"
              variant="ghost"
              icon={RefreshCw}
              onClick={handleOpenEmailPreview}
              loading={isLoadingPreview}
              className="text-xs text-slate-600 hover:bg-slate-200/60"
            >
              Refresh Preview
            </Button>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                loading={isDownloadingPng}
                onClick={async () => {
                  if (!emailPreviewHtml) return;
                  setIsDownloadingPng(true);
                  try {
                    const html2canvas = (await import('html2canvas')).default;
                    
                    // Create an off-screen container with the email HTML
                    const container = document.createElement('div');
                    container.style.position = 'fixed';
                    container.style.left = '-9999px';
                    container.style.top = '0';
                    container.style.width = '640px';
                    container.style.backgroundColor = '#ffffff';
                    container.innerHTML = emailPreviewHtml;
                    document.body.appendChild(container);

                    // Wait slightly for any web fonts / inline images to initialize
                    await new Promise((r) => setTimeout(r, 200));

                    const canvas = await html2canvas(container, {
                      scale: 2,
                      useCORS: true,
                      allowTaint: true,
                      backgroundColor: '#ffffff',
                      windowWidth: 640,
                    });

                    document.body.removeChild(container);

                    const dataUrl = canvas.toDataURL('image/png');
                    const link = document.createElement('a');
                    link.download = `${(emailSubject || 'Weekly_Camp_Report_Email').replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
                    link.href = dataUrl;
                    link.click();
                  } catch (err) {
                    console.error('Failed to export PNG:', err);
                    alert('Could not export PNG. Please try Download PDF instead.');
                  } finally {
                    setIsDownloadingPng(false);
                  }
                }}
                icon={ImageIcon}
                className="text-xs text-indigo-600 border-indigo-200 hover:bg-indigo-50 font-medium"
              >
                Download PNG
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (!emailPreviewHtml) return;
                  const printWindow = window.open('', '_blank');
                  if (!printWindow) {
                    alert('Please allow popups to download/print PDF.');
                    return;
                  }
                  printWindow.document.write(`
                    <!DOCTYPE html>
                    <html>
                      <head>
                        <title>${emailSubject || 'Weekly Camp Report Email'}</title>
                        <style>
                          @page {
                            size: auto;
                            margin: 12mm;
                          }
                          body {
                            margin: 0;
                            padding: 0;
                            -webkit-print-color-adjust: exact;
                            print-color-adjust: exact;
                          }
                        </style>
                      </head>
                      <body>
                        ${emailPreviewHtml}
                        <script>
                          window.onload = function() {
                            setTimeout(function() {
                              window.print();
                              window.close();
                            }, 500);
                          };
                        </script>
                      </body>
                    </html>
                  `);
                  printWindow.document.close();
                }}
                icon={Download}
                className="text-xs text-blue-600 border-blue-200 hover:bg-blue-50 font-medium"
              >
                Download PDF
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => window.open(portalLink, '_blank')}
                icon={Eye}
                className="text-xs text-slate-600 hover:bg-slate-200/60"
              >
                View Web Report
              </Button>
              <Button
                type="button"
                variant="accent"
                onClick={() => setShowEmailPreviewModal(false)}
                className="text-xs px-5"
              >
                Done
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}

