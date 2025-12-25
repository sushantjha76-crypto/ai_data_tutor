import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, Users, Sparkles, Brain, CheckCircle2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Landing() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('students');

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-violet-50">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-10 w-10 rounded-xl bg-brand-700 flex items-center justify-center">
              <Brain className="h-6 w-6 text-white" />
            </div>
            <span className="text-2xl font-heading font-semibold">StudyOS</span>
          </div>
          <Button
            data-testid="header-login-button"
            onClick={() => navigate('/auth')}
            variant="outline"
            className="rounded-full"
          >
            Sign In
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-4xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-brand-100 text-brand-700 rounded-full text-sm font-medium mb-6">
            <Sparkles className="h-4 w-4" />
            AI-Powered Learning Platform
          </div>
          <h1 className="text-4xl md:text-6xl font-heading font-semibold leading-none mb-6">
            Turn Any Content Into
            <br />
            <span className="text-brand-700">Active Learning</span>
          </h1>
          <p className="text-lg md:text-xl text-gray-600 leading-relaxed mb-8">
            Transform lectures, books, and notes into smart notes, quizzes, flashcards, and interactive study materials powered by AI.
          </p>

          {/* CTA Tabs */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Button
              data-testid="cta-for-students"
              onClick={() => {
                setActiveTab('students');
                navigate('/auth?role=student');
              }}
              size="lg"
              className="rounded-full h-12 px-8 text-base font-medium"
            >
              For Students
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button
              data-testid="cta-for-schools"
              onClick={() => {
                setActiveTab('schools');
                navigate('/auth?role=teacher');
              }}
              size="lg"
              variant="outline"
              className="rounded-full h-12 px-8 text-base font-medium"
            >
              For Schools & Teachers
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
        </motion.div>

        {/* Hero Image */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="relative"
        >
          <div className="rounded-2xl overflow-hidden shadow-float border border-gray-200">
            <img
              src={activeTab === 'students' ? 'https://images.pexels.com/photos/6894208/pexels-photo-6894208.jpeg' : 'https://images.pexels.com/photos/8456143/pexels-photo-8456143.jpeg'}
              alt={activeTab === 'students' ? 'Student studying' : 'Classroom'}
              className="w-full h-[500px] object-cover"
            />
          </div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-heading font-semibold mb-4">
            Everything You Need to Learn Smarter
          </h2>
          <p className="text-lg text-gray-600">
            AI-powered tools that adapt to your learning style
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: <BookOpen className="h-6 w-6" />,
              title: 'Smart Notes',
              description: '3 note modes: short exam notes, detailed explanations, and simplified versions',
            },
            {
              icon: <CheckCircle2 className="h-6 w-6" />,
              title: 'Adaptive Quizzes',
              description: 'MCQs, True/False, Fill blanks, and short answers with instant feedback',
            },
            {
              icon: <Sparkles className="h-6 w-6" />,
              title: 'Flashcards',
              description: 'Spaced repetition flashcards to boost memory retention',
            },
            {
              icon: <Brain className="h-6 w-6" />,
              title: 'Memory Swipes',
              description: 'TikTok-style bite-sized concepts for quick learning on-the-go',
            },
            {
              icon: <Users className="h-6 w-6" />,
              title: 'Practice Questions',
              description: 'Topic-wise question banks with difficulty tagging',
            },
            {
              icon: <ArrowRight className="h-6 w-6" />,
              title: 'Auto-Generate',
              description: 'Upload any content and AI creates all study materials instantly',
            },
          ].map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              viewport={{ once: true }}
              className="p-6 rounded-xl border border-gray-200 bg-white hover:shadow-float transition-all cursor-pointer hover:-translate-y-1"
            >
              <div className="h-12 w-12 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center mb-4">
                {feature.icon}
              </div>
              <h3 className="text-xl font-heading font-semibold mb-2">{feature.title}</h3>
              <p className="text-gray-600">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="bg-gradient-to-r from-brand-700 to-brand-600 rounded-3xl p-12 text-center text-white">
          <h2 className="text-3xl md:text-4xl font-heading font-semibold mb-4">
            Start Learning Smarter Today
          </h2>
          <p className="text-xl text-brand-100 mb-8">
            Join thousands of students and schools transforming their learning experience
          </p>
          <Button
            data-testid="footer-cta-button"
            onClick={() => navigate('/auth')}
            size="lg"
            className="bg-white text-brand-700 hover:bg-gray-100 rounded-full h-12 px-8 text-base font-medium"
          >
            Get Started Free
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 py-8">
        <div className="max-w-7xl mx-auto px-6 text-center text-gray-600">
          <p>&copy; 2025 StudyOS. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}