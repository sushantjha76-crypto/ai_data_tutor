import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Upload, FileText, Check, Loader2, ArrowLeft, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function UploadStudio() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [contentText, setContentText] = useState('');
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);

  const contentTypes = [
    { id: 'notes', label: 'Smart Notes', description: '3 modes: short, detailed, simplified' },
    { id: 'quiz', label: 'Quiz', description: 'MCQ, True/False, Fill blanks' },
    { id: 'flashcards', label: 'Flashcards', description: 'Spaced repetition cards' },
    { id: 'swipes', label: 'Memory Swipes', description: 'TikTok-style bite-sized learning' },
    { id: 'practice', label: 'Practice Questions', description: 'Topic-wise question bank' },
  ];

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      toast.info('Uploading file...');
      const response = await axios.post(`${API}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setContentText(response.data.extracted_text);
      setUploadedFile(response.data);
      toast.success('File uploaded successfully!');
      setStep(2);
    } catch (error) {
      toast.error('Failed to upload file');
    }
  };

  const handleGenerate = async () => {
    if (selectedTypes.length === 0) {
      toast.error('Please select at least one content type');
      return;
    }

    setGenerating(true);
    const generated = [];

    try {
      for (const type of selectedTypes) {
        toast.info(`Generating ${type}...`);
        const response = await axios.post(`${API}/generate/${type}`, {
          content_text: contentText,
          content_type: type,
          options: type === 'notes' ? { mode: 'detailed' } : {},
        });
        generated.push(response.data);
      }

      toast.success('All content generated successfully!');
      setStep(3);
    } catch (error) {
      toast.error('Generation failed: ' + (error.response?.data?.detail || error.message));
    } finally {
      setGenerating(false);
    }
  };

  const toggleType = (typeId) => {
    setSelectedTypes((prev) =>
      prev.includes(typeId) ? prev.filter((t) => t !== typeId) : [...prev, typeId]
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-violet-50">
      {/* Header */}
      <header className="bg-white/50 backdrop-blur-md border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-heading font-semibold">Content Studio</h1>
          <Button
            data-testid="back-to-dashboard-button"
            variant="outline"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        {/* Step Indicator */}
        <div className="flex items-center justify-center mb-12">
          {[1, 2, 3].map((num) => (
            <React.Fragment key={num}>
              <div
                className={`h-10 w-10 rounded-full flex items-center justify-center font-medium transition-colors ${
                  step >= num
                    ? 'bg-brand-700 text-white'
                    : 'bg-gray-200 text-gray-500'
                }`}
              >
                {step > num ? <Check className="h-5 w-5" /> : num}
              </div>
              {num < 3 && (
                <div
                  className={`h-1 w-16 transition-colors ${
                    step > num ? 'bg-brand-700' : 'bg-gray-200'
                  }`}
                />
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Step 1: Upload Content */}
        {step === 1 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-float border border-gray-200 p-8"
          >
            <h2 className="text-2xl font-heading font-semibold mb-2">Upload Your Content</h2>
            <p className="text-gray-600 mb-6">
              Upload a file or paste text to generate study materials
            </p>

            <div className="space-y-6">
              {/* File Upload */}
              <div>
                <label
                  htmlFor="file-upload"
                  className="block p-8 border-2 border-dashed border-gray-300 rounded-xl hover:border-brand-700 transition-colors cursor-pointer text-center"
                  data-testid="file-upload-area"
                >
                  <Upload className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-700 font-medium mb-1">Click to upload or drag and drop</p>
                  <p className="text-sm text-gray-500">PDF, TXT, DOCX, images (max 10MB)</p>
                  <input
                    id="file-upload"
                    data-testid="file-input"
                    type="file"
                    className="hidden"
                    onChange={handleFileUpload}
                    accept=".pdf,.txt,.docx,.jpg,.jpeg,.png"
                  />
                </label>
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-white text-gray-500">Or paste text</span>
                </div>
              </div>

              {/* Text Input */}
              <div>
                <Textarea
                  data-testid="content-text-input"
                  placeholder="Paste your lecture notes, book chapter, or any learning material here..."
                  value={contentText}
                  onChange={(e) => setContentText(e.target.value)}
                  className="min-h-[200px] text-base"
                />
              </div>

              <Button
                data-testid="proceed-to-select-button"
                onClick={() => {
                  if (!contentText.trim()) {
                    toast.error('Please provide some content');
                    return;
                  }
                  setStep(2);
                }}
                size="lg"
                className="w-full rounded-full"
                disabled={!contentText.trim()}
              >
                Continue
              </Button>
            </div>
          </motion.div>
        )}

        {/* Step 2: Select Content Types */}
        {step === 2 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-float border border-gray-200 p-8"
          >
            <h2 className="text-2xl font-heading font-semibold mb-2">What do you want to create?</h2>
            <p className="text-gray-600 mb-6">Select one or more content types</p>

            <div className="grid md:grid-cols-2 gap-4 mb-8">
              {contentTypes.map((type) => (
                <div
                  key={type.id}
                  onClick={() => toggleType(type.id)}
                  data-testid={`content-type-${type.id}`}
                  className={`p-6 rounded-xl border-2 cursor-pointer transition-all ${
                    selectedTypes.includes(type.id)
                      ? 'border-brand-700 bg-brand-50'
                      : 'border-gray-200 hover:border-brand-300'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`h-5 w-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 ${
                        selectedTypes.includes(type.id)
                          ? 'border-brand-700 bg-brand-700'
                          : 'border-gray-300'
                      }`}
                    >
                      {selectedTypes.includes(type.id) && (
                        <Check className="h-3 w-3 text-white" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg mb-1">{type.label}</h3>
                      <p className="text-sm text-gray-600">{type.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-4">
              <Button
                data-testid="back-to-upload-button"
                variant="outline"
                onClick={() => setStep(1)}
                className="flex-1"
              >
                Back
              </Button>
              <Button
                data-testid="generate-content-button"
                onClick={handleGenerate}
                disabled={generating || selectedTypes.length === 0}
                className="flex-1 rounded-full"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-5 w-5 mr-2" />
                    Generate with AI
                  </>
                )}
              </Button>
            </div>
          </motion.div>
        )}

        {/* Step 3: Success */}
        {step === 3 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-float border border-gray-200 p-8 text-center"
          >
            <div className="h-20 w-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-6">
              <Check className="h-10 w-10 text-emerald-600" />
            </div>
            <h2 className="text-3xl font-heading font-semibold mb-4">Content Created!</h2>
            <p className="text-gray-600 mb-8">
              Your study materials have been generated successfully.
            </p>
            <div className="flex gap-4 justify-center">
              <Button
                data-testid="view-content-button"
                onClick={() => navigate(-1)}
                size="lg"
                className="rounded-full"
              >
                View My Content
              </Button>
              <Button
                data-testid="create-more-button"
                variant="outline"
                onClick={() => {
                  setStep(1);
                  setContentText('');
                  setSelectedTypes([]);
                  setUploadedFile(null);
                }}
                size="lg"
              >
                Create More
              </Button>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}