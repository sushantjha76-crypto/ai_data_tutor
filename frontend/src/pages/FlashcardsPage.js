import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ChevronRight, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function FlashcardsPage() {
  const { contentId } = useParams();
  const navigate = useNavigate();
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentCard, setCurrentCard] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    fetchContent();
  }, [contentId]);

  const fetchContent = async () => {
    try {
      const response = await axios.get(`${API}/content/${contentId}`);
      setContent(response.data);
    } catch (error) {
      toast.error('Failed to load flashcards');
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    const cards = content?.content_data?.cards || [];
    if (currentCard < cards.length - 1) {
      setCurrentCard(currentCard + 1);
      setIsFlipped(false);
    }
  };

  const handlePrevious = () => {
    if (currentCard > 0) {
      setCurrentCard(currentCard - 1);
      setIsFlipped(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading flashcards...</p>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Flashcards not found</p>
      </div>
    );
  }

  const cards = content.content_data?.cards || [];
  const card = cards[currentCard];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-violet-50">
      <header className="bg-white/50 backdrop-blur-md border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Button
            data-testid="flashcards-back-button"
            variant="outline"
            size="sm"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <h1 className="text-xl font-heading font-semibold">{content.title}</h1>
          <div className="text-sm text-gray-600">
            {currentCard + 1} / {cards.length}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 flex flex-col items-center">
        {card && (
          <div className="w-full max-w-2xl">
            <motion.div
              className="relative h-[400px] cursor-pointer"
              onClick={() => setIsFlipped(!isFlipped)}
              data-testid="flashcard"
            >
              <AnimatePresence mode="wait">
                {!isFlipped ? (
                  <motion.div
                    key="front"
                    initial={{ rotateY: 90, opacity: 0 }}
                    animate={{ rotateY: 0, opacity: 1 }}
                    exit={{ rotateY: -90, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="absolute inset-0 bg-white rounded-3xl shadow-float border border-gray-200 p-12 flex flex-col items-center justify-center"
                  >
                    <p className="text-sm uppercase tracking-wide text-gray-500 mb-4">Question</p>
                    <h3 data-testid="flashcard-front" className="text-3xl font-heading font-semibold text-center">
                      {card.front}
                    </h3>
                    <p className="text-sm text-gray-400 mt-8">Click to flip</p>
                  </motion.div>
                ) : (
                  <motion.div
                    key="back"
                    initial={{ rotateY: 90, opacity: 0 }}
                    animate={{ rotateY: 0, opacity: 1 }}
                    exit={{ rotateY: -90, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="absolute inset-0 bg-brand-700 rounded-3xl shadow-float p-12 flex flex-col items-center justify-center text-white"
                  >
                    <p className="text-sm uppercase tracking-wide text-brand-200 mb-4">Answer</p>
                    <h3 data-testid="flashcard-back" className="text-2xl font-heading font-semibold text-center">
                      {card.back}
                    </h3>
                    {card.category && (
                      <p className="text-sm text-brand-200 mt-8 capitalize">{card.category}</p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            <div className="flex gap-4 mt-8 justify-center">
              <Button
                data-testid="flashcard-previous-button"
                variant="outline"
                onClick={handlePrevious}
                disabled={currentCard === 0}
                size="lg"
              >
                Previous
              </Button>
              <Button
                data-testid="flashcard-flip-button"
                variant="outline"
                onClick={() => setIsFlipped(!isFlipped)}
                size="lg"
              >
                <RotateCw className="h-5 w-5 mr-2" />
                Flip
              </Button>
              <Button
                data-testid="flashcard-next-button"
                onClick={handleNext}
                disabled={currentCard === cards.length - 1}
                size="lg"
                className="rounded-full"
              >
                Next
                <ChevronRight className="h-5 w-5 ml-2" />
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}