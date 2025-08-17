import React, { Component, createRef } from 'react';
import ReactToPrint from 'react-to-print';
import { toPng } from 'html-to-image';
import { saveAs } from 'file-saver';
import { ThemeContext } from '../contexts/ThemeContext';

class SummaryPDF extends Component {
  static contextType = ThemeContext;
  
  constructor(props) {
    super(props);
    this.state = {
      isExporting: false
    };
    
    this.componentRef = createRef();
    this.handleImageExport = this.handleImageExport.bind(this);
    this.formatSummaryContent = this.formatSummaryContent.bind(this);
  }
  
  getFormattedDate() {
    return new Date(this.props.createdAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  formatSummaryContent(text) {
    if (!text) return null;
    
    const paragraphs = text.split('\n\n');
    
    return paragraphs.map((paragraph, index) => {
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
      else if (paragraph.length < 100 && (paragraph.trim().endsWith(':') || paragraph.toUpperCase() === paragraph)) {
        return (
          <h3 key={index} className="text-lg font-semibold text-gray-800 dark:text-gray-100 mt-4 mb-2">
            {paragraph.trim()}
          </h3>
        );
      }
      else {
        return (
          <p key={index} className="my-3 text-gray-700 dark:text-gray-300">
            {paragraph.trim()}
          </p>
        );
      }
    });
  }

  async handleImageExport() {
    this.setState({ isExporting: true });
    
    try {
      if (!this.componentRef || !this.componentRef.current) {
        throw new Error('PDF content reference is not ready');
      }
      
      document.body.classList.add('exporting-image');
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const element = this.componentRef.current;
      
      if (element.offsetWidth === 0 || element.offsetHeight === 0) {
        throw new Error('PDF content has no dimensions or is not visible');
      }
      
      const dataUrl = await toPng(element, {
        quality: 0.95,
        pixelRatio: 2,
        cacheBust: true,
        skipAutoScale: false,
        canvasWidth: element.offsetWidth * 2,
        canvasHeight: element.offsetHeight * 2,
        includeQueryParams: false,
        filter: (node) => {
          return node.tagName !== 'STYLE';
        }
      });
      saveAs(dataUrl, 'meeting-summary.png');
    } catch (error) {
      console.error('Error exporting image:', error);
      alert(`Image export failed: ${error.message || 'Unknown error'}. Please try using the Print/Save PDF option instead.`);
    } finally {
      this.setState({ isExporting: false });
      document.body.classList.remove('exporting-image');
    }
  }

  render() {
    const { summary, prompt, createdAt, onClose } = this.props;
    const { isExporting } = this.state;
    const formattedDate = this.getFormattedDate();

    return (
      <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-auto animate-fadeIn">
          <div className="sticky top-0 bg-gradient-to-r from-white to-gray-50 dark:from-gray-800 dark:to-gray-750 p-4 border-b dark:border-gray-700 flex justify-between items-center z-10 shadow-sm">
            <h2 className="text-xl font-bold text-gray-800 dark:text-white gradient-text">Summary Preview</h2>
            <div className="flex space-x-3">
              <button
                onClick={this.handleImageExport}
                disabled={isExporting}
                className="px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-500 hover:from-green-700 hover:to-emerald-600 text-white rounded-md text-sm transition-all shadow-sm disabled:from-gray-400 disabled:to-gray-500 flex items-center space-x-1"
              >
                {isExporting ? (
                  <>
                    <svg className="animate-spin h-4 w-4 mr-1" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Exporting...</span>
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span>Save as Image</span>
                  </>
                )}
              </button>
              <ReactToPrint
                trigger={() => (
                  <button
                    disabled={isExporting}
                    className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-500 hover:from-blue-700 hover:to-indigo-600 text-white rounded-md text-sm transition-all shadow-sm disabled:from-gray-400 disabled:to-gray-500 flex items-center space-x-1"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                    </svg>
                    <span>Print / Save PDF</span>
                  </button>
                )}
                content={() => this.componentRef.current}
                documentTitle="Meeting-Summary"
                onBeforeGetContent={() => {
                  this.setState({ isExporting: true });
                  document.body.classList.add('printing');
                  
                  return new Promise((resolve) => {
                    setTimeout(() => {
                      if (!this.componentRef.current) {
                        console.error('Content reference is not ready for printing');
                        this.setState({ isExporting: false });
                        document.body.classList.remove('printing');
                        resolve(false);
                        return;
                      }
                      resolve();
                    }, 1000);
                  });
                }}
                onPrintError={(error) => {
                  console.error('Print failed:', error);
                  alert('Printing failed. Please try again or use Save as Image option instead.');
                  this.setState({ isExporting: false });
                  document.body.classList.remove('printing');
                }}
                onAfterPrint={() => {
                  this.setState({ isExporting: false });
                  document.body.classList.remove('printing');
                }}
                removeAfterPrint={false}
                pageStyle={`
                  @page {
                    size: auto;
                    margin: 10mm;
                  }
                  @media print {
                    body {
                      color: black !important;
                      background: white !important;
                    }
                    h1, h2, h3, h4 {
                      color: black !important;
                    }
                    p, li {
                      color: #333 !important;
                    }
                    .gradient-text, .text-transparent, .bg-clip-text {
                      color: black !important;
                      -webkit-text-fill-color: black !important;
                      background: none !important;
                    }
                    .bg-gradient-to-r {
                      background: white !important;
                    }
                    .dark\\:bg-gray-800, .dark\\:bg-gray-900\\/30 {
                      background: white !important;
                    }
                    .dark\\:border-gray-700 {
                      border-color: #e5e7eb !important;
                    }
                  }
                `}
              />
              <button
                onClick={onClose}
                className="px-4 py-2 bg-gradient-to-r from-gray-600 to-gray-500 hover:from-gray-700 hover:to-gray-600 text-white rounded-md text-sm transition-all shadow-sm flex items-center space-x-1"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                <span>Close</span>
              </button>
            </div>
          </div>
          
          <div 
            className="p-8 print:bg-white print:text-black min-h-[500px]" 
            ref={this.componentRef}
            style={{ width: '100%', minHeight: '800px' }}
          >
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Meeting Notes Summary</h1>
              <div className="h-1 bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 w-48 mx-auto my-4 rounded-full"></div>
            </div>
          
            <div className="mb-6 pb-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Meeting Details
              </h2>
              <div className="space-y-2 px-3">
                <p className="text-gray-700 dark:text-gray-300 flex items-start">
                  <span className="font-semibold inline-block w-20">Date:</span> {formattedDate}
                </p>
                {prompt && (
                  <p className="text-gray-700 dark:text-gray-300 flex items-start">
                    <span className="font-semibold inline-block w-20">Prompt:</span> <span className="flex-1">{prompt}</span>
                  </p>
                )}
              </div>
            </div>
            
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Summary
              </h2>
              <div className="space-y-2 bg-gray-50 dark:bg-gray-900/30 p-4 rounded-lg border border-gray-100 dark:border-gray-700 shadow-inner">
                {this.formatSummaryContent(summary)}
              </div>
            </div>
            
            <div className="text-center mt-8 pt-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-center space-x-1 text-gray-500 dark:text-gray-400 text-sm">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <p>Generated by AI Meeting Notes Summarizer</p>
              </div>
              <p className="mt-1 text-gray-500 dark:text-gray-400 text-xs">{new Date().toLocaleDateString()}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default SummaryPDF;
