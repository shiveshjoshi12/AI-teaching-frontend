import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { documentAPI } from '../../services/api';
import toast from 'react-hot-toast';

const DocumentsPage = () => {
    const { user, logout } = useAuthStore();
    const navigate = useNavigate();
    const [documents, setDocuments] = useState([]);
    const [selectedDocument, setSelectedDocument] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [loading, setLoading] = useState(false);
    const [question, setQuestion] = useState('');
    const [chatMessages, setChatMessages] = useState([]);
    const [askingQuestion, setAskingQuestion] = useState(false);
    const fileInputRef = useRef(null);
    const messagesEndRef = useRef(null);

    // Load documents on mount
    useEffect(() => {
        loadDocuments();
    }, []);

    // Auto-scroll chat
    useEffect(() => {
        scrollToBottom();
    }, [chatMessages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    // Normalize document data to handle both snake_case and PascalCase
    const normalizeDocument = (doc) => ({
        document_id: doc.document_id || doc.Id,
        title: doc.title || doc.Title,
        filename: doc.filename || doc.FileName,
        file_size: doc.file_size || doc.FileSize,
        uploaded_at: doc.uploaded_at || doc.UploadedAt,
        processing_status: doc.processing_status || doc.ProcessingStatus,
        chunk_count: doc.chunk_count || doc.TotalChunks || 0,
        subject: doc.subject || doc.Subject,
        grade: doc.grade || doc.Grade
    });

    const loadDocuments = async () => {
        try {
            setLoading(true);
            const response = await documentAPI.list();
            const normalizedDocs = (response.data.documents || []).map(normalizeDocument);
            setDocuments(normalizedDocs);
        } catch (error) {
            console.error('Error loading documents:', error);
            toast.error('Failed to load documents');
        } finally {
            setLoading(false);
        }
    };

    const handleFileSelect = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // Validate file type
        const allowedTypes = [
            'application/pdf',
            'text/plain',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ];
        
        if (!allowedTypes.includes(file.type)) {
            toast.error('Only PDF, TXT, and DOCX files are allowed');
            return;
        }

        // Validate file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
            toast.error('File size must be less than 10MB');
            return;
        }

        await uploadDocument(file);
    };

    const uploadDocument = async (file) => {
        try {
            setUploading(true);

            const formData = new FormData();
            formData.append('file', file);
            formData.append('userId', user?.email || 'anonymous');
            formData.append('title', file.name);
            formData.append('subject', 'General');
            formData.append('grade', 'All');

            const response = await documentAPI.upload(formData);
            console.log('Upload response:', response.data);

            toast.success('Document uploaded successfully!');

            // Add normalized document to list
            const normalizedDoc = normalizeDocument(response.data);
            setDocuments([normalizedDoc, ...documents]);

            // Reset file input
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }

            // Reload documents after 2 seconds to get updated status
            setTimeout(() => loadDocuments(), 2000);

        } catch (error) {
            console.error('Upload error:', error);
            toast.error(error.response?.data?.error || 'Failed to upload document');
        } finally {
            setUploading(false);
        }
    };

    const handleDeleteDocument = async (documentId, event) => {
        // Prevent document selection when clicking delete
        event.stopPropagation();

        if (!window.confirm('Are you sure you want to delete this document?')) {
            return;
        }

        try {
            await documentAPI.delete(documentId);
            toast.success('Document deleted successfully!');

            // Remove from list
            setDocuments(documents.filter(doc => doc.document_id !== documentId));

            // Clear selection if deleted document was selected
            if (selectedDocument?.document_id === documentId) {
                setSelectedDocument(null);
                setChatMessages([]);
            }
        } catch (error) {
            console.error('Delete error:', error);
            toast.error('Failed to delete document');
        }
    };

    const handleDocumentClick = (doc) => {
        setSelectedDocument(doc);
        setChatMessages([]);
        setQuestion('');
    };

    const handleAskQuestion = async (e) => {
        e.preventDefault();
        if (!question.trim() || !selectedDocument || askingQuestion) return;

        const userMessage = {
            type: 'user',
            content: question,
            timestamp: new Date(),
        };
        setChatMessages((prev) => [...prev, userMessage]);

        const currentQuestion = question;
        setQuestion('');
        setAskingQuestion(true);

        try {
            const response = await documentAPI.askDocument(
                selectedDocument.document_id,
                currentQuestion
            );

            const aiMessage = {
                type: 'ai',
                content: response.data.answer || 'No answer received',
                timestamp: new Date(),
                context: response.data.context_used,
            };

            setChatMessages((prev) => [...prev, aiMessage]);
            toast.success('Answer received!');
        } catch (error) {
            console.error('Error asking question:', error);

            const errorMessage = {
                type: 'error',
                content: 'Sorry, I encountered an error. Please try again.',
                timestamp: new Date(),
            };

            setChatMessages((prev) => [...prev, errorMessage]);
            toast.error('Failed to get answer');
        } finally {
            setAskingQuestion(false);
        }
    };

    const formatFileSize = (bytes) => {
        if (!bytes) return '0 B';
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'Unknown';
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    return (
        <div className="h-screen flex flex-col bg-gradient-to-br from-gray-50 via-green-50 to-emerald-50">
            {/* Header */}
            <header className="bg-white shadow-md backdrop-blur-sm bg-opacity-90 flex-shrink-0">
                <div className="w-full px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center">
                            <button
                                onClick={() => navigate('/dashboard')}
                                className="mr-4 text-gray-600 hover:text-gray-900 transition-colors"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                </svg>
                            </button>
                            <div className="flex items-center">
                                <div className="w-10 h-10 bg-gradient-to-br from-green-600 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
                                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                    </svg>
                                </div>
                                <div className="ml-4">
                                    <h1 className="text-xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                                        Smart Documents
                                    </h1>
                                    <p className="text-xs text-gray-500">Upload & chat with your documents</p>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center space-x-4">
                            {user?.picture && (
                                <img
                                    className="h-10 w-10 rounded-full ring-2 ring-green-500 ring-offset-2"
                                    src={user.picture}
                                    alt={user.name}
                                />
                            )}
                            <button
                                onClick={logout}
                                className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 shadow-md hover:shadow-lg"
                            >
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <div className="flex-1 overflow-hidden flex">
                {/* Left Sidebar - Document List */}
                <div className="w-96 bg-white border-r border-gray-200 flex flex-col">
                    {/* Upload Button */}
                    <div className="p-4 border-b border-gray-200">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".pdf,.txt,.docx"
                            onChange={handleFileSelect}
                            className="hidden"
                        />
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploading}
                            className={`w-full flex items-center justify-center space-x-2 px-4 py-3 rounded-xl font-semibold transition-all duration-300 ${
                                uploading
                                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                    : 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5'
                            }`}
                        >
                            {uploading ? (
                                <>
                                    <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                    </svg>
                                    <span>Uploading...</span>
                                </>
                            ) : (
                                <>
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                    </svg>
                                    <span>Upload Document</span>
                                </>
                            )}
                        </button>
                    </div>

                    {/* Document List */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-3">
                        {loading ? (
                            <div className="text-center py-12">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
                                <p className="text-gray-500 mt-4">Loading documents...</p>
                            </div>
                        ) : !documents || documents.length === 0 ? (
                            <div className="text-center py-12">
                                <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <p className="text-gray-500">No documents yet</p>
                                <p className="text-sm text-gray-400 mt-2">Upload your first document to get started</p>
                            </div>
                        ) : (
                            documents.filter(doc => doc && doc.document_id).map((doc) => (
                                <div
                                    key={doc.document_id}
                                    className={`p-4 rounded-xl transition-all duration-200 border ${
                                        selectedDocument?.document_id === doc.document_id
                                            ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-300 shadow-md'
                                            : 'bg-white border-gray-200 hover:border-green-200 hover:shadow-sm'
                                    }`}
                                >
                                    <div className="flex items-start space-x-3">
                                        {/* Document Icon and Info */}
                                        <div 
                                            onClick={() => handleDocumentClick(doc)}
                                            className="flex-1 flex items-start space-x-3 cursor-pointer min-w-0"
                                        >
                                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                                                selectedDocument?.document_id === doc.document_id
                                                    ? 'bg-green-500'
                                                    : 'bg-gray-100'
                                            }`}>
                                                <svg className={`w-5 h-5 ${
                                                    selectedDocument?.document_id === doc.document_id
                                                        ? 'text-white'
                                                        : 'text-gray-600'
                                                }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                                </svg>
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="font-semibold text-gray-900 truncate">{doc.title}</p>
                                                <p className="text-xs text-gray-500 truncate">{doc.filename}</p>
                                                <div className="flex items-center justify-between mt-2">
                                                    <span className="text-xs text-gray-500">{formatFileSize(doc.file_size)}</span>
                                                    <span className={`text-xs px-2 py-1 rounded-full ${
                                                        doc.processing_status === 'completed'
                                                            ? 'bg-green-100 text-green-700'
                                                            : doc.processing_status === 'processing'
                                                            ? 'bg-yellow-100 text-yellow-700'
                                                            : 'bg-red-100 text-red-700'
                                                    }`}>
                                                        {doc.processing_status}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Delete Button */}
                                        <button
                                            onClick={(e) => handleDeleteDocument(doc.document_id, e)}
                                            className="flex-shrink-0 p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors group"
                                            title="Delete document"
                                        >
                                            <svg className="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Right Side - Chat with Document */}
                <div className="flex-1 flex flex-col bg-white">
                    {selectedDocument ? (
                        <>
                            {/* Document Info Banner */}
                            <div className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 border-b border-green-200">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h2 className="font-bold text-gray-900">{selectedDocument.title}</h2>
                                        <p className="text-sm text-gray-600">
                                            {selectedDocument.chunk_count} chunks • {formatFileSize(selectedDocument.file_size)} • Uploaded {formatDate(selectedDocument.uploaded_at)}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => setSelectedDocument(null)}
                                        className="text-gray-500 hover:text-gray-700"
                                    >
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>
                            </div>

                            {/* Chat Messages */}
                            <div className="flex-1 overflow-y-auto p-6 space-y-4">
                                {chatMessages.length === 0 ? (
                                    <div className="flex items-center justify-center h-full">
                                        <div className="text-center max-w-md">
                                            <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                                </svg>
                                            </div>
                                            <h3 className="text-xl font-bold text-gray-900 mb-2">Ask anything about this document</h3>
                                            <p className="text-gray-600">
                                                I'll search through the document and provide answers based on its content
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        {chatMessages.map((message, index) => (
                                            <div
                                                key={index}
                                                className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                                            >
                                                <div
                                                    className={`max-w-3xl px-5 py-3 rounded-2xl ${
                                                        message.type === 'user'
                                                            ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white shadow-md'
                                                            : message.type === 'error'
                                                            ? 'bg-red-50 text-red-800 border border-red-200'
                                                            : 'bg-gray-50 text-gray-900 border border-gray-200 shadow-sm'
                                                    }`}
                                                >
                                                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
                                                    <p
                                                        className={`text-xs mt-2 ${
                                                            message.type === 'user' ? 'text-green-200' : 'text-gray-500'
                                                        }`}
                                                    >
                                                        {message.timestamp.toLocaleTimeString()}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}

                                        {askingQuestion && (
                                            <div className="flex justify-start">
                                                <div className="bg-gray-50 text-gray-900 max-w-3xl px-5 py-3 rounded-2xl border border-gray-200 shadow-sm">
                                                    <div className="flex items-center space-x-2">
                                                        <div className="flex space-x-1">
                                                            <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce"></div>
                                                            <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                                                            <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                                        </div>
                                                        <span className="text-sm text-gray-600">Searching document...</span>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        <div ref={messagesEndRef} />
                                    </>
                                )}
                            </div>

                            {/* Input Area */}
                            <div className="border-t border-gray-200 p-4 bg-gray-50 flex-shrink-0">
                                <form onSubmit={handleAskQuestion} className="flex space-x-3">
                                    <input
                                        type="text"
                                        value={question}
                                        onChange={(e) => setQuestion(e.target.value)}
                                        placeholder="Ask a question about this document..."
                                        className="flex-1 border border-gray-300 rounded-xl px-5 py-3 focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
                                        disabled={askingQuestion}
                                    />
                                    <button
                                        type="submit"
                                        disabled={askingQuestion || !question.trim()}
                                        className={`px-6 py-3 rounded-xl font-medium transition-all duration-200 flex items-center ${
                                            askingQuestion || !question.trim()
                                                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                                : 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5'
                                        }`}
                                    >
                                        {askingQuestion ? (
                                            <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                            </svg>
                                        ) : (
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                            </svg>
                                        )}
                                    </button>
                                </form>
                            </div>
                        </>
                    ) : (
                        <div className="flex items-center justify-center h-full">
                            <div className="text-center">
                                <svg className="w-24 h-24 text-gray-300 mx-auto mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <h2 className="text-2xl font-bold text-gray-700 mb-2">Select a document</h2>
                                <p className="text-gray-500">Choose a document from the list to start asking questions</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default DocumentsPage;
