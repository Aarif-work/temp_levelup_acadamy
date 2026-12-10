import { Modal } from '../../components/ui/Modal';
import DailyCampReport from '../camp-report/DailyCampReport';

export default function CampReportModal({
  open,
  onClose,
  reportModalClass,
  reportModalDate,
  reportModalEditMode,
  reportModalCampId,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="full"
      closable={false}
    >
      <div>
        <DailyCampReport
          isModalMode={true}
          onClose={onClose}
          initialClassName={reportModalClass}
          initialDate={reportModalDate}
          initialEditMode={reportModalEditMode}
          initialCampId={reportModalCampId}
        />
      </div>
    </Modal>
  );
}
