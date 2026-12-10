import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Send, AlertCircle, CheckCircle2, Eye, Edit3, ShieldCheck } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import api from '../../../utils/api';

const TEMPLATE_OPTIONS = [
  { value: 'post_trial_recommendation', label: 'Post-Trial Enrollment Recommendation' },
  { value: 'enrollment_invitation', label: 'Enrollment Invitation' },
  { value: 'trial_confirmation', label: 'Trial Confirmation' },
  { value: 'trial_reminder', label: '1-Day Trial Reminder' },
  { value: 'initial_inquiry', label: 'Initial Inquiry Welcome' },
  { value: 'follow_up_call', label: 'Follow-Up After Call' },
  { value: 'enrollment_follow_up', label: 'Enrollment Pending Check-in' },
  { value: 'lead_closure', label: 'Lead Archive / Closure' }
];

export default function EmailDraftModal({ isOpen, onClose, family, studentId, trialId, defaultTemplate = 'post_trial_recommendation', onSuccess }) {
  const [templateType, setTemplateType] = useState(defaultTemplate);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [subject, setSubject] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [viewMode, setViewMode] = useState('preview'); // 'preview' | 'edit'
  const [isLoadingDraft, setIsLoadingDraft] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const loadDraft = useCallback(async (tpl) => {
    if (!family) return;
    setIsLoadingDraft(true);
    setError(null);

    const pId = family.parent_id || family.id || family.family_id;
    const sId = studentId || family?.students?.[0]?.student_id || family?.students?.[0]?.id;

    try {
      const resp = await api.post('/email-templates/generate-draft', {
        parent_id: pId,
        student_id: sId || null,
        trial_id: trialId || null,
        template_type: tpl
      });

      if (resp.data) {
        setSubject(resp.data.subject || '');
        setBodyHtml(resp.data.body_html || '');
        if (resp.data.recipient_email) {
          setRecipientEmail(resp.data.recipient_email);
        }
        if (resp.data.recipient_name) {
          setRecipientName(resp.data.recipient_name);
        }
      }
    } catch (err) {
      console.error('Failed to generate draft:', err);
      setError(err.response?.data?.detail || err.message || 'Failed to generate email draft.');
    } finally {
      setIsLoadingDraft(false);
    }
  }, [family, studentId, trialId]);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    if (isOpen && family) {
      setRecipientEmail(family.parent_email || family.email || '');
      setRecipientName(family.parent_name || family.name || '');
      loadDraft(templateType);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [isOpen, family, templateType, loadDraft]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!recipientEmail) {
      setError('Recipient email is required.');
      return;
    }

    setError(null);
    setIsSending(true);

    const pId = family.parent_id || family.id || family.family_id;
    const sId = studentId || family?.students?.[0]?.student_id || family?.students?.[0]?.id;

    try {
      await api.post('/email-templates/send', {
        parent_id: pId,
        student_id: sId || null,
        trial_id: trialId || null,
        campus_id: family.campus_id || null,
        template_type: templateType,
        recipient_email: recipientEmail,
        recipient_name: recipientName,
        subject: subject,
        body_html: bodyHtml
      });

      setSuccessMsg('Email sent successfully! Activity timeline updated.');
      setTimeout(() => {
        onSuccess?.();
        onClose();
      }, 1000);
    } catch (err) {
      console.error('Failed to send email:', err);
      setError(err.response?.data?.detail || err.message || 'Failed to send email.');
    } finally {
      setIsSending(false);
    }
  };

  if (!isOpen || !family) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Personalized Email Composer" size="xl">
      <div className="space-y-4 font-sans">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-xs text-red-600 font-medium">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-700 font-medium">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Top Controls: Template Selector & View Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200/80">
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Template:
            </label>
            <select
              value={templateType}
              onChange={(e) => setTemplateType(e.target.value)}
              disabled={isLoadingDraft || isSending}
              className="text-xs px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold hover:border-slate-300 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all cursor-pointer"
            >
              {TEMPLATE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => loadDraft(templateType)}
              disabled={isLoadingDraft}
              title="Regenerate from template variables"
              className="p-1.5 text-slate-500 hover:text-[#1865F2] rounded-lg hover:bg-slate-200/50 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#1865F2] ${isLoadingDraft ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1 font-bold transition cursor-pointer ${
                viewMode === 'preview'
                  ? 'bg-[#1865F2] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Preview
            </button>
            <button
              type="button"
              onClick={() => setViewMode('edit')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1 font-bold transition cursor-pointer ${
                viewMode === 'edit'
                  ? 'bg-[#1865F2] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Source
            </button>
          </div>
        </div>

        {/* Form Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Recipient Email
            </label>
            <input
              type="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Recipient Name
            </label>
            <input
              type="text"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
            Subject
          </label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all font-semibold"
            required
          />
        </div>

        {/* Email Body Preview / Edit */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Message Content
            </label>
            <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Campus Team Signature included</span>
            </div>
          </div>

          {viewMode === 'preview' ? (
            <div className="w-full min-h-[220px] max-h-[340px] overflow-y-auto p-4 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 shadow-inner">
              {isLoadingDraft ? (
                <div className="space-y-3 p-2 animate-pulse">
                  <div className="h-3.5 w-40 bg-slate-200 rounded" />
                  <div className="space-y-2 py-1">
                    <div className="h-3 w-11/12 bg-slate-100 rounded" />
                    <div className="h-3 w-full bg-slate-100 rounded" />
                    <div className="h-3 w-4/5 bg-slate-100 rounded" />
                  </div>
                  <div className="space-y-2 py-1">
                    <div className="h-3 w-10/12 bg-slate-100 rounded" />
                    <div className="h-3 w-3/4 bg-slate-100 rounded" />
                  </div>
                  <div className="pt-2 space-y-1">
                    <div className="h-3 w-32 bg-slate-200/80 rounded" />
                    <div className="h-2.5 w-44 bg-slate-100 rounded" />
                  </div>
                </div>
              ) : (
                <div
                  className="prose max-w-none text-xs space-y-2 text-slate-800"
                  dangerouslySetInnerHTML={{ __html: bodyHtml || '<p class="text-slate-400 italic">No content generated</p>' }}
                />
              )}
            </div>
          ) : (
            <textarea
              rows={10}
              value={bodyHtml}
              onChange={(e) => setBodyHtml(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 focus:ring-2 focus:ring-[#1865F2]/10 focus:border-[#1865F2]/40 transition-all"
              placeholder="HTML content..."
            />
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <p className="text-[11px] text-slate-400 font-medium">
            Internal notes are never included in parent-facing communications.
          </p>
          <div className="flex items-center gap-3">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSending}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleSend}
              disabled={isSending || isLoadingDraft}
              className="flex items-center gap-2 bg-[#1865F2] hover:bg-[#1557d0] text-white"
            >
              {isSending ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send Email
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
