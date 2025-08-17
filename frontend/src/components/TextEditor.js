import React, { useState, useContext } from 'react';
import { ThemeContext } from '../contexts/ThemeContext';

const TextEditor = ({ initialValue, onSave, isEditable = true }) => {
  const [text, setText] = useState(initialValue || '');
  const [isEditing, setIsEditing] = useState(false);
  // We need ThemeContext for dark mode classes, but don't need to use theme variable explicitly
  useContext(ThemeContext);
  const [isLoading, setIsLoading] = useState(false);

  const handleSave = async () => {
    setIsLoading(true);
    try {
      // Wrap the onSave call with proper error handling
      if (typeof onSave === 'function') {
        const result = await Promise.resolve(onSave(text));
        console.log('Save successful:', result);
        setIsEditing(false);
      } else {
        throw new Error('Save handler is not available');
      }
    } catch (error) {
      console.error('Error saving changes:', error);
      // Show an error message (we could use a more sophisticated error handling system)
      alert('Failed to save changes. Please try again.');
    } finally {
      // Remove loading state with a slight delay to prevent UI flickering
      setTimeout(() => setIsLoading(false), 500); 
    }
  };

  // Format text for display (detect bullet points, headers, etc.)
  const formatText = (content) => {
    // Split by paragraphs
    const paragraphs = content.split('\n\n');
    
    return paragraphs.map((paragraph, index) => {
      // Check for bullet points
      if (paragraph.trim().startsWith('•') || paragraph.trim().startsWith('-') || paragraph.trim().startsWith('*')) {
        const lines = paragraph.split('\n');
        return (
          <ul key={index} className="list-disc pl-5 space-y-1 my-3">
            {lines.map((line, lineIndex) => (
              <li key={`${index}-${lineIndex}`} className="text-gray-700 dark:text-gray-300">
                {line.replace(/^[•\-*]\s?/, '')}
              </li>
            ))}
          </ul>
        );
      }
      // Check for headers (lines that are short and might be headers)
      else if (paragraph.length < 100 && (paragraph.trim().endsWith(':') || paragraph.toUpperCase() === paragraph)) {
        return (
          <h3 key={index} className="text-lg font-semibold text-gray-800 dark:text-gray-100 mt-4 mb-2">
            {paragraph.trim()}
          </h3>
        );
      }
      // Regular paragraph
      else {
        return (
          <p key={index} className="my-3 text-gray-700 dark:text-gray-300">
            {paragraph.trim()}
          </p>
        );
      }
    });
  };

  // Render editor or formatted view
  if (isEditing) {
    return (
      <div className="border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden shadow-md dark:shadow-gray-900/30">
        <div className="p-2 bg-gradient-to-r from-gray-50 to-white dark:from-gray-800 dark:to-gray-750 border-b border-gray-300 dark:border-gray-600 flex justify-between items-center">
          <div className="flex space-x-2">
            <button
              onClick={() => setText(text + '# ')}
              className="px-2 py-1 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-100 dark:hover:bg-gray-600 dark:text-white transition-all"
              title="Add header"
            >
              <span className="font-bold">H</span>
            </button>
            <button
              onClick={() => setText(text + '\n• ')}
              className="px-2 py-1 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-100 dark:hover:bg-gray-600 dark:text-white transition-all"
              title="Add bullet point"
            >
              <span className="text-lg">•</span>
            </button>
            <button
              onClick={() => setText(text + '\n\n')}
              className="px-2 py-1 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-100 dark:hover:bg-gray-600 dark:text-white transition-all"
              title="Add paragraph break"
            >
              <span className="text-lg">¶</span>
            </button>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => setIsEditing(false)}
              className="px-3 py-1 text-sm bg-gray-500 text-white rounded hover:bg-gray-600 transition-all shadow-sm"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isLoading}
              className="px-3 py-1 text-sm bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded transition-all shadow-sm flex items-center"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Saving...
                </>
              ) : (
                'Save'
              )}
            </button>
          </div>
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full px-4 py-3 text-gray-700 dark:text-gray-200 dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 transition-all min-h-[300px]"
          rows="15"
          placeholder="Edit your summary here..."
        />
      </div>
    );
  }

  // View mode
  return (
    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-5 bg-white dark:bg-gray-800 transition-colors duration-200 shadow-sm dark:shadow-gray-900/30 hover:shadow-md">
      {isEditable && (
        <div className="flex justify-end mb-3">
          <button
            onClick={() => setIsEditing(true)}
            className="px-3 py-1 text-sm bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded shadow-sm hover:shadow transition-all flex items-center space-x-1"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
            <span>Edit</span>
          </button>
        </div>
      )}
      <div className="custom-prose max-w-none">
        {text ? formatText(text) : <p className="text-gray-500 dark:text-gray-400 italic">No content available yet.</p>}
      </div>
    </div>
  );
};

export default TextEditor;
