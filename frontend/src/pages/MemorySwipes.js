import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function MemorySwipes() {
  const { contentId } = useParams();
  const navigate = useNavigate();
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentCard, setCurrentCard] = useState(0);

  useEffect(() => {
    fetchContent();
  }, [contentId]);

  const fetchContent = async () => {
    try {
      const response = await axios.get(`${API}/content/${contentId}`);
      setContent(response.data);
    } catch (error) {
      toast.error('Failed to load memory swipes');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading swipes...</p>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Swipes not found</p>
      </div>
    );
  }

  const cards = content.content_data?.cards || [];
  const card = cards[currentCard];

  const handleNext = () => {
    if (currentCard < cards.length - 1) {
      setCurrentCard(currentCard + 1);
    }
  };

  const handlePrevious = () => {
    if (currentCard > 0) {
      setCurrentCard(currentCard - 1);
    }
  };

  return (
    <div className="h-screen bg-black text-white overflow-hidden relative">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-20 p-6 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent">
        <Button
          data-testid="swipes-back-button"
          variant="ghost"
          size="sm"
          onClick={() => navigate(-1)}
          className="text-white hover:bg-white/20"
        >
          <ArrowLeft className="h-5 w-5 mr-2" />
          Back
        </Button>
        <div className="text-sm font-medium">
          {currentCard + 1} / {cards.length}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-white/20 z-30">
        <div
          className="h-full bg-white transition-all duration-300"
          style={{ width: `${((currentCard + 1) / cards.length) * 100}%` }}
        />
      </div>

      {/* Cards */}
      <div className="h-full snap-y snap-mandatory overflow-y-scroll">
        {cards.map((swipeCard, index) => (
          <div
            key={index}
            data-testid={`swipe-card-${index}`}
            className="h-screen snap-center flex items-center justify-center p-8"
            style={{
              display: index === currentCard ? 'flex' : 'none',
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="max-w-2xl w-full"
            >
              <div className="text-8xl mb-8 text-center">
                {swipeCard.emoji || '💡'}
              </div>
              <h2 data-testid="swipe-concept" className="text-5xl font-heading font-bold mb-6 text-center">
                {swipeCard.concept}
              </h2>
              <p data-testid="swipe-explanation" className="text-2xl text-gray-300 leading-relaxed text-center mb-8">
                {swipeCard.explanation}
              </p>
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6">
                <p className="text-lg text-white/80 italic text-center">
                  {swipeCard.memory_hook}
                </p>
              </div>
            </motion.div>
          </div>
        ))}
      </div>

      {/* Navigation Controls */}
      <div className="absolute bottom-0 left-0 right-0 p-8 flex gap-4 justify-center bg-gradient-to-t from-black/80 to-transparent">
        <Button
          data-testid="swipe-previous-button"
          variant="outline"
          onClick={handlePrevious}
          disabled={currentCard === 0}
          className="rounded-full bg-white/20 border-white/40 text-white hover:bg-white/30"
        >
          Previous
        </Button>
        <Button
          data-testid="swipe-next-button"
          onClick={handleNext}
          disabled={currentCard === cards.length - 1}
          className="rounded-full bg-white text-black hover:bg-gray-200"
        >
          Next Card
        </Button>
      </div>
    </div>
  );
}