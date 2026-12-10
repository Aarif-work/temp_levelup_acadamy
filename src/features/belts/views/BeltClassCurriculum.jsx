import { useParams } from 'react-router-dom';
import ClassCurriculum from '../../campus/ClassCurriculum';

export default function BeltClassCurriculum() {
  const { classId, beltId } = useParams();

  return (
    <div className="space-y-6 pb-4">
      <ClassCurriculum 
        classId={classId} 
        beltId={beltId} 
        title="Curriculum" 
        titleClassName="text-3xl font-black text-slate-900 tracking-tight" 
      />
    </div>
  );
}
