import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Upload, BookOpen, FileText, LogOut, Brain, GraduationCap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AuthContext } from '@/App';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function StudentDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useContext(AuthContext);
  const [myContents, setMyContents] = useState([]);
  const [assignedContents, setAssignedContents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [myContentRes, assignedRes] = await Promise.all([
        axios.get(`${API}/content`),
        axios.get(`${API}/student/assigned`)
      ]);
      setMyContents(myContentRes.data);
      setAssignedContents(assignedRes.data);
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
      swipes: <Brain className="h-5 w-5" />,
      practice: <GraduationCap className="h-5 w-5" />,
    };
    return icons[type] || <FileText className="h-5 w-5" />;
  };

  const ContentCard = ({ content, assigned = false }) => (
    <motion.div
      whileHover={{ y: -4 }}
      className="bg-white rounded-xl border border-gray-200 p-6 cursor-pointer hover:shadow-float transition-shadow"
      onClick={() => navigate(`/${content.content_type}/${content.id}`)}
      data-testid={`student-content-card-${content.content_type}`}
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
      {assigned && (
        <div className="mb-3">
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
            Assigned
          </span>
        </div>
      )}
      <p className="text-sm text-gray-600 line-clamp-2 mb-3">
        {content.source_text || 'AI-generated content'}
      </p>
      <div className="text-xs text-gray-400">
        {new Date(content.created_at).toLocaleDateString()}
      </div>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-heading font-semibold">Student Dashboard</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">Welcome, {user?.name}</span>
            <Button
              data-testid="student-logout-button"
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
        {/* Quick Action */}
        <div className="mb-8">
          <Button
            data-testid="student-upload-button"
            onClick={() => navigate('/upload')}
            size="lg"
            className="rounded-full"
          >
            <Upload className="h-5 w-5 mr-2" />
            Create Study Materials
          </Button>
        </div>

        {/* Assigned Content */}
        {assignedContents.length > 0 && (
          <div className="mb-12">
            <h2 className="text-2xl font-heading font-semibold mb-6">Assigned by Teachers</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {assignedContents.map((item) => (
                <ContentCard key={item.content.id} content={item.content} assigned={true} />
              ))}
            </div>
          </div>
        )}

        {/* My Content */}
        <div>
          <h2 className="text-2xl font-heading font-semibold mb-6">My Study Materials</h2>
          
          {loading ? (
            <div className="text-center py-12">
              <p className="text-gray-600">Loading...</p>
            </div>
          ) : myContents.length === 0 && assignedContents.length === 0 ? (
            <div data-testid="student-empty-state" className="text-center py-12 bg-white rounded-xl border border-gray-200">
              <Brain className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">No content yet. Create your first study material!</p>
              <Button
                data-testid="student-empty-upload-button"
                onClick={() => navigate('/upload')}
                variant="outline"
              >
                Create Content
              </Button>
            </div>
          ) : myContents.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
              <p className="text-gray-600">No personal content yet.</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {myContents.map((content) => (
                <ContentCard key={content.id} content={content} />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}