import React, { useState, useRef } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import TextEditor from '../components/TextEditor';
import SummaryPDF from '../components/SummaryPDF';
import { getCloudinaryUrl } from '../utils/cloudinaryHelper';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5002/api';

function Home() {
  const [transcript, setTranscript] = useState('');
  const [prompt, setPrompt] = useState('');
  const [summary, setSummary] = useState('');
  const [recipients, setRecipients] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [summaryId, setSummaryId] = useState(null);
  const [transcriptFile, setTranscriptFile] = useState(null);
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [generatedOn, setGeneratedOn] = useState(null);
  const [provider, setProvider] = useState(null);
  const fileInputRef = useRef(null);

  const handleGenerateSummary = async () => {
    if ((!transcript && !transcriptFile) || !prompt) {
      setError('Please provide both a transcript (text or file) and a prompt.');
      return;
    }
    setIsLoading(true);
    setError('');
    
    try {
      const formData = new FormData();
      
      if (transcriptFile) {
        formData.append('transcriptFile', transcriptFile);
      } else {
        // Check if transcript is a Cloudinary URL (management console or asset ID)
        if (transcript.includes('cloudinary.com') || 
            /^[0-9a-f]{32}$/.test(transcript.trim())) {
          const cloudinaryUrl = getCloudinaryUrl(transcript);
          formData.append('cloudinaryUrl', cloudinaryUrl);
          console.log('Processing as Cloudinary URL:', cloudinaryUrl);
        } else {
          // Regular text transcript
          formData.append('transcript', transcript);
        }
      }
      
      formData.append('prompt', prompt);
      
      const response = await axios.post(`${API_BASE_URL}/summary/generate`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      setSummary(response.data.summary);
      setSummaryId(response.data.id);
      setProvider(response.data.provider);
      setGeneratedOn(new Date());
    } catch (err) {
      setError('Failed to generate summary. Please try again.');
      console.error(err);
    }
    setIsLoading(false);
  };

  const handleShareSummary = async () => {
    if (!summary || !recipients) {
      setError('Please generate a summary and provide recipient emails.');
      return;
    }
    setError('');
    try {
      await axios.post(`${API_BASE_URL}/summary/share`, {
        summary,
        recipients,
        summaryId
      });
      alert('Summary shared successfully!');
    } catch (err) {
      setError('Failed to share summary. Please try again.');
      console.error(err);
    }
  };
  
  const handleFileChange = (e) => {
    if (e.target.files[0]) {
      setTranscriptFile(e.target.files[0]);
      // Clear text transcript when file is selected
      setTranscript('');
    }
  };
  
  // Handle Cloudinary URLs pasted into the transcript field
  const handleTranscriptChange = (e) => {
    const value = e.target.value;
    setTranscript(value);
    
    // Check if the pasted content might be a Cloudinary URL or management console URL
    if (value.includes('cloudinary.com')) {
      try {
        const url = getCloudinaryUrl(value);
        if (url !== value) {
          console.log('Detected Cloudinary URL, converted to:', url);
          // If the URL was transformed, update the field
          setTranscript(url);
        }
      } catch (error) {
        console.error('Error processing potential Cloudinary URL:', error);
      }
    }
    
    // Clear file input when text is entered
    setTranscriptFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };
  
  const handleUpdateSummary = (newSummary) => {
    setSummary(newSummary);
  };

  const handleGeneratePDF = () => {
    setShowPdfPreview(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50 py-8 px-4">
      {showPdfPreview && (
        <SummaryPDF 
          summary={summary}
          prompt={prompt}
          createdAt={generatedOn || new Date()}
          onClose={() => setShowPdfPreview(false)}
        />
      )}
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-extrabold text-center text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 mb-8">AI Meeting Notes Summarizer</h1>
        
        <div className="space-y-6">
          {/* Input Section */}
          <div className="space-y-4">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 bg-gray-50">
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Upload Transcript</label>
                <input 
                  type="file"
                  accept=".txt,.doc,.docx,.pdf,.md,.rtf"
                  onChange={handleFileChange}
                  ref={fileInputRef}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                />
                <p className="mt-1 text-xs text-gray-500">Supported formats: TXT, PDF</p>
              </div>
              
              <div className="mb-2 text-sm text-gray-600">OR</div>
              
              <textarea
                rows="8"
                placeholder="Paste your meeting transcript here or a Cloudinary URL..."
                value={transcript}
                onChange={handleTranscriptChange}
                className="w-full px-3 py-2 text-gray-700 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                disabled={transcriptFile !== null}
              ></textarea>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Custom Instructions</label>
              <input
                type="text"
                placeholder="Enter your custom prompt (e.g., 'Summarize in bullet points')"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full px-3 py-2 text-gray-700 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            
            <button 
              onClick={handleGenerateSummary} 
              disabled={isLoading}
              className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:bg-indigo-400 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Generating...
                </span>
              ) : 'Generate Summary'}
            </button>
            
            {error && (
              <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
                <p className="text-red-700">{error}</p>
              </div>
            )}
          </div>
          
          {/* Output Section */}
          {summary && (
            <div className="mt-8 border-t border-gray-200 pt-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-900">Generated Summary</h2>
                
                {provider && (
                  <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded">
                    Generated using {provider}
                  </span>
                )}
              </div>
              
              <TextEditor 
                initialValue={summary}
                onSave={handleUpdateSummary}
                isEditable={true}
              />
              
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  onClick={handleGeneratePDF}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors flex items-center"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  PDF Preview
                </button>
                
                {summaryId && (
                  <Link
                    to={`/summary/${summaryId}`}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors flex items-center"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                    </svg>
                    Save & View Details
                  </Link>
                )}
              </div>
              
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <h3 className="font-semibold text-gray-700 mb-2">Share via Email</h3>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    placeholder="Enter recipient emails (comma-separated)"
                    value={recipients}
                    onChange={(e) => setRecipients(e.target.value)}
                    className="flex-grow px-3 py-2 text-gray-700 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button 
                    onClick={handleShareSummary}
                    className="py-2 px-4 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg shadow-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors flex items-center justify-center"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Share
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Home;
