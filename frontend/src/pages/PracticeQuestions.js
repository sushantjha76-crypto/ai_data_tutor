import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function PracticeQuestions() {
  const { contentId } = useParams();
  const navigate = useNavigate();
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [showAnswer, setShowAnswer] = useState({});

  useEffect(() => {
    fetchContent();
  }, [contentId]);

  const fetchContent = async () => {
    try {
      const response = await axios.get(`${API}/content/${contentId}`);
      setContent(response.data);
    } catch (error) {
      toast.error('Failed to load practice questions');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading practice questions...</p>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Practice questions not found</p>
      </div>
    );
  }

  const questions = content.content_data?.questions || [];
  const question = questions[currentQuestion];

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const getDifficultyColor = (difficulty) => {
    const colors = {
      easy: 'bg-emerald-100 text-emerald-700',
      medium: 'bg-amber-100 text-amber-700',
      hard: 'bg-rose-100 text-rose-700',
    };
    return colors[difficulty] || colors.medium;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Button
            data-testid="practice-back-button"
            variant="outline"
            size="sm"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <h1 className="text-xl font-heading font-semibold">{content.title}</h1>
          <div className="text-sm text-gray-600">
            {currentQuestion + 1} / {questions.length}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          {question && (
            <>
              <div className="flex items-center gap-3 mb-6">
                <span className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${getDifficultyColor(question.difficulty)}`}>
                  {question.difficulty || 'medium'}
                </span>
                {question.topic && (
                  <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm font-medium">
                    {question.topic}
                  </span>
                )}
              </div>

              <h3 data-testid="practice-question-text" className="text-2xl font-heading font-semibold mb-6">
                {question.question}
              </h3>

              {question.hint && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <p className="text-sm text-blue-800">
                    <span className="font-semibold">Hint:</span> {question.hint}
                  </p>
                </div>
              )}

              <div className="mb-6">
                <Input
                  data-testid="practice-answer-input"
                  placeholder="Type your answer here..."
                  value={answers[currentQuestion] || ''}
                  onChange={(e) => setAnswers({ ...answers, [currentQuestion]: e.target.value })}
                  className="text-lg"
                />
              </div>

              <Button
                data-testid="practice-show-answer-button"
                variant="outline"
                onClick={() => setShowAnswer({ ...showAnswer, [currentQuestion]: !showAnswer[currentQuestion] })}
                className="mb-6"
              >
                {showAnswer[currentQuestion] ? 'Hide Answer' : 'Show Answer'}
              </Button>

              {showAnswer[currentQuestion] && (
                <div data-testid="practice-correct-answer" className="bg-emerald-50 border border-emerald-200 rounded-lg p-6 mb-6">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-6 w-6 text-emerald-600 flex-shrink-0 mt-1" />
                    <div>
                      <p className="font-semibold text-emerald-800 mb-2">Correct Answer:</p>
                      <p className="text-emerald-700">{question.answer}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-4">
                <Button
                  data-testid="practice-previous-button"
                  variant="outline"
                  onClick={handlePrevious}
                  disabled={currentQuestion === 0}
                  className="flex-1"
                >
                  Previous
                </Button>
                <Button
                  data-testid="practice-next-button"
                  onClick={handleNext}
                  disabled={currentQuestion === questions.length - 1}
                  className="flex-1 rounded-full"
                >
                  Next Question
                </Button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}