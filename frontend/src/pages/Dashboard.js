import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5002/api';

function Dashboard() {
  const [summaries, setSummaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchSummaries = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/dashboard`);
        setSummaries(response.data);
        setLoading(false);
      } catch (err) {
        setError('Failed to fetch summaries');
        setLoading(false);
        console.error(err);
      }
    };

    fetchSummaries();
  }, []);

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this summary?')) {
      try {
        await axios.delete(`${API_BASE_URL}/dashboard/${id}`);
        setSummaries(summaries.filter(summary => summary._id !== id));
      } catch (err) {
        setError('Failed to delete summary');
        console.error(err);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Your Summaries</h1>
        
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded">
            <p className="text-red-700">{error}</p>
          </div>
        )}
        
        {summaries.length === 0 ? (
          <div className="bg-white rounded-xl shadow-md p-6 text-center">
            <p className="text-gray-600">No summaries found. Start by creating one!</p>
            <Link
              to="/"
              className="inline-block mt-4 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
            >
              Create Summary
            </Link>
          </div>
        ) : (
          <div className="grid gap-6">
            {summaries.map(summary => (
              <div 
                key={summary._id} 
                className="bg-white rounded-xl shadow-md overflow-hidden"
              >
                <div className="p-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-1">
                        {summary.prompt}
                      </h3>
                      <p className="text-sm text-gray-500 mb-4">
                        Created: {new Date(summary.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDelete(summary._id)}
                      className="text-red-500 hover:text-red-700 text-sm"
                    >
                      Delete
                    </button>
                  </div>
                  
                  <div className="bg-gray-50 rounded p-4 mb-3 max-h-32 overflow-y-auto">
                    <p className="text-gray-700 line-clamp-3">{summary.summary}</p>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <div className="text-sm">
                      {summary.shared && summary.shared.length > 0 ? (
                        <span className="text-green-600">
                          Shared with {summary.shared.length} recipient(s)
                        </span>
                      ) : (
                        <span className="text-gray-500">Not shared yet</span>
                      )}
                    </div>
                    
                    <Link
                      to={`/summary/${summary._id}`}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-md text-sm hover:bg-indigo-700 transition-colors"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
