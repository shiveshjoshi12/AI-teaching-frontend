import React from 'react';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import { useAuthStore } from '../../stores/authStore';
import { authAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

// Get Google Client ID from environment variables
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export const GoogleLoginComponent = ({ onSuccess }) => {
  const { login } = useAuthStore();
  const navigate = useNavigate();

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      console.log('Google login success:', credentialResponse);
      
      // Call your backend API
      const response = await authAPI.googleLogin(credentialResponse.credential);
      
      console.log('Backend response:', response.data);
      
      const { token, user } = response.data;
      
      // Store in state
      login(token, user);
      toast.success(`Welcome, ${user.name}!`);
      
      // Navigate to dashboard
      if (onSuccess) {
        onSuccess();
      } else {
        navigate('/dashboard');
      }
      
    } catch (error) {
      console.error('Login failed:', error);
      
      if (error.response) {
        console.error('Error response:', error.response.data);
        toast.error(`Login failed: ${error.response.data.error || 'Unknown error'}`);
      } else if (error.request) {
        toast.error('Cannot connect to server. Please check if backend is running.');
      } else {
        toast.error('Login failed. Please try again.');
      }
    }
  };

  const handleGoogleError = () => {
    console.error('Google login error');
    toast.error('Google authentication failed. Please try again.');
  };

  // Check if Client ID is configured
  if (!GOOGLE_CLIENT_ID) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-red-100 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Configuration Error</h2>
          <p className="text-gray-600">
            Google Client ID is not configured. Please add VITE_GOOGLE_CLIENT_ID to your .env file.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
        <div className="text-center mb-8">
          <div className="mx-auto w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mb-4">
            {/* <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg> */}
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            AI Teaching Platform
          </h1>
          <p className="text-gray-600">
            Sign in to access your personalized learning experience
          </p>
        </div>

        <div className="space-y-6">
          <div className="text-center">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={handleGoogleError}
              size="large"
              theme="outline"
              text="signin_with"
              shape="rectangular"
              width="100%"
            />
          </div>

          <div className="text-center text-sm text-gray-500">
            By signing in, you agree to our terms and privacy policy
          </div>
        </div>

        {/* Connection Status */}
        {/* <div className="mt-6 p-3 bg-gray-50 rounded-lg">
          <div className="text-xs text-gray-600 text-center">
            Backend: http://localhost:5152/api
          </div>
        </div> */}

        {/* Features Preview */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">
            What you'll get:
          </h3>
          <div className="space-y-2 text-sm text-gray-600">
            <div className="flex items-center">
              <span className="w-2 h-2 bg-green-400 rounded-full mr-3"></span>
              AI-powered tutoring in multiple languages
            </div>
            <div className="flex items-center">
              <span className="w-2 h-2 bg-blue-400 rounded-full mr-3"></span>
              Upload and chat with your documents
            </div>
            <div className="flex items-center">
              <span className="w-2 h-2 bg-purple-400 rounded-full mr-3"></span>
              Personalized learning experience
            </div>
            {/* <div className="flex items-center">
              <span className="w-2 h-2 bg-pink-400 rounded-full mr-3"></span>
              Video explanations with AI avatars
            </div> */}
          </div>
        </div>
      </div>
    </div>
  );
};

// Main login page wrapper
export const LoginPage = () => {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <GoogleLoginComponent />
    </GoogleOAuthProvider>
  );
};
