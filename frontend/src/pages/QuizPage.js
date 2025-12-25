import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function QuizPage() {
  const { contentId } = useParams();
  const navigate = useNavigate();
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    fetchContent();
  }, [contentId]);

  const fetchContent = async () => {
    try {
      const response = await axios.get(`${API}/content/${contentId}`);
      setContent(response.data);
    } catch (error) {
      toast.error('Failed to load quiz');
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (answer) => {
    setAnswers({ ...answers, [currentQuestion]: answer });
  };

  const handleSubmit = () => {
    const questions = content?.content_data?.questions || [];
    let correct = 0;
    
    questions.forEach((q, idx) => {
      if (answers[idx] === q.correct_answer) {
        correct++;
      }
    });
    
    setScore(correct);
    setShowResults(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading quiz...</p>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Quiz not found</p>
      </div>
    );
  }

  const questions = content.content_data?.questions || [];
  const question = questions[currentQuestion];

  if (showResults) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-float border border-gray-200 p-12 text-center max-w-2xl w-full">
          <div className="h-20 w-20 rounded-full bg-brand-100 flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="h-10 w-10 text-brand-700" />
          </div>
          <h2 className="text-4xl font-heading font-semibold mb-4">Quiz Complete!</h2>
          <p className="text-6xl font-heading font-bold text-brand-700 mb-4">
            {score}/{questions.length}
          </p>
          <p className="text-xl text-gray-600 mb-8">
            You scored {Math.round((score / questions.length) * 100)}%
          </p>
          <div className="flex gap-4 justify-center">
            <Button
              data-testid="quiz-back-button"
              onClick={() => navigate(-1)}
              size="lg"
              className="rounded-full"
            >
              Back to Dashboard
            </Button>
            <Button
              data-testid="quiz-retry-button"
              variant="outline"
              onClick={() => {
                setCurrentQuestion(0);
                setAnswers({});
                setShowResults(false);
                setScore(0);
              }}
              size="lg"
            >
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Button
            data-testid="quiz-header-back-button"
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
        <div className="bg-white rounded-2xl shadow-float border border-gray-200 p-8">
          {question && (
            <>
              <div className="mb-6">
                <span className="inline-block px-3 py-1 bg-brand-100 text-brand-700 rounded-full text-sm font-medium capitalize mb-4">
                  {question.type || 'Question'}
                </span>
                <h3 data-testid="quiz-question-text" className="text-2xl font-heading font-semibold">
                  {question.question}
                </h3>
              </div>

              {question.options && (
                <div className="space-y-3 mb-8">
                  {question.options.map((option, idx) => (
                    <button
                      key={idx}
                      data-testid={`quiz-option-${idx}`}
                      onClick={() => handleAnswer(option)}
                      className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                        answers[currentQuestion] === option
                          ? 'border-brand-700 bg-brand-50'
                          : 'border-gray-200 hover:border-brand-300'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex gap-4">
                <Button
                  data-testid="quiz-previous-button"
                  variant="outline"
                  onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
                  disabled={currentQuestion === 0}
                  className="flex-1"
                >
                  Previous
                </Button>
                {currentQuestion < questions.length - 1 ? (
                  <Button
                    data-testid="quiz-next-button"
                    onClick={() => setCurrentQuestion(currentQuestion + 1)}
                    className="flex-1 rounded-full"
                  >
                    Next
                  </Button>
                ) : (
                  <Button
                    data-testid="quiz-submit-button"
                    onClick={handleSubmit}
                    className="flex-1 rounded-full"
                  >
                    Submit Quiz
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}