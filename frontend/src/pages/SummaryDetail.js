import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, Link, useNavigate } from 'react-router-dom';
import TextEditor from '../components/TextEditor';
import SummaryPDF from '../components/SummaryPDF';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5002/api';

function SummaryDetail() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [recipients, setRecipients] = useState('');
  const [editedSummary, setEditedSummary] = useState('');
  const [shareSuccess, setShareSuccess] = useState(false);
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  
  const { id } = useParams();
  const navigate = useNavigate();
  
  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/dashboard/${id}`);
        setSummary(response.data);
        setEditedSummary(response.data.summary);
        setLoading(false);
      } catch (err) {
        setError('Failed to fetch summary details');
        setLoading(false);
        console.error(err);
      }
    };

    fetchSummary();
  }, [id]);

  const handleShareSummary = async () => {
    if (!editedSummary || !recipients) {
      setError('Please provide recipient emails.');
      return;
    }
    
    try {
      await axios.post(`${API_BASE_URL}/summary/share`, {
        summary: editedSummary,
        recipients,
        summaryId: id
      });
      setShareSuccess(true);
      setTimeout(() => setShareSuccess(false), 3000);
    } catch (err) {
      setError('Failed to share summary. Please try again.');
      console.error(err);
    }
  };
  
  const handleSaveSummary = async (updatedText) => {
    try {
      // First validate if text is empty
      if (!updatedText || updatedText.trim() === '') {
        setError('Summary content cannot be empty.');
        return Promise.reject(new Error('Summary content cannot be empty'));
      }
      
      // Add a timeout to handle server not responding
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
      
      // Make API call with timeout handling
      const response = await axios.put(`${API_BASE_URL}/summary/${id}`, {
        summary: updatedText
      }, {
        signal: controller.signal
      });
      
      // Clear timeout since request completed
      clearTimeout(timeoutId);
      
      // Handle success
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      
      // Update the local state
      setEditedSummary(updatedText);
      if (summary) {
        setSummary({...summary, summary: updatedText});
      }
      
      return response.data; // Return data for the TextEditor component
    } catch (err) {
      // Handle specific errors
      if (err.name === 'AbortError') {
        setError('Request timed out. Please try again.');
      } else if (err.response) {
        setError(`Failed to save changes: ${err.response.data.error || 'Server error'}`);
      } else if (err.request) {
        setError('Network error. Please check your connection and try again.');
      } else {
        setError('Failed to save changes. Please try again.');
      }
      console.error(err);
      return Promise.reject(err); // Important to properly propagate the error
    }
  };

  const handleGeneratePDF = async () => {
    try {
      setShowPdfPreview(true);
    } catch (err) {
      setError('Failed to generate PDF. Please try again.');
      console.error(err);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this summary?')) {
      try {
        await axios.delete(`${API_BASE_URL}/dashboard/${id}`);
        navigate('/dashboard');
      } catch (err) {
        setError('Failed to delete summary');
        console.error(err);
      }
    }
  };
  
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error && !summary) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-md p-6">
          <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded">
            <p className="text-red-700">{error}</p>
          </div>
          <Link to="/dashboard" className="text-indigo-600 hover:text-indigo-800">
            &larr; Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      {showPdfPreview && summary && (
        <SummaryPDF 
          summary={editedSummary}
          prompt={summary.prompt}
          createdAt={summary.createdAt}
          onClose={() => setShowPdfPreview(false)}
        />
      )}
      <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-md overflow-hidden p-6">
        <div className="flex justify-between items-center mb-6">
          <Link to="/dashboard" className="text-indigo-600 hover:text-indigo-800">
            &larr; Back to Dashboard
          </Link>
          <button
            onClick={handleDelete}
            className="px-4 py-2 bg-red-600 text-white rounded-md text-sm hover:bg-red-700 transition-colors"
          >
            Delete Summary
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded">
            <p className="text-red-700">{error}</p>
          </div>
        )}
        
        {shareSuccess && (
          <div className="bg-green-50 border-l-4 border-green-500 p-4 mb-6 rounded">
            <p className="text-green-700">Summary shared successfully!</p>
          </div>
        )}
        
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-2">Prompt</h2>
          <div className="bg-gray-50 p-4 rounded-lg">
            <p>{summary.prompt}</p>
          </div>
        </div>
        
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-xl font-bold text-gray-900">Summary</h2>
            <div className="flex space-x-3">
              <button 
                onClick={handleGeneratePDF}
                className="px-4 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-md text-sm transition-colors"
              >
                PDF Preview
              </button>
              <span className="text-sm text-gray-500 self-center">
                Created: {new Date(summary.createdAt).toLocaleString()}
              </span>
            </div>
          </div>
          
          {saveSuccess && (
            <div className="mb-4 p-2 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
              Changes saved successfully!
            </div>
          )}
          
          <TextEditor 
            initialValue={editedSummary}
            onSave={handleSaveSummary}
            isEditable={true}
          />
        </div>
        
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-2">Share</h2>
          <div className="flex space-x-2">
            <input
              type="email"
              placeholder="Enter recipient emails (comma-separated)"
              value={recipients}
              onChange={(e) => setRecipients(e.target.value)}
              className="flex-grow px-3 py-2 text-gray-700 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button 
              onClick={handleShareSummary}
              className="py-2 px-6 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg shadow-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors"
            >
              Share
            </button>
          </div>
        </div>
        
        {summary.shared && summary.shared.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Sharing History</h3>
            <div className="bg-gray-50 p-4 rounded-lg">
              <ul className="divide-y divide-gray-200">
                {summary.shared.map((share, index) => (
                  <li key={index} className="py-2 flex justify-between">
                    <span>{share.email}</span>
                    <span className="text-sm text-gray-500">
                      {new Date(share.sentAt).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default SummaryDetail;
