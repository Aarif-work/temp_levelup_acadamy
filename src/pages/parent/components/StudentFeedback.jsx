import { useState } from 'react';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { useDataStore } from '../../../store/useDataStore';
import { useAuthStore } from '../../../store/useAuthStore';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Textarea } from '../../../components/ui/Textarea';
import { SimpleTabs } from '../../../components/ui/Tabs';
import { Star, MessageSquare, Send } from 'lucide-react';

export default function StudentFeedback() {
  const { user } = useAuthStore();
  const { students, addFeedback } = useDataStore();

  const [activeTab, setActiveTab] = useState('submit');
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm();

  const onSubmit = async (data) => {
    await addFeedback({
      parentId: user?.id,
      studentId: students[0]?.id,
      rating: data.rating || rating,
      feedback: data.feedback,
      suggestions: data.suggestions,
      createdAt: new Date().toISOString(),
    });
    reset();
    setRating(0);
    alert('Thank you for your feedback!');
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Feedback</h2>
        <p className="text-gray-500 mt-1">
          Share your thoughts and suggestions with us
        </p>
      </div>

      <SimpleTabs
        tabs={[
          { value: 'submit', label: 'Submit Feedback' },
          { value: 'history', label: 'Feedback History' },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'submit' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  How would you rate your experience?
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-8 h-8 ${
                          star <= (hoverRating || rating)
                            ? 'text-yellow-400 fill-yellow-400'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <input type="hidden" value={rating} {...register('rating', { required: true })} />
                {errors.rating && (
                  <p className="text-sm text-red-600 mt-2">
                    Please select a rating
                  </p>
                )}
              </div>

              <Textarea
                label="Your Feedback"
                name="feedback"
                placeholder="Share your thoughts about your child's experience..."
                {...register('feedback', { required: 'Feedback is required' })}
                error={errors.feedback?.message}
                rows={4}
              />

              <Textarea
                label="Suggestions (Optional)"
                name="suggestions"
                placeholder="Any suggestions for improvement?"
                {...register('suggestions')}
                rows={3}
              />

              <Button
                type="submit"
                variant="accent"
                size="lg"
                className="w-full"
                icon={Send}
                loading={isSubmitting}
              >
                Submit Feedback
              </Button>
            </form>
          </Card>
        </motion.div>
      )}

      {activeTab === 'history' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="text-center py-12">
            <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No feedback history
            </h3>
            <p className="text-gray-500">
              Your submitted feedback will appear here
            </p>
          </Card>
        </motion.div>
      )}
    </motion.div>
  );
}
