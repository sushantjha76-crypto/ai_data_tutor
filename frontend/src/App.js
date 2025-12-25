import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import '@/index.css';
import Landing from '@/pages/Landing';
import Auth from '@/pages/Auth';
import TeacherDashboard from '@/pages/TeacherDashboard';
import StudentDashboard from '@/pages/StudentDashboard';
import UploadStudio from '@/pages/UploadStudio';
import NotesViewer from '@/pages/NotesViewer';
import QuizPage from '@/pages/QuizPage';
import FlashcardsPage from '@/pages/FlashcardsPage';
import MemorySwipes from '@/pages/MemorySwipes';
import PracticeQuestions from '@/pages/PracticeQuestions';
import { Toaster } from '@/components/ui/sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Auth Context
export const AuthContext = React.createContext(null);

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing token
    const token = localStorage.getItem('token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchCurrentUser();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchCurrentUser = async () => {
    try {
      const response = await axios.get(`${API}/auth/me`);
      setUser(response.data);
    } catch (error) {
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
    } finally {
      setLoading(false);
    }
  };

  const login = (userData, token) => {
    localStorage.setItem('token', token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl font-heading">Loading...</div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/auth" element={user ? <Navigate to={`/${user.role}`} /> : <Auth />} />
          <Route
            path="/teacher/*"
            element={user && user.role === 'teacher' ? <TeacherDashboard /> : <Navigate to="/auth" />}
          />
          <Route
            path="/student/*"
            element={user && user.role === 'student' ? <StudentDashboard /> : <Navigate to="/auth" />}
          />
          <Route
            path="/upload"
            element={user ? <UploadStudio /> : <Navigate to="/auth" />}
          />
          <Route
            path="/notes/:contentId"
            element={user ? <NotesViewer /> : <Navigate to="/auth" />}
          />
          <Route
            path="/quiz/:contentId"
            element={user ? <QuizPage /> : <Navigate to="/auth" />}
          />
          <Route
            path="/flashcards/:contentId"
            element={user ? <FlashcardsPage /> : <Navigate to="/auth" />}
          />
          <Route
            path="/swipes/:contentId"
            element={user ? <MemorySwipes /> : <Navigate to="/auth" />}
          />
          <Route
            path="/practice/:contentId"
            element={user ? <PracticeQuestions /> : <Navigate to="/auth" />}
          />
        </Routes>
      </BrowserRouter>
      <Toaster />
    </AuthContext.Provider>
  );
}

export default App;