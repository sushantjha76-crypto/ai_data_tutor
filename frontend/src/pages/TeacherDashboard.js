import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Upload, BookOpen, FileText, LogOut, Plus, GraduationCap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AuthContext } from '@/App';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useContext(AuthContext);
  const [contents, setContents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchContents();
  }, []);

  const fetchContents = async () => {
    try {
      const response = await axios.get(`${API}/content`);
      setContents(response.data);
    } catch (error) {
      toast.error('Failed to load content');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getContentIcon = (type) => {
    const icons = {
      notes: <FileText className="h-5 w-5" />,
      quiz: <GraduationCap className="h-5 w-5" />,
      flashcards: <BookOpen className="h-5 w-5" />,
      swipes: <BookOpen className="h-5 w-5" />,
      practice: <GraduationCap className="h-5 w-5" />,
    };
    return icons[type] || <FileText className="h-5 w-5" />;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-heading font-semibold">Teacher Dashboard</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">Welcome, {user?.name}</span>
            <Button
              data-testid="logout-button"
              variant="outline"
              size="sm"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Quick Actions */}
        <div className="mb-8">
          <Button
            data-testid="upload-content-button"
            onClick={() => navigate('/upload')}
            size="lg"
            className="rounded-full"
          >
            <Upload className="h-5 w-5 mr-2" />
            Upload & Generate Content
          </Button>
        </div>

        {/* Content Library */}
        <div>
          <h2 className="text-2xl font-heading font-semibold mb-6">My Content Library</h2>
          
          {loading ? (
            <div className="text-center py-12">
              <p className="text-gray-600">Loading...</p>
            </div>
          ) : contents.length === 0 ? (
            <div data-testid="empty-content-state" className="text-center py-12 bg-white rounded-xl border border-gray-200">
              <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">No content yet. Upload materials to get started!</p>
              <Button
                data-testid="empty-state-upload-button"
                onClick={() => navigate('/upload')}
                variant="outline"
              >
                Upload Content
              </Button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {contents.map((content) => (
                <motion.div
                  key={content.id}
                  whileHover={{ y: -4 }}
                  className="bg-white rounded-xl border border-gray-200 p-6 cursor-pointer hover:shadow-float transition-shadow"
                  onClick={() => navigate(`/${content.content_type}/${content.id}`)}
                  data-testid={`content-card-${content.content_type}`}
                >
                  <div className="flex items-start gap-3 mb-3">
                    <div className="h-10 w-10 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center flex-shrink-0">
                      {getContentIcon(content.content_type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-lg truncate">{content.title}</h3>
                      <p className="text-sm text-gray-500 capitalize">{content.content_type}</p>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 line-clamp-2 mb-3">
                    {content.source_text || 'AI-generated content'}
                  </p>
                  <div className="text-xs text-gray-400">
                    {new Date(content.created_at).toLocaleDateString()}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}