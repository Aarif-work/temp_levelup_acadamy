import React from 'react';
import { motion } from 'framer-motion';
import { useDataStore } from '../../../store/useDataStore';
import { formatDate } from '../../../utils/cn';
import { Card } from '../../../components/ui/Card';
import { SimpleTabs } from '../../../components/ui/Tabs';
import { Image, BookOpen, Calendar } from 'lucide-react';

export default function StudentActivities() {
  const { activities, camps } = useDataStore();

  const [activeTab, setActiveTab] = React.useState('today');
  const publishedActivities = activities.filter(a => a.published);

  const today = React.useMemo(() => new Date().toISOString().split('T')[0], []);
  const yesterday = React.useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
  }, []);

  const todayActivities = publishedActivities.filter(a => a.date === today);
  const yesterdayActivities = publishedActivities.filter(a => a.date === yesterday);
  const olderActivities = publishedActivities.filter(a => a.date < yesterday);

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
  };

  const ActivityCard = ({ activity }) => {
    const activityClass = camps.find(c => c.id === activity.campId);

    return (
      <motion.div variants={item}>
        <Card hover>
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
              <BookOpen className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-medium text-gray-900">
                    {activity.title}
                  </h4>
                  <p className="text-sm text-gray-500">
                    {activityClass?.name} • {formatDate(activity.date)}
                  </p>
                </div>
              </div>
              <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                {activity.description}
              </p>
              {activity.teacherNotes && (
                <div className="mt-3 p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs font-medium text-gray-500 mb-1">
                    Teacher Notes
                  </p>
                  <p className="text-sm text-gray-600">
                    {activity.teacherNotes}
                  </p>
                </div>
              )}
              <div className="flex items-center gap-4 mt-3 text-sm text-gray-400">
                {activity.images?.length > 0 && (
                  <span className="flex items-center gap-1">
                    <Image className="w-4 h-4" />
                    {activity.images.length} photos
                  </span>
                )}
              </div>
            </div>
          </div>
        </Card>
      </motion.div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Reports</h2>
        <p className="text-gray-500 mt-1">
          View your child's daily reports and progress
        </p>
      </div>

      <SimpleTabs
        tabs={[
          { value: 'today', label: 'Today' },
          { value: 'yesterday', label: 'Yesterday' },
          { value: 'older', label: 'Previous' },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="space-y-4"
      >
        {activeTab === 'today' && (
          <>
            {todayActivities.length > 0 ? (
              todayActivities.map(activity => (
                <ActivityCard key={activity.id} activity={activity} />
              ))
            ) : (
              <Card className="text-center py-12">
                <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No reports today
                </h3>
                <p className="text-gray-500">
                  Check back later for today's reports
                </p>
              </Card>
            )}
          </>
        )}
        {activeTab === 'yesterday' && (
          <>
            {yesterdayActivities.length > 0 ? (
              yesterdayActivities.map(activity => (
                <ActivityCard key={activity.id} activity={activity} />
              ))
            ) : (
              <Card className="text-center py-12">
                <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No reports yesterday
                </h3>
                <p className="text-gray-500">
                  Check previous reports for more
                </p>
              </Card>
            )}
          </>
        )}
        {activeTab === 'older' && (
          <>
            {olderActivities.length > 0 ? (
              olderActivities.map(activity => (
                <ActivityCard key={activity.id} activity={activity} />
              ))
            ) : (
              <Card className="text-center py-12">
                <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No previous reports
                </h3>
                <p className="text-gray-500">
                  All reports will appear here
                </p>
              </Card>
            )}
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
